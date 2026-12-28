# HANDOFF — 2026-12-28

## Current state

- **Live** on https://hie.eng.uci.edu: `main`, sixth release of 2026-12-27 (`feature/cards-play` merged). What the six
  brought: `STATE.md`, top and "Added in the third release".
- 2026-12-28: Mahdi Alesheikh moved to the PhD alumni on `/team` (branch `feature/team-alumni`, fast-forwarded into `main`).
- Newest: on Home every research card plays as soon as it is seen, rests 2.4 s on its last picture and starts again. All five films have
  60 pictures a second, and so has the page while they play, on a desktop and on a six times slower phone.
- Nothing is being rendered. A dev server may still run on port 3000.
- Never checked on a real phone or in a real Safari: anything of 2026-12-27.

## Important context

- The maintainer previews every visual change and says when to deploy (`git push origin main` as `hie-uci`, after merging the branch).
- They want changes merged into the existing site, never a redo. Dropped by them the same day: a beam on the Home hero that followed
  the pointer, and everything with sound. A test keeps the figures silent.
- What a 3D model may show and what never leaves the lab: `STATE.md`, "What a 3D chip may show".
- Every sentence of a tour has a source in the maintainer's notes, and was read against the paper by a second reader who did not write it.
  A fresh critic compared words, boxes, photos and pictures of the new models; its findings are worked in.
- A chip without a paper shows no more than its photograph (maintainer): the MEMS TIA has no tour, the 50–60 GHz radar a traced model.

## Next steps

- [ ] Mahdi's card on `/team`: start year and present position, from the maintainer.
- [ ] For the maintainer to decide: the cats (`/topics/terahertz/`) and the game on `/topics/ai-circuit-design/` (both live for now);
      a layout-based model of the 50–60 GHz radar, which has no paper; the four card films drawn at 24 pictures a second drawn anew at 60
      (they repeat pictures now).
- [ ] Everything once on a real phone and in Safari.
- [ ] Eight older films in H.264 level 4.2 instead of 5.0, for old phones.
- [ ] Four die photos are not in proportion (88 GHz oscillator 30 % too tall, 76–82 GHz VCO 11 % and class-D VCO 5 % too wide, 0.48 THz
      doubler 7 % too wide). A better scan from the authors would fix them.
- [ ] Questions to the lab in `STATE.md`, Open. Then trim `STATE.md` (30 KB): the RF Toolbox audit table could move out.

## Decisions made

- Research cards on Home: all play while in sight, none waits for a hover or for its turn (maintainer).
- Two kinds of picture for the chips: path-traced stills where the camera rests, a live three.js view where it moves.
- A tour says each thing twice, in plain words and in one line for circuit designers; its box covers the block with the frame the paper
  prints round it; a camera may look down more steeply (`lean`) where lines would hide the part.
- The eleven experiments are a story page, not RF Toolbox tools; the toolbox and the Teaching page link to them.
- Logo: number 1 of ten. Numbers 2 (antenna i) and 7 (floorplan) are kept in `archive/images/logo/ideas/`.

## Tried and failed

- One film at a time on the research cards: those that waited looked as if they needed a click.
- Two films of 24 pictures a second side by side: Chrome drew the whole page at 30, also after they had stopped. It was not the page's work
  (1 ms a picture). A time base of 60 in the file cures it, even with repeated pictures.
- A rounded edge of one width for every solid turned thin outlines inside out; `bevelOf` follows the narrowest place of each shape.
- Lighting a part from a list of rectangles in the shader: six at most, some parts have 35. Now a small light map.
- Tone mapping by a fitted curve instead of Blender's AgX table: the colours jumped when the still took over from the live view.
- `camera.setViewOffset(1, 1, ...)` in three.js sets the aspect ratio to 1. Pass the real one.
