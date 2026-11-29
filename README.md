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
| `src/index.html` | Page template. Placeholders: `{{BLOG}}` `{{BLOG_HOST}}` `{{SITE}}` `{{FEATURED}}` `{{WRITING}}` `{{XFEED}}` `{{RESEARCH}}` `{{YEAR}}` … |
| `src/404.html` | Not-found page |
| `data/posts.json` | Posts: Ghost slug → Substack slug, title, subtitle, date, kind |
| `build.py` | Writes everything into `docs/` (homepage, forwarding pages, 404, sitemap, robots, CNAME) |
| `docs/` | The published site (GitHub Pages: branch `main`, folder `/docs`) |
| `docs/assets/cut-*-{640,920}.webp` | The portrait as a die-cut riso sticker: paper die-cut + Ember ink + Char ink layers, stacked with `mix-blend-mode: multiply`. Each layer is one flat colour whose information is all in alpha, so they're encoded with lossy alpha (`alpha_quality` 35, paper 70) at 640/920 px: ~110 KB for a phone, ~210 KB for a retina desktop |
| `docs/assets/fonts/` | Self-hosted latin subsets of Instrument Serif, Inter and JetBrains Mono (OFL). `src/fonts.css` is inlined into both pages at build; the hero fonts are preloaded |
| `docs/assets/covers/` | Post covers (640 px) for the hover preview and the featured essay. `<slug>-1000.webp` is an optional larger copy used only by the featured card (retina desktops, phones) |
| `docs/assets/uncharted-rooftop-{800,1200}.webp` | The Uncharted rooftop illustration for the Next dinner ticket (q72; 88 KB / 192 KB), lazy |

## Build

```bash
python3 build.py --cname                                          # production (blog = https://www.agentic-healthcare.ca)
python3 build.py --blog https://agentichealthcare.substack.com    # preview, no CNAME
```

To add a post, add a row to `data/posts.json` (newest first) with its cover in `docs/assets/covers/<substack-slug>.webp`, rebuild, and push. The newest post becomes the featured card automatically and the previous one drops into the row list. For a crisper featured cover, also add a ~1000 px `<substack-slug>-1000.webp` (q≈62); without it the card uses the 640 px cover.

## Motion

The page follows the Riso Ember brand: Bone `#FAF7F3`, Ember `#FF4F00` and Char `#140B07`, set in Instrument Serif, Inter and JetBrains Mono.

- **On load:** registration marks draw in, the sticker lands, its ember and ink layers settle into register, and the name prints letter by letter.
- **Live:** the two ink layers misregister slightly with the pointer, and a soft warm glow drifts behind the portrait.
- **Scrolling:** a sticky glass bar with a scroll-progress line, a ticker, rows that rise in, a halftone wash on row hover, a post-cover preview that trails the cursor, and a footer signature that settles into register.
- **Section titles:** each section's serif title prints once when it scrolls into view: the ember plate lands first, offset, then the ink slides onto it into register (letter by letter; the italic word reverses the plates).
- **Prints:** the featured cover and the dinner illustration start as a two-plate riso halftone and print into full colour once, when ~45% of them is on screen.

Everything respects `prefers-reduced-motion`, which gives a static print.

## Page order (design round, Nov 29)

Hero → ticker → **01 About** (with the Next dinner ticket) → **02 Writing** (featured essay + 8 rows) → **03 Figures** → **04 On X** → **05 Research** → **06 Elsewhere** → signature.

Each section has its small mono label (`01 ABOUT`) in the left rail and a large Instrument Serif title in the content column. The titles are new display copy and live in `src/index.html` (`<p class="title">`, one italic `<em>` word in Ember):

| Section | Title |
|---|---|
| 01 About | Physician in *health tech* |
| 02 Writing | Agentic *Healthcare* |
| 03 Figures | The essays, *in motion* |
| 04 On X | In *brief* |
| 05 Research | Peripheral *nerves* |
| 06 Elsewhere | Find me *online* |

### Featured essay (`{{FEATURED}}`, built from `posts.json[0]`)

The newest post sits above the rows as a print: its cover with an Ember offset plate and registration marks (desktop), a mono kicker (`Latest essay` + date), the title in serif, the subtitle in serif italic, and `Read ↗`. On desktop it breaks out of the content column to span the whole width (cover 58%, text 42%); below 900 px it stacks with the cover on top, so phones now see a cover. The whole card is one link (a stretched link on the title, so screen readers hear the title, not the whole card).

### Next dinner ticket (About)

