import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { StageRuntime } from '@/components/rf/three/stageRuntime';
import { bevelOf, heights, outlines, PLATE, SLAB, strand, unitsPerMm, type ChipModel, type Metal, type Outline, type Vec } from '@/lib/chipModel';
import type { Area } from '@/lib/chipViews';
import { inPieces } from '@/lib/inPieces';
import { COLUMNS, focusLight } from '@/lib/focusLight';
import { chipLight, dress, type ChipLight } from './chipShader';
import { studioEnvironment } from './studioLight';

export const BACKDROP = '#05070c';

const linear = (r: number, g: number, b: number) => new THREE.Color().setRGB(r, g, b, THREE.LinearSRGBColorSpace);
/** Colours are how much light each metal gives back, so they look darker here than on a die under a microscope's lamp. */
const METALS: Record<Metal, [colour: THREE.Color, roughness: number]> = {
  copper: [linear(0.6, 0.215, 0.1), 0.15],
  gold: [linear(0.78, 0.47, 0.13), 0.14],
  aluminium: [linear(0.44, 0.425, 0.4), 0.22],
  dark: [linear(0.045, 0.055, 0.095), 0.2],
};

/** Just above the highest metal, and the share of the rise after which nothing is left of the photo. */
const TOP = 0.49;
const FADED = 0.42;
/** How much light a place without metal gives back; the filled parts of the top give 0.15 to 0.2. */
const WINDOW = 0.3;

export interface ChipFiles {
  model: ChipModel;
  photo: THREE.Texture;
  shade: THREE.Texture;
  look: THREE.Data3DTexture;
}

type Place = (p: Vec) => THREE.Vector2;

