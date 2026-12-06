"""Build the site's pages from minecraft_articles/*.md.

Run from anywhere:  python scripts/build_articles.py

- 01-home.md goes into index.html under the generator.
- Every other article becomes blog/<slug>.html from blog/_article-template.html.
- Pages whose article describes a tool get the live generator (scripts/tool.html).
- [IMAGE n: ... Alt text: ...] lines become figures using images/<page>-<n>.webp,
  animated in the browser by js/blockart.js. Make the image files with
  scripts/render_images.py.
- Text grids of # and · become animated 3D block figures.
- blog/index.html gets one card per article.
- Editorial notes stay out of the pages: the header block, the "Editor Block"
  section, the author/date byline (kept as an HTML comment) and [CONFIRM FEATURE] notes.
"""
import html
import re
from pathlib import Path

import markdown

import seo

try:
    from PIL import Image
except ImportError:  # image sizes are optional
    Image = None

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "minecraft_articles"
BLOG = ROOT / "blog"
TOOL = (ROOT / "scripts" / "tool.html").read_text(encoding="utf-8")

START, END = "<!-- ARTICLES:START -->", "<!-- ARTICLES:END -->"
TSTART, TEND = "<!-- TOOL:START -->", "<!-- TOOL:END -->"

# article file prefix -> image id prefix, and the tool preset (None = no tool)
PAGES = {
    "01": ("home", "circle"),
    "02": ("chart", None),
    "03": ("cg", "circle"),
    "04": ("pixel", None),
    "05": ("howto", None),
    "06": ("calc", "circle"),
    "07": ("oval", "oval"),
    "08": ("shape", "half"),
    "09": ("sizes", None),
    "10": ("arch", "arch"),
}


def parse(path):
    text = path.read_text(encoding="utf-8")
    meta = {"prefix": path.name[:2], "day": seo.modified(path)}
    for key, field in [("title", "Title tag"), ("description", "Meta description"),
                       ("slug", "URL slug"), ("keyword", "Main keyword")]:
        m = re.search(rf"^\*\*{field}:\*\*\s*(.+)$", text, re.M)
        meta[key] = m.group(1).strip() if m else ""
    body = text[text.index("\n# ") + 1:]
    body = re.split(r"^## Editor Block\s*$", body, flags=re.M)[0].rstrip()
    h1, body = body.split("\n", 1)
    meta["h1"] = h1[2:].strip()
    meta["body"] = body.strip()
    return meta


def comment(s):
    return "<!-- " + s.replace("--", "–") + " -->"


def figure_image(prefix, n, desc, alt, depth):
    src = f"{depth}images/{prefix}-{n}.webp"
    size, file = "", ROOT / "images" / f"{prefix}-{n}.webp"
    if Image and file.exists():
        with Image.open(file) as im:
            size = f' width="{im.width}" height="{im.height}"'
    return (f'\n<figure class="blockart" data-scene="{prefix}-{n}">'
            f'<div class="blockart-stage"><img src="{src}" alt="{html.escape(alt)}"{size} loading="lazy" decoding="async"></div>'
            f'<figcaption>{html.escape(alt)}</figcaption></figure>\n')


def figure_grid(rows, upright):
    data = html.escape("|".join(rows))
    text = html.escape("\n".join(rows))
    blocks = sum(r.count("#") for r in rows)
    kind = "upright, seen from the front" if upright else "seen from above"
    return (f'\n<figure class="blockart blockart-grid" data-grid="{data}" data-upright="{1 if upright else 0}">'
            f'<div class="blockart-stage"></div>'
            f'<figcaption>{len(rows[0])} × {len(rows)} grid, {blocks} blocks, {kind}. '
            f'<details><summary>Text version</summary><pre>{text}</pre></details></figcaption></figure>\n')


def clean(md, prefix, depth):
    out, heading = [], ""
    lines = md.split("\n")
    i = 0
    while i < len(lines):
        line, stripped = lines[i], lines[i].strip()
        if stripped.startswith("#"):
            heading = stripped.lower()
        # text grids of # and ·
        if stripped == "```":
            j = i + 1
            while j < len(lines) and lines[j].strip() != "```":
                j += 1
            rows = [r.strip() for r in lines[i + 1:j]]
            if rows and all(re.fullmatch(r"[#·]+", r) for r in rows):
                upright = prefix == "arch" or "half circle" in heading
                out.append(figure_grid(rows, upright))
                i = j + 1
                continue
        m = re.fullmatch(r"\[IMAGE (\d+): (.*?)\s*Alt text: (.*)\]", stripped)
        if m:
            out.append(figure_image(prefix, m.group(1), m.group(2), m.group(3).strip(), depth))
        elif "[DATE]" in stripped:
            out.append(comment(stripped.strip("*")))
        else:
            out.append(line)
        i += 1
    md = "\n".join(out)
    return re.sub(r"\s*\[CONFIRM FEATURE[^\]]*\]", "", md)


