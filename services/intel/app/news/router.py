from __future__ import annotations

from typing import Literal

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

from . import reader
from .feeds import INDEX, pick_sources
from .sources import SOURCES, TOPICS
from .summarize import summarize

router = APIRouter(prefix="/news")


@router.get("/sources")
def sources() -> dict:
    return {"topics": TOPICS, "sources": [
        {"id": s.id, "name": s.name, "region": s.region, "lang": s.lang, "homepage": s.homepage, "topics": list(s.feeds)}
        for s in SOURCES]}


@router.get("")
async def articles(
    q: str = Query("", max_length=120),
    topic: str | None = Query(None),
    region: Literal["vn", "world"] | None = None,
    source: str | None = None,
    limit: int = Query(40, ge=1, le=100),
    offset: int = Query(0, ge=0),
    refresh: bool = False,
) -> dict:
    if topic and topic not in TOPICS:
        raise HTTPException(400, "unknown topic")
    srcs = pick_sources(region, source)
    # A search looks across every topic so older items from other sections are found too.
    await INDEX.refresh(srcs, None if q else ([topic] if topic else ["latest", "world", "tech", "business"]), force=refresh)
    total, items = INDEX.query(q=q, topic=topic, region=region, source=source, limit=limit, offset=offset)
    feed_urls = {u for s in srcs for u in s.feeds.values()}
    errors = [{"feed": u, "error": e} for u, e in INDEX.errors.items() if u in feed_urls]
    return {"total": total, "items": items, "errors": errors, "indexed": len(INDEX.items)}


@router.get("/article")
async def article(url: str = Query(..., max_length=600)) -> dict:
    try:
        return await reader.read(url)
    except reader.NotAllowed:
        raise HTTPException(400, "url not from an allowed outlet")
    except Exception as e:
        raise HTTPException(502, f"could not read article: {type(e).__name__}")


class SummaryIn(BaseModel):
    url: str
    lang: Literal["vi", "en"] = "vi"


@router.post("/summarize")
async def summary(body: SummaryIn) -> dict:
    try:
        art = await reader.read(body.url)
    except reader.NotAllowed:
        raise HTTPException(400, "url not from an allowed outlet")
    except Exception as e:
        raise HTTPException(502, f"could not read article: {type(e).__name__}")
    if not art["paragraphs"]:
        raise HTTPException(422, "article has no readable text")
    return await summarize(art, body.lang)
