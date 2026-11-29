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
| `docs/assets/cut-*-{640,920}.webp` | The portrait as a die-cut riso sticker: paper die-cut + Ember ink + Char ink layers, stacked with `mix-blend-mode: multiply`. Each layer is one flat colour whose information is all in alpha, so they're encoded with lossy alpha (`alpha_quality` 35, paper 70) at 640/920 px: ~110 KB for a phone, ~210 KB for a retina desktop |
| `docs/assets/fonts/` | Self-hosted latin subsets of Instrument Serif, Inter and JetBrains Mono (OFL). `src/fonts.css` is inlined into both pages at build; the hero fonts are preloaded |
| `docs/assets/covers/` | Post covers for the hover preview |

## Build

```bash
python3 build.py --cname                                          # production (blog = https://www.agentic-healthcare.ca)
python3 build.py --blog https://agentichealthcare.substack.com    # preview, no CNAME
```

To add a post, add a row to `data/posts.json` (newest first) with its cover in `docs/assets/covers/<substack-slug>.webp`, rebuild, and push.

## Motion

The page follows the Riso Ember brand: Bone `#FAF7F3`, Ember `#FF4F00` and Char `#140B07`, set in Instrument Serif, Inter and JetBrains Mono.

- **On load:** registration marks draw in, the sticker lands, its ember and ink layers settle into register, and the name prints letter by letter.
- **Live:** the two ink layers misregister slightly with the pointer, and a soft warm glow drifts behind the portrait.
- **Scrolling:** a sticky glass bar with a scroll-progress line, a ticker, rows that rise in, a halftone wash on row hover, a post-cover preview that trails the cursor, and a footer signature that settles into register.

Everything respects `prefers-reduced-motion`, which gives a static print.

## DNS (Namecheap)

The apex has A records to 185.199.108–111.153, and `www` has a CNAME to `optimal-research-team.github.io`. `docs/CNAME` = `www.peterphua.ca`.

## On X (mini feed)

Section 03 shows the pinned post plus the newest posts from [@PeterPhuaAI](https://x.com/PeterPhuaAI), rendered at build time from `data/x.json` (no X embed script, no API key). To refresh: add the new post's `id` (the number in its x.com/…/status/ URL), `date`, `text` and optional `link` to `data/x.json`, change `pinned` if needed, then `python3 build.py --cname` and push. `show` sets how many posts appear (default 3).

## Research

Section 04 lists peer-reviewed papers from `data/research.json` (DOI, title, journal, year, authors), each linking to its DOI, plus links to Google Scholar and ORCID. The build also emits a `ScholarlyArticle` JSON-LD graph whose author points at the site's `#person`, and the Person's `sameAs` includes both profiles. To add a paper, append it to `data/research.json` and rebuild.

## Performance notes

- No third-party requests on load: fonts are self-hosted and inlined as `@font-face`, images are same-origin WebP.
- Writing-row hover covers are 640 px WebP (7–72 KB) and are decoded in idle time once Writing is within ~900 px of the viewport, so hovers show instantly.
- The pointer misregistration writes `--mx/--my` on `#art` and `#sign` only, eases in a rAF loop that stops when settled, and skips elements that are off screen. The peek card's loop also stops when settled.
- Infinite CSS loops (glow drift, ticker) pause when their section is off screen (`.idle`).
- The sticker's drop-shadow sits on the static paper layer, so moving layers never re-run the filter.

## Figures (section 05)

Four small working models, all in the site's riso language and all lazy: each is built only when its tile comes within 200 px of the viewport, and anything that loops runs only while it's on screen.

| Fig | What | How |
|---|---|---|
| 1 Agents at work | The brand lab's riso WebGL loop (faxes, labs and referrals carried around a visit) | `docs/lab/agents-loop.html` (adapted from `agentic-healthcare-brand/lab/figures/agents-loop.html`) in a same-origin iframe; 1280×720 on wide tiles, square with the wordmark on phones; capped at 24 fps (18 on touch); plays only when the parent posts `{play: true}` and the tab is visible |
| 2 Outpatient capacity | Clinicians × hours × patients per hour; only the last dial moves (slider 0–30%, sweeps to 20% on first view; the fixed dials twitch and refuse) | HTML + inline SVG gauges |
| 3 Faster, without more crashes | Incidents vs patients per hour; drag along "today" and the arrow finds the same safety on the "with AI agents" curve (illustrative curves, no numbers) | Inline SVG, pointer events |
| 4 Lines of communication | n people need n(n−1)/2 lines; cycles 3 → 7 → 11 until touched, slider 2–12 | Inline SVG, elements built once per change and moved |

Reduced motion: figures render their end state with no loops; the WebGL loop shows a still frame.

## QA scripts (headless Chrome, no dependencies; Node 22)

- `node tools/qa-weight.mjs <url> <w> <h> <dpr> <mobile 0|1> [1]` — bytes by type, request count, FCP/LCP; with a trailing `1`, also times the first Writing hover until its cover shows.
- `node tools/qa-shot.mjs <url> <selector> <out.png> <w> <h> <dpr> <mobile 0|1> [waitMs] [js]` — scrolls the element into view (so lazy figures build), optionally runs JS, screenshots just that element, and prints any console errors.

Baselines (Nov 29, live): phone 390×844@3 ≈ 334 KB first load, desktop 1440×900@2 ≈ 555 KB including idle-prefetched covers, first hover → cover ≈ 20 ms.
