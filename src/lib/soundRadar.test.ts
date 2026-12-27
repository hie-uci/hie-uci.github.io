import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fft, PERIOD, Ranger, resolution, SimulatedRoom, type Reading } from './soundRadar';

test('the FFT finds a tone in its bin and comes back unchanged', () => {
  const s = { re: Float64Array.from({ length: 256 }, (_, i) => Math.cos((2 * Math.PI * 9 * i) / 256)), im: new Float64Array(256) };
  const before = Float64Array.from(s.re);
  fft(s);
  assert.ok(Math.abs(s.re[9] - 128) < 1e-9 && Math.abs(s.re[10]) < 1e-9);
  fft(s, true);
  assert.ok(s.re.every((v, i) => Math.abs(v - before[i]) < 1e-12));
});

test('five kilohertz of sound tell 3.4 cm apart', () => assert.equal((resolution() * 100).toFixed(1), '3.4'));

test('the distance to a moving hand is right to a few centimetres', () => {
  const errors: number[] = [];
  for (const [from, to] of [[0.2, 0.6], [0.7, 0.25], [0.3, 0.9]]) {
    const [ranger, room] = [new Ranger(), new SimulatedRoom()];
    for (let i = 0; i < 60; i++) ranger.push(room.period(from));
    for (let i = 0; i <= 90; i++) {
      const d = from + ((to - from) * i) / 90;
      const got = ranger.push(room.period(d));
      if (i > 25 && got?.range != null) errors.push(Math.abs(got.range - d));
    }
  }
  errors.sort((a, b) => a - b);
  assert.ok(errors.length > 180, `${errors.length} readings`);
  assert.ok(errors[errors.length >> 1] < 0.03, `median ${errors[errors.length >> 1]}`);
  assert.ok(errors[Math.floor(errors.length * 0.9)] < 0.06, `90th percentile ${errors[Math.floor(errors.length * 0.9)]}`);
});

test('a room in which nobody moves gives no reading', () => {
  for (const seed of [5, 77, 4242]) {
    const [ranger, room] = [new Ranger(), new SimulatedRoom(seed)];
    let got: Reading | null = null;
    for (let i = 0; i < 400; i++) {
      got = ranger.push(room.period(0.5));
      if (i > 260) assert.equal(got?.range, null, `seed ${seed}, period ${i}`);
    }
  }
});

test('the worklet hands over blocks of one sweep', () => {
  const code = readFileSync('public/worklets/sound-radar.js', 'utf8');
  assert.deepEqual([...new Set(code.match(/\b\d{4}\b/g))], [String(PERIOD)]);
});
