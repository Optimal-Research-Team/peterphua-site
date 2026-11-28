# peterphua.ca

Personal site of Dr. Peter Phua: one page about Peter, plus forwarding pages for the old blog addresses. The blog itself moved to **Agentic Healthcare** on Substack at agentic-healthcare.ca (Nov 28, 2026).

## Why it's built this way

- **Name search results.** peterphua.ca stays a real, indexable page about Peter Phua, and it never redirects as a whole.
  - The page title carries his name.
  - Person schema (`ProfilePage` > `Person`) has `sameAs` links to LinkedIn, X, Substack and the blog.
  - The sitemap lists the homepage only.
- **Old links keep working.** Each old Ghost address forwards instantly to the same post on the blog: the 9 posts, plus `/about/`, `/author/peter/`, `/tag/news/` and `/rss/`. Each forwarding page uses a meta refresh plus a canonical link plus `location.replace`, because GitHub Pages can't send real 301s. Google treats an instant meta refresh as a permanent redirect.

## Files

| Path | What |
|---|---|
| `src/index.html` | Page template. Placeholders: `{{BLOG}}` `{{BLOG_HOST}}` `{{SITE}}` `{{WRITING}}` `{{YEAR}}` |
| `src/404.html` | Not-found page |
| `data/posts.json` | Posts: Ghost slug → Substack slug, title, subtitle, date, kind |
| `build.py` | Writes everything into `docs/` (homepage, forwarding pages, 404, sitemap, robots, CNAME) |
| `docs/` | The published site (GitHub Pages: branch `main`, folder `/docs`) |
| `docs/assets/plate-*.webp` | The portrait split into its two inks (Ember + Char), stacked with `mix-blend-mode: multiply` |
| `docs/assets/covers/` | Post covers for the hover preview |

## Build

```bash
python3 build.py --cname                                          # production (blog = https://www.agentic-healthcare.ca)
python3 build.py --blog https://agentichealthcare.substack.com    # preview, no CNAME
```

To add a post, add a row to `data/posts.json` (newest first) with its cover in `docs/assets/covers/<substack-slug>.webp`, rebuild, and push.

## Motion

The page follows the Riso Ember brand: Bone `#FAF7F3`, Ember `#FF4F00` and Char `#140B07`, set in Instrument Serif, Inter and JetBrains Mono.

- **On load:** registration marks draw in, the ember plate lands, and the ink plate rolls on. Then the name prints letter by letter.
- **Live:** the two plates misregister slightly with the pointer (with scroll on phones). A canvas halftone halo ripples out from the printed sun and swells under the cursor.
- **Scrolling:** a sticky glass bar with a scroll-progress line, a ticker, rows that rise in, a halftone wash on row hover, a post-cover preview that trails the cursor, and a footer signature that settles into register.

Everything respects `prefers-reduced-motion`, which gives a static print. The halo pauses when it's off screen.

## DNS (Namecheap)

The apex has A records to 185.199.108–111.153, and `www` has a CNAME to `optimal-research-team.github.io`. `docs/CNAME` = `www.peterphua.ca`.
