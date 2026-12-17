import asyncio

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.news import reader
from app.news.feeds import INDEX, Index, parse
from app.news.sources import BY_ID
from app.news.summarize import extractive, summarize
from app.news.text import matches

RSS = b"""<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/"><channel>
<item><title>Gi\xc3\xa1o d\xe1\xbb\xa5c \xc4\x91\xe1\xba\xa1i h\xe1\xbb\x8dc thay \xc4\x91\xe1\xbb\x95i</title><link>https://vnexpress.net/a-1.html</link>
<description><![CDATA[<a href="x"><img src="https://i.vnexpress.net/1.jpg"></a>Mo ta <b>ngan</b>]]></description>
<pubDate>Sat, 12 Dec 2026 08:00:00 +0700</pubDate></item>
<item><title>No link</title></item>
</channel></rss>"""

ATOM = b"""<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom">
<entry><title>AI chips</title><link rel="alternate" href="https://www.theguardian.com/x"/><updated>2026-12-11T10:00:00Z</updated><summary>Chips &amp; more</summary></entry>
</feed>"""


def test_parse_rss_extracts_fields_and_skips_incomplete_items():
    items = parse(RSS, BY_ID["vnexpress"], "education")
    assert len(items) == 1
    it = items[0]
    assert it.url == "https://vnexpress.net/a-1.html"
    assert it.image == "https://i.vnexpress.net/1.jpg"
    assert it.summary == "Mo ta ngan"
    assert it.published.startswith("2026-12-12T08:00:00")
    assert it.topics == ["education"] and it.region == "vn"


def test_parse_atom():
    items = parse(ATOM, BY_ID["guardian"], "tech")
    assert items[0].url == "https://www.theguardian.com/x" and items[0].summary == "Chips & more"


def test_accent_insensitive_search():
    assert matches("giao duc", "Giáo dục đại học")
    assert matches("ĐẠI HỌC", "giáo dục đại học")
    assert not matches("kinh te", "Giáo dục")


def test_index_merges_topics_and_filters():
    idx = Index()
    idx.add(parse(RSS, BY_ID["vnexpress"], "education"))
    idx.add(parse(RSS, BY_ID["vnexpress"], "latest"))
    total, rows = idx.query(topic="latest")
    assert total == 1 and set(rows[0]["topics"]) == {"education", "latest"}
    assert idx.query(q="giao duc")[0] == 1
    assert idx.query(region="world")[0] == 0


@pytest.mark.parametrize("url", ["http://vnexpress.net/a", "https://evil.example/a", "https://localhost/x", "https://intel:8000/health", "file:///etc/passwd"])
def test_reader_rejects_urls_outside_allowed_outlets(url):
    with pytest.raises(reader.NotAllowed):
        reader.check_url(url)


def test_reader_accepts_listed_outlets():
    reader.check_url("https://tuoitre.vn/bai-viet.htm")
    reader.check_url("https://feeds.bbci.co.uk/news/rss.xml")


def test_extractive_summary_keeps_order():
    paras = ["Hệ thống thanh toán mới được triển khai tại nhiều ngân hàng trong tháng này.",
             "Các ngân hàng cho biết hệ thống thanh toán giúp giảm thời gian xử lý giao dịch.",
             "Thời tiết hôm nay đẹp.",
             "Người dùng có thể thanh toán bằng mã QR tại hầu hết các cửa hàng trên toàn quốc."]
    out = extractive(paras, n=2)
    assert len(out) == 2 and paras.index(out[0]) < paras.index(out[1])


def test_summary_without_key_is_extractive(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    art = {"url": "https://vnexpress.net/s.html", "lang": "vi", "paragraphs": ["Câu thứ nhất đủ dài để được chọn vào bản tóm tắt của bài báo này.", "Câu thứ hai cũng đủ dài để được chọn vào bản tóm tắt của bài báo."]}
    out = asyncio.run(summarize(art, "en"))
    assert out["mode"] == "extractive" and out["reason"] == "no_api_key" and out["lang"] == "vi" and out["requested_lang"] == "en"


def test_news_endpoint_and_bad_inputs(monkeypatch):
    async def no_refresh(*a, **k):
        return None
    monkeypatch.setattr(INDEX, "refresh", no_refresh)
    INDEX.add(parse(RSS, BY_ID["vnexpress"], "education"))
    c = TestClient(app)
    r = c.get("/news", params={"q": "dai hoc"})
    assert r.status_code == 200 and r.json()["total"] >= 1
    assert c.get("/news", params={"topic": "nope"}).status_code == 400
    assert c.get("/news/article", params={"url": "https://169.254.169.254/latest"}).status_code == 400
    assert c.post("/news/summarize", json={"url": "https://evil.example", "lang": "vi"}).status_code == 400
    s = c.get("/news/sources").json()
    assert {x["id"] for x in s["sources"]} >= {"vnexpress", "tuoitre", "bbc"}
