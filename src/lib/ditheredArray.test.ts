import assert from 'node:assert/strict';
import test from 'node:test';
import { angleGrid, spectrum, summarize, type Weights } from './ditheredArray';

const ANGLES = angleGrid(90, 0.025);
const BOTH: Weights = { low: 1, high: 1, plain: 1, dithered: 0 };
const TWO_SHOTS: Weights = { low: 1, high: 1, plain: 0, dithered: 1 };
const THREE_SHOTS: Weights = { low: 1, high: 1, plain: 1, dithered: 1 };
const run = (w: Weights, step: number, target = 0) => summarize(ANGLES, spectrum(ANGLES, target, step, w), target);
const near = (value: number, expected: number, tolerance: number) => assert.ok(Math.abs(value - expected) <= tolerance, `${value} is not within ${tolerance} of ${expected}`);

/** The step with the weakest ghost, by brute force. */
function bestStep(w: Weights): number {
  let best = { step: 0, ghost: 0 };
  for (let step = 0; step <= 12; step += 0.1) {
    const ghost = run(w, step).ghostDb;
    if (ghost < best.ghost) best = { step, ghost };
  }
  return best.step;
}

// Expected values: Liu, Zhang, Aghasi, IEEE TMTT 2026, Sec. II-D/E, Figs 7, 8, 10 and Sec. IV-B.
test('one shot, both bands: 8.8 degrees and ghosts 3 to 5 dB down', () => {
  const s = run(BOTH, 0);
  near(s.widthDeg, 8.8, 0.35);
  assert.ok(s.ghostDb < -3 && s.ghostDb > -5);
});

test('two shots: best step 6 degrees, resolution 6.08 degrees', () => {
  near(bestStep(TWO_SHOTS), 6, 0.15);
  near(run(TWO_SHOTS, 6).widthDeg, 6.08, 0.1);
});

test('three shots: best step 7.2 degrees, ghosts 15 dB down, resolution 5.1 degrees', () => {
  near(bestStep(THREE_SHOTS), 7.2, 0.15);
  near(run(THREE_SHOTS, 7.2).ghostDb, -15, 0.8);
  near(run(THREE_SHOTS, 7.2).widthDeg, 5.1, 0.15);
});

test('three shots without a step: 10.6 dB; too large a step brings a ghost back to full strength', () => {
  near(run(THREE_SHOTS, 0).ghostDb, -10.6, 0.2);
  near(run(THREE_SHOTS, 11).ghostDb, 0, 0.3);
});

test('one band alone cannot tell the target from its ghosts', () => {
  near(run({ ...BOTH, high: 0 }, 0).ghostDb, 0, 0.01);
  near(run({ ...BOTH, low: 0 }, 0).ghostDb, 0, 0.01);
});

test('the peak stays on the target when the target is off to the side', () => {
  const p = spectrum(ANGLES, 13.5, 7.2, THREE_SHOTS);
  near(ANGLES[p.indexOf(1)], 13.5, 0.03);
});

test('at 33.5 degrees a full-strength ghost mirrors the target: the field-of-view limit', () => {
  const s = run(THREE_SHOTS, 7.2, 33.5);
  near(s.ghostDb, 0, 0.1);
  near(s.ghostDeg, -33.5, 1);
});