def fix_links(html_text, home):
    def repl(m):
        target = m.group(1)
        if target == "/":
            url = "index.html" if home else "../index.html"
        else:
            slug = target.strip("/")
            url = f"blog/{slug}.html" if home else f"{slug}.html"
        return f'href="{url}"'
    return re.sub(r'href="(/[a-z0-9\-]*/?)"', repl, html_text)


def render(md, prefix, home=False):
    out = markdown.markdown(clean(md, prefix, "" if home else "../"),
                            extensions=["tables", "fenced_code", "sane_lists", "md_in_html"])
    out = out.replace("<table>", '<div class="table-wrap"><table>').replace("</table>", "</table></div>")
    return fix_links(out, home)


def split_intro(body_html):
    """Split after the first paragraph that is real text (not a comment)."""
    for m in re.finditer(r"<p>(?!<!--).*?</p>", body_html, re.S):
        return body_html[:m.end()], body_html[m.end():]
    return "", body_html


def first_paragraph(md):
    for block in md.split("\n\n"):
        b = block.strip()
        if b and not b.startswith(("*", "[", "#", "|", "<", "`")):
            return b
    return ""


def short(text, n=150):
    text = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", text)
    return text if len(text) <= n else text[:n].rsplit(" ", 1)[0] + "…"


def scripts(depth, tool):
    names = ["shapes", "export", "generator", "blockart", "nav", "cursor"] if tool else ["shapes", "blockart", "nav", "cursor"]
    return "\n  ".join(f'<script src="{depth}js/{n}.js"></script>' for n in names)


# Header menu. Each label matches the main keyword of the page it points to,
# so no two pages compete for the same anchor text.
TOOLS = [
    ("index.html", "Minecraft Circle Generator", True),
    ("blog/minecraft-oval-generator.html", "Oval Generator", False),
    ("blog/minecraft-shape-generator.html", "Shape Generator", False),
    ("blog/minecraft-arch-generator.html", "Arch Generator", False),
    ("blog/minecraft-circle-calculator.html", "Circle Calculator", False),
    ("blog/minecraft-circle-chart.html", "Circle Chart", False),
    ("blog/printable-circle-chart.html", "Printable Chart", False),
]


def nav(depth, current):
    """depth: '' for the root, '../' for blog pages. current: path from the root."""
    def href(path):
        if depth:
            return "../index.html" if path == "index.html" else path.replace("blog/", "")
        return path
    items = []
    for path, label, _ in TOOLS:
        cur = ' aria-current="page"' if path == current else ""
        items.append(f'<li><a href="{href(path)}"{cur}>{label}</a></li>')
    in_tools = any(current == p for p, _, _ in TOOLS)
    guides = "blog/index.html"
    gcur = ' aria-current="page"' if current == guides else ""
    lines = "\n          ".join(items)
    flag = " data-current" if in_tools else ""
    return (f'<nav>\n'
            f'      <details class="nav-tools"{flag}>\n'
            f'        <summary>Tools</summary>\n'
            f'        <ul>\n          {lines}\n        </ul>\n'
            f'      </details>\n'
            f'      <a href="{href(guides)}"{gcur}>Guides</a>\n'
            f'    </nav>')


def set_nav(page, depth, current):
    return re.sub(r"<nav>.*?</nav>", lambda m: nav(depth, current), page, count=1, flags=re.S)


def tool_block(preset):
    return f"{TSTART}\n    {TOOL.replace('{{SHAPE}}', preset).strip()}\n    {TEND}"


BYLINE = re.compile(r"<!-- Last updated:.*?-->")
FEATURES = ["Exact block grid", "Thin, thick, filled and custom wall styles", "WorldEdit radius input",
            "Row list with column numbers", "Stacks of 64 and shulker box counts", "World coordinates of the edges",
            "/fill commands and .mcfunction", ".litematic, .schem, .nbt and .mcstructure export", "PNG and print"]
