import assert from 'node:assert/strict';
import test from 'node:test';
import { angleGrid, spectrum, summarize, type Weights } from './ditheredArray';

// Every expected value is printed in X. Liu, Z. Zhang, H. Aghasi, IEEE TMTT 2026, doi 10.1109/TMTT.2026.3682175.
const ANGLES = angleGrid(90, 0.02);
const BOTH: Weights = { low: 1, high: 1, plain: 1, dithered: 0 };
const TWO_SHOTS: Weights = { low: 1, high: 1, plain: 0, dithered: 1 };
const THREE_SHOTS: Weights = { low: 1, high: 1, plain: 1, dithered: 1 };
const run = (w: Weights, step: number, target = 0) => summarize(ANGLES, spectrum(ANGLES, target, step, w), target);
const near = (value: number, expected: number, tolerance: number) => assert.ok(Math.abs(value - expected) <= tolerance, `${value} is not within ${tolerance} of ${expected}`);

test('one shot, both bands: 8.8 degrees and ghosts 3 to 5 dB down (Sec. II-D, II-E)', () => {
  const s = run(BOTH, 0);
  near(s.widthDeg, 8.8, 0.3);
  assert.ok(s.ghostDb < -3 && s.ghostDb > -5);
});

test('two shots: ghosts at each step of Fig. 7, resolution 6.08 degrees', () => {
  for (const [step, db] of [[4.5, -8.5], [6, -9.6], [7.5, -4.5]]) near(run(TWO_SHOTS, step).ghostDb, db, 0.15);
  near(run(TWO_SHOTS, 6).widthDeg, 6.08, 0.05);
});

test('three shots: ghosts at each step of Fig. 8, beamwidth 4.96 degrees (Fig. 11d)', () => {
  for (const [step, db] of [[5.7, -13.2], [7.2, -15], [8.7, -8.4]]) near(run(THREE_SHOTS, step).ghostDb, db, 0.15);
  near(run(THREE_SHOTS, 7.2).widthDeg, 4.96, 0.05);
});

test('three shots: the ghosts are weakest at a step of 7.2 degrees (Fig. 10)', () => {
  let best = { step: 0, ghost: 0 };
  for (let step = 0; step <= 12; step += 0.1) {
    const ghost = run(THREE_SHOTS, step).ghostDb;
    if (ghost < best.ghost) best = { step, ghost };
  }
  near(best.step, 7.2, 0.11);
  near(run(THREE_SHOTS, 11).ghostDb, 0, 0.1);
});

test('off to the side a full-strength ghost stands where Fig. 9 marks it', () => {
  for (const [target, ghost] of [[13.5, -61.3], [23.5, -45.6], [33.5, -34.1]]) {
    const s = run(THREE_SHOTS, 7.2, target);
    near(s.ghostDeg, ghost, 0.3);
    near(s.ghostDb, 0, 0.05);
  }
});

test('one band alone cannot tell the target from its ghosts', () => {
  near(run({ ...BOTH, high: 0 }, 0).ghostDb, 0, 0.01);
  near(run({ ...BOTH, low: 0 }, 0).ghostDb, 0, 0.01);
});
