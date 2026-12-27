# Director's briefs

Written before the films. Where a finished film departs from its brief (`coil` ends on a three-quarter view, `sixteen` shows
the wave on a cut through the silicon), the docstring of the film is right.

Four short films for the lab's website, written in Python and path-traced with Cycles (`kit.py`).
No sound, no text in the picture: headline, labels and scale bars are HTML set over the last frame.

## The house look

- **One idea per film, one move per shot.** Black room, one subject, light that has a reason.
- **Light.** World is black. One long thin strip card draws the edges; it, not the camera, does the reveal.
  One cool rim from behind, one weak large card from above. Cards stay fixed in the world while the camera
  moves, or make a single sweep. Nothing is evenly lit; 70 to 90 % of a frame is near black at the start and
  about half at the end, so the last frame reads clearly on a web page. No ambient fill.
- **Lens.** 85 to 200 mm. Shallow focus in macro (a tenth to a fifth of the subject sharp), everything
  that matters sharp in the last frame.
- **Move.** Eased with `smooth`, never linear, never two moves at once, no spin. The last 1.5 s are nearly
  still: camera drift under half a degree a second, light settled.
- **Matter.** Copper is warm and slightly worn, never orange plastic. Gold only where there is gold (pads,
  bond wires, bumps). Silicon and passivation shift colour with angle (`film_nm`), and only with angle.
  Every edge has a bevel that catches a line of light; every large face has a little `grain`.
- **Waves and fields** are the only things that glow. Thin, few, one hue each: UCI blue (0.0, 0.39, 0.64
  linear-ish, push brighter for emission) and UCI gold (1.0, 0.64, 0.0). They light the metal near them.
- **Last frame** is composed as a still photograph that could be printed: subject in the lower or right
  60 %, clean dark space for HTML labels, wide and tall cuts each with their own framing.
- **Edges of the frame** fall to black (0.01 or less) so the film sits in the page without a border.
- **Never:** glowing lines racing along circuit traces, particles, star fields, lens flares, HUD rings,
  rainbow wafers, bloom haze, floating grids, spinning turntables, invented circuitry passed off as real.

Physics: what a caption states must be computed or measured, from the paper named in the brief. Heights of
on-chip metal are exaggerated and the caption says so. No foundry layer data of any kind: thicknesses are
chosen by eye. The repository is public.

## 1. `pmcw`: one chip, one radar (10 s)

**Where:** top of the page of the 76 GHz Doppler-assisted PMCW radar. **Remember:** a complete radar on
1.55 mm of silicon, and this is the real layout.

**Subject.** The 1.55 mm × 1 mm die, rebuilt from its photograph (`radar_DAPMCW.png`, 0.75 µm per pixel):
seal ring, pad frame, supply rails, the row of transformers in PMCW RX and PMCW TX, the two ×3 triplers with
their folded lines, the buffer below them, the Doppler receiver. Trace what is visible; where a label covers
metal, continue what is visible on both sides and add nothing.

**Shots.**
1. 0 to 2.5 s. Black. The strip card slides in from behind and the pad row lights one pad after another, seen
   at 8° above the surface through 135 mm, focus on the third pad. We do not know yet what this is.
2. 2.5 to 6.5 s. The camera glides along the signal path, low and close: receiver transformers, triplers, transmitter.
   Copper turns rise out of soft focus, pass, fall back into it. The dark violet surface goes green at the far edge
   as the angle changes.
3. 6.5 to 10 s. One crane move up to straight above, focal length growing to 180 mm, until the die fills the
   frame exactly as in the photograph. Everything sharp. Light evens out to a photographer's copy stand,
   with one last soft gradient across the surface.

**Anchors:** centres of PMCW RX, PMCW TX, tripler, buffer, Doppler RX, and the two bottom corners (scale bar 1.55 mm).

## 2. `module`: the wave is longer than the chip (12 s)

**Where:** Home, a band above the row of chip photographs. **Remember:** at 56 GHz one wavelength, 5.35 mm,
is longer than the 3 mm chip that makes it.

