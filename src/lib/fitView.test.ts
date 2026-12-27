import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { fitView, type Point } from './fitView';

const slab: Point[] = [-5, 5].flatMap((x) => [-0.7, 0.3].flatMap((y) => [-2.5, 2.5].map((z): Point => [x, y, z])));

/** The same points through three.js's own camera, as the page draws them. */
function onScreen(points: Point[], lean: number, turn: number, fov: number, aspect: number, distance: number, middle: number) {
  const camera = new THREE.PerspectiveCamera(fov, aspect, 0.01, 1000);
  camera.position.setFromSphericalCoords(distance, lean, turn);
  camera.lookAt(0, 0, 0);
  camera.setViewOffset(aspect, 1, 0, -middle, aspect, 1);
  camera.updateMatrixWorld();
  return points.map((p) => new THREE.Vector3(...p).project(camera));
}

test('from every direction asked for, all of the chip is in the picture and fills it', () => {
  const [lean, fov, aspect] = [THREE.MathUtils.degToRad(49), 27, 1.97];
  const turns = [-49, -35, -21].map(THREE.MathUtils.degToRad);
  const { distance, middle } = fitView(slab, lean, turns, Math.tan(THREE.MathUtils.degToRad(fov / 2)), aspect, 0.92);
  const all = turns.flatMap((turn) => onScreen(slab, lean, turn, fov, aspect, distance, middle));
  const [side, top, bottom] = [Math.max(...all.map((p) => Math.abs(p.x))), Math.max(...all.map((p) => p.y)), Math.min(...all.map((p) => p.y))];
  assert.ok(side < 0.9201 && top < 0.9201 && bottom > -0.9201, `${side} ${top} ${bottom}`);
  assert.ok(Math.max(side, top) > 0.915, 'no closer view would do');
  assert.ok(Math.abs(top + bottom) < 1e-6, 'as much room above as below');
});

test('a chip seen from straight above fills a picture of its own shape', () => {
  const flat: Point[] = [[-5, 0, -2.5], [5, 0, -2.5], [-5, 0, 2.5], [5, 0, 2.5]];
  const { distance, middle } = fitView(flat, 0, [0], 0.24, 2, 1);
  assert.ok(Math.abs(distance - 2.5 / 0.24) < 1e-6);
  assert.ok(Math.abs(middle) < 1e-9);
});
