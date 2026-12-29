# Director's briefs

What the films of December 2026 share, and the story of each. Facts, papers and what is chosen by eye stand in the docstring of each
film; where this page and a docstring differ, the docstring is right. The first versions, with briefs of their own, are in git before
these.

## The house look

- **One idea per film, one take.** No cuts. The camera follows what happens (a signal, a beam, a circuit that grows) and never makes
  two moves at once. It starts close and low and ends high, with the whole subject in the picture.
- **The first picture is bright and close.** The film starts when half of it is on screen, and the reader decides within a second. No
  slow fade from black.
- **Something real at the end.** A name on the last picture, a length, or what the thing is for: a chip somebody measured, an antenna, a
  card with a chip inside.
- **Light.** Black room, one subject. Level metal shows whatever hangs where it mirrors, so a wide graded card travels with the lens
  (`mirrored`, `fade_card`); without it metal goes black as soon as the camera moves on. Bond wires mirror the ceiling: they need a
  dim golden card above. Every group of things has cards of its own (`only`). Better light, not more light: the tone curve turns
  bright copper and gold into beige.
- **Lens.** Shallow focus close up, everything that matters sharp in the last picture.
- **Move.** Built from smooth keys (`path`): speed and acceleration never jump. The last second is nearly still, because names appear there.
- **Matter.** Copper is warm and slightly worn, never orange plastic. Gold only where there is gold. Silicon and its clear layers shift
  colour with the angle of view, and only with it. Every edge has a bevel that catches a line of light.
- **Fine detail** is material, wires, bevels, light and focus. It is never more of a layout: the repository is public.
- **Waves and fields** glow, nothing else does. They are computed, or the caption says that they are not. Gold is sent, blue is received or
  is the wave in air, pale is the reference, as in the tours of the chip pages.
- **Light along a line** is allowed where it stands for a signal that is really there, with its true path, order and spacing: the crests on
  the line of `module`, the code of `pmcw`, the growing signal of `layout`. Never as decoration.
- **A wave must not look like sound.** No row of plain half circles that spread from a point: show where the wave comes from, what shapes it
  and what it meets.
- **Edges of the picture** fall to black, so the film sits in the page without a border.
- **At most three flashes a second** anywhere (WCAG 2.3.1), and no jump of light from one picture to the next.
- **Never:** particles, star fields, lens flares, rings and grids that mean nothing, spinning turntables, invented circuits passed off as real.

What a caption states is computed or measured. Heights of on-chip metal are exaggerated and the caption says so. No foundry data of any
kind: thicknesses are chosen by eye.

## 1. `flight` (14.4 s), Home

**Remember:** these are real chips, and they are tiny.

1. 0 to 2 s. In front of the bond wires of the 49–63 GHz radar, as tall as pillars. The camera passes between two of them.
2. 2 to 5 s. A rush low over the chip and through the wires on its far side.
3. 5 to 9 s. Slower, above the coils of the 25 and 75 GHz radar.
4. 9 to 14.4 s. Up and back, turning, until six chips lie on one table at one scale. Names, and a bar of 1 mm.

## 2. `pmcw` (10 s), page of the 76 GHz radar

**Remember:** a complete radar on 1.55 mm of silicon, and this is its real layout.

1. 0 to 3 s. Between the two lower pads, where the reference comes in, and with its light up between the folded lines.
2. 3 to 6 s. It splits. Gold light, with a code on it, runs through the coils of the transmitter to the right.
3. 6 to 10 s. The camera climbs backwards. The echo comes in on the left, in blue, and the whole die lies in the picture.

## 3. `module` (13 s), page of the 49–63 GHz radar

**Remember:** at 56 GHz the wave is longer than the chip that makes it.

1. 0 to 4 s. Along a row of bond wires, like the cables of a bridge, over the edge of the die.
2. 4 to 8 s. One bright spot after another runs along the copper line to the four patches of the antenna.
3. 8 to 13 s. Each leaves them as a crest. The camera backs away until chip, antenna and three crests are in the picture. Two lengths: chip 3 mm,
   crest to crest 5.3 mm.

## 4. `sixteen` (14.4 s), page of the 0.32 THz transmitter

**Remember:** sixteen sources make one beam because the chip locks them together, and that beam looks into things.

1. 0 to 4 s. Low over the radiators, over the edge of the die.
2. 4 to 8 s. Inside the silicon, cut open. The wave is torn as long as every row runs at its own pace; row after row locks, and it closes into
   one beam. The camera turns by a quarter meanwhile, so the beam runs forward.
3. 8 to 14.4 s. Out through the lens and two more of Teflon, onto a plastic card. Line by line the card shows the chip and the antenna inside.

## 5. `coil` (10 s), page of the class-D oscillator

**Remember:** the heartbeat of a radio is energy that swings between a coil and a capacitor.

1. 0 to 3 s. Low over the turns, round a corner, while the light passes from the varactors to the field and back.
2. 3 to 6 s. Over the coil: field lines rise out of the middle, fall, and rise the other way round.
3. 6 to 10 s. The camera circles outward. Coil, varactors and choke lie in the picture as on the photograph, the field at its height.

## 6. `crystal` (8.6 s), research card on devices

**Remember:** a transistor whose channel is three atoms thick.

1. 0 to 5 s. Skimming the atoms into the slot between the two gates, where light spreads over the atoms an electron's wave covers.
2. 5 to 8.6 s. Backwards out of the slot and up, until gates, dielectric and sheet are one transistor.

## 7. `layout` (8.4 s), research card on design with machine learning

**Remember:** a circuit can place and route itself.

1. 0 to 5 s. Frames of light look for the place of each part. Windings, transistors and wires grow there, both halves at once, just ahead of the camera.
2. 5 to 8.4 s. From above: a signal comes in on the left and is stronger after every stage.

The three other cards on Home are parts of `module`, `sixteen` (at twice the speed) and `coil`: `CARDS` in `develop.py`.
