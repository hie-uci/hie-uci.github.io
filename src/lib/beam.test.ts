import assert from 'node:assert/strict';
import { test } from 'node:test';
import { elementPositions, focusPhases, gainAt, reachable } from './beam';

const WAVE = 44;
const CENTRE = { x: 720, y: 840 };
const elements = elementPositions(CENTRE, WAVE);
const steer = (deg: number, r = 560) => ({ x: CENTRE.x + r * Math.sin((deg * Math.PI) / 180), y: CENTRE.y - r * Math.cos((deg * Math.PI) / 180) });

test('all waves are in step at the focus and nowhere stronger', () => {
  for (const deg of [-70, -30, 0, 25, 60]) {
    const focus = steer(deg);
    const phases = focusPhases(elements, focus, WAVE);
    assert.ok(Math.abs(gainAt(focus, elements, phases, WAVE) - 1) < 1e-9);
    for (let d = -88; d <= 88; d += 2) assert.ok(gainAt(steer(d), elements, phases, WAVE) <= 1 + 1e-9);
  }
});

test('a beam to the side has no twin on the other side', () => {
  for (const deg of [55, 70, 78]) {
    const phases = focusPhases(elements, steer(deg), WAVE);
    let twin = 0;
    for (let d = -88; d <= -30; d += 1) twin = Math.max(twin, gainAt(steer(d), elements, phases, WAVE));
    assert.ok(twin < 0.2, `steered to ${deg}°, the other side still gets ${twin.toFixed(2)}`);
  }
});

test('the half-power beam width at broadside is that of eight elements, 0.886 λ / (N d)', () => {
  const phases = focusPhases(elements, steer(0, 1e6), WAVE);
  let edge = 0;
  while (gainAt(steer(edge, 1e6), elements, phases, WAVE) > 0.5) edge += 0.01;
  const expected = (0.886 / (8 * 0.43)) * (180 / Math.PI);
  assert.ok(Math.abs(2 * edge - expected) < 0.4, `${(2 * edge).toFixed(2)}° against ${expected.toFixed(2)}°`);
});

test('the array is not asked to look along itself', () => {
  const p = reachable({ x: 1300, y: 900 }, CENTRE);
  assert.ok(Math.atan2(1300 - CENTRE.x, CENTRE.y - p.y) <= (80 * Math.PI) / 180 + 1e-9);
  assert.deepEqual(reachable({ x: 700, y: 200 }, CENTRE), { x: 700, y: 200 });
});
