import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Pace } from './pace';

/** Runs a screen whose picture takes `time(share)` seconds and tells which share it ends with. */
function endsWith(time: (share: number) => number): number {
  const pace = new Pace();
  let share = 1;
  for (let i = 0; i < 400 && share > 0; i++) share = pace.step(time(share)) ?? share;
  return share;
}

test('fast graphics keep every point', () => {
  assert.equal(endsWith(() => 1 / 60), 1);
  assert.equal(endsWith(() => 1 / 120), 1);
});

test('graphics that are slow because of the many points get fewer, as few as needed', () => {
  const share = endsWith((s) => 0.004 + 0.032 * s * s);
  assert.ok(share < 1 && share >= Pace.LEAST, `${share}`);
  assert.ok(0.004 + 0.032 * share * share <= Pace.LATE, `${share}`);
});

test('a phone that saves power shows 30 pictures a second anyway, and keeps its sharpness', () => {
  assert.equal(endsWith(() => 1 / 30), 1);
});

test('graphics that just do not get there keep moving with half the sharpness', () => {
  assert.equal(endsWith((s) => 0.02 + 0.06 * s * s), Pace.LEAST);
});

test('hopeless graphics are told so within one flight of two seconds', () => {
  assert.equal(endsWith((s) => 0.05 + 0.15 * s * s), 0);
  const pace = new Pace();
  let [share, spent] = [1, 0];
  while (share > 0 && spent < 9) {
    const time = 0.05 + 0.15 * share * share;
    spent += time;
    share = pace.step(time) ?? share;
  }
  assert.ok(spent < 2, `${spent} s`);
});
