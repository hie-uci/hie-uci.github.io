# HANDOFF — 2026-12-27, evening

## Current state

- **Live** on https://hie.eng.uci.edu: `main` at `c531a66` (second release of the day).
- **Not deployed:** branch `feature/ideas-merge`, local commits only, nothing pushed. It adds to the existing pages and corrects
  confirmed errors; no page, address or text was removed. Preview: `npm run dev`, http://localhost:3000.
- On the branch: the new logo; 14 chips in 3D; eleven chips on a fingertip; the paper sky on `/spectrum`; a playable figure on each
  topic page; the scroll clock on Home; news of 2026; corrected numbers. Table in `STATE.md`, "Added on this branch".
- Gates green: lint, types, 133 tests, build.

## Important context

- The maintainer previews every visual change and says when to deploy (`git push origin main` as `hie-uci`, after merging the branch).
- They want changes merged into the existing site, never a redo. Dropped by them the same day: a beam on the Home hero that followed
  the pointer, and everything with sound. A test keeps the figures silent.
- 3D models come from the published die photos and papers only. Layout databases and process data stay out.

## Next steps

- [ ] The maintainer looks at the branch, decides on the cats (`/topics/terahertz/`) and the AI game (`/topics/ai-circuit-design/`),
      and says whether to deploy.
- [ ] Everything once on a real phone. Safari's engine has seen the fingertip and the figures, not a real Safari.
- [ ] Questions to the lab in `STATE.md`, Open. Then trim `STATE.md` (over 15 KB): the RF Toolbox audit table could move out.

## Decisions made

- Logo: number 1 of ten, the old idea redrawn (a chip as the dot of the i). Numbers 2 (antenna i) and 7 (floorplan) are kept in
  `archive/images/logo/ideas/`. Between 1024 and 1100 px the menu leaves room for the chip alone.
- The fingertip runs on WebGL 2 and not on a 2D canvas: 1.4 to 2.4 ms a frame against 4 to 7.4 ms (M3 Max, 1728 x 1000 at 2x).
- A flight changes the size by at most 6% a frame; at 13% it looked like jumping.

## Tried and failed

- Blaming one 333 ms stall of the first opening on the page: it came from a machine busy with background jobs. Measure the cost per
  frame with the display limit off (`--disable-frame-rate-limit --disable-gpu-vsync`) instead.
- `camera.setViewOffset(1, 1, ...)` in three.js: it sets the aspect ratio to 1. Pass the real one.
- Taking the fingerprint's edge from the plain picture: the ridges broke off at the rim. The picture now holds ridges (alpha) and
  ink (colour) apart.
