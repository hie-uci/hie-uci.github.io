import assert from 'node:assert/strict';
import test from 'node:test';
import { justifiedRows } from './justifiedRows';

const sums = (ratios: number[], starts: number[]) =>
  starts.map((s, i) => ratios.slice(s, starts[i + 1] ?? ratios.length).reduce((a, b) => a + b, 0));

test('equal pictures fall into equal rows', () => {
  assert.deepEqual(justifiedRows([1, 1, 1, 1, 1, 1], 3), [0, 3]);
});

test('no orphan: seven squares at three a row do not end with a row of one', () => {
  const ratios = Array<number>(7).fill(1);
  assert.ok(Math.min(...sums(ratios, justifiedRows(ratios, 3))) >= 2);
});

test('a panorama gets a row of its own', () => {
  assert.deepEqual(justifiedRows([1.5, 1.5, 6, 1.5, 1.5], 3), [0, 2, 3]);
});

test('no pictures, no rows; one picture, one row', () => {
  assert.deepEqual(justifiedRows([], 3), []);
  assert.deepEqual(justifiedRows([1.3], 3), [0]);
});
