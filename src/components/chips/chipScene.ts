import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { StageRuntime } from '@/components/rf/three/stageRuntime';
import { outlines, toEdge, type ChipModel, type Metal, type Outline, type Part, type Vec } from '@/lib/chipModel';
import type { Point } from '@/lib/fitView';
import { studioEnvironment } from './studioLight';

/** The longer side of every die, in scene units. */
const WIDE = 10;
const LEVEL = [0.015, 0.1, 0.2, 0.3];
const THICKNESS: Record<number, number> = { 1: 0.05, 2: 0.1, 3: 0.17 };
const PAD = { base: 0.1, thickness: 0.05 };
/** Just above the highest metal. */
const TOP = LEVEL[3] + THICKNESS[3] + 0.02;
/** Share of the rise after which nothing is left of the photo. */
const FADED = 0.42;
const SLAB = 0.72;
const WIRE = { steps: 26, sides: 8 };
export const BACKDROP = '#060a13';

const METALS: Record<Metal, THREE.MeshStandardMaterialParameters> = {
  copper: { color: '#ec8a4e', metalness: 1, roughness: 0.27 },
  gold: { color: '#ffc044', metalness: 1, roughness: 0.2 },
  aluminium: { color: '#d5dce6', metalness: 1, roughness: 0.3 },
  dark: { color: '#25335a', metalness: 0.8, roughness: 0.42, envMapIntensity: 0.6 },
};

export interface ChipScene {
  root: THREE.Group;
  /** Depth of the photo in scene units when it lies flat, in the page's proportions. */
  depth: number;
  /** Points that have to be in the picture. */
  reach: Point[];
  /** 0: the flat photo; 1: the metal at its full height. */
  raise(share: number): void;
}

function extrude({ outer, hole }: Outline, place: (p: Vec) => THREE.Vector2, base: number, thickness: number): THREE.BufferGeometry {
  const rim = outer.map(place);
  const inner = hole?.map(place);
  // ExtrudeGeometry faces the walls of a hole the right way only when the rim runs counter-clockwise.
  if (THREE.ShapeUtils.area(rim) < 0) {
    rim.reverse();
    inner?.reverse();
  }
  const shape = new THREE.Shape(rim);
  if (inner) shape.holes.push(new THREE.Path(inner));
  const g = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.009, bevelOffset: -0.009, bevelSegments: 1 });
  g.rotateX(-Math.PI / 2).translate(0, base, 0);
  g.deleteAttribute('uv');
  return g;
}

/** Pads are plates; everything else stands at its display level. */
function heights(part: Part): [base: number, thickness: number] {
  if (part.mat === 'aluminium' && part.kind === 'rect') return [PAD.base, PAD.thickness];
  return [LEVEL[Math.min(3, Math.max(0, part.z))], THICKNESS[part.t] ?? THICKNESS[2]];
}

/** The fine weave of a die photo, as bump and shine only: a pattern for the eye. */
function weave(aspect: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const g = canvas.getContext('2d');
  if (!g) throw new Error('Chip in 3D: 2D canvas unavailable for the surface texture.');
  g.fillStyle = '#8a8a8a';
  g.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      g.fillStyle = (x + y) % 2 ? '#c4c4c4' : '#a9a9a9';
      g.fillRect(x * 16 + 2, y * 16 + 2 + (x % 2) * 3, 11, 9);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(46, 46 / aspect);
  texture.anisotropy = 16;
  return texture;
}

function bondWire(wire: [number, number, number, number], model: ChipModel, scale: number, place: (p: Vec) => THREE.Vector2): THREE.BufferGeometry {
  const [x, y, dx, dy] = wire;
  const length = Math.hypot(dx, dy) || 1;
  const [ux, uy] = [dx / length, dy / length];
  const out = Math.max(0.5, toEdge(wire, model.mm) * scale) + 0.62;
  const at = place([x, y]);
  const from = new THREE.Vector3(at.x, 0.17, -at.y);
  const step = (share: number, rise: number) => from.clone().add(new THREE.Vector3(ux * out * share, rise, uy * out * share));
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3([from, step(0.14, 0.27), step(0.5, 0.2), step(1, -0.86)]), WIRE.steps, 0.02, WIRE.sides);
}

/** What has to be in the picture: the die and the first half of every bond wire; the rest may leave the frame. */
function outermost(wires: THREE.BufferGeometry | undefined, width: number, depth: number): Point[] {
  const corners = [-1, 1].flatMap((x) => [-SLAB, LEVEL[3] + THICKNESS[2]].flatMap((y) => [-1, 1].map((z): Point => [(x * width) / 2, y, (z * depth) / 2])));
  if (!wires) return corners;
  const at = wires.getAttribute('position');
  const [round, rings] = [WIRE.sides + 1, WIRE.steps + 1];
  const near = Array.from({ length: at.count / round }, (_, i) => i).filter((i) => i % rings < rings / 2);
  return [...corners, ...near.map((i): Point => [at.getX(i * round), at.getY(i * round), at.getZ(i * round)])];
}

