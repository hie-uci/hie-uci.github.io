# HANDOFF — 2026-12-27

## Current state

- The December upgrade is **live** on https://hie.eng.uci.edu since 2026-12-27 (`e3c0cae`), checked on all four CDN nodes.
- Link prefetch fix also live (`334b838`): one visit sends 22 to 58 requests, before up to 217.
- **Second release the same day, live (`b49c730`):** the frequency axis on Home by scrolling, 44 paper pages, 11 topic pages,
  search titles, structured data, share cards.
- New in the live upgrade: a page per chip (14) with a die explorer and specs from its paper; four path-traced films (Home, three chip pages);
  `/spectrum`; the ghost-target experiment on the 25/75 GHz radar's page; 26 RF tool pages with shareable parameters;
  resized images; one page banner; uncropped captioned Research figures; a 404 page; three papers on Home.
- Content now follows the published records: 18 papers corrected, seven links that led to other papers, one entry is a preprint.
- Gates green on a clean build (see `STATE.md`).

## Important context

- The maintainer previews every visual change and says when to deploy; push as the `hie-uci` account (`STATE.md`, Deployment).
- Films are rendered offline, not live. Re-render with `films/README.md`; keep heavy encodes in the background.
- No AI-for-Circuit demo content here.

## Next steps

- [ ] Real phone; the search steps outside the repo (`STATE.md`, Open).
- [ ] Offered, not started: comparison with the state of the art, citations over time, all chips at one scale, page-specific
      share cards, an alumni section on Positions, moving the RF Toolbox audit table out of `STATE.md`.

## Decisions made

- Films over live 3D for the showpieces: ray tracing looks better, phones can play it, and no 3D library loads.
- The coil film ends on a three-quarter view: from straight above, the field lines are flat rays.
- The dithering step ΔΦ is the angle the 75 GHz pattern is turned by (TMTT 2026, Fig. 11b); no fitted constant.
- Die photos were cropped to the die; the untrimmed ones are in `archive/images/chips-individual/`.

## Tried and failed

- A pinned scene driven by scrolling on Home (3.5 screens): in the way of everyone who wants to read on.
- Taking ΔΦ as an electrical phase times 12: the best step came out at 6.8° instead of the paper's 7.2°.
- Camera aiming with Blender's `to_track_quat`: up to 3 px of jerk near vertical. `kit.py` builds the rotation itself.
- The sea-level absorption ridge in front of the corridor hid all the others; it now stands at the back.
