"""Intel service: code parsing, embeddings, AI and data analysis.

v0.1.0: health check. v0.1.3: news (official outlets' RSS, reader, summaries). It runs on the internal Docker network and is
reachable from `services/api` only; the browser never talks to it directly.
"""
import platform

from fastapi import FastAPI

from app import __version__
from app.news.router import router as news_router

app = FastAPI(title="pdw-intel", version=__version__, docs_url=None, redoc_url=None, openapi_url=None)
app.include_router(news_router)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "UP", "version": __version__, "python": platform.python_version()}