TOOL_NAMES = {"circle": "Minecraft Circle Generator", "oval": "Minecraft Oval Generator",
              "half": "Minecraft Shape Generator", "arch": "Minecraft Arch Generator"}


def first_image(page_html):
    m = re.search(r'<img src="(?:\.\./)?(images/[^"]+)"', page_html)
    return m.group(1) if m else None


def schemas_for(path, a, body_html, preset, trail):
    out = []
    if preset:
        name = "Minecraft Circle Calculator" if "calculator" in path else TOOL_NAMES.get(preset, a["h1"])
        if path == "blog/circle-generator.html":
            name = "Grid Circle Generator"
        out.append(seo.web_app(path, name, a["description"], FEATURES))
    out.append(seo.article(path, a["h1"], a["description"], a["day"], first_image(body_html)))
    pairs = seo.faq_pairs(body_html)
    if pairs:
        out.append(seo.faq_page(pairs))
    out.append(seo.breadcrumbs(trail))
    return out


def main():
    template = (BLOG / "_article-template.html").read_text(encoding="utf-8")
    articles = [parse(p) for p in sorted(SRC.glob("*.md"))]
    site_pages = []
    home, posts = articles[0], articles[1:]

    # ---- article pages
    for a in posts:
        slug = a["slug"].strip("/")
        prefix, preset = PAGES[a["prefix"]]
        body = BYLINE.sub(lambda m: seo.byline_html(a["day"]), render(a["body"], prefix))
        path = f"blog/{slug}.html"
        site_pages.append({"path": path, "title": a["title"], "desc": a["description"], "day": a["day"],
                           "section": "Tools" if preset else "Guides"})
        page = template
        page = page.replace("<title>ARTICLE TITLE – Minecraft Circle Generator</title>",
                            f"<title>{html.escape(a['title'])}</title>")
        page = page.replace('content="ARTICLE SUMMARY"', f'content="{html.escape(a["description"])}"')
        page = page.replace("<h1>ARTICLE TITLE</h1>", f"<h1>{html.escape(a['h1'])}</h1>")
        if preset:
            intro, rest = split_intro(body)
            page = page.replace("<!-- ARTICLE BODY -->", intro + "\n    </article>\n    "
                                + tool_block(preset) + '\n    <article class="prose">\n' + rest)
        else:
            page = page.replace("<!-- ARTICLE BODY -->", body)
        page = page.replace('<script src="../js/cursor.js"></script>', scripts("../", bool(preset)))
        page = set_nav(page, "../", path)
        trail = [("Home", "index.html"), ("Guides", "blog/index.html"), (a["h1"], path)]
        page = seo.apply_head(page, seo.head_block(path, a["title"], a["description"],
                                                   schemas_for(path, a, body, preset, trail), first_image(body)))
        (BLOG / f"{slug}.html").write_text(page, encoding="utf-8")
        print("wrote", f"blog/{slug}.html", "(with tool)" if preset else "")

    # ---- blog index cards
    cards = "\n".join(
        f'      <a class="post-card" href="{p["slug"].strip("/")}.html">\n'
        f'        <h2>{html.escape(p["h1"])}</h2>\n'
        f'        <p>{html.escape(short(first_paragraph(p["body"])))}</p>\n'
        f'      </a>' for p in posts)
    cards += ('\n      <a class="post-card" href="printable-circle-chart.html">\n'
              '        <h2>Printable Minecraft Circle Chart</h2>\n'
              '        <p>Print every circle you need on paper or save it as a PDF. Pick the sizes and the style.</p>\n'
              '      </a>')
    idx_path = BLOG / "index.html"
    idx = idx_path.read_text(encoding="utf-8")
    idx = re.sub(r'<div class="post-list">.*?</div>\s*(<p class="empty">.*?</p>)?',
                 lambda m: f'<div class="post-list">\n{cards}\n    </div>', idx, flags=re.S)
    idx = re.sub(r'(<script src="\.\./js/[a-z]+\.js"></script>\s*)+', lambda m: scripts("../", False) + "\n", idx)
    idx = set_nav(idx, "../", "blog/index.html")
    idx_desc = re.search(r'name="description" content="([^"]*)"', idx).group(1)
    newest = max(a["day"] for a in articles)
    idx = seo.apply_head(idx, seo.head_block("blog/index.html", "Minecraft Circle Building Guides", html.unescape(idx_desc), [
        {"@type": "CollectionPage", "name": "Minecraft Circle Building Guides", "description": html.unescape(idx_desc),
         "hasPart": [{"@type": "Article", "headline": p["h1"], **({"url": seo.url(f'blog/{p["slug"].strip("/")}.html')} if seo.SITE_URL else {})} for p in posts]},
        seo.breadcrumbs([("Home", "index.html"), ("Guides", "blog/index.html")])], og_type="website"))
    idx_path.write_text(idx, encoding="utf-8")

    pr_path = BLOG / "printable-circle-chart.html"
    pr = set_nav(pr_path.read_text(encoding="utf-8"), "../", "blog/printable-circle-chart.html")
    if "js/nav.js" not in pr:
        pr = pr.replace('<script src="../js/cursor.js"></script>', '<script src="../js/nav.js"></script>\n  <script src="../js/cursor.js"></script>')
    pr_title = "Printable Minecraft Circle Chart (PDF Ready)"
    pr_desc = html.unescape(re.search(r'name="description" content="([^"]*)"', pr).group(1))
    pr = seo.apply_head(pr, seo.head_block("blog/printable-circle-chart.html", pr_title, pr_desc, [
        seo.web_app("blog/printable-circle-chart.html", "Printable Minecraft Circle Chart", pr_desc,
                    ["Pick any range of sizes from 3 to 128", "Thin, thick or filled", "Center lines on every circle", "Print or save as PDF"]),
        seo.breadcrumbs([("Home", "index.html"), ("Guides", "blog/index.html"), ("Printable circle chart", "blog/printable-circle-chart.html")])],
        "images/chart-1.webp"))
    pr_path.write_text(pr, encoding="utf-8")
    site_pages.append({"path": "blog/printable-circle-chart.html", "title": pr_title, "desc": pr_desc, "day": newest, "section": "Tools"})
    site_pages.append({"path": "blog/index.html", "title": "Minecraft Circle Building Guides", "desc": html.unescape(idx_desc), "day": newest, "section": "Guides"})
    print("updated blog/index.html")

    # ---- home page
    home_path = ROOT / "index.html"
    page = home_path.read_text(encoding="utf-8")
    page = re.sub(r"<title>.*?</title>", lambda m: f"<title>{html.escape(home['title'])}</title>", page)
    page = re.sub(r'(<meta name="description" content=")[^"]*', lambda m: m.group(1) + html.escape(home["description"]), page)
    page = re.sub(r'(<section class="hero">\s*<h1>).*?(</h1>)', lambda m: m.group(1) + html.escape(home["h1"]) + m.group(2), page, flags=re.S)
    tool = tool_block("circle")
    if TSTART in page:
        page = re.sub(re.escape(TSTART) + ".*?" + re.escape(TEND), lambda m: tool, page, flags=re.S)
    else:
        page = re.sub(r'<section class="tool">.*?</section>', lambda m: tool, page, flags=re.S)
    home_body = BYLINE.sub(lambda m: seo.byline_html(home["day"]), render(home["body"], "home", home=True))
    block = f'{START}\n    <article class="prose">\n{home_body}\n    </article>\n    {END}'
    page = re.sub(re.escape(START) + ".*?" + re.escape(END), lambda m: block, page, flags=re.S)
    page = re.sub(r'(<script src="js/[a-z]+\.js"></script>\s*)+', lambda m: scripts("", True) + "\n", page)
    page = set_nav(page, "", "index.html")
    home_schemas = [seo.website(), seo.web_app("index.html", "Minecraft Circle Generator", home["description"], FEATURES)]
    pairs = seo.faq_pairs(home_body)
    if pairs:
        home_schemas.append(seo.faq_page(pairs))
    page = seo.apply_head(page, seo.head_block("index.html", home["title"], home["description"], home_schemas,
                                               first_image(home_body), og_type="website"))
    home_path.write_text(page, encoding="utf-8")
    site_pages.insert(0, {"path": "index.html", "title": home["title"], "desc": home["description"], "day": home["day"], "section": "Tools"})
    full = seo.write_site_files(site_pages)
    print("wrote robots.txt, llms.txt, favicon.svg" + (", sitemap.xml" if full else ""))
    if not full:
        print("NOTE: SITE_URL in scripts/seo.py is empty, so canonical tags, og:image and sitemap.xml were skipped.")
    print("updated index.html")


if __name__ == "__main__":
    main()
