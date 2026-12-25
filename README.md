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
| `docs/assets/fonts/` | Self-hosted latin subsets (OFL): Newsreader Display (wght 500 @ opsz 56, 24 KB) and Newsreader Text (wght 400 @ opsz 16, 22 KB), static cuts from Production Type's variable Newsreader, plus Inter. `src/fonts.css` is inlined into both pages at build, and all three are preloaded. Instrument Serif and JetBrains Mono stay only for the Figures WebGL iframe (`docs/lab/agents-loop.html`) |
| `docs/assets/covers/` | Post covers (640 px) for the hover preview and the featured essay. `<slug>-1000.webp` is an optional larger copy used only by the featured card (retina desktops, phones) |
| `docs/assets/uncharted-rooftop-{800,1200}.webp` | The Uncharted rooftop illustration for the Next dinner ticket (q72; 88 KB / 192 KB), lazy |

## Build

```bash
python3 build.py --cname                                          # production (blog = https://www.agentic-healthcare.ca)
python3 build.py --blog https://agentichealthcare.substack.com    # preview, no CNAME
```

To add a post, add a row to `data/posts.json` (newest first) with its cover in `docs/assets/covers/<substack-slug>.webp`, rebuild, and push. The newest post becomes the featured card automatically and the previous one drops into the row list. For a crisper featured cover, also add a ~1000 px `<substack-slug>-1000.webp` (q≈62); without it the card uses the 640 px cover.

## Motion

The page follows the Riso Ember brand: Bone `#FAF7F3`, Ember `#FF4F00` and Char `#140B07`. Type is in the Typography section below.

- **On load:** registration marks draw in, the sticker lands, its ember and ink layers settle into register, and the name prints letter by letter.
- **Live:** the two ink layers misregister slightly with the pointer, and a soft warm glow drifts behind the portrait.
- **Scrolling:** a sticky glass bar with a scroll-progress line, a ticker, rows that rise in, a halftone wash on row hover, a post-cover preview that trails the cursor, and a footer signature that settles into register.
- **Section titles:** each section's serif title prints once when it scrolls into view: the ember plate lands first, offset, then the ink slides onto it into register, letter by letter.
- **Prints:** the featured cover and the dinner illustration start as a two-plate riso halftone and print into full colour once, when ~45% of them is on screen.

Everything respects `prefers-reduced-motion`, which gives a static print.

### The print scenes (Dec 24–25, 2026)

All are plain WebGL in vanilla JS, copied to `docs/assets/` by `build.py` and addressed by a content hash (`?v=`).

- **`src/hero.js`**: paperwork that prints a portrait. Every halftone dot of the two portrait plates starts as part of a faxed page, breaks away and lands in register, then the finished artwork fades in. The pointer is a lens back to the loose dots, a click shuffles the pages again, and scrolling drops the dots onto the line below (on phones, onto a line above the name, so they never cross text).
- **`src/film.js`**: one referral, from fax to visit, played by scroll in a pinned section. The scene is painted on a 2D canvas in false colour, then a fragment shader prints it as two inks with rotated halftone dots and slight misregistration. The swinging page is a damped pendulum driven by the real scroll speed. `CAPS` times the captions, `STOPS` is where the step buttons land. `Film.bench()` renders the same painter to stills or video frames.
- **`src/scenes.js`**: two small scenes on the film's press (`Film.printer`). `nerve`: axons regrow across a repaired gap beside the papers; scrolling grows them, the pointer bends them, a tap cuts and regrows. `close`: the end of the page fills with ember.
- On the page the film plays beats 0 to `LAST` over 2.4 screens of scroll; the ember ending after that is only in the videos. `film.js` and `scenes.js` load when the first of them is about a screen and a half away.
- The captions are real text in an `<ol>`. With reduced motion, no JavaScript or no WebGL, the section is a plain list and the portrait is the still artwork.
- Every loop stops off screen. Scrolling the whole scene holds 60 fps on desktop, and on a 390 px viewport at 3x with the CPU slowed four times.

### The press sheet

`build.py` lays every cover on one tilted sheet above Writing (`{{SHEET}}`). It is decorative and hidden from assistive tech; the rows below are the real links. It turns flat with a CSS scroll timeline where supported.

## Typography (Nov 29, second pass)

Peter's note on the first round: the type looked AI-generated. The tells were a condensed display serif with one italic Ember word in every heading, numbered mono labels in tracked capitals everywhere, Ember squares in front of kickers, and very large headings. Three editorial references (Works in Progress, Craig Mod, Asterisk) point the other way: one text serif carries the hierarchy through size and weight, meta is set in sentence case without tracking, and colour stays off the type.

| Role | Face | Where |
|---|---|---|
| Display | Newsreader Display 500 (opsz 56) | The name (`min(7.4vw, 104px)` desktop, up to 84px on phones), section titles (34–48px), the featured title, ticket title, figure titles, the footer signature |
| Reading | Newsreader Text 400 (opsz 16) | Hero lead, About prose (19.5px/1.6), essay and paper titles in the lists (20.5px), the ticket question, the ticker |
| UI and meta | Inter 400–600 | Nav, rail labels, kickers, dates (tabular figures), fact labels, X posts, buttons, chart labels |

Rules: no italics anywhere, no uppercase or letter-spaced labels, no section numbers, and Ember only on links, the prints, the ticker dots and the riso plates (the name's ink-in and the footer's offset ghost). Hierarchy is set by size and weight. The rail label sits on the title's baseline (grid `align-self: baseline`).

