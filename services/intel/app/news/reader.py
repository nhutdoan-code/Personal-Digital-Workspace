"""Fetch one article from an allowed outlet and extract its main text."""
from __future__ import annotations

from collections import OrderedDict
from urllib.parse import urlparse

import httpx
import trafilatura

from .feeds import UA
from .sources import source_for_host

MAX_BYTES = 3_000_000
_cache: OrderedDict[str, dict] = OrderedDict()


class NotAllowed(Exception):
    pass


def check_url(url: str) -> None:
    """Only https URLs on the hosts of a listed outlet (no SSRF into the internal network)."""
    u = urlparse(url)
    if u.scheme != "https" or not u.hostname or source_for_host(u.hostname) is None:
        raise NotAllowed(url)


async def read(url: str) -> dict:
    check_url(url)
    if url in _cache:
        _cache.move_to_end(url)
        return _cache[url]
    async with httpx.AsyncClient(timeout=12, follow_redirects=False, headers={"User-Agent": UA}) as client:
        target = url
        for _ in range(4):  # follow redirects by hand so every hop is checked
            r = await client.get(target)
            if r.is_redirect:
                target = str(r.next_request.url) if r.next_request else ""
                check_url(target)
                continue
            break
        r.raise_for_status()
        body = r.content[:MAX_BYTES]
    data = extract(body.decode(r.encoding or "utf-8", errors="replace"), target)
    _cache[url] = data
    if len(_cache) > 200:
        _cache.popitem(last=False)
    return data


def extract(html: str, url: str) -> dict:
    text = trafilatura.extract(html, url=url, include_comments=False, include_tables=False, favor_precision=True) or ""
    meta = trafilatura.extract_metadata(html, default_url=url)
    src = source_for_host(urlparse(url).hostname or "")
    paragraphs = [p.strip() for p in text.split("\n") if p.strip()]
    return {
        "url": url,
        "title": (meta.title if meta else None) or "",
        "author": (meta.author if meta else None) or "",
        "published": (meta.date if meta else None) or "",
        "image": (meta.image if meta else None) or "",
        "source": src.id if src else "",
        "source_name": src.name if src else "",
        "lang": src.lang if src else "",
        "paragraphs": paragraphs,
        "words": len(text.split()),
    }
