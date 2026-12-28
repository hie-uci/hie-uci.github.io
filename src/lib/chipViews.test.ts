import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as THREE from 'three';
import { chipTours } from '../data/chipTours';
import { unitsPerMm } from './chipModel';
import { between, closeUp, covering, FRAMES, inPicture, overview, type Area, type Frame, type Stand } from './chipViews';

const dies = Object.values(chipTours).map(({ mm, parts }) => {
  const k = unitsPerMm(mm);
  const [width, depth] = [mm[0] * k, mm[1] * k];
  const areas = parts.map((p) => (p.look ? [p.look] : p.boxes).map(([x, y, w, h]): Area => ({ x: (x / 100 - 0.5) * width, z: (y / 100 - 0.5) * depth, w: (w / 100) * width, d: (h / 100) * depth })));
  return { width, depth, areas };
});
const corners = ({ x, z, w, d }: Area) => [0, w].flatMap((i) => [0, d].map((j): [number, number, number] => [x + i, 0, z + j]));

/** The same point through three.js's own camera in a box of any shape, set up as chipStage.ts does. */
function onScreen(point: [number, number, number], stand: Stand, frame: Frame, aspect: number) {
  const { fov, x, y } = covering(frame, aspect);
  const camera = new THREE.PerspectiveCamera(fov, aspect, 0.01, 1000);
  camera.position.setFromSphericalCoords(stand.distance, THREE.MathUtils.degToRad(stand.lean), THREE.MathUtils.degToRad(stand.turn)).add(new THREE.Vector3(stand.x, 0, stand.z));
  camera.lookAt(stand.x, 0, stand.z);
  camera.setViewOffset(aspect, 1, (0.5 - x) * aspect, 0.5 - y, aspect, 1);
  camera.updateMatrixWorld();
  const p = new THREE.Vector3(...point).project(camera);
  return { x: (p.x + 1) / 2, y: (1 - p.y) / 2 };
}

test('the live view lies exactly under the pictures, whatever the shape of the window', () => {
  const [{ width, depth, areas }] = dies;
  for (const frame of Object.values(FRAMES)) {
    for (const stand of [overview(width, depth, frame), closeUp(areas[0], width, depth, frame, 0)]) {
      for (const aspect of [0.7, 1.1, 1.8, 2.4]) {
        const point: [number, number, number] = [stand.x + 0.7, 0.2, stand.z - 0.4];
        const still = inPicture(point, stand, frame);
        const [across, down] = [Math.min(1, aspect / frame.aspect), Math.min(1, frame.aspect / aspect)]; // what "cover" leaves of the picture
        const live = onScreen(point, stand, frame, aspect);
        assert.ok(Math.abs((still.x - 0.5) / across + 0.5 - live.x) < 1e-6 && Math.abs((still.y - 0.5) / down + 0.5 - live.y) < 1e-6, `aspect ${aspect}`);
      }
    }
  }
});

test('every chip and every part is seen whole, clear of the words', () => {
  for (const { width, depth, areas } of dies) {
    for (const frame of Object.values(FRAMES)) {
      const { free } = frame;
      const inside = (point: [number, number, number], stand: Stand, slack: number) => {
        const { x, y } = inPicture(point, stand, frame);
        return x > free.left - slack && x < free.right + slack && y > free.top - slack && y < free.bottom + slack;
      };
      const whole = overview(width, depth, frame);
      assert.ok(corners({ x: -width / 2, z: -depth / 2, w: width, d: depth }).every((c) => inside(c, whole, 0.045)));
      areas.forEach((part, i) => assert.ok(part.flatMap(corners).every((c) => inside(c, closeUp(part, width, depth, frame, i), 0.05)), `part ${i + 1}`));
    }
  }
});

test('a flight starts at one stand and ends at the other', () => {
  const [a, b] = [overview(10, 6, FRAMES.wide), closeUp([{ x: 2, z: 1, w: 1, d: 1 }], 10, 6, FRAMES.wide, 0)];
  for (const [t, stand] of [[0, a], [1, b]] as const) for (const key of ['x', 'z', 'lean', 'turn', 'distance'] as const) assert.ok(Math.abs(between(a, b, t)[key] - stand[key]) < 1e-9, `${key} at ${t}`);
  assert.ok(between(a, b, 0.5).lean < Math.max(a.lean, b.lean), 'the camera rises on the way');
});

test('every stop of every tour has its pictures', () => {
  for (const [slug, tour] of Object.entries(chipTours)) {
    const files = new Set(readdirSync(`public/chips3d/stills/${slug}`));
    for (let i = 0; i <= tour.parts.length; i++) for (const name of [`wide-${i}.webp`, `wide-${i}-s.webp`, `wide-${i}-l.webp`, `tall-${i}.webp`]) assert.ok(files.has(name), `${slug}: ${name} is missing; see films/README.md`);
  }
});

test('the tour and the 3D model agree on the size of the die', () => {
  for (const [slug, { mm }] of Object.entries(chipTours)) assert.deepEqual(mm, (JSON.parse(readFileSync(`public/chips3d/${slug}.json`, 'utf8')) as { mm: number[] }).mm, slug);
});
