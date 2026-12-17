"""Official news outlets and their public RSS feeds.

Only these outlets are shown, and only their hosts may be fetched by the reader (SSRF guard).
Feed URLs come from each outlet's own RSS page. A feed that stops working shows up in
`/news` as an error for that source; the others keep working.
"""
from dataclasses import dataclass, field

TOPICS = ["latest", "politics", "world", "business", "tech", "science", "education"]


@dataclass(frozen=True)
class Source:
    id: str
    name: str
    region: str  # "vn" | "world"
    lang: str  # "vi" | "en"
    homepage: str
    hosts: tuple[str, ...]
    feeds: dict[str, str] = field(default_factory=dict)


SOURCES: list[Source] = [
    Source("vnexpress", "VnExpress", "vn", "vi", "https://vnexpress.net", ("vnexpress.net", "i.vnexpress.net"), {
        "latest": "https://vnexpress.net/rss/tin-moi-nhat.rss",
        "politics": "https://vnexpress.net/rss/thoi-su.rss",
        "world": "https://vnexpress.net/rss/the-gioi.rss",
        "business": "https://vnexpress.net/rss/kinh-doanh.rss",
        "tech": "https://vnexpress.net/rss/khoa-hoc-cong-nghe.rss",
        "education": "https://vnexpress.net/rss/giao-duc.rss",
    }),
    Source("tuoitre", "Tuổi Trẻ", "vn", "vi", "https://tuoitre.vn", ("tuoitre.vn",), {
        "latest": "https://tuoitre.vn/home.rss",
        "politics": "https://tuoitre.vn/thoi-su.rss",
        "world": "https://tuoitre.vn/the-gioi.rss",
        "business": "https://tuoitre.vn/kinh-doanh.rss",
        "tech": "https://tuoitre.vn/nhip-song-so.rss",
        "science": "https://tuoitre.vn/khoa-hoc.rss",
        "education": "https://tuoitre.vn/giao-duc.rss",
    }),
    Source("thanhnien", "Thanh Niên", "vn", "vi", "https://thanhnien.vn", ("thanhnien.vn",), {
        "latest": "https://thanhnien.vn/rss/home.rss",
        "politics": "https://thanhnien.vn/rss/thoi-su.rss",
        "world": "https://thanhnien.vn/rss/the-gioi.rss",
        "business": "https://thanhnien.vn/rss/kinh-te.rss",
        "tech": "https://thanhnien.vn/rss/cong-nghe.rss",
        "education": "https://thanhnien.vn/rss/giao-duc.rss",
    }),
    Source("dantri", "Dân trí", "vn", "vi", "https://dantri.com.vn", ("dantri.com.vn",), {
        "latest": "https://dantri.com.vn/rss/home.rss",
        "politics": "https://dantri.com.vn/rss/thoi-su.rss",
        "world": "https://dantri.com.vn/rss/the-gioi.rss",
        "business": "https://dantri.com.vn/rss/kinh-doanh.rss",
        "tech": "https://dantri.com.vn/rss/cong-nghe.rss",
        "education": "https://dantri.com.vn/rss/giao-duc.rss",
    }),
    Source("vietnamplus", "VietnamPlus (TTXVN)", "vn", "vi", "https://www.vietnamplus.vn", ("www.vietnamplus.vn", "vietnamplus.vn"), {
        "latest": "https://www.vietnamplus.vn/rss/home.rss",
        "politics": "https://www.vietnamplus.vn/rss/chinhtri-291.rss",
        "world": "https://www.vietnamplus.vn/rss/thegioi-209.rss",
        "business": "https://www.vietnamplus.vn/rss/kinhte-311.rss",
        "tech": "https://www.vietnamplus.vn/rss/congnghe-212.rss",
        "science": "https://www.vietnamplus.vn/rss/khoahoc-213.rss",
    }),
    Source("vnexpress-intl", "VnExpress International", "vn", "en", "https://e.vnexpress.net", ("e.vnexpress.net",), {
        "latest": "https://e.vnexpress.net/rss/news.rss",
        "business": "https://e.vnexpress.net/rss/business.rss",
    }),
    Source("bbc", "BBC News", "world", "en", "https://www.bbc.com/news", ("www.bbc.com", "www.bbc.co.uk", "feeds.bbci.co.uk"), {
        "latest": "https://feeds.bbci.co.uk/news/rss.xml",
        "world": "https://feeds.bbci.co.uk/news/world/rss.xml",
        "business": "https://feeds.bbci.co.uk/news/business/rss.xml",
        "tech": "https://feeds.bbci.co.uk/news/technology/rss.xml",
        "science": "https://feeds.bbci.co.uk/news/science_and_environment/rss.xml",
        "education": "https://feeds.bbci.co.uk/news/education/rss.xml",
    }),
    Source("guardian", "The Guardian", "world", "en", "https://www.theguardian.com", ("www.theguardian.com",), {
        "world": "https://www.theguardian.com/world/rss",
        "business": "https://www.theguardian.com/business/rss",
        "tech": "https://www.theguardian.com/technology/rss",
        "science": "https://www.theguardian.com/science/rss",
        "education": "https://www.theguardian.com/education/rss",
    }),
    Source("npr", "NPR", "world", "en", "https://www.npr.org", ("www.npr.org", "feeds.npr.org"), {
        "latest": "https://feeds.npr.org/1001/rss.xml",
        "world": "https://feeds.npr.org/1004/rss.xml",
        "business": "https://feeds.npr.org/1006/rss.xml",
        "tech": "https://feeds.npr.org/1019/rss.xml",
        "science": "https://feeds.npr.org/1007/rss.xml",
    }),
    Source("aljazeera", "Al Jazeera", "world", "en", "https://www.aljazeera.com", ("www.aljazeera.com",), {
        "latest": "https://www.aljazeera.com/xml/rss/all.xml",
    }),
]

BY_ID = {s.id: s for s in SOURCES}


def source_for_host(host: str) -> Source | None:
    host = host.lower()
    for s in SOURCES:
        if host in s.hosts:
            return s
    return None
