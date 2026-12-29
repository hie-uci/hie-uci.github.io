import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { needsSharp, playsSharp } from './filmFile';

const real = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
const EASY = { supported: true, smooth: true, powerEfficient: true };

afterEach(() => real && Object.defineProperty(globalThis, 'navigator', real));

/** Puts a browser in place that gives this answer about the sharp film and tells this about its line. */
function browser(answer: object | Error | null, connection?: object): void {
  const mediaCapabilities = answer && { decodingInfo: () => (answer instanceof Error ? Promise.reject(answer) : Promise.resolve(answer)) };
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { mediaCapabilities, connection } });
}

test('only a band that shows more points than the small film has asks for the sharp one', () => {
  assert.equal(needsSharp(1216, 'wide'), false); // Home, ordinary screen
  assert.equal(needsSharp(1920, 'wide'), false); // a chip page, ordinary screen
  assert.equal(needsSharp(2 * 1216, 'wide'), true); // Home, sharp screen
  assert.equal(needsSharp(3 * 430, 'tall'), false); // a phone, whose cut has one size
});

test('the sharp film goes to a machine that decodes it with ease, on a line that carries it', async () => {
  const cases: [string, boolean, ...Parameters<typeof browser>][] = [
    ['Safari, which tells nothing about the line', true, EASY],
    ['Chrome on a fast line', true, EASY, { effectiveType: '4g', saveData: false }],
    ['decoded by the processor alone', false, { ...EASY, powerEfficient: false }],
    ['stutters', false, { ...EASY, smooth: false }],
    ['cannot decode it', false, { supported: false, smooth: false, powerEfficient: false }],
    ['asked to save data', false, EASY, { effectiveType: '4g', saveData: true }],
    ['slow line', false, EASY, { effectiveType: '3g' }],
    ['does not take the question', false, new TypeError('no')],
    ['an old browser', false, null],
  ];
  for (const [name, expected, ...how] of cases) {
    browser(...how);
    assert.equal(await playsSharp(), expected, name);
  }
});
