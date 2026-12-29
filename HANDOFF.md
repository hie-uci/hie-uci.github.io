# HANDOFF — 2026-12-28, evening

## Current state

- **Live** on https://hie.eng.uci.edu, `main`, nothing uncommitted: the films drawn anew so far. On Home the film on the chips in 4K; the `coil` film in 4K;
  all five long films for phones; the research cards on oscillators and on new devices. Before that, the same day: all fourteen chips on the fingertip, the
  die of the two oscillators cut in two in every list, "power amplifier" for the 110–142 GHz chip.
- **The maintainer stopped the drawing on 2026-12-28.** Nothing runs any more, on no machine. Not drawn: the wide `pmcw`, `module` and `sixteen`, and the cards
  `radar`, `thz` and `layout`. The site shows their versions of 2026-12-27, with the words that belong to them.

## Important context

- `films/README.md`, "On the site now": which file is new and which is not. `src/data/films.ts`: `sharp` = there is a 4K file; `onPhones` = words for phones,
  where only the phone cut is new.
- The private plan named in the memory note `project-films-4k` holds where the finished frames lie, the settings with their measurements, the tools, and how to go
  on. Do not start to draw again without being asked.
- "Finer detail" means materials, wires, bevels, light and focus, never more layout data (`STATE.md`, "What a 3D chip may show").
- The maintainer previews every visual change and says when to deploy (`git push origin main` as `hie-uci`). Merge into the site, never a redo. The Home
  hero keeps its look, no sound, films play by themselves.

## Next steps

- [ ] Only if the maintainer wants it: draw what is missing, about five hours on a fast graphics card. Finished pictures are kept and need not be drawn again.
- [ ] To show the maintainer some day: the film on Home over the full width of the window instead of in its box (one class on `FilmBand` in `src/app/page.tsx`).
- [ ] Trim `STATE.md` (33 KB). From before: Mahdi's start year and position; the cats and the game (keep or not); everything once on a real phone and in Safari;
      four die photos out of proportion; questions to the lab in `STATE.md`, Open.

## Decisions made

- What is finished went live without waiting for the rest; phone and desktop may show different scenes of one chip until then, each with its own words.
- The end of the flight film keeps the die of the two oscillators whole, as it is in reality: cutting it would have meant more drawing.
- The card `crystal` was finished without the graphics card: every second picture from 2.6 s on is computed from its neighbours. Against drawn pictures the
  computed ones are as sharp and as bright, within 3 %.
- The photo of the lists shows one circuit alone (`image`); only the page of the 76–82 GHz VCO shows and explains the whole die (`wholeDie`).
- 4K, not 8K; phones 1080 x 1350; HEVC with 10 bits for the 4K file, H.264 for the rest; no AV1. The history of a public repository keeps every version.
- Key frames only where the picture moves fast (`key_seconds` in `develop.py`): a picture coded anew in a calm end shows as a small jump.

## Tried and failed

- Optical flow from each neighbour by itself, joined afterwards: edges of near things tear. Seek the motion for the middle picture itself, from both sides.
- Level metal under fixed lamps goes black when the camera moves on: it needs a card that travels with the lens (`mirrored` in `kit.py`).
- Two such cards at the same distance: only one shows, and the light jumps. `guide` keeps them apart.
- Bond wires with black cores: a lamp behind the camera never shows in them, they mirror the ceiling.
- Lamps that shine on clear glass show in it as white fields (`crystal`): it needs a wide, dim backdrop of its own.
- Films marked BT.709: brighter than their still picture in Chrome and Safari. They carry the sRGB curve now.
