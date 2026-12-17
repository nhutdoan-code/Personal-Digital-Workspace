"""Vietnamese / English summaries.

With GEMINI_API_KEY set, Gemini writes the summary in the requested language (translating if needed).
Without it, an extractive summary (the most representative sentences of the article) is returned in
the article's own language, and `mode` says so.
"""
from __future__ import annotations

import json
import os
import re
from collections import Counter

import httpx

from .text import fold

_cache: dict[tuple[str, str], dict] = {}
_SENT = re.compile(r"(?<=[.!?…])\s+")
_STOP = set("va cua la co cho voi trong mot nhung cac duoc khong nay da nguoi the and the of to in a is for on that with as by are was it be at from".split())


def extractive(paragraphs: list[str], n: int = 4) -> list[str]:
    sents = [s.strip() for p in paragraphs for s in _SENT.split(p) if 40 <= len(s.strip()) <= 400]
    if not sents:
        return []
    words = Counter(w for s in sents for w in fold(s).split() if w not in _STOP and len(w) > 2)
    scored = sorted(range(len(sents)), key=lambda i: -sum(words[w] for w in set(fold(sents[i]).split())) / (1 + len(sents[i]) / 120) - (2 if i < 2 else 0))
    keep = sorted(scored[:n])
    return [sents[i] for i in keep]


async def gemini(prompt: str) -> tuple[dict, str]:
    key = os.environ.get("GEMINI_API_KEY", "")
    base = os.environ.get("GEMINI_API_BASE", "https://generativelanguage.googleapis.com/v1beta").rstrip("/")
    models = [os.environ.get("GEMINI_MODEL", "gemini-flash-latest")] + [m.strip() for m in os.environ.get("GEMINI_FALLBACK_MODELS", "gemini-flash-lite-latest,gemini-2.5-flash").split(",") if m.strip()]
    body = {"contents": [{"role": "user", "parts": [{"text": prompt}]}],
            "generationConfig": {"temperature": 0.2, "responseMimeType": "application/json"}}
    last: Exception | None = None
    async with httpx.AsyncClient(timeout=40) as client:
        for m in dict.fromkeys(models):
            try:
                r = await client.post(f"{base}/models/{m}:generateContent", json=body, headers={"x-goog-api-key": key})
                if r.status_code in (404, 429, 500, 503):
                    last = RuntimeError(f"{m}: HTTP {r.status_code}")
                    continue
                r.raise_for_status()
                text = r.json()["candidates"][0]["content"]["parts"][0]["text"]
                return json.loads(text), m
            except (httpx.HTTPError, KeyError, IndexError, json.JSONDecodeError) as e:
                last = e
    raise RuntimeError(str(last))


PROMPT = """You summarise news articles for a software engineering student.
Write in {language}. Use only facts from the article; do not add opinions or outside information.
Return JSON: {{"summary": "<3-4 sentence summary>", "key_points": ["<point>", "<point>", "<point>"]}}.

Title: {title}
Source: {source}

Article:
{text}"""


async def summarize(article: dict, lang: str) -> dict:
    key = (article["url"], lang)
    if key in _cache:
        return _cache[key]
    paras = article.get("paragraphs") or []
    if os.environ.get("GEMINI_API_KEY"):
        try:
            text = "\n".join(paras)[:14000]
            data, model = await gemini(PROMPT.format(language="Vietnamese" if lang == "vi" else "English", title=article.get("title", ""), source=article.get("source_name", ""), text=text))
            out = {"url": article["url"], "lang": lang, "mode": "ai", "model": model,
                   "summary": str(data.get("summary", "")).strip(), "key_points": [str(x) for x in data.get("key_points", [])][:5]}
            _cache[key] = out
            return out
        except RuntimeError as e:
            fallback_reason = f"ai_unavailable: {e}"[:200]
    else:
        fallback_reason = "no_api_key"
    sents = extractive(paras)
    out = {"url": article["url"], "lang": article.get("lang") or lang, "requested_lang": lang, "mode": "extractive", "reason": fallback_reason,
           "summary": " ".join(sents[:2]), "key_points": sents[2:]}
    _cache[key] = out
    return out
