# STATE — HIE Lab public website

Last updated: 2026-12-28

> **2026-12-27: the site upgrade is live** (`feature/site-upgrade`, fast-forwarded into `main` at `e3c0cae`; every CDN node
> checked). It added chip pages, four path-traced films, the frequency corridor, the ghost-target experiment, one page per RF
> tool and resized images, and brought titles, authors, years and links in line with the published papers.

> **2026-12-27, second release, live** (`b49c730`): the frequency axis on Home; a page per paper and per
> topic; search titles, structured data and share cards. Google has read the new sitemap: 107 pages, before 11.

> **2026-12-27, third release, live** (branch `feature/ideas-merge`, fast-forwarded into `main`): the chips in 3D with a tour of
> their parts, "Explore", the new logo, the fingertip, the paper sky, and the confirmed errors of a page-by-page check corrected.
> New parts were added to the existing pages, nothing was replaced. See "Added in the third release" below.

> **2026-12-27, fourth release, live** (branch `feature/home-order`, fast-forwarded into `main`): Home in a new order, the chips first,
> with films that play by themselves; see `src/components/home/` under "Code".

> **2026-12-27, fifth release, live** (branch `feature/smoother-film`, fast-forwarded into `main`): a realistic amplifier on the AI card,
> the flight on Home at 60 pictures a second, chip pictures in 4K for the screens that show it, smoother chip pages on slow phones.

> **2026-12-27, sixth release, live** (branch `feature/cards-play`, fast-forwarded into `main`): every research card on Home plays as soon
> as it is seen, and all five films have 60 pictures a second.

> **2026-12-28, live** (`7bc9053`): the 110–142 GHz chip is called a power amplifier everywhere, as the maintainer wants it; and the film band no
> longer lays its still picture over a running film when a reader scrolled past while it was loading.

