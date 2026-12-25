#!/usr/bin/env python3
"""Build peterphua.ca into docs/ (served by GitHub Pages from main:/docs).

  python3 build.py                      # production: blog = https://www.agentic-healthcare.ca
  python3 build.py --blog https://agentichealthcare.substack.com   # preview before the domain switch
  python3 build.py --cname              # also write docs/CNAME (only at the DNS switch)

The homepage is a real page about Peter. Every old Ghost address on
peterphua.ca becomes an instant-forward page to the same post on the blog,
so old links and search results carry over. The homepage never redirects.
"""
import argparse, datetime, hashlib, html, json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent
DOCS = ROOT / "docs"
SITE = "https://www.peterphua.ca"

ap = argparse.ArgumentParser()
ap.add_argument("--blog", default="https://www.agentic-healthcare.ca")
ap.add_argument("--cname", action="store_true")
args = ap.parse_args()
BLOG = args.blog.rstrip("/")
BLOG_HOST = BLOG.split("://", 1)[1].removeprefix("www.") if hasattr(str, "removeprefix") else BLOG.split("://", 1)[1].replace("www.", "", 1)
posts = json.loads((ROOT / "data/posts.json").read_text())


def fmt(d):
    dt = datetime.date.fromisoformat(d)
    return dt.strftime("%b ") + str(dt.day) + dt.strftime(", %Y")


REG = '<span class="reg {}" aria-hidden="true"><svg viewBox="0 0 22 22"><circle cx="11" cy="11" r="6"/><path d="M11 0v22M0 11h22"/></svg></span>'

# Featured: the newest post as a large print (cover + title + subtitle). The 640px cover is the
# fallback; a <slug>-1000.webp next to it, when present, serves retina desktops and phones.
f = posts[0]
fslug = f["substack"]
fcover = f"assets/covers/{fslug}.webp"
fsrcset = f"{fcover} 640w" + (f", assets/covers/{fslug}-1000.webp 1000w" if (DOCS / f"assets/covers/{fslug}-1000.webp").exists() else "")
fsub = f'\n          <p class="feat-s">{html.escape(f["subtitle"])}</p>' if f["subtitle"] else ""
featured = f'''      <article class="feat reveal" aria-labelledby="feat-t">
        <div class="feat-art">
          <div class="print" data-print>
            <img data-src="{fcover}" data-srcset="{fsrcset}" sizes="(min-width: 1088px) 584px, (min-width: 900px) 56vw, calc(100vw - 46px)" width="1000" height="565" alt="" decoding="async">
            <noscript><img src="{fcover}" width="640" height="362" alt="" loading="lazy"></noscript>
          </div>
          {"".join(REG.format(c) for c in ("tl", "tr", "bl", "br"))}
        </div>
        <div class="feat-tx">
          <p class="feat-k">Latest {f["kind"].lower()} <time datetime="{f["date"]}">{fmt(f["date"])}</time></p>
          <h3 class="feat-t" id="feat-t"><a href="{BLOG}/p/{fslug}">{html.escape(f["title"])}</a></h3>{fsub}
          <span class="feat-go" aria-hidden="true">Read <span class="arr">↗</span></span>
        </div>
      </article>'''

rows = []
for i, p in enumerate(posts[1:], 1):
    n = len(posts) - i
    sub = f"<small>{html.escape(p['subtitle'])}</small>" if p["subtitle"] else ""
    kind = '<span class="k">Interview</span>' if p["kind"] == "Interview" else ""
    rows.append(
        f'          <li style="--i:{i}"><a href="{BLOG}/p/{p["substack"]}" data-cover="assets/covers/{p["substack"]}.webp">'
        f'<span class="n">{n:02d}</span>'
        f'<span class="t">{html.escape(p["title"])}{sub}</span>'
        f'<span class="m">{kind}<time datetime="{p["date"]}">{fmt(p["date"])}</time></span>'
        f'<span class="arr" aria-hidden="true">→</span></a></li>'
    )

# The press sheet above Writing: every cover on one tilted sheet (decorative; the rows below are the real links).
# Portraits take the middle cells; the last cell is the printer's colour bar.
faces, plain = [p for p in posts if p["kind"] == "Interview"], [p for p in posts if p["kind"] != "Interview"]
spots, cells = [5, 6, 9, 10, 2, 4, 13, 7, 1, 11, 8, 14, 3, 12, 0], {}
for s, p in zip(spots, faces + plain):
    cells[s] = (f'<a href="{BLOG}/p/{p["substack"]}" tabindex="-1"><img src="assets/covers/{p["substack"]}.webp" width="640" height="360" alt="" loading="lazy" decoding="async"></a>')
sheet = "    " + "\n    ".join([cells[k] for k in sorted(cells)][:15] + ['<span class="bar"><i></i><i></i><i></i><i></i><i></i><i></i></span>'])

# "On X" mini feed: pinned post first, then the newest, from data/x.json
xd = json.loads((ROOT / "data/x.json").read_text())
xposts = sorted(xd["posts"], key=lambda p: (p["id"] != xd.get("pinned"), -int(p["id"])))[: xd.get("show", 3)]
xrows = []
for i, p in enumerate(xposts):
    pin = '<span class="pin">Pinned</span>' if p["id"] == xd.get("pinned") else ""
    label = p["link"].split("://", 1)[1].removeprefix("www.") if p.get("link") else ""
    ln = f'<span class="ln">{html.escape(label)}</span>' if label else ""
    xrows.append(
        f'          <li style="--i:{i}"><a href="https://x.com/{xd["handle"]}/status/{p["id"]}">'
        f'<span class="av" aria-hidden="true"></span>'
        f'<span class="bd"><span class="who"><b>Peter Phua</b><span>@{xd["handle"]}</span>'
        f'<time datetime="{p["date"]}">{fmt(p["date"])}</time>{pin}</span>'
        f'<span class="tx">{"".join(f"<span>{html.escape(t)}</span>" for t in p["text"].split(chr(10) * 2))}</span>{ln}</span>'
        f'<span class="arr" aria-hidden="true">↗</span></a></li>'
    )

