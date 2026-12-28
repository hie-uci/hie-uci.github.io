import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { FRAMES, inPicture, overview } from '../lib/chipViews';
import { unitsPerMm } from '../lib/chipModel';
import { markOf, placeTags } from '../lib/tagLayout';
import { chips } from './chips';
import { chipTours } from './chipTours';
import { CHAPTERS, STEPS } from './explore';
import { TOPICS } from './topics';

/** Nothing about its parts is published, so the page shows the photograph only. */
const PHOTO_ONLY = ['mems-pnt-tia'];

test('every chip but one has a tour of parts that are named, explained and lie on the die', () => {
  assert.deepEqual([...Object.keys(chipTours), ...PHOTO_ONLY].sort(), chips.map((c) => c.slug).sort());
  for (const [slug, { lead, parts, paths }] of Object.entries(chipTours)) {
    assert.ok(lead.length > 40 && lead.length <= 140, `${slug}: ${lead.length} letters in the first sentence`);
    assert.ok(parts.length >= 4 && parts.length <= 9, `${slug}: ${parts.length} parts`);
    assert.equal(new Set(parts.map((p) => p.id)).size, parts.length, slug);
    for (const p of parts) {
      const at = `${slug}, ${p.name}`;
      assert.ok(p.name.length <= 30 && p.tag.length <= 12 && p.text.length >= 80 && p.text.length <= 260, `${at}: ${p.text.length} letters`);
      assert.doesNotMatch(`${p.name} ${p.text}`, /—|!|\bcutting-edge\b|\bseamless/i, at);
      assert.ok(p.boxes.length > 0 && p.boxes.every(([x, y, w, h]) => x >= -1 && y >= -1 && w > 0 && h > 0 && x + w <= 101 && y + h <= 101), at);
    }
    for (const { pts } of paths) assert.ok(pts.length > 1 && pts.every((v) => v.every((n) => n >= -2 && n <= 102)), slug);
  }
});

test('the fingertip names the same parts at the same places as the tours', () => {
  for (const { slug, blocks } of chips.filter((c) => c.blocks.length > 0)) {
    const boxes = new Set(chipTours[slug].parts.flatMap((p) => p.boxes.map((b) => `${p.name} ${b.join(' ')}`)));
    for (const { label, x, y, w, h } of blocks) assert.ok(boxes.has(`${label} ${x} ${y} ${w} ${h}`), `${slug}: "${label}" differs from the tour`);
  }
});

test('the names on a chip never cover each other and stay in the picture', () => {
  for (const [slug, { mm, parts }] of Object.entries(chipTours)) {
    const k = unitsPerMm(mm);
    for (const [frame, width, height, letter, line, rise] of [[FRAMES.wide, 1440, 800, 8.2, 26, 40], [FRAMES.tall, 390, 488, 7, 22, 26]] as const) {
      const stand = overview(mm[0] * k, mm[1] * k, frame);
      const spots = parts.map((p, i) => {
        const { x, y } = markOf(parts, i);
        const at = inPicture([(x / 100 - 0.5) * mm[0] * k, 0.2, (y / 100 - 0.5) * mm[1] * k], stand, frame);
        return { x: at.x * width, y: at.y * height, w: p.tag.length * letter + 14, h: line };
      });
      const boxes = placeTags(spots, width, height, rise).map((p, i) => ({ l: p.x - spots[i].w / 2, r: p.x + spots[i].w / 2, t: p.y - line, b: p.y }));
      boxes.forEach((a, i) => {
        assert.ok(a.l >= 0 && a.r <= width && a.t >= -30, `${slug}: "${parts[i].tag}" leaves the picture`);
        boxes.slice(i + 1).forEach((b, j) => assert.ok(a.r <= b.l || b.r <= a.l || a.b <= b.t || b.b <= a.t, `${slug}: "${parts[i].tag}" and "${parts[i + 1 + j].tag}"`));
      });
    }
  }
});

test('a part that surrounds others is marked where only it lies', () => {
  const parts = [{ boxes: [[0, 0, 100, 100]] }, { boxes: [[30, 30, 40, 40]] }] as { boxes: [number, number, number, number][] }[];
  const { x, y } = markOf(parts, 0);
  assert.ok(x < 30 || x > 70 || y < 30 || y > 70, `${x} ${y}`);
});

test('the story of the experiments tells every topic once, each with its picture', () => {
  assert.deepEqual(STEPS.map((s) => s.topic).sort(), TOPICS.map((t) => t.slug).sort());
  assert.equal(CHAPTERS.length, 4);
  for (const { topic } of STEPS) assert.ok(existsSync(`public/images/topics/${topic}.png`), topic);
});
