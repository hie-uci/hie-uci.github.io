# HANDOFF — 2026-12-27, night

## Current state

- **Live** on https://hie.eng.uci.edu: `main` at `c531a66` (second release of the day).
- **Not deployed:** branch `feature/ideas-merge`, local commits only, nothing pushed. Preview: `npm run dev`, http://localhost:3000.
- New since the last handoff, asked for by the maintainer: the chips' 3D part made anew (a tour of every part of all 14 chips, with
  path-traced pictures), and `/topics/` as a page of its own, "Explore" in the menu, that tells the eleven experiments as one story.
- On the branch before that: the new logo; eleven chips on a fingertip; the paper sky on `/spectrum`; a playable figure on each topic
  page; the scroll clock on Home; news of 2026; corrected numbers. Table in `STATE.md`, "Added on this branch".
- Gates: see `STATE.md`, "Quality gates".

## Important context

- The maintainer previews every visual change and says when to deploy (`git push origin main` as `hie-uci`, after merging the branch).
- They want changes merged into the existing site, never a redo. Dropped by them the same day: a beam on the Home hero that followed
  the pointer, and everything with sound. A test keeps the figures silent.
- 3D models come from the published die photos and papers only. Layout databases and process data stay out.
- Every sentence of a tour has a source in the maintainer's notes, and was read against the paper by a second reader who did not write it.

## Next steps

- [ ] **Next session, asked for by the maintainer:** take shapes from the lab's own layout files, where they exist, to correct and complete
      the 3D models. The plan, the list of files and the limits are in the maintainer's private notes, not here. Two rules for this public
      repository: no process data in any form, and nothing taken from a layout is pushed without an explicit yes.
- [ ] **Do not deploy yet** (maintainer, 2026-12-27): this branch goes live together with the layout round. Then ask once more before
      merging into `main` and pushing.
- [ ] Still to be decided by the maintainer: the cats (`/topics/terahertz/`) and whether the game on `/topics/ai-circuit-design/` may stay.
- [ ] Everything once on a real phone. Safari's engine has seen the new parts, not a real Safari.
- [ ] Four die photos are not in proportion (88 GHz oscillator 30 % too tall, 76–82 GHz VCO 11 % and class-D VCO 5 % too wide,
      0.48 THz doubler 7 % too wide). The 3D models have the right proportions. A better scan from the authors would fix both.
- [ ] Questions to the lab in `STATE.md`, Open. Then trim `STATE.md` (over 15 KB): the RF Toolbox audit table could move out.

## Decisions made

- The eleven experiments are a story page, not RF Toolbox tools: the toolbox is for people who design, the experiments are for people
  who want to understand. The toolbox and the Teaching page link to them.
- Two kinds of picture for the chips: path-traced stills where the camera rests, a live three.js view where it moves. The live view
  alone was not good enough; stills alone could not fly or be turned by hand.
- A tour says each thing twice: in plain words, and in one line for circuit designers.
- Logo: number 1 of ten. Numbers 2 (antenna i) and 7 (floorplan) are kept in `archive/images/logo/ideas/`.

## Tried and failed

- Lighting the chosen part from a list of rectangles in the shader: six at most, and some parts have 35. Now a small light map.
- Tone mapping by a fitted curve instead of Blender's AgX table: visibly different colours when the still takes over from the live view.
- Sizing the tour's words for a tall screen only: on a 1366 × 650 laptop they ran into the buttons. They now scale with the stage.
- Blaming one 333 ms stall on the page: it came from a machine busy with background jobs. Measure the cost per frame with the display
  limit off (`--disable-frame-rate-limit --disable-gpu-vsync`).
- `camera.setViewOffset(1, 1, ...)` in three.js sets the aspect ratio to 1. Pass the real one.