A die-cut ticket: the notches are cut with a CSS mask, and the Ember plate behind it is a second element with the same mask (so it needs no filter). The stub sits left on desktop, so it alternates with the featured essay (image left); on phones the illustration stacks on top with a horizontal perforation. Content: `Next dinner · Uncharted No. 01`, `Fixing the referral`, the question, City Toronto / Date To be announced / Seats 16, **Request a seat** → `https://luma.com/sutoglpm`, and `uncharteddinners.ca`.

**No date or venue is shown on purpose.** The Luma date is a placeholder and the venue isn't booked. When they're confirmed, edit the `.tk-f` fields in `src/index.html` and rebuild.

### Print-in (CSS halftone, no extra bytes)

Images with `data-print` lazy-load ~700 px ahead (`data-src`/`data-srcset`, with a `<noscript>` fallback). Once the image has loaded, JS adds two plates that reuse the same image URL (already in cache):

- **Ember plate:** the image in grey, blurred 1.4 px, screened with a 15° dot grid (`mix-blend-mode: screen`) and thresholded with `contrast(16)`, so the dot size follows tone; tinted Ember with `lighten` and laid down with `multiply`. `--eb` sets how far into the mid-tones it prints (0.6 cover, 0.44 dinner).
- **Ink plate:** the same at 45°, brighter, so only the shadows print; it starts 5 px out of register and settles in.

When the print is ~45% on screen, the colour image prints in through a growing dot mask (`@property --r`, 5 px cell), then the plates are removed and the mask dropped (`.done`), so nothing is left running. Browsers without `@property` get a straight cut from halftone to colour. Reduced motion shows the colour image with no plates. Checked in Chrome and in WebKit (a WKWebView snapshot).

## DNS (Namecheap)

The apex has A records to 185.199.108–111.153, and `www` has a CNAME to `optimal-research-team.github.io`. `docs/CNAME` = `www.peterphua.ca`.

## On X (mini feed)

Section 04 shows the pinned post plus the newest posts from [@PeterPhuaAI](https://x.com/PeterPhuaAI), rendered at build time from `data/x.json` (no X embed script, no API key). To refresh: add the new post's `id` (the number in its x.com/…/status/ URL), `date`, `text` and optional `link` to `data/x.json`, change `pinned` if needed, then `python3 build.py --cname` and push. `show` sets how many posts appear (default 3).

## Research

Section 05 lists peer-reviewed papers from `data/research.json` (DOI, title, journal, year, authors), each linking to its DOI, plus links to Google Scholar and ORCID. The build also emits a `ScholarlyArticle` JSON-LD graph whose author points at the site's `#person`, and the Person's `sameAs` includes both profiles. To add a paper, append it to `data/research.json` and rebuild.

## Performance notes

- No third-party requests on load: fonts are self-hosted and inlined as `@font-face`, images are same-origin WebP.
- Writing-row hover covers are 640 px WebP (7–72 KB) and are decoded in idle time once Writing is within ~900 px of the viewport, so hovers show instantly.
- The pointer misregistration writes `--mx/--my` on `#art` and `#sign` only, eases in a rAF loop that stops when settled, and skips elements that are off screen. The peek card's loop also stops when settled.
- Infinite CSS loops (glow drift, ticker) pause when their section is off screen (`.idle`).
- The featured cover (640/1000 w) and the dinner illustration (800/1200 w) load through an IntersectionObserver ~700 px ahead, so neither is part of a phone's first load. Their halftone plates are built only after the image loads and removed after the one-time print. The title ink-in runs once per title and touches only `color`, `transform` and `text-shadow` on a few dozen letters.
- The sticker's drop-shadow sits on the static paper layer, so moving layers never re-run the filter.

## Figures (section 03)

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

Baselines (live, measured with `tools/qa-weight.mjs`):

| | Before the design round (Nov 29, 953db4e) | After (Nov 29, 52a36a9) |
|---|---|---|
| Phone 390×844@3, first load | 334 KB, 10 requests | 338 KB, 10 requests (only the gzipped HTML grew, 19 → 23 KB) |
| Phone 360×780@3, first load | 334 KB | 338 KB |
| Desktop 1440×900@2, first load | 561 KB, 19 requests (covers prefetched) | 426 KB, 11 requests (Writing now sits further down, so covers warm later; the 88 KB dinner art loads because it's within 700 px) |
| First Writing hover → cover | 28 ms | 19 ms |

Not in any first load: the featured cover (154 KB at 1000 w, 74 KB at 640 w) and, on phones, the dinner art (192 KB at 1200 w). They load as the reader scrolls toward them.
