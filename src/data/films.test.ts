import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

/** Pictures a second of an MP4 with one track, from its own table of times. */
function picturesPerSecond(path: string): number {
  const file = readFileSync(path);
  const timescale = file.readUInt32BE(file.indexOf('mdhd') + 16);
  const table = file.indexOf('stts');
  let pictures = 0;
  let ticks = 0;
  for (let i = 0; i < file.readUInt32BE(table + 8); i++) {
    const count = file.readUInt32BE(table + 12 + 8 * i);
    pictures += count;
    ticks += count * file.readUInt32BE(table + 16 + 8 * i);
  }
  return (pictures * timescale) / ticks;
}

// Two slower films in sight make Chrome draw the whole page at 30 pictures a second, and it stays there after they have stopped.
test('every film on a card has 60 pictures a second', () => {
  const films = readdirSync('public/films').filter((name) => /^card-.*\.mp4$/.test(name));
  assert.equal(films.length, 5);
  for (const name of films) assert.equal(Math.round(picturesPerSecond(`public/films/${name}`)), 60, `${name}; see films/cards.py, encode`);
});
