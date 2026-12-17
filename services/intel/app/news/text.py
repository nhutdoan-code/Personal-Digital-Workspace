import html
import re
import unicodedata

_TAG = re.compile(r"<[^>]+>")
_WS = re.compile(r"\s+")


def strip_html(s: str | None) -> str:
    if not s:
        return ""
    return _WS.sub(" ", html.unescape(_TAG.sub(" ", s))).strip()


def fold(s: str) -> str:
    """Lower-case, accent-free form so 'giao duc' matches 'Giáo dục'."""
    s = s.lower().replace("đ", "d")
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn")


def matches(query: str, *fields: str) -> bool:
    terms = [t for t in fold(query).split() if t]
    hay = fold(" ".join(fields))
    return all(t in hay for t in terms)