/** Brightness over the die as a texture. */
function lightTexture(map: Float32Array): THREE.DataTexture {
  const texture = new THREE.DataTexture(Uint16Array.from(map, THREE.DataUtils.toHalfFloat), COLUMNS, map.length / COLUMNS, THREE.RedFormat, THREE.HalfFloatType);
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

const placing = ({ mm }: ChipModel): Place => {
  const k = unitsPerMm(mm);
  return ([x, y]) => new THREE.Vector2((x - mm[0] / 2) * k, (mm[1] / 2 - y) * k);
};

function shapeOf(outer: Vec[], holes: Vec[][], place: Place): THREE.Shape {
  // ExtrudeGeometry faces the walls of a hole the right way only when the rim runs counter-clockwise and the hole clockwise.
  const ring = (points: Vec[], direction: 1 | -1) => {
    const at = points.map(place);
    return THREE.ShapeUtils.area(at) * direction < 0 ? at.reverse() : at;
  };
  const shape = new THREE.Shape(ring(outer, 1));
  shape.holes = holes.map((h) => new THREE.Path(ring(h, -1)));
  return shape;
}

function extrude(outline: Outline, place: Place, base: number, thickness: number, bevel: number): THREE.BufferGeometry {
  const g = new THREE.ExtrudeGeometry(shapeOf(outline.outer, outline.holes ?? [], place), { depth: thickness - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2 });
  g.rotateX(-Math.PI / 2).translate(0, base + bevel, 0);
  g.deleteAttribute('uv');
  return g;
}

/** A polished sheet in a colour of the photo, darkened so that the metal stands out against it. */
function polished(colour: string, level: number, light: ChipLight, kind: 'polish' | 'clear' = 'polish'): THREE.MeshPhysicalMaterial {
  const c = new THREE.Color(colour);
  const top = Math.max(c.r, c.g, c.b, 1e-3);
  const deep = (v: number) => (v / top) ** 1.25 * level + 0.003;
  return dress(new THREE.MeshPhysicalMaterial({ color: linear(deep(c.r), deep(c.g), deep(c.b)), metalness: 1, roughness: 0.17, clearcoat: 0.5, clearcoatRoughness: 0.05 }), light, kind);
}

/** A die on a dark table: silicon, its polished top, the metal on it, and the photo that dissolves into them. */
export class ChipScene {
  readonly root = new THREE.Group();
  readonly light = chipLight();
  readonly width: number;
  readonly depth: number;
  private readonly metal = new THREE.Group();
  private readonly wires = new THREE.Group();
  /** Everything that is not metal, and so is left out of the mirror picture. */
  private readonly rest = new THREE.Group();
  private readonly sheet: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly floor: THREE.Mesh;
  private readonly mirror = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
  private readonly squeeze: number;
  private mirroring = false;
  /** The light before it moved, and where it moves to. */
  private was: Float32Array;
  private is: Float32Array;

  /** Making the solids takes a slow phone some tenths of a second. In short pieces, so that the page goes on answering. */
  static async of(files: ChipFiles, aspect: number): Promise<ChipScene> {
    const chip = new ChipScene(files, aspect);
    await chip.buildMetal(files.model);
    return chip;
  }

  /** `aspect`: width over height of the photo on the page. Some photos are printed squeezed; the die takes on its true proportions while it rises. */
  private constructor({ model, photo, shade, look }: ChipFiles, aspect: number) {
    const k = unitsPerMm(model.mm);
    [this.width, this.depth] = [model.mm[0] * k, model.mm[1] * k];
    this.squeeze = this.width / aspect / this.depth;
    const place = placing(model);
    this.light.uDie.value.set(this.width, this.depth);
    this.light.uAo.value = shade;
    this.light.uLook.value = look;
    this.light.uMirror.value = this.mirror.texture;
    this.was = this.is = focusLight([], this.width, this.depth);
    this.moveLight([]);

    this.buildBody(model, place);
    // The photo lies on the metal and fades while it rises. Unlit: flat, it looks exactly like the photo on the page. Nothing is
    // ever above it, so it needs no depth test; with one, the metal just below would flicker through.
    this.sheet = new THREE.Mesh(new THREE.PlaneGeometry(this.width, this.depth).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: photo, transparent: true, toneMapped: false, depthTest: false, depthWrite: false }));
    this.sheet.renderOrder = 1;
    this.floor = new THREE.Mesh(new THREE.CircleGeometry(60, 48).rotateX(-Math.PI / 2), dress(new THREE.MeshPhysicalMaterial({ color: linear(0.0015, 0.002, 0.003), roughness: 0.3, specularIntensity: 0.3 }), this.light, 'floor'));
    this.floor.position.y = -SLAB - 0.01;
    this.rest.add(this.sheet, this.floor);
    this.root.add(this.rest, this.metal, this.wires);
  }

  private buildBody(model: ChipModel, place: Place) {
    const body = new THREE.Mesh(new THREE.BoxGeometry(this.width, SLAB, this.depth), dress(new THREE.MeshStandardMaterial({ color: linear(0.09, 0.1, 0.13), metalness: 1, roughness: 0.2 }), this.light, 'plain'));
    body.position.y = -SLAB / 2 - 0.004;
    const top = new THREE.Mesh(new THREE.PlaneGeometry(this.width, this.depth).rotateX(-Math.PI / 2), polished(model.bare, 0.2, this.light));
    this.rest.add(body, top);
    const sheets = (shapes: THREE.Shape[], height: number, material: THREE.Material) => {
      if (shapes.length) this.rest.add(new THREE.Mesh(mergeGeometries(shapes.map((s) => new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).translate(0, height, 0))), material));
    };
    sheets(model.plates.map(({ outer, holes = [] }) => shapeOf(outer, holes, place)), PLATE, polished(model.field, 0.15, this.light));
    if (model.windows) sheets(model.windows.items.map(({ outer, holes = [] }) => shapeOf(outer, holes, place)), PLATE / 2, polished(model.windows.colour, WINDOW, this.light, 'clear'));
  }

  private async buildMetal(model: ChipModel) {
    const [place, pause] = [placing(model), inPieces()];
    const bins = new Map<Metal, THREE.BufferGeometry[]>();
    for (const part of model.parts) {
      const bin = bins.get(part.mat) ?? [];
      bins.set(part.mat, bin);
      const [base, thickness] = heights(part);
      for (const o of outlines(part)) {
        bin.push(extrude(o, place, base, thickness, bevelOf(o, thickness, unitsPerMm(model.mm))));
        await pause();
      }
    }
    const add = (to: THREE.Group, geometries: THREE.BufferGeometry[], name: Metal) => {
      const [color, roughness] = METALS[name];
      to.add(new THREE.Mesh(mergeGeometries(geometries), dress(new THREE.MeshStandardMaterial({ color, metalness: 1, roughness }), this.light, 'metal')));
      geometries.forEach((g) => g.dispose());
    };
    for (const [name, geometries] of bins) {
      add(this.metal, geometries, name);
      await pause();
    }
    if (model.wires?.length) add(this.wires, model.wires.map((w) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(strand(w, model.mm).map((p) => new THREE.Vector3(...p))), 30, 0.02, 8)), 'gold');
  }

  meshes(): THREE.Object3D[] {
    const all: THREE.Object3D[] = [];
    this.root.traverse((o) => { if (o instanceof THREE.Mesh) all.push(o); });
    return all;
  }

  /** Readies the metal's shaders for the mirror picture, which the browser translates apart from those for the screen. */
  readyMirror(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera): Promise<unknown> {
    const target = renderer.getRenderTarget();
    renderer.setRenderTarget(this.mirror);
    const ready = renderer.compileAsync(this.metal, camera, scene);
    renderer.setRenderTarget(target);
    return ready;
  }

  /** 0: the flat photo; 1: the metal at its full height. */
  raise(share: number) {
    this.root.scale.z = THREE.MathUtils.lerp(this.squeeze, 1, share);
    this.metal.scale.y = Math.max(0.02, share);
    this.metal.visible = this.floor.visible = share > 0;
    this.wires.visible = share > 0.6;
    this.sheet.position.y = TOP * this.metal.scale.y;
    this.sheet.visible = share < FADED;
    this.sheet.material.opacity = 1 - THREE.MathUtils.smoothstep(share, 0, FADED);
  }

  /** Starts to move the light onto `areas` (none: the whole die) from wherever it is now; `light.uBlend` then says how far it has got. */
  moveLight(areas: Area[]) {
    const { uWas, uIs, uBlend } = this.light;
    const [from, to, share] = [this.was, this.is, uBlend.value];
    this.was = from.map((v, i) => v + (to[i] - v) * share);
    this.is = focusLight(areas, this.width, this.depth);
    uWas.value?.dispose();
    uIs.value?.dispose();
    [uWas.value, uIs.value, uBlend.value] = [lightTexture(this.was), lightTexture(this.is), 0];
  }

  /** Draws what the polished top mirrors: the metal upside down below it, seen by the same camera. Call it before each frame. */
  drawMirror(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) {
    if (this.mirroring) return;
    const size = renderer.getDrawingBufferSize(this.light.uCanvas.value);
    this.mirror.setSize(Math.max(4, Math.round(size.x / 2)), Math.max(4, Math.round(size.y / 2)));
    const { background } = scene;
    const target = renderer.getRenderTarget();
    const flip = (sign: number) => {
      this.metal.scale.y = sign * Math.abs(this.metal.scale.y);
      this.wires.scale.y = sign;
      this.light.uFlip.value = sign;
      this.rest.visible = sign > 0;
      this.root.updateMatrixWorld(true);
    };
    this.mirroring = true;
    scene.background = null;
    flip(-1);
    renderer.setRenderTarget(this.mirror);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(target);
    flip(1);
    scene.background = background;
    this.mirroring = false;
  }

  dispose() {
    this.mirror.dispose();
    for (const { value } of [this.light.uAo, this.light.uLook, this.light.uWas, this.light.uIs]) value?.dispose();
    this.sheet.material.map?.dispose();
  }
}

/** Studio light for a stage; the backdrop comes with the chip. Returns what undoes it. */
export function prepareStudio({ renderer, scene, controls }: StageRuntime): () => void {
  renderer.toneMapping = THREE.NoToneMapping; // the chip's own materials develop the picture
  const environment = studioEnvironment(renderer);
  scene.environment = environment;
  if (controls) {
    controls.enableZoom = false; // the wheel scrolls the page
    controls.maxPolarAngle = 1.3;
  }
  return () => environment.dispose();
}
