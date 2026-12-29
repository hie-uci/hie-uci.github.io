import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { SHARP_CODEC } from '../lib/filmFile';
import { FILM_SIZE, films, SHARP_SIZE, type FilmCut, type FilmId } from './films';

const FOLDER = 'public/films';
const CARDS = ['radar', 'thz', 'oscillator', 'layout', 'crystal'];
const CUTS = Object.keys(FILM_SIZE) as FilmCut[];
const bands = (Object.keys(films) as FilmId[]).flatMap((id) => CUTS.map((cut) => ({ name: `${id}-${cut}`, cut, sharp: cut === 'wide' && films[id].sharp })));
/** Not drawn anew yet: 24 pictures a second. Each is the only film of its page. */
const SLOW = ['module-wide.mp4', 'pmcw-wide.mp4', 'sixteen-wide.mp4'];

interface Facts {
  codec: string;
  width: number;
  height: number;
  pictures: number;
  picturesPerSecond: number;
  /** The number of the brightness curve the file claims: 13 is sRGB, as in a WebP. */
  curve: number;
  /** HEVC only: profile and level, as they stand in a codec string. */
  profile: number;
  level: number;
}

/** What a player reads of an MP4 with one track before its first picture. */
function facts(path: string): Facts {
  const file = readFileSync(path);
  assert.ok(file.indexOf('moov') < file.indexOf('mdat'), `${path}: its tables come last, so nothing plays before all of it is here`);
  const inside = (box: string, offset: number) => file.indexOf(box) + 4 + offset;
  const entries = inside('stts', 4);
  let pictures = 0;
  let ticks = 0;
  for (let i = 0; i < file.readUInt32BE(entries); i++) {
    const count = file.readUInt32BE(entries + 4 + 8 * i);
    pictures += count;
    ticks += count * file.readUInt32BE(entries + 8 + 8 * i);
  }
  return {
    codec: file.toString('latin1', inside('stsd', 12), inside('stsd', 16)),
    width: file.readUInt16BE(inside('stsd', 40)),
    height: file.readUInt16BE(inside('stsd', 42)),
    pictures,
    picturesPerSecond: Math.round((pictures * file.readUInt32BE(inside('mdhd', 12))) / ticks),
    curve: file.readUInt16BE(inside('colr', 6)),
    profile: file[inside('hvcC', 1)] & 31,
    level: file[inside('hvcC', 12)],
  };
}

function pictureSize(path: string) {
  const file = readFileSync(path);
  assert.equal(file.toString('latin1', 12, 16), 'VP8 ', path);
  return { width: file.readUInt16LE(26), height: file.readUInt16LE(28) };
}

test('the folder of the films holds what the pages ask for, and nothing else', () => {
  const names = [...bands.flatMap(({ name, sharp }) => (sharp ? [name, `${name}-l`] : [name])), ...CARDS.map((id) => `card-${id}`)];
  const wanted = names.flatMap((name) => [`${name}.mp4`, `${name}.webp`]);
  assert.deepEqual(readdirSync(FOLDER).sort(), wanted.sort(), 'films/develop.py makes them');
});

// Two films slower than that in sight make Chrome draw the whole page at 30 pictures a second, and it stays there after they have stopped.
// Marked with another curve than its last picture, a film is shown brighter, and the light jumps where one takes over from the other.
test('every film that can be in sight with another has 60 pictures a second, and each has the brightness curve of its picture', () => {
  for (const name of readdirSync(FOLDER).filter((file) => file.endsWith('.mp4'))) {
    const { picturesPerSecond, curve } = facts(`${FOLDER}/${name}`);
    assert.deepEqual({ picturesPerSecond, curve }, { picturesPerSecond: SLOW.includes(name) ? 24 : 60, curve: 13 }, name);
  }
});

test('films and pictures have the sizes and the codecs the player counts on, and the 4K film is as long as the small one', () => {
  const [, profile, , level] = SHARP_CODEC.split('.');
  for (const { name, cut, sharp } of bands) {
    const small = facts(`${FOLDER}/${name}.mp4`);
    assert.deepEqual([small.codec, small.width, small.height], ['avc1', FILM_SIZE[cut].width, FILM_SIZE[cut].height], name);
    assert.deepEqual(pictureSize(`${FOLDER}/${name}.webp`), FILM_SIZE[cut], name);
    if (!sharp) continue;
    const large = facts(`${FOLDER}/${name}-l.mp4`);
    assert.equal(large.pictures, small.pictures, name);
    assert.deepEqual([large.codec, large.width, large.height], ['hvc1', SHARP_SIZE.width, SHARP_SIZE.height], name);
    assert.deepEqual([`${large.profile}`, `L${large.level}`], [profile, level], `${name}-l.mp4 against SHARP_CODEC in src/lib/filmFile.ts`);
    assert.deepEqual(pictureSize(`${FOLDER}/${name}-l.webp`), SHARP_SIZE, name);
  }
});

test('every name and every length over a last picture belongs to at least one cut', () => {
  for (const [id, film] of Object.entries(films)) for (const mark of [...film.labels, ...film.scales]) assert.ok(mark.wide ?? mark.tall, `${id}: ${mark.text} would never be seen`);
});
