"""SEO and GEO pieces for the build: head tags, JSON-LD, byline,
robots.txt, sitemap.xml, llms.txt and the favicon.

Fill in the settings below, then run  python scripts/build_articles.py
"""
import html
import json
import re
from datetime import date, datetime
from pathlib import Path

# ------------------------------------------------------------------ settings
# Your live address without a trailing slash, e.g. "https://www.example.com".
# While this is empty the build leaves out canonical tags, og:url, og:image
# and sitemap.xml, because a wrong domain there does more harm than none.
SITE_URL = ""
SITE_NAME = "Minecraft Circle Generator"
# Optional author shown in the byline and in Article schema.
AUTHOR_NAME = ""
AUTHOR_URL = ""  # e.g. an about page or profile
# ----------------------------------------------------------------------------

ROOT = Path(__file__).resolve().parent.parent
SEO_START, SEO_END = "<!-- SEO:START -->", "<!-- SEO:END -->"

FAVICON = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16">
<rect width="16" height="16" fill="#8b5a2b"/><rect width="16" height="6" fill="#6fbf3f"/>
<rect x="2" y="6" width="2" height="2" fill="#6fbf3f"/><rect x="9" y="6" width="2" height="3" fill="#6fbf3f"/>
<rect x="4" y="10" width="2" height="2" fill="#6e4520"/><rect x="11" y="12" width="2" height="2" fill="#6e4520"/>
</svg>
"""


def url(path):
    """Absolute URL for a path from the site root, or None without SITE_URL."""
    if not SITE_URL:
        return None
    return SITE_URL.rstrip("/") + "/" + ("" if path == "index.html" else path)


def modified(md_path):
    return date.fromtimestamp(Path(md_path).stat().st_mtime)


def byline_html(day):
    when = f'<time datetime="{day.isoformat()}">{day.strftime("%B")} {day.day}, {day.year}</time>'
    who = ""
    if AUTHOR_NAME:
        name = html.escape(AUTHOR_NAME)
        who = f' · Written by <a href="{html.escape(AUTHOR_URL)}">{name}</a>' if AUTHOR_URL else f" · Written by {name}"
    return f'<p class="byline">Last updated {when}{who}. Every block count on this page is computed, not estimated.</p>'


def strip(s):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", s))).strip()


def faq_pairs(body_html):
    m = re.search(r"<h2[^>]*>Frequently Asked Questions</h2>(.*?)(?=<h2|$)", body_html, re.S)
    if not m:
        return []
    return [(strip(q), strip(a)) for q, a in re.findall(r"<h3[^>]*>(.*?)</h3>\s*((?:<p>.*?</p>\s*)+)", m.group(1), re.S)]


# ------------------------------------------------------------------ JSON-LD
def _author():
    if not AUTHOR_NAME:
        return None
    a = {"@type": "Person", "name": AUTHOR_NAME}
    if AUTHOR_URL:
        a["url"] = AUTHOR_URL
    return a


def website():
    s = {"@type": "WebSite", "name": SITE_NAME, "inLanguage": "en"}
    if SITE_URL:
        s["url"] = url("index.html")
    return s


def web_app(path, name, desc, features):
    s = {"@type": "WebApplication", "name": name, "description": desc,
         "applicationCategory": "DesignApplication", "operatingSystem": "Any (runs in the browser)",
         "isAccessibleForFree": True, "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"},
         "featureList": features}
    if url(path):
        s["url"] = url(path)
    return s


def article(path, headline, desc, day, image=None):
    s = {"@type": "Article", "headline": headline, "description": desc,
         "dateModified": day.isoformat(), "inLanguage": "en",
         "isPartOf": {"@type": "WebSite", "name": SITE_NAME}}
    if _author():
        s["author"] = _author()
    if url(path):
        s["mainEntityOfPage"] = url(path)
        if image:
            s["image"] = url(image)
    return s


def faq_page(pairs):
    return {"@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in pairs]}


def breadcrumbs(trail):
    """trail: [(name, path), ...] from the home page down."""
    items = []
    for i, (name, path) in enumerate(trail, 1):
        it = {"@type": "ListItem", "position": i, "name": name}
        if url(path):
            it["item"] = url(path)
        items.append(it)
    return {"@type": "BreadcrumbList", "itemListElement": items}


# ------------------------------------------------------------------ <head>
def head_block(path, title, desc, schemas, image=None, og_type="article"):
    depth = "../" if path.startswith("blog/") else ""
    tags = [f'<link rel="icon" href="{depth}favicon.svg" type="image/svg+xml">',
            '<meta name="robots" content="index, follow, max-image-preview:large">',
            f'<meta property="og:site_name" content="{html.escape(SITE_NAME)}">',
            f'<meta property="og:type" content="{og_type}">',
            f'<meta property="og:title" content="{html.escape(title)}">',
            f'<meta property="og:description" content="{html.escape(desc)}">',
            '<meta name="twitter:card" content="summary_large_image">',
            f'<meta name="twitter:title" content="{html.escape(title)}">',
            f'<meta name="twitter:description" content="{html.escape(desc)}">']
    if url(path):
        tags.insert(0, f'<link rel="canonical" href="{url(path)}">')
        tags.append(f'<meta property="og:url" content="{url(path)}">')
        if image:
            tags.append(f'<meta property="og:image" content="{url(image)}">')
            tags.append(f'<meta name="twitter:image" content="{url(image)}">')
    graph = json.dumps({"@context": "https://schema.org", "@graph": schemas}, ensure_ascii=False, indent=1)
    tags.append(f'<script type="application/ld+json">\n{graph}\n  </script>')
    return SEO_START + "\n  " + "\n  ".join(tags) + "\n  " + SEO_END


def apply_head(page, block):
    if SEO_START in page:
        return re.sub(re.escape(SEO_START) + ".*?" + re.escape(SEO_END), lambda m: block, page, flags=re.S)
    return page.replace("</head>", "  " + block + "\n</head>", 1)


# ------------------------------------------------------------------ site files
def write_site_files(pages):
    """pages: [{path, title, desc, day, section}] in menu order."""
    (ROOT / "favicon.svg").write_text(FAVICON, encoding="utf-8")

    robots = ["# AI and search crawlers are welcome.", "User-agent: *", "Allow: /",
              "Disallow: /scripts/", "Disallow: /minecraft_articles/", ""]
    if SITE_URL:
        robots.append(f"Sitemap: {url('sitemap.xml')}")
    (ROOT / "robots.txt").write_text("\n".join(robots) + "\n", encoding="utf-8")

    sitemap = ROOT / "sitemap.xml"
    if SITE_URL:
        rows = "\n".join(f"  <url><loc>{url(p['path'])}</loc><lastmod>{p['day'].isoformat()}</lastmod></url>" for p in pages)
        sitemap.write_text('<?xml version="1.0" encoding="UTF-8"?>\n'
                           '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + rows + "\n</urlset>\n", encoding="utf-8")
    elif sitemap.exists():
        sitemap.unlink()

    link = lambda p: url(p) or "/" + ("" if p == "index.html" else p)
    lines = [f"# {SITE_NAME}", "",
             "> Free browser tools and guides for building circles, ovals, arches, hexagons, spheres and domes "
             "in Minecraft block by block. Every block count is computed with one rule: a block is placed when its "
             "center lies inside the true shape. Thin rings keep blocks with an empty side neighbor, thick rings also "
             "keep blocks with an empty corner neighbor. Unofficial; not affiliated with Mojang or Microsoft.", "",
             "Key facts: a 21 block circle takes 56 blocks as a thin ring, 80 as a thick ring and 349 filled. "
             "WorldEdit radius r gives a diameter of 2r + 1. A shulker box holds 1,728 blocks.", ""]
    for section in ("Tools", "Guides"):
        lines += [f"## {section}", ""]
        lines += [f"- [{p['title']}]({link(p['path'])}): {p['desc']}" for p in pages if p["section"] == section]
        lines.append("")
    (ROOT / "llms.txt").write_text("\n".join(lines), encoding="utf-8")
    return bool(SITE_URL)