> **2026-12-28, live** (`87d44be`): all fourteen chips lie on the fingertip of the Chip Gallery, the largest first ("Fourteen chips, one
> fingertip"), and the die of the two oscillators is cut in two there, on Home and in every list, as the maintainer asked.

> **2026-12-28, evening, live:** the films drawn anew so far, at 60 pictures a second with new storyboards: the film on Home and `coil` in 4K,
> all five films for phones, the research cards on oscillators and on new devices. The maintainer then stopped the drawing. The wide `pmcw`,
> `module` and `sixteen` and the cards on radar, THz and layout are still those of 2026-12-27: `films/README.md`, "On the site now".

> **Preview any visual change with the maintainer before deploying it.** They like the existing style (palette, glass
> panels, centred headings, chip backgrounds) and want more animation, never over the content. A full redesign was
> deployed and reverted on 2026-09-24 (branch `redesign/signal-and-silicon`). UCI's official colours were previewed on
> 2026-10-21 and not adopted.

> **Content follows the papers (maintainer, 2026-12-27).** Titles, authors, years, chip names and numbers are as
> published; what a paper contradicts or leaves out is not printed.

## What this is

`hie.eng.uci.edu` — the lab's public face. A **pure static Next.js export**, built by
GitHub Actions and served by GitHub Pages.

**This repository has no backend.** No API routes, no authentication, no database, no
server-side anything. Every file under `out/` is a publicly fetchable asset. That is a
deliberate property, not a gap — see "Boundaries" below.

| | |
|---|---|
| Repo | `hie-uci/hie-uci.github.io` — **public, and stays public** |
| Live | https://hie.eng.uci.edu (custom domain via `public/CNAME`) |
| Deploy | `git push origin main` — nothing else |
| Stack | Next.js 16.2 · React 19.2 · Tailwind v4 · TypeScript 5.9 |
| Export | `output: "export"`, `trailingSlash: true`, `images.unoptimized: true` |

## Boundaries — what does NOT live here

The member portal, the lab tools and the AI-for-Circuit project site are a **separate
application, in a separate private repository**. Nothing about them is in this repo, and
nothing about them should be added to it — including their infrastructure. This
repository is public; the portal's is not, and the asymmetry is deliberate.

| | this repo | the portal project |
|---|---|---|
| Visibility | **public** | private |
| Serves | `hie.eng.uci.edu` — the public lab site | `portal.ai4circuit.com` and the AI-for-Circuit project site |
| Holds | pages, images, RF toolbox | login, task board, booking, internal library, simulation demo |

Its working directory is checked out alongside this one; the maintainer's own notes have
the path. It is deliberately not written down here.

**Two standing rules:**

1. **No AI-for-Circuit demo content on this site.** Not the simulation demo, not a
   results page, not an embed. AI for Circuit is one of the lab's projects and has its
   own site at `ai4circuit.com`, served by the portal application. If it should be
   mentioned here at all, it is a sentence and an outbound link on the research page —
   never a feature of this site. (Verified absent 2026-08-24: the only portal reference
   in the whole tree is the constant below.)
2. **The only touchpoint is one constant.** `src/components/Navbar.tsx:14` —
   `const PORTAL_URL = 'https://portal.ai4circuit.com'` — rendered as the "Member Login"
   link in both the desktop rail and the mobile menu. Anything more coupled than an
   `<a href>` belongs in the portal, because a portal outage must never be able to take
   the lab's public face down with it.

Backend work — accounts, documents, simulation, `ai4circuit.com` copy — is done by
opening the portal project, whose own `STATE.md` / `HANDOFF.md` are the authority for it.
`git push` in the wrong repo reports "Everything up-to-date" and means it, about the
other repo.

## Deployment

`git push origin main` is the whole procedure. `.github/workflows/deploy.yml` then runs
**lint → typecheck → test → build → deploy-pages** (~70 s).

`origin` and `pages` are two names for the **same** repository
(`hie-uci/hie-uci.github.io`). There is no two-remote dance and no force-push; the old
`HIE-Lab-Website` mirror is private and no longer part of the deploy path.

`out/` is **not** tracked — CI builds it. A red gate means the site silently does not
update, so run the gates locally first:

```bash
npm run lint && npm run typecheck && npm test   # or: npm run validate (adds build)
```

Push as the `hie-uci` GitHub account. If the GitHub CLI's active account is a different
one, the push fails with 403 ("Permission … denied"). Either `gh auth switch --user hie-uci`
(and switch back afterwards), or push once with that account's token:

```bash
git -c credential.https://github.com.helper= \
    -c 'credential.https://github.com.helper=!f() { test "$1" = get || exit 0; echo username=hie-uci; echo "password=$(gh auth token --user hie-uci)"; }; f' \
    push origin main
```

## Site map

`/` · `/research` · `/research-projects` (redirect) · `/rf-toolbox` and `/rf-toolbox/<tool>` · `/measurement-tutorial` ·
`/publications` and `/publications/<paper>` · `/topics` (Explore) and `/topics/<topic>` · `/spectrum` · `/team` · `/chip-gallery` and `/chip-gallery/<chip>` · `/news` · `/teaching` · `/contact` ·
`/available-positions` · a 404 page (`not-found.tsx`)

Plus `robots.ts` and `sitemap.ts` (generated at build).

**RF Toolbox**: `/rf-toolbox/` is a directory and each of
26 tools has its own page at `/rf-toolbox/<slug>/`, listed in `src/app/rf-toolbox/tools.ts`
(the directory, tool pages, navigation and sitemap read it). `ToolView.tsx` loads one chunk
per tool, so three.js, recharts, XYFlow and KaTeX reach only the pages that use them. Old
`?category=<id>` and `#<id>` links land on the matching group. Inputs travel in the query
string (`src/lib/urlParams.ts` + `useUrlState.ts`); the S-parameter viewer writes nothing
to the URL. To add a tool: a registry entry, a module in `src/components/rf/tools/`, and a
line in `ToolView.tsx` (the type checker asks for it).

**Content is typed data**, not a CMS. To edit:

| Content | Where |
|---|---|
| Publications | `src/data/publications.ts`; an `id` on a paper that another page points at (`getPublication`) |
| A paper's page: plain words, keywords, topics | `src/data/papers.ts` by publication `id`; DOI, full names and abstract in `paperRecords.json` (from OpenAlex and Crossref) |
| Topic pages, and their order and words on the Explore page | `src/data/topics.ts`, `src/data/explore.ts` |
| Chips: specs, papers, uses, film | `src/data/chips.ts` (gallery, marquee, chip pages and sitemap read it) |
| A chip's tour: its parts, what each does, numbers, boxes on the photo, ways of the signal | `src/data/chipTours.ts`. New words need nothing else; new boxes or parts need new pictures (`films/README.md`) |
| Films: captions, labels on the last frame | `src/data/films.ts`; files in `public/films/`, source in `films/` |
| Work on the frequency axis | `src/data/spectrumWorks.ts` |
| News | `src/data/news.ts` (Home shows the first seven) |
| Research thrusts, figure captions | `src/app/research/page.tsx`; Home's cards, their films, the order of Home and its three papers in `src/app/page.tsx` |
| Team | `src/app/team/page.tsx` |
| RF Toolbox | `src/app/rf-toolbox/tools.ts` and `data.ts`, `src/components/rf/tools/` |
| Videos | `src/app/measurement-tutorial/page.tsx` |

## Code

- **Images**: put a photo in `public/images` and use `<Image src="/images/…">`. `scripts/build-images.mjs` (runs before `dev`
  and `build`) makes 320, 800 and 1600 px WebP copies in `public/img` (not tracked); `src/lib/imageLoader.ts` picks one.
  `imageVariant()` gives the address for an `<img>` or a texture. Remote images need `unoptimized`.
- `PageHero` is every subpage's banner; `JustifiedRows` lays out galleries uncropped; `Lightbox` renders on `<body>`.
- `src/components/chips/` — `ChipTour` (the chip pages' stage, see "Added in the third release"), `ChipInUse` (Home's line drawings),
  `ghosts/` (the 25/75 GHz radar's angle finding, model in `src/lib/ditheredArray.ts`, tested against the numbers printed in
  the paper; ΔΦ turns the 75 GHz pattern, Fig. 11b).
- `src/components/spectrum/` — the corridor on `/spectrum`: `corridorScene.ts` (three.js), `SpectrumMap` (SVG). The
  landscape is ITU-R P.676-13 absorption from sea level to 15 km, made by `scripts/atmosphere.py`.
- `SpectrumTour` (Home) is `SpectrumCorridor` in a one-screen box that travels by itself until the visitor drags, clicks or
  pauses. A version driven by scrolling was live for a few hours on 2026-12-27: the maintainer found it too long to scroll past.
- Search: `src/lib/metadata.ts` builds titles, share cards (`/img/share`, made by the images script) and paper records;
  paper pages carry Google Scholar's `citation_` tags; `searchName` in `tools.ts` is a tool's title in search results.
  `public/facultydev.sites.uci.edu/…` forwards an address of the old site that search engines still list.
- `FilmBand` plays a film once when half of it is on screen and rests on its last frame with labels. Films are rendered
  offline with Blender's Cycles from Python; see `films/README.md`. A band that shows clearly more than 1920 screen points gets the 4K file, where
  there is one (`sharp` in `films.ts`), if the browser says that it decodes it with ease (`src/lib/filmFile.ts`); when that file is slow to
  begin or has to stop for data, the small one goes on from the same second. Phones have one file, and words of their own (`onPhones`)
  where their film shows other scenes than the wide one.

- `src/components/` — Navbar (two-tier, fixed), Footer, ThemeSwitcher
  (next-themes, dark/light), `CircuitBackground` (the subpage heroes' 2D canvas), and the
  RF visualisation set (`SmithChart`, `InteractiveSmithChart`, `SParameterViewer`,
  `SystemCascadeBuilder` on XYFlow). `FallingChipsBackground`, `ParticleField` and
  `WaveInterferenceBackground` are not rendered anywhere; `FluidPlasmaBackground` was
  moved to `archive/components/` when Home stopped using it.
- `src/components/home/` — `HeroDieField`: the hero's die photos as slabs in depth, on the RF Toolbox's stage runtime, from the list in
  `heroDies.ts` (the flat mosaic stays as first paint and fallback; `requireGpu`, not on phones or under reduced motion). `CardFilm`: the
  short films on the five research cards. The live radar scene that stood on the radar card until 2026-12-27 is in `archive/components/`.
- **Smooth on slow phones** (maintainer, 2026-12-27), without a change to the look. Opening a chip's live view is cut into short steps
  (`lib/inPieces.ts`), its shaders are readied material by material beside the page's work, and the first drawing goes into one point of the
  canvas itself, because another target would make the browser translate every shader again. In flight, slow graphics get fewer points
  (`lib/pace.ts`, tested); at rest the path-traced picture stays sharp and nothing is drawn at all. The live views follow the screen's own
  rate, 60 or 120 a second; new films are made at 60, which every screen divides evenly.
- **What plays by itself on Home, and when** (maintainer, 2026-12-27: "只要显示出来了，就可以自动播放"): the film on the chips starts when half
  of it is in view, waits while it is out of sight, rests on its best picture, and plays again for a reader who comes back (`FilmBand`).
  The films on the research cards all play as soon as their card is seen, rest 2.4 s on the last picture and start again (`CardFilm`).
  A rule of one film at a time was tried there for a day: the cards that waited looked as if they needed a click. Films that can be in sight
  together need 60 pictures a second (tested): with two slower ones Chrome draws the whole page at 30, and stays there after they stop.
- `src/components/home/vignettes/` — line drawings of the lab's chips in use, on the chip pages under "What it is for" (`ChipInUse`).
  `frame.tsx` holds the shared clock and `Vignette` (drawn on the client only, paused off screen, a still frame under reduced motion).
  Until 2026-12-27 they also stood beside five headings on Home. Home's news and the News page share `NewsPanel`.
- `src/components/rf/` — the RF Toolbox instruments: `controls.tsx` and `ui.tsx` (the shared
  fields, result rows, tables and calculator frame), `tools/` (one module per calculator or
  reference), `SubstrateSelector`,
  `PhasedArrayLab`, `CascadeLineup`, `fmcw/` (chirp scope) and `three/` (three.js stages
  for microstrip, stripline, CPW, patch, waveguide, via, skin depth and the array pattern;
  `StandingWavePlot` animates the VSWR standing wave; the stages are loaded lazily,
  rendered on demand, paused off-screen, still under `prefers-reduced-motion`). They read
  the instrument tokens (`--ink`, `--trace`, `--line`, …) defined in `globals.css` with
  the site palette, and size themselves with container queries because the toolbox
  content column is narrower than the viewport.
- `src/lib/` — tested code (the content in `src/data/` has a few tests too): `cascadeMath.ts`, `rfMath.ts`,
  `sParameterEngine.ts`, `arrayPattern.ts`, `fmcw.ts`, `patchAntenna.ts`, `rfCalculators.ts`
  (the smaller calculators' formulas), `urlParams.ts` (each file with a `.test.ts`), plus the
  client hooks `useUrlState.ts`,
  `useElementWidth.ts`, `useMediaQuery.ts`,
  `useMotionMode.ts`, and `basePath.ts` and `metadata.ts`.
- `public/images/` — 21 member photos, 40 research images, 5 composite chip images,
  15 die photos of 14 chips in `chips/die/` (cropped to the die; the die of the two oscillators also as its upper half; older crops in
  `archive/images/`), and the logo's files.

### Added in the third release

The Home hero is unchanged: a beam that followed the pointer and lit the dies was tried and dropped by the maintainer (2026-12-27). So was a tool that measured
distance with the visitor's speaker and microphone. The site plays no sound.

| Where | What | Code |
|---|---|---|
| Home, before "Join" | the page clocks the reader's scrolling | `components/home/ScrollDoppler.tsx` |
| Chip pages | the die photograph stands up into a 3D model; a tour then flies to every part, names it and explains it, and the ways of the signal run over the chip (gold sent, blue received, white reference) | `components/chips/ChipTour.tsx` (page), `chipStage.ts` (camera, flights), `chipScene.ts`, `chipShader.ts`, `studioLight.ts` (light); in `lib/`: `chipModel.ts` (outlines), `chipViews.ts` (cameras), `focusLight.ts`, `tagLayout.ts`, all tested; models in `public/chips3d/<slug>.json` |
| Chip Gallery | all fourteen chips at one scale on a fingertip, the largest first (maintainer, 2026-12-28: all that have a die). The die of the two oscillators is cut in two; the two chips without a paper are drawn at their real size, but no number is printed. A new chip belongs there too: a test asks for it | `components/chips/Fingertip.tsx`, `fingertipScene.ts` (motion, input), `fingertipPaint.ts` (WebGL 2), paths and pace in `lib/zoomPath.ts` (tested), sizes in `data/fingertip.ts` (tested against `chips.ts`); `public/fingertip/print.webp` is computed, nobody's: alpha holds the ridges, colour the ink |
| `/spectrum` | 7,753 papers by year and by the frequency in their titles, our chips as gold stars | `components/spectrum/PaperSky.tsx`, `paperSkyScene.ts`, `data/paperSky.ts`; `public/data/paper-sky.json` (tested: whole titles, none of ours) |
| Everywhere | the new logo, chosen by the maintainer from ten (2026-12-27); two more ideas are kept in `archive/images/logo/ideas/` | `components/Logo.tsx`, `app/icon.svg` |
| `/topics/`, "Explore" in the menu | the eleven figures as one story in four chapters, linked from Home, RF Toolbox and Teaching | `app/topics/page.tsx`, `data/explore.ts`, `components/home/ExploreStrip.tsx`; pictures in `public/images/topics/` |
| Topic pages | one playable figure each, silent | `components/TopicFigure.tsx` frames `public/figures/<topic>.html`, self-contained files |

- **What a 3D chip may show** (maintainer, 2026-12-27): roughly where each device lies, and metal in plain shapes, not much detail. The
  models are simplified and drawn for the eye: widths, gaps and heights are not the real ones, devices are plain combs, filling and small
  pieces are left out. Nothing about a process belongs into this repository: no drawing, no name or number of a layer, no inside of a
  device, no supplied cell. `chipModel.test.ts` fails on words from a process; look at the shapes as well before a push. How the models
  are made, and what the maintainer still has to decide about them, is in the maintainer's private notes.
- **A chip without a paper shows no more than its photograph** (maintainer, 2026-12-27; on the fingertip at its real size, 2026-12-28): the page of the MEMS TIA has the photo and no
  tour (`PHOTO_ONLY` in `chipTours.test.ts`), and the model of the 50–60 GHz radar is traced from its photo.
- **Words and picture must agree.** A tour says "in the photo" or "in the 3D view" where only one of the two shows a thing.
- **Three sizes of every wide picture:** 3840, 2400 and 1200 points; the browser takes the one its screen needs, phones take `tall`.
- **Every stop of a tour is a path-traced picture; the live view flies between them.** Both use the same model, cameras and lamps, so
  they lie on top of each other. Without WebGL the pictures alone tell the tour. A changed camera, lamp, model or box means new
  pictures: `films/README.md` says which.
- **What a tour says was checked against the paper, twice.** Where no paper or photo label settles a thing the text says so, or leaves it
  out. The maintainer has the source of every sentence and the open questions per chip; they are not in this repository.
- **The two oscillators on one die are two chips everywhere** (maintainer, 2026-12-28): in `chips.ts` `image` shows a circuit alone, for
  every list and for the hero of Home. Only the page of the 76–82 GHz VCO explains the whole die: its boxes, its 3D model and the
  fingertip are measured on `wholeDie`.
- `blocks` in `chips.ts` (names on the fingertip) are the larger boxes of the tours; a test compares them.
- **A new paper needs a news line:** `papers.test.ts` fails when a journal or conference paper since 2026 is not in `news.ts`.
- Each added part sits in `components/Contained.tsx`: if its file does not load or its shader fails, the page stays and only the part is missing.
- Papers named under a research thrust: `src/data/thrustPapers.ts`, linked to their own pages.

## Quality gates — green as of 2026-12-28

| | |
|---|---|
| `npm run lint`, `npm run typecheck` | clean |
| `npm test` | **160 tests, 0 fail** (node:test over `src/lib/*.test.ts` and `src/data/*.test.ts`) |
| `npm run build` | 116 pages; every page at 1440 and 390 px without console errors, no dead internal link |
| A chip's tour | 60 frames a second at 1440 × 900 on a 2x screen, about 1.5 ms of work a frame (M3 Max); 1.4 MB to open, 2.5 MB when every part was seen; works in WebKit, without WebGL and with reduced motion; words fit windows from 1024 × 768 |
| Lighthouse, mobile, local build | Home 99, Research 100 (live before: 68 and 54); largest paint 2.0 s and 1.2 s (26 s and 48 s) |

## RF Toolbox models (every tool audited 2026-09-24)

The ported tools and the calculators they sit in were cross-checked against independent
implementations of the textbook formulas (numpy/scipy) and, for the transmission lines, a
2D finite-difference Laplace solve of each cross-section. The scripts are kept outside
this repo; the unit tests carry the reference values and say where each came from.

| Tool | Model | Status |
|---|---|---|
| Phased array | planar array factor × cos^q θ element; D = 4πU_max/∫U dΩ | D within 0.01 dB of exact/numeric references |
| | peak sidelobe | **fixed**: was the φ-cut sidelobe (up to 16 dB optimistic); now a whole-pattern (u, v) search |
| | grating lobes | **fixed**: was the worst case 1/(1+sin θ₀); now the exact lattice check with φ₀ |
| FMCW | ΔR = c/2B, S = B/Tc, R_max = f_IF·c/2S, f_b = S·2R/c, rect/Hann responses | exact |
| Cascade | Friis NF, 1/IIP3 = Σ G/IIP3ᵢ, kT₀B·F·G, SFDR = ⅔(IIP3 − N_in) | exact |
| Waveguide | TE₁₀ f_c = c/2a, λg, evanescent α | exact |
| Microstrip / stripline | Hammerstad–Jensen + Kirschning–Jansen / Cohn–Pozar | field solve agrees to 0.2 % |
| CPW | Simons finite-substrate conformal map | **fixed**: k₁ used tanh(πS/8h); now sinh(πS/4h)/sinh(π(S+2W)/4h), exact K(k)/K(k′) (was 4–5 % off in Z₀) |
| Patch | Balanis ch. 14 TL model; Rin = 1/(2(G₁+G₁₂)); two-slot directivity | **fixed**: Rin used the wide-slot asymptote and no G₁₂ (≈40 % low); directivity integral lacked sin²θ |
| Linearity | memoryless cubic: IIP3 − IP1dB = 9.64 dB, OIP3 − OP1dB = 10.64 dB | **fixed**: OP1dB → OIP3 added 9.6 dB (1 dB low); both offsets confirmed by a simulated cubic amplifier |
| Via | Goldfarb–Pucel via-hole L; Johnson–Graham pad C (empirical) | **fixed**: L used 5.08h[ln(4h/d)+1], about 1.8× an isolated rod's partial inductance (Neumann integral), under a "Goldfarb" title |
| S-parameter TDR | low-pass step from the windowed IFFT | **fixed**: the step skipped the negative-time half of the zero-phase window, reading a 60 Ω line as 56.8 Ω |
| L-match | Pozar sec. 5.1, complex source | 13 838 random-case solutions all conjugate-match to 3e-14; the Smith path now follows the constant-r / constant-g arcs instead of straight chords |
| PLL | Banerjee second-order passive filter | rebuilt loop crosses over at fc with exactly the requested phase margin, peaking there |
| VSWR, dB, kTB, receiver, radar, FSPL, Doppler, spot jitter, skin depth | identities and closed forms | exact against independent computations (skin depth against the exact conductor propagation constant) |
| Smith chart, S→Z/Y, mixed mode, K/Δ, group delay | chart geometry and network algebra | machine precision against numpy |
| Reference tables | VSWR, IEC 60153-2 waveguides, laminates, IEEE bands | **fixed**: VSWR reflected-power column now computed; WR18/WR14 were WR-19/WR-15; GaAs tanδ 0.0016 → 0.0006 (measured) |

What is illustrative rather than computed is stated in each tool's note: T-line field
lines are sketches, the travelling waves and every animation are slowed down, the array's
element grid size and travelling rings are decorative, the FMCW magnifier states its zoom.

## Known gotchas

- **`position: sticky` does nothing under a subpage:** `PageWrapper`'s `<main>` is
  `overflow-hidden`.
- **Deploy is one push.** Any instruction to `git push pages main --force` is stale;
  both remotes are the same repo. Force-pushing a public repo is a way to lose history
  for nothing.
- **Static export means no server.** `output: "export"` — API routes, server actions,
  middleware and dynamic rendering all fail the build or silently do nothing. If a
  feature needs a server, it is portal work and belongs in the other repository.
- **`position: fixed` inside a glass panel is fixed to the panel**: `backdrop-filter` makes it the containing block. Overlays go
  on `<body>` with a portal, as `Lightbox` does.
- **Import `Link` from `@/components/Link`, not `next/link`.** Next's own link prefetches every page whose link scrolls into view:
  up to 217 requests for one visit. Ours prefetches on hover or focus (22 to 58). GitHub Pages answers 429 to an address that
  sends too many requests, and a campus network can share one address.
- **Do not crawl the live site with the full page scan.** It got our own address blocked with 429 on 2026-12-27. Scan a local
  build; on the live site check a few pages, one at a time.
- **A film has to say that its brightness follows the sRGB curve** (`iec61966-2-1`, tested). With the usual BT.709 mark Chrome and Safari show it
  6 to 10 of 255 steps brighter than the still picture that takes its place.
- **`navigator.connection.downlink` says nothing about a line:** Chrome gives every new visitor about 1.5 Mbit/s. Use `saveData` and `effectiveType`.
- **First-screen text must not wait for scripts.** Framer Motion's `initial={{ opacity: 0 }}` hides it until hydration; use the CSS
  classes `rise` and `rise-in` above the fold.
- **Round computed positions in server-rendered markup** (`toFixed`): Node and Chrome can differ in the last digit of a logarithm.
- **The logo is code:** `src/components/Logo.tsx` (`mark` for the chip alone). Files for slides and posters are in
  `public/images/logo/`, `-dark` for dark backgrounds, `-name` with the lab's name. `src/app/icon.svg` is a cut of its own for
  browser tabs, on a 16-unit grid; `favicon.ico` is rendered from it, `apple-icon.png` from `hie-mark-dark.svg`.
- **Changed a source image and nothing changed?** Delete the `.next/` cache directory,
  then **restart** the dev server — it does not recover on its own.
- **Previewing `out/` locally**: serve it and append a query string (`?v=2`). The
  browser caches `index.html` hard enough to hand you a stale build to debug.
- **Never commit secrets, credentials, local filesystem paths, or anything describing
  private infrastructure.** This repo is public and stays public — making it private
  would take `hie.eng.uci.edu` offline, since free-plan GitHub Pages will not serve from
  a private repository. There is no undo: a push is a publication, and scrubbing a file
  afterwards does not remove it from the history anyone already cloned.
- **White text on a coloured fill needs `text-on-accent`, not `text-white`, inside a
  page's first section.** The subpage hero rule in `globals.css` recolours `.text-white`
  there to eng-blue in light mode, which suits hero banners. The RF Toolbox and the
  measurement tutorials put their whole page in the first section, so a `bg-… text-white`
  button there turns eng-blue on blue. Dark mode hides it (its variant sets white), so
  check light mode after any colour change on those pages.
- **Right after a deploy the site can render unstyled for up to 10 minutes.** GitHub
  Pages' CDN (Fastly) is not updated atomically: a browser can fetch the new `index.html`
  while its edge node still lacks the new hashed `_next/static/chunks/*.css`, and the
  resulting 404 is cached with `max-age=600` on that node (query strings do not bust it).
  Seen 2026-08-28 — one node served a cached 404 while the other three served the file.
  Fix: `gh run rerun <run-id>` on the deploy workflow — a fresh Pages deployment purges the
  CDN. Do not declare a deploy done until the CSS referenced by the live HTML returns 200
  from every `dig +short hie.eng.uci.edu` IP (`curl --resolve hie.eng.uci.edu:443:<ip>`);
  the JS chunks and the fonts the CSS names (`../media/*.woff2`) can miss the same way.
  The RF Toolbox page prints the deployed commit, which tells you each node's build.
- **`.glass-ios` is unlayered CSS**, so its `border` beats any `border-*` utility on the same
  element; its edge colour is `--card-border` (`border-panel-line`, `divide-panel-line`).
  Buttons are `.btn` plus `.btn-primary|gold|outline|on-dark` in `@layer components`, so a
  utility on the element still wins.
- **`@theme inline` values are not CSS variables.** They are inlined into utilities, so plain
  CSS that reads `var(--font-sans)` or `var(--font-mono)` gets nothing: that is why Geist was
  downloaded but never shown (the site rendered in the system font) and the RF Toolbox
  `.readout` was not monospaced until 2026-10-21. Plain CSS names `--font-montserrat` and
  `--font-geist-mono` (set by next/font on `<body>`) directly.
- **Do not run `next build` in this folder while `next dev` is running.** The dev server then
  serves stale CSS. Build in a copy, or stop the dev server and move `.next` aside first.
- **Home's vignettes draw on the client only.** Node and Chrome can differ in the last
  digits of `Math.sin`; a server-rendered SVG attribute that differed broke hydration.
- **`.claude/settings.local.json` is not tracked**, and should not be re-added. It
  accumulates machine-local permission entries, including absolute paths to other
  checkouts.

## Open

- [ ] Films not drawn anew: the wide `pmcw`, `module` and `sixteen`, the cards `radar`, `thz` and `layout`. Scripts, storyboards and
      player are ready; it takes about five hours on a fast graphics card (`films/README.md`). When they come, their words move from
      `onPhones` to the film itself, and their names leave `SLOW` in `films.test.ts`.
- [ ] Team: Mahdi Alesheikh is among the PhD alumni since 2026-12-28. Still missing: the start year (the card says "Ph.D., 2026"
      until then) and the present position.
- [ ] `AGENTS.md`'s "Content Data Locations" duplicates the table above — one of the two
      should point at the other rather than drifting separately.
- [ ] Continued expansion of the RF Toolbox and the measurement video resources
      (the only feature work that was outstanding as of May 2026).
- [ ] Decide on UCI's official colours, `#255799` / `#fecc07` (brand.uci.edu, verified
      2026-10-21); the site still uses `#0064a4` / `#ffd200`. `#255799` is about 2.7:1 on
      the dark theme's background, so dark mode would need a lighter tint.
- [ ] Everything of the third release once on a real phone. Live for now, still for the maintainer to decide: the cats on
      `/topics/terahertz/`, and whether the game on `/topics/ai-circuit-design/` counts as an AI demo (Boundaries, rule 1).
- [ ] To confirm by the lab: months of Hedayat's defense and of the NSF CAREER award (not in the news); the July 2023 MWTL item (the paper
      is from 2025) and the two TCAS-I VCO items; the 2019 items on the Applied Physics Reviews article, which appeared in 2020.
- [ ] The 50–60 GHz radar and the 4-channel TIA have no paper in our records, so their pages carry no specs.
- [ ] Check on a real phone. Safari's engine (WebKit 26, iPhone size) passes for Home's ride, films, corridor; ghost page only loaded.
- [ ] Search, outside this repo: (Bing was dropped by the maintainer, 2026-12-27) link to the lab from the
      FALCON and AICircuit repositories; accepted manuscripts on the paper pages (IEEE allows it with its notice and the DOI).
- [ ] Content to confirm: Allen Huang's bio starts "received the B.S."; the tutorials
      subtitle promises VNA calibration videos that do not exist yet; three alumni photos
      may be swapped against the names.
- [ ] More visuals, not started: our results against the published state of the art (each point checked by hand), citations of
      a paper over the years.

Superseded history lives in `archive/PROGRESS.md` (design-change log, Feb–May 2026) and
is not linked from anywhere active.