/**
 * A die in the scene: silicon, the photo on it, and the traced metal that rises from the photo. `aspect`: width over height of
 * the photo on the page. Some photos are printed squeezed; while the metal rises the die takes on its true proportions.
 */
export function buildChipScene(model: ChipModel, photo: THREE.Texture, aspect: number): ChipScene {
  const [mw, mh] = model.mm;
  const scale = WIDE / Math.max(mw, mh * 1.2);
  const [width, depth] = [mw * scale, mh * scale];
  const place = ([x, y]: Vec) => new THREE.Vector2((x - mw / 2) * scale, (mh / 2 - y) * scale);
  const root = new THREE.Group();

  const slab = new THREE.Mesh(new THREE.BoxGeometry(width, SLAB, depth), new THREE.MeshStandardMaterial({ color: '#1b2233', metalness: 0.7, roughness: 0.3 }));
  slab.position.y = -SLAB / 2 - 0.012;
  const fill = weave(width / depth);
  const surface = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth).rotateX(-Math.PI / 2),
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(model.ground).multiplyScalar(0.62), metalness: 0.35, roughness: 0.62, envMapIntensity: 0.9, clearcoat: 0.35, clearcoatRoughness: 0.3,
      iridescence: 0.5, iridescenceIOR: 1.46, iridescenceThicknessRange: [240, 420], bumpMap: fill, bumpScale: 1.1, roughnessMap: fill,
    }),
  );
  surface.position.y = -0.008;
  // The photo lies on the metal and fades while it rises. Unlit and not tone mapped: flat, it looks exactly like the photo on the page.
  const picture = new THREE.MeshBasicMaterial({ map: photo, transparent: true, toneMapped: false, depthWrite: false });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(width, depth).rotateX(-Math.PI / 2), picture);
  sheet.renderOrder = 1;
  const floor = new THREE.Mesh(new THREE.CircleGeometry(26, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#070c17', roughness: 0.9, envMapIntensity: 0.12 }));
  floor.position.y = -SLAB - 0.015;
  for (const m of [slab, surface, floor]) m.receiveShadow = true;
  slab.castShadow = true;
  root.add(slab, surface, sheet, floor);

  const bins = new Map<Metal, THREE.BufferGeometry[]>();
  for (const part of model.parts) {
    const bin = bins.get(part.mat) ?? [];
    bins.set(part.mat, bin);
    const [base, thickness] = heights(part);
    for (const o of outlines(part)) bin.push(extrude(o, place, base, thickness));
  }
  const metal = new THREE.Group();
  for (const [name, geometries] of bins) {
    const mesh = new THREE.Mesh(mergeGeometries(geometries), new THREE.MeshStandardMaterial(METALS[name]));
    geometries.forEach((g) => g.dispose());
    mesh.castShadow = mesh.receiveShadow = true;
    metal.add(mesh);
  }
  const wires = new THREE.Group();
  let strands: THREE.BufferGeometry | undefined;
  if (model.wires?.length) {
    const parts = model.wires.map((w) => bondWire(w, model, scale, place));
    strands = mergeGeometries(parts);
    const mesh = new THREE.Mesh(strands, new THREE.MeshStandardMaterial(METALS.gold));
    parts.forEach((g) => g.dispose());
    mesh.castShadow = true;
    wires.add(mesh);
  }
  root.add(metal, wires);

  const squeeze = width / aspect / depth;
  return {
    root,
    depth: depth * squeeze,
    reach: outermost(strands, width, depth),
    raise(share) {
      root.scale.z = THREE.MathUtils.lerp(squeeze, 1, share);
      metal.scale.y = Math.max(0.02, share);
      metal.visible = floor.visible = share > 0;
      wires.visible = share > 0.6;
      sheet.position.y = TOP * metal.scale.y;
      sheet.visible = share < FADED;
      picture.opacity = 1 - THREE.MathUtils.smoothstep(share, 0, FADED);
    },
  };
}

/** Studio light and shadows for a stage; the backdrop comes with the chip. Returns what undoes it. */
export function prepareStudio({ renderer, scene, controls }: StageRuntime): () => void {
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  scene.fog = new THREE.Fog(BACKDROP, 26, 46);
  const environment = studioEnvironment(renderer);
  scene.environment = environment;

  const key = new THREE.DirectionalLight('#fff1d8', 1.9);
  key.position.set(-6, 11, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 5;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.012;
  Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 });
  const cool = new THREE.DirectionalLight('#5cc8ff', 0.5);
  cool.position.set(8, 2.2, -7);
  const warm = new THREE.PointLight('#ffca5a', 9, 30);
  warm.position.set(8, 2.6, 7);
  const lights = [key, cool, warm];
  scene.add(...lights);

  if (controls) {
    controls.enableZoom = false; // the wheel scrolls the page
    controls.maxPolarAngle = 1.42;
  }
  return () => {
    scene.remove(...lights);
    key.dispose();
    environment.dispose();
  };
}
