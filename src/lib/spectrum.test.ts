import assert from 'node:assert/strict';
import test from 'node:test';
import { airAbsorption, axisOf, bandCentre, bandName, formatAbsorption, formatFrequency, formatWavelength, ghzAt } from './spectrum';

const near = (value: number, expected: number, relative: number) => assert.ok(Math.abs(value / expected - 1) <= relative, `${value} is not within ${relative * 100} % of ${expected}`);

test('the axis runs from 1 GHz to 1 THz and back', () => {
  assert.equal(axisOf(1), 0);
  near(axisOf(1000), 1, 1e-12);
  near(ghzAt(axisOf(56)), 56, 1e-9);
});

test('a band below the axis is cut at 1 GHz before taking its middle', () => {
  near(bandCentre([0.1, 6]), Math.sqrt(6), 1e-9);
  near(bandCentre([49, 63]), 55.56, 1e-3);
});

test('band names', () => {
  assert.deepEqual([3, 24, 28, 60, 76, 125, 200, 317].map(bandName), ['S band', 'K band', 'Ka band', 'V band', 'W band', 'D band', 'sub-THz', 'THz']);
});

// ITU-R P.676 at sea level, 15 degrees C, 7.5 g/m3: values read off the Recommendation's own figure.
test('air absorption: oxygen at 60 GHz, the window at 94 GHz, water at 22, 183 and 557 GHz', () => {
  near(airAbsorption(60), 15, 0.05);
  near(airAbsorption(94), 0.4, 0.1);
  near(airAbsorption(22.235), 0.19, 0.1);
  near(airAbsorption(183.31), 28, 0.05);
  near(airAbsorption(557), 17000, 0.05);
});

test('thin dry air at 10 km absorbs far less between the lines', () => {
  assert.ok(airAbsorption(94, 10) < airAbsorption(94) / 10);
});

test('formats', () => {
  assert.equal(formatFrequency(3.82), '3.8 GHz');
  assert.equal(formatFrequency(1000), '1 THz');
  assert.equal(formatWavelength(56), '5.35 mm');
  assert.equal(formatAbsorption(17030), '17,000 dB/km');
});