## Page order (design round, Nov 29)

Hero (`hero.js`) → ticker → **About** → press sheet → **Writing** (featured essay + rows) → one referral (`film.js`) → **Dinners** (the Next dinner ticket) → **Figures** → **On X** → **Research** (with the nerve) → **Elsewhere** → the ember close with the signature.

The rule for where motion goes (Peter, Dec 25, 2026: balance the animations with the content): each scene sits beside the content it is about, no two scenes sit back to back, and the reader reaches real content within one screen. The film introduces the dinner on fixing the referral; the nerve belongs to the papers; the closing line is the end of the page, not the end of the film. (The section numbers were dropped in the typography pass.)

Each section has a small sans label (`About`, `Writing`…) in the left rail, set on the baseline of a serif title in the content column. The titles are display copy Peter approved (Nov 29) and live in `src/index.html` (`<p class="title">`):

| Section | Title |
|---|---|
| About | Physician in health tech |
| Writing | Agentic Healthcare |
| Figures | The essays, in motion |
| On X | In brief |
| Research | Peripheral nerves |
| Dinners | Uncharted |
| Elsewhere | Find me online |

### Featured essay (`{{FEATURED}}`, built from `posts.json[0]`)

The newest post sits above the rows as a print: its cover with an Ember offset plate and registration marks (desktop), a kicker (`Latest essay` + date), the title in Newsreader Display, the subtitle in Newsreader Text, and `Read ↗`. On desktop it breaks out of the content column to span the whole width (cover 58%, text 42%); below 900 px it stacks with the cover on top, so phones now see a cover. The whole card is one link (a stretched link on the title, so screen readers hear the title, not the whole card).

### Next dinner ticket (Dinners)

A die-cut ticket: the notches are cut with a CSS mask, and the Ember plate behind it is a second element with the same mask (so it needs no filter). The stub sits left on desktop, so it alternates with the featured essay (image left); on phones the illustration stacks on top with a horizontal perforation. Content: `Next dinner · Uncharted No. 01`, `Fixing the referral`, the question, City Toronto / Date Feb 4, 2027 / Seats 16, **Request a seat** → `https://luma.com/sutoglpm`, and `uncharteddinners.ca`.

**No date or venue is shown on purpose.** The Luma date is a placeholder and the venue isn't booked. When they're confirmed, edit the `.tk-f` fields in `src/index.html` and rebuild.

### Print-in (CSS halftone, no extra bytes)

Images with `data-print` lazy-load ~700 px ahead (`data-src`/`data-srcset`, with a `<noscript>` fallback). Once the image has loaded, JS adds two plates that reuse the same image URL (already in cache):

- **Ember plate:** the image in grey, blurred 1.4 px, screened with a 15° dot grid (`mix-blend-mode: screen`) and thresholded with `contrast(16)`, so the dot size follows tone; tinted Ember with `lighten` and laid down with `multiply`. `--eb` sets how far into the mid-tones it prints (0.6 cover, 0.44 dinner).
- **Ink plate:** the same at 45°, brighter, so only the shadows print; it starts 5 px out of register and settles in.

When the print is ~45% on screen, the colour image prints in through a growing dot mask (`@property --r`, 5 px cell), then the plates are removed and the mask dropped (`.done`), so nothing is left running. Browsers without `@property` get a straight cut from halftone to colour. Reduced motion shows the colour image with no plates. Checked in Chrome and in WebKit (a WKWebView snapshot).

## DNS (Namecheap)

The apex has A records to 185.199.108–111.153, and `www` has a CNAME to `optimal-research-team.github.io`. `docs/CNAME` = `www.peterphua.ca`.

## On X (mini feed)

The On X section shows the pinned post plus the newest posts from [@PeterPhuaAI](https://x.com/PeterPhuaAI), rendered at build time from `data/x.json` (no X embed script, no API key). To refresh: add the new post's `id` (the number in its x.com/…/status/ URL), `date`, `text` and optional `link` to `data/x.json`, change `pinned` if needed, then `python3 build.py --cname` and push. `show` sets how many posts appear (default 3).

## Research

The Research section lists peer-reviewed papers from `data/research.json` (DOI, title, journal, year, authors), each linking to its DOI, plus links to Google Scholar and ORCID. The build also emits a `ScholarlyArticle` JSON-LD graph whose author points at the site's `#person`, and the Person's `sameAs` includes both profiles. To add a paper, append it to `data/research.json` and rebuild.

## Performance notes

- No third-party requests on load: fonts are self-hosted and inlined as `@font-face`, images are same-origin WebP.
- Writing-row hover covers are 640 px WebP (7–72 KB) and are decoded in idle time once Writing is within ~900 px of the viewport, so hovers show instantly.
- The pointer misregistration writes `--mx/--my` on `#art` and `#sign` only, eases in a rAF loop that stops when settled, and skips elements that are off screen. The peek card's loop also stops when settled.
- Infinite CSS loops (glow drift, ticker) pause when their section is off screen (`.idle`).
- The featured cover (640/1000 w) and the dinner illustration (800/1200 w) load through an IntersectionObserver ~700 px ahead, so neither is part of a phone's first load. Their halftone plates are built only after the image loads and removed after the one-time print. The title ink-in runs once per title and touches only `color`, `transform` and `text-shadow` on a few dozen letters.
- The sticker's drop-shadow sits on the static paper layer, so moving layers never re-run the filter.

## Figures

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
