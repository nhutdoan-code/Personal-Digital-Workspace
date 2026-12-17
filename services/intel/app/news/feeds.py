"""Fetch and parse RSS 2.0 / Atom feeds into one in-memory index.

Every item ever seen (bounded by MAX_ITEMS and MAX_AGE) stays searchable, so search covers more
than the latest feed page. The index lives in memory: it is rebuilt after a restart.
"""
from __future__ import annotations

import asyncio
import hashlib
import re
import time
import xml.etree.ElementTree as ET
from dataclasses import asdict, dataclass
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime

import httpx

from .sources import SOURCES, Source
from .text import matches, strip_html

TTL = 10 * 60
MAX_ITEMS = 6000
MAX_AGE = timedelta(days=30)
UA = "Mozilla/5.0 (compatible; pdw-intel/0.1; personal news reader)"
_IMG = re.compile(r'<img[^>]+src=["\']([^"\']+)', re.I)


@dataclass
class Item:
    id: str
    title: str
    url: str
    summary: str
    image: str | None
    published: str
    source: str
    source_name: str
    region: str
    lang: str
    topics: list[str]


def _date(s: str | None) -> datetime:
    if s:
        s = s.strip()
        try:
            d = parsedate_to_datetime(s)
        except (TypeError, ValueError):
            try:
                d = datetime.fromisoformat(s.replace("Z", "+00:00"))
            except ValueError:
                d = None
        if d:
            return d if d.tzinfo else d.replace(tzinfo=timezone.utc)
    return datetime.now(timezone.utc)


def _local(tag: str) -> str:
    return tag.rsplit("}", 1)[-1]


def parse(xml: bytes, src: Source, topic: str) -> list[Item]:
    root = ET.fromstring(xml)
    out: list[Item] = []
    entries = [e for e in root.iter() if _local(e.tag) in ("item", "entry")]
    for e in entries:
        f: dict[str, str] = {}
        image = None
        for c in e:
            name = _local(c.tag)
            if name == "link":
                href = c.get("href")
                if href and (c.get("rel") in (None, "alternate")):
                    f.setdefault("link", href)
                elif c.text and c.text.strip():
                    f.setdefault("link", c.text.strip())
            elif name in ("content", "thumbnail") and c.get("url"):
                image = image or c.get("url")
            elif name == "enclosure" and (c.get("type") or "").startswith("image"):
                image = image or c.get("url")
            elif c.text:
                f.setdefault(name, c.text)
        url = f.get("link", "").strip()
        title = strip_html(f.get("title"))
        if not url or not title:
            continue
        raw = f.get("description") or f.get("summary") or f.get("encoded") or ""
        if not image:
            m = _IMG.search(raw)
            image = m.group(1) if m else None
        published = _date(f.get("pubDate") or f.get("published") or f.get("updated") or f.get("date"))
        out.append(Item(
            id=hashlib.sha1(url.encode()).hexdigest()[:16], title=title, url=url,
            summary=strip_html(raw)[:600], image=image, published=published.isoformat(),
            source=src.id, source_name=src.name, region=src.region, lang=src.lang, topics=[topic],
        ))
    return out


class Index:
    def __init__(self) -> None:
        self.items: dict[str, Item] = {}
        self.fetched: dict[str, float] = {}
        self.errors: dict[str, str] = {}
        self.lock = asyncio.Lock()

    def add(self, items: list[Item]) -> None:
        for it in items:
            old = self.items.get(it.id)
            if old:
                if it.topics[0] not in old.topics:
                    old.topics.append(it.topics[0])
            else:
                self.items[it.id] = it
        cutoff = (datetime.now(timezone.utc) - MAX_AGE).isoformat()
        if len(self.items) > MAX_ITEMS or any(i.published < cutoff for i in self.items.values()):
            keep = sorted((i for i in self.items.values() if i.published >= cutoff), key=lambda i: i.published, reverse=True)[:MAX_ITEMS]
            self.items = {i.id: i for i in keep}

    async def _fetch(self, client: httpx.AsyncClient, src: Source, topic: str, url: str) -> None:
        try:
            r = await client.get(url)
            r.raise_for_status()
            self.add(parse(r.content, src, topic))
            self.errors.pop(url, None)
        except Exception as e:  # one broken feed must not break the page
            self.errors[url] = type(e).__name__
        finally:
            self.fetched[url] = time.time()

    async def refresh(self, sources: list[Source], topics: list[str] | None, force: bool = False) -> None:
        now = time.time()
        jobs = [(s, t, u) for s in sources for t, u in s.feeds.items()
                if (not topics or t in topics) and (force or now - self.fetched.get(u, 0) > TTL)]
        if not jobs:
            return
        async with self.lock:
            async with httpx.AsyncClient(timeout=8, follow_redirects=True, headers={"User-Agent": UA}) as client:
                await asyncio.gather(*(self._fetch(client, s, t, u) for s, t, u in jobs))

    def query(self, *, q: str = "", topic: str | None = None, region: str | None = None,
              source: str | None = None, limit: int = 40, offset: int = 0) -> tuple[int, list[dict]]:
        rows = [i for i in self.items.values()
                if (not topic or topic in i.topics)
                and (not region or i.region == region)
                and (not source or i.source == source)
                and (not q or matches(q, i.title, i.summary))]
        rows.sort(key=lambda i: i.published, reverse=True)
        return len(rows), [asdict(i) for i in rows[offset:offset + limit]]


INDEX = Index()


def pick_sources(region: str | None, source: str | None) -> list[Source]:
    return [s for s in SOURCES if (not region or s.region == region) and (not source or s.id == source)]