**Subject.** The published 49–63 GHz radar module (JSSC 2025, doi 10.1109/JSSC.2025.3556649): a 3 × 1.5 mm
die, 150 µm thick, lying in the gap between two antenna boards on a carrier; gold bond wires from die to boards;
on each side two antenna lines of four series-fed copper patches (two TX, two RX). Take board material, dimensions
and wire positions from the paper's text and figures; what the paper does not give, take from the site's own patch
model in `src/lib/patchAntenna.ts` and list it in the film's docstring.

**Shots.**
1. 0 to 4 s. A row of bond wires, huge, like the cables of a bridge at night. 150 mm lens at board height, focus pulls slowly
   from the nearest wire to the farthest. A warm strip runs along their arches.
2. 4 to 7 s. The same move continues over the wires; the die edge appears between them, thin and dark, then its surface with a
   quiet colour shift. The scale is still a riddle.
3. 7 to 12 s. The camera backs away and up to a three-quarter view; copper patches enter on both sides. From one antenna
   line a single blue wavefront lifts off, then the next, each a thin curved shell, at true wavelength spacing against the
   module. The far field follows the four-element array factor. They fade before the frame edge. Hold: module, and two or three wavefronts
   above it.

**Anchors:** die corners along the 3 mm side, two neighbouring wave crests (5.35 mm apart), a patch, a bond wire.

## 3. `sixteen`: sixteen sources, one beam (12 s)

**Where:** top of the page of the 320 GHz transmitter. **Remember:** sixteen sources make one beam because the
chip locks them together.

**Subject.** The 320 GHz SiGe transmitter (JSSC 2015, doi 10.1109/JSSC.2015.2471847): a 4 × 4 array of on-chip
radiators at 220 µm pitch on a 1.6 × 1.3 mm die, radiating out of the BACK of the chip through a silicon lens
about 1 cm across. Model the radiator cell from the paper's figure and the die photo.

**Shots.**
1. 0 to 4 s. Low over the field of radiators, 120 mm. Each cell breathes with its own faint blue light, each at its
   own pace; reflections in the metal between them flicker without order.
2. 4 to 7 s. From the corner where the phase-locked loop sits, order spreads: row after row falls into step, until the
   whole field pulses as one. The camera begins to sink past the edge of the die.
3. 7 to 12 s. We are below. The die is a thin dark line, under it the lens, a large polished dark dome that
   catches the strip light along its rim. Out of the lens comes one narrow beam, straight down: thin crests one behind
   the other inside a cone of the measured width, brightest on axis. Hold with the whole assembly in frame.

Silicon is opaque to the eye and clear to the wave: keep the lens dark and reflective, and let only the beam's
crests show faintly through it. Beam shape from the paper's measured beamwidth, or the array factor for 4 × 4 at 220 µm
pitch in silicon; say which in the docstring.

**Anchors:** die, lens, beam axis at two crests, one radiator, the PLL corner.

## 4. `coil`: what an oscillator does (10 s)

**Where:** top of the page of the 3.1–4.7 GHz class-D VCO. **Remember:** the heartbeat of a radio is energy swinging
between a coil and a capacitor.

**Subject.** The chip's octagonal inductor, traced from its photograph (turn count, crossing and feed exactly as on the die), with
the varactor bank at its feed and the long choke around it, on its piece of silicon. Built large.

**Shots.**
1. 0 to 3 s. Inside the coil, looking along its turns at metal height, 100 mm. Copper walls curve away into the dark. Only the edges are lit.
2. 3 to 7 s. The current swings: field lines rise through the middle, bend over the turns and close outside. They are few (12 to 20)
   and thin, their brightness follows the current; half a cycle later they collapse and rise the other way round. The metal takes a
   faint blue light from them. When the field is gone, the varactor bank glows gold for a moment: the energy is there now.
   One full cycle takes about 3 s.
3. 7 to 10 s. The camera climbs out through the open centre and looks straight down: coil, varactor bank and choke lie in the frame
   as on the photograph, the field breathing at a low level.

Field lines: Biot–Savart law over the drawn turns with uniform current, integrated numerically; no sketching. Magnetic and electric
energy a quarter period apart (coil ∝ cos², varactors ∝ sin²).

**Anchors:** coil, varactor bank, choke, a field line's top.