# Research: peer-reviewed papers, linked by DOI, plus ScholarlyArticle structured data
rd = json.loads((ROOT / "data/research.json").read_text())
prows, pld = [], []
for i, p in enumerate(sorted(rd["papers"], key=lambda p: -p["year"])):
    first = p["authors"][0].endswith("Phua")
    tag = '<span class="k">First author</span>' if first else ""
    prows.append(
        f'          <li style="--i:{i}"><a href="https://doi.org/{p["doi"]}">'
        f'<span class="t">{html.escape(p["title"])}<small>{html.escape(p["journal"])}</small></span>'
        f'<span class="m">{tag}<time datetime="{p["year"]}">{p["year"]}</time></span>'
        f'<span class="arr" aria-hidden="true">↗</span></a></li>'
    )
    pld.append({
        "@type": "ScholarlyArticle", "headline": p["title"], "datePublished": str(p["year"]),
        "url": f'https://doi.org/{p["doi"]}', "sameAs": f'https://doi.org/{p["doi"]}',
        "identifier": {"@type": "PropertyValue", "propertyID": "DOI", "value": p["doi"]},
        "isPartOf": {"@type": "Periodical", "name": p["journal"]},
        "author": [{"@id": f"{SITE}/#person"} if a.endswith("Phua") else {"@type": "Person", "name": a} for a in p["authors"]],
    })
research_ld = json.dumps({"@context": "https://schema.org", "@graph": pld}, ensure_ascii=False, indent=1)

FONTS_CSS = (ROOT / "src/fonts.css").read_text()  # self-hosted latin subsets in docs/assets/fonts

page = (ROOT / "src/index.html").read_text()
SCENES = ["hero.js", "film.js", "scenes.js"]  # the print scenes, copied to docs/assets and addressed by content hash
VERSION = hashlib.sha1(b"".join((ROOT / "src" / n).read_bytes() for n in SCENES)).hexdigest()[:8]
for n in SCENES:
    (DOCS / "assets" / n).write_bytes((ROOT / "src" / n).read_bytes())
for k, v in {"{{FONTS_CSS}}": FONTS_CSS, "{{V}}": VERSION, "{{FEATURED}}": featured, "{{WRITING}}": "\n".join(rows), "{{SHEET}}": sheet, "{{XFEED}}": "\n".join(xrows), "{{X_HANDLE}}": xd["handle"],
             "{{RESEARCH}}": "\n".join(prows), "{{RESEARCH_LD}}": research_ld,
             "{{SCHOLAR}}": rd["scholar"], "{{ORCID}}": rd["orcid"],
             "{{BLOG_HOST}}": BLOG_HOST, "{{BLOG}}": BLOG,
             "{{SITE}}": SITE, "{{YEAR}}": str(datetime.date.today().year)}.items():
    page = page.replace(k, v)
assert "{{" not in page, "unfilled placeholder"
(DOCS / "index.html").write_text(page)

FORWARD = """<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<title>{title}</title>
<link rel="canonical" href="{url}">
<meta http-equiv="refresh" content="0; url={url}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<script>location.replace({js});</script>
<style>body{{margin:0;min-height:100vh;display:grid;place-items:center;background:#FAF7F3;color:#3B302A;font:16px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}}a{{color:#A83200}}</style>
</head><body><p>Moved to <a href="{url}">{label}</a></p></body></html>
"""

forwards = {p["ghost"]: (f'{BLOG}/p/{p["substack"]}', p["title"]) for p in posts if p.get("ghost")}  # posts born on Substack have no old Ghost URL
forwards.update({
    "about": (f"{BLOG}/about", "About · Agentic Healthcare"),
    "author/peter": (f"{SITE}/", "Peter Phua"),
    "tag/news": (f"{BLOG}/archive", "Agentic Healthcare archive"),
    "rss": (f"{BLOG}/feed", "Agentic Healthcare feed"),
})
for path, (url, title) in forwards.items():
    d = DOCS / path
    d.mkdir(parents=True, exist_ok=True)
    (d / "index.html").write_text(FORWARD.format(title=html.escape(title), url=html.escape(url),
                                                 js=json.dumps(url), label=html.escape(url.split("://", 1)[1])))

(DOCS / "404.html").write_text((ROOT / "src/404.html").read_text().replace("{{FONTS_CSS}}", FONTS_CSS).replace("{{BLOG}}", BLOG).replace("{{SITE}}", SITE))
(DOCS / "robots.txt").write_text(f"User-agent: *\nAllow: /\n\nSitemap: {SITE}/sitemap.xml\n")
today = datetime.date.today().isoformat()
(DOCS / "sitemap.xml").write_text(
    '<?xml version="1.0" encoding="UTF-8"?>\n'
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    f"  <url><loc>{SITE}/</loc><lastmod>{today}</lastmod></url>\n"
    "</urlset>\n")
(DOCS / ".nojekyll").write_text("")
cname = DOCS / "CNAME"
if args.cname:
    cname.write_text("www.peterphua.ca\n")
elif cname.exists():
    cname.unlink()
print(f"built: blog={BLOG} forwards={len(forwards)} cname={'yes' if args.cname else 'no'}")
