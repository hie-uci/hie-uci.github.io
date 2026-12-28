# HANDOFF — 2026-12-27, night

## Current state

- **Live** on https://hie.eng.uci.edu: `main`, fourth release of the day (`feature/home-order` merged); nothing waits.
- Home, asked for by the maintainer: the chips come first, with a path-traced flight over three of them that ends on six at one scale,
  each name a link; five short films on the research cards, one at a time; the tutorials near the end; the line drawings beside the
  headings only on the chip pages. What plays when: `STATE.md`, "Code". Not checked on a real phone or in a real Safari.
- Third release, asked for by the maintainer: a tour of every part of 13 chips with path-traced pictures; `/topics/` as "Explore" in the
  menu; the new logo; eleven chips on a fingertip; the paper sky on `/spectrum`; a playable figure on each topic page; the scroll clock
  on Home; news of 2026; corrected numbers. Table in `STATE.md`, "Added in the third release".
- Six of the 3D models were made anew and are closer to the real chips; the others are traced from their photos. How they are made is in
  the maintainer's private notes.
- Gates: see `STATE.md`, "Quality gates".

## In work: branch `feature/smoother-film` (2026-12-27, night, not deployed)

- The maintainer asked for smoother motion without a change to the design, and found the AI card's film "毫无章法": devices must look like
  real transistors, transformers and inductors, and placement and routing must follow how such circuits are laid out.
- Done: `films/amplifier.py` (the drawing: GSG pads, input transformer, transistor pair, spiral loads, series capacitors, second pair,
  output transformer, all mirrored about the axis), the new film `layout` in `films/cards.py` (60 a second), `flight.py` at 60 a second,
  the live view's opening in short steps. Longest block on a six times slower processor: 378 to 127 ms and 326 to 109 ms.
- Left: encode both films, look at them, all gates, show the maintainer, deploy after their yes. Then perhaps the other card films at 60.

## Important context

- The maintainer previews every visual change and says when to deploy (`git push origin main` as `hie-uci`, after merging the branch).
- They want changes merged into the existing site, never a redo. Dropped by them the same day: a beam on the Home hero that followed
  the pointer, and everything with sound. A test keeps the figures silent.
- What a 3D model may show and what never leaves the lab: `STATE.md`, "What a 3D chip may show".
- Every sentence of a tour has a source in the maintainer's notes, and was read against the paper by a second reader who did not write it.
  A fresh critic compared words, boxes, photos and pictures of the new models; its findings are worked in.
- A chip without a paper shows no more than its photograph (maintainer): the MEMS TIA has no tour, the 50–60 GHz radar a traced model.

## Next steps

- [ ] Live for now, still for the maintainer to decide: the cats (`/topics/terahertz/`) and the game on `/topics/ai-circuit-design/`.
- [ ] Everything once on a real phone. Safari's engine has seen the new parts, not a real Safari.
- [ ] Four die photos are not in proportion (88 GHz oscillator 30 % too tall, 76–82 GHz VCO 11 % and class-D VCO 5 % too wide,
      0.48 THz doubler 7 % too wide). The 3D models have the right proportions. A better scan from the authors would fix both.
- [ ] Questions to the lab in `STATE.md`, Open. Then trim `STATE.md` (over 15 KB): the RF Toolbox audit table could move out.

## Decisions made

- A tour's box covers a block together with the frame that the paper prints round it on the photo.
- A camera may look down more steeply (`lean`) where lines would hide the part, and a name tag may be told where to point (`mark`).
- The eleven experiments are a story page, not RF Toolbox tools: the toolbox is for people who design, the experiments are for people
  who want to understand. The toolbox and the Teaching page link to them.
- Two kinds of picture for the chips: path-traced stills where the camera rests, a live three.js view where it moves. The live view
  alone was not good enough; stills alone could not fly or be turned by hand.
- A tour says each thing twice: in plain words, and in one line for circuit designers.
- Logo: number 1 of ten. Numbers 2 (antenna i) and 7 (floorplan) are kept in `archive/images/logo/ideas/`.

## Tried and failed

- Two stops for two things that lie side by side (the class-D oscillator's transistors and its buffer): the same picture twice. Now one.
- A rounded edge of one width for every solid: on lines narrower than twice that, the outline turned inside out and three.js filled the
  opening of the ring. `bevelOf` now follows the narrowest place of each shape, for the page and for the path-traced pictures.
- Lighting the chosen part from a list of rectangles in the shader: six at most, and some parts have 35. Now a small light map.
- Tone mapping by a fitted curve instead of Blender's AgX table: visibly different colours when the still takes over from the live view.
- Sizing the tour's words for a tall screen only: on a 1366 × 650 laptop they ran into the buttons. They now scale with the stage.
- `camera.setViewOffset(1, 1, ...)` in three.js sets the aspect ratio to 1. Pass the real one.
