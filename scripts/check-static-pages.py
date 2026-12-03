"""Verify what Pages can actually serve, with no SPA fallback or network requests."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit
from xml.etree import ElementTree
import json

ROOT = Path(__file__).resolve().parents[1] / "dist" / "public"
ORIGIN = "https://miel02.site"


class Page(HTMLParser):
    def __init__(self, file):
        super().__init__(convert_charrefs=True)
        self.links = []
        self.meta = {}
        self.ids = set()
        self.titles = []
        self.lang = ""
        self.in_title = False
        self.h1 = 0
        self.feed(file.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if "id" in a:
            self.ids.add(a["id"])
        if tag == "html":
            self.lang = a.get("lang")
        if tag == "h1":
            self.h1 += 1
        if tag == "title":
            self.in_title = True
        if tag == "meta":
            self.meta[a.get("property", a.get("name"))] = a.get("content")
        if tag == "link" and a.get("rel") in ("alternate", "canonical"):
            self.meta[a.get("hreflang", a["rel"])] = a.get("href")
        if tag in ("a", "link") and a.get("href"):
            self.links.append(a["href"])
        if tag in ("img", "script", "iframe", "video", "source") and a.get("src"):
            self.links.append(a["src"])

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False

    def handle_data(self, data):
        if self.in_title:
            self.titles.append(data)


def local_file(url):
    name = unquote(urlsplit(url).path).lstrip("/")
    dest = (ROOT / name).resolve()
    assert dest.is_relative_to(ROOT), "Link outside published site"
    return dest / "index.html" if dest.is_dir() else dest


def check():
    pages = {p: Page(p) for p in ROOT.rglob("*.html")}
    urls = [loc.text for loc in ElementTree.parse(ROOT / "sitemap.xml").getroot().iter("{http://www.sitemaps.org/schemas/sitemap/0.9}loc")]
    assert len(urls) == len(set(urls))
    index = json.loads((ROOT/"search-index.json").read_text(encoding="utf-8"))
    assert set(index) == {"ko", "en"}
    for lang, rows in index.items():
        assert len({(row["kind"],row["id"]) for row in rows}) == len(rows)
        for row in rows:
            assert row["title"] and row["summary"] and not row["href"].startswith("//")
            assert local_file(row["href"]).is_file()
            if row["kind"] in ("tool","project"):
                assert ORIGIN + row["href"] in urls
                assert pages[local_file(row["href"])].lang == lang
    for url in urls:
        assert urlsplit(url).netloc == "miel02.site"
        page = pages[local_file(url)]
        assert page.titles and page.h1 and page.meta.get("description"), url
        assert page.meta["canonical"] == page.meta["og:url"] == url, url
        assert page.meta["og:title"] and page.meta["og:description"] and local_file(page.meta["og:image"]).is_file()
        if "x-default" in page.meta:
            for lang in ("ko", "en"):
                peer = pages[local_file(page.meta[lang])]
                assert peer.lang == lang and peer.meta[page.lang] == url, "Incomplete language pairing"
    checked = 0
    anchors = 0
    for file,page in pages.items():
        relative = file.relative_to(ROOT).as_posix()
        base = ORIGIN + "/" + relative.removesuffix("index.html")
        for raw in page.links:
            link = urlsplit(urljoin(base,raw))
            assert link.scheme in ("https","http","mailto","tel","data","blob"), "Unexpected link scheme"
            if link.netloc != "miel02.site" or link.scheme not in ("http","https"):
                continue
            target = local_file(link.geturl())
            assert target.is_file(), relative + " -> " + link.path
            if link.fragment and target in pages:
                # Research Desk navigates its internal views with a hash router.
                app_home = target == ROOT / "ai-demo" / "index.html" and link.fragment == "home"
                if not app_home:
                    assert unquote(link.fragment) in pages[target].ids, relative + " -> #" + link.fragment
                    anchors += 1
            checked += 1
    print(f"{len(pages)} HTML files, {len(urls)} sitemap entries and {checked} internal link/resource references passed ({anchors} section anchors).")


if __name__ == "__main__":
    check()
