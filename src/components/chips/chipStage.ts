import * as THREE from 'three';
import { disposeObject, type StageRuntime } from '@/components/rf/three/stageRuntime';
import { BASE_PATH } from '@/lib/basePath';
import type { ChipModel } from '@/lib/chipModel';
import { between, closeUp, covering, FRAMES, overview, type Area, type Cut, type Stand } from '@/lib/chipViews';
import { imageVariant } from '@/lib/imageLoader';
import { inPieces } from '@/lib/inPieces';
import { Pace } from '@/lib/pace';
import { glide } from '@/lib/zoomPath';
import { BACKDROP, ChipScene, prepareStudio, type ChipFiles } from './chipScene';
import { faceStudio } from './studioLight';

/** A box on the photo in percent, as in chips.ts. */
export type Box = readonly [x: number, y: number, w: number, h: number];
/** A part of the tour: what is lit, and where the camera goes if not to all of it. */
export interface Lit {
  boxes: Box[];
  look?: Box;
  lean?: number;
}
/** Part of the canvas, as shares from its left and top. */
export interface Place {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface StageOptions {
  /** In the order of the tour. */
  parts: Lit[];
  /** Which of the two shapes of picture is in use. */
  cut(): Cut;
  /** Where the flat photo lies on the page. */
  photoAt(): Place;
  /** The camera has come to rest at a stop: 0 is the whole chip, -1 the flat photo. */
  onArrive(stop: number): void;
  /** The camera leaves its stop, or a hand turns the chip. */
  onLeave(): void;
  /** The graphics cannot keep up: the page had better show its pictures only. */
  onTooSlow(): void;
}

/** A camera on the stage: its stand, field of view, and where in the picture the point it looks at lies. */
interface Shot {
  stand: Stand;
  fov: number;
  x: number;
  y: number;
}

const FLIGHT_MS = [1300, 2100] as const;
const RISE_MS = 2400;
const LOOK_SIZE = 32;

const url = (path: string) => `${BASE_PATH}/chips3d/${path}`;

async function fetched(address: string): Promise<Response> {
  const answer = await fetch(address);
  if (!answer.ok) throw new Error(`${address} answered ${answer.status}`);
  return answer;
}

async function picture(address: string, colorSpace: THREE.ColorSpace): Promise<THREE.Texture> {
  const texture = await new THREE.TextureLoader().loadAsync(address);
  await (texture.image as HTMLImageElement).decode();
  texture.colorSpace = colorSpace;
  texture.anisotropy = 8;
  return texture;
}

async function load(slug: string, image: string): Promise<ChipFiles> {
  const [model, photo, shade, table] = await Promise.all([
    fetched(url(`${slug}.json`)).then((r) => r.json() as Promise<ChipModel>),
    picture(imageVariant(image, 1600), THREE.SRGBColorSpace),
    picture(url(`shade/${slug}.webp`), THREE.NoColorSpace),
    fetched(url('look.bin')).then((r) => r.arrayBuffer()),
  ]);
  const rgba = new Uint8Array(LOOK_SIZE ** 3 * 4).fill(255);
  new Uint8Array(table).forEach((v, i) => (rgba[Math.floor(i / 3) * 4 + (i % 3)] = v));
  const look = new THREE.Data3DTexture(rgba, LOOK_SIZE, LOOK_SIZE, LOOK_SIZE);
  look.minFilter = look.magFilter = THREE.LinearFilter;
  look.needsUpdate = true;
  return { model, photo, shade, look };
}

/**
 * One chip on the stage. It starts as the flat photo, stands up, and flies from part to part; the light goes with it. Nothing
 * is drawn before all is ready, so whatever the page shows in its place stays in sight.
 */
export class ChipStage {
  private chip: ChipScene | null = null;
  private stop = -1;
  private wanted = -1;
  private lift = 0;
  private shot: Shot | null = null;
  private stopFrame: (() => void) | null = null;
  private gone = false;
  /** Where graphics are slow the flights get fewer points; at rest the path-traced picture is as sharp as ever. */
  private readonly pace = new Pace();
  private tidy: () => void = () => undefined;

  constructor(private readonly runtime: StageRuntime, private readonly o: StageOptions) {
    const { scene, camera, renderer, controls } = runtime;
    scene.onBeforeRender = () => {
      if (!this.chip) return;
      const toEye = new THREE.Vector3().subVectors(camera.position, controls?.target ?? new THREE.Vector3());
      faceStudio(scene, Math.atan2(toEye.x, toEye.z));
      this.chip.drawMirror(renderer, scene, camera);
    };
    if (controls) controls.enabled = false;
    controls?.addEventListener('start', this.onGrab);
  }

  /**
   * Loads and builds the chip; it goes to the stop asked for in the meantime. A slow phone needs a good part of a second for it, so
   * the work is cut into short steps and the page goes on scrolling between them.
   */
  async open(slug: string, image: string) {
    const { renderer, scene, camera } = this.runtime;
    const breathe = inPieces(0);
    const loaded = await load(slug, image);
    if (this.gone) return;
    this.tidy = prepareStudio(this.runtime);
    await breathe();
    const { width, height } = loaded.photo.image as HTMLImageElement;
    const chip = await ChipScene.of(loaded, width / height);
    if (this.gone) return this.discard(chip);
    chip.raise(1);
    // The shaders are compiled beside the page's own work, one material after the other.
    const ready: Promise<unknown>[] = [];
    for (const mesh of chip.meshes()) {
      ready.push(renderer.compileAsync(mesh, camera, scene));
      await breathe();
    }
    ready.push(chip.readyMirror(renderer, scene, camera));
    await Promise.all(ready);
    await breathe();
    if (this.gone) return this.discard(chip);
    this.chip = chip;
    scene.add(chip.root);
    this.warmUp();
    await breathe();
    if (!this.gone) this.go(this.wanted);
  }

  /**
   * Draws the raised chip once into a single point of the canvas: shapes and pictures reach the graphics card now, not during the first
   * flight. On the canvas itself, because for any other target the browser would have to translate every shader again.
   */
  private warmUp() {
    const { renderer, scene, camera } = this.runtime;
    const whole = renderer.getViewport(new THREE.Vector4());
    this.stand(this.shotOf(0));
    this.shot = null;
    renderer.setViewport(0, 0, 1, 1);
    renderer.setScissor(0, 0, 1, 1);
    renderer.setScissorTest(true);
    renderer.render(scene, camera);
    renderer.setScissorTest(false);
    renderer.setViewport(whole);
  }

  /** 0: the whole chip; 1 and up: a part; -1: down into the flat photo. `at once` skips the way there. */
  go(stop: number, atOnce = false) {
    this.wanted = stop;
    const { chip, runtime } = this;
    if (!chip) return;
    runtime.scene.background = new THREE.Color(BACKDROP);
    const from = this.shot && this.present();
    const to = this.shotOf(stop);
    const [lift, goal] = [this.lift, stop < 0 ? 0 : 1];
    chip.moveLight(stop > 0 ? this.areas(this.o.parts[stop - 1].boxes) : []);
    if (this.stop !== stop) this.o.onLeave();
    if (runtime.controls) runtime.controls.enabled = false;
    const show = (t: number) => {
      const way = glide(t);
      this.raise(lift + (goal - lift) * way);
      chip.light.uBlend.value = way;
      this.stand(from ? { stand: between(from.stand, to.stand, way), fov: mix(from.fov, to.fov, way), x: mix(from.x, to.x, way), y: mix(from.y, to.y, way) } : to);
      if (t < 1) return;
      this.play(null);
      this.stop = stop;
      if (runtime.controls) runtime.controls.enabled = stop >= 0;
      runtime.setHome();
      this.o.onArrive(stop);
    };
    if (atOnce || !from || !runtime.motionAllowed) return show(1);
    const ms = lift === goal ? Math.min(FLIGHT_MS[1], FLIGHT_MS[0] + 110 * Math.hypot(to.stand.x - from.stand.x, to.stand.z - from.stand.z)) : RISE_MS;
    this.play((elapsed) => show(Math.min(1, (elapsed * 1000) / ms)));
  }

  /** The canvas has another shape: the present stop is framed anew. */
  resize() {
    if (!this.chip || this.stopFrame) return;
    this.stand(this.shotOf(this.stop));
  }

  dispose() {
    this.gone = true;
    this.play(null);
    this.runtime.scene.onBeforeRender = () => undefined;
    this.runtime.controls?.removeEventListener('start', this.onGrab);
    if (this.chip) this.discard(this.chip);
    this.tidy();
  }

  private discard(chip: ChipScene) {
    disposeObject(chip.root);
    chip.dispose();
  }

  private readonly onGrab = () => this.o.onLeave();

  private play(frame: ((elapsed: number) => void) | null) {
    this.stopFrame?.();
    this.stopFrame = null;
    this.pace.rest();
    if (!frame) return;
    let elapsed = 0;
    let last = performance.now();
    this.stopFrame = this.runtime.onFrame((_, dt) => {
      const now = performance.now();
      const share = this.pace.step((now - last) / 1000);
      last = now;
      if (share === 0) return this.o.onTooSlow();
      if (share !== null) this.runtime.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2) * share);
      frame((elapsed += dt));
    });
  }

  private raise(lift: number) {
    this.lift = lift;
    this.chip?.raise(lift);
  }

  private areas(boxes: Box[]): Area[] {
    const { width, depth } = this.chip!;
    return boxes.map(([x, y, w, h]) => ({ x: (x / 100 - 0.5) * width, z: (y / 100 - 0.5) * depth, w: (w / 100) * width, d: (h / 100) * depth }));
  }

  private shotOf(stop: number): Shot {
    const { width, depth } = this.chip!;
    const { aspect } = this.runtime.camera;
    const frame = FRAMES[this.o.cut()];
    const cover = covering(frame, aspect);
    if (stop === 0) return { stand: overview(width, depth, frame), ...cover };
    if (stop > 0) {
      const { boxes, look, lean } = this.o.parts[stop - 1];
      return { stand: closeUp(this.areas(look ? [look] : boxes), width, depth, frame, stop - 1, lean), ...cover };
    }
    const at = this.o.photoAt();
    const distance = width / 2 / (Math.tan(THREE.MathUtils.degToRad(cover.fov / 2)) * aspect * at.w);
    return { stand: { x: 0, z: 0, lean: 0.03, turn: 0, distance }, fov: cover.fov, x: at.x + at.w / 2, y: at.y + at.h / 2 };
  }

  /** Where the camera is now, also after a hand has moved it. */
  private present(): Shot {
    const { camera, controls } = this.runtime;
    const target = controls?.target ?? new THREE.Vector3();
    const at = new THREE.Spherical().setFromVector3(new THREE.Vector3().subVectors(camera.position, target));
    return { ...this.shot!, stand: { x: target.x, z: target.z, lean: THREE.MathUtils.radToDeg(at.phi), turn: THREE.MathUtils.radToDeg(at.theta), distance: at.radius } };
  }

  private stand(shot: Shot) {
    this.shot = shot;
    const { camera, controls } = this.runtime;
    const { x, z, lean, turn, distance } = shot.stand;
    camera.fov = shot.fov;
    [camera.near, camera.far] = [0.06 * distance, distance + 130]; // a tight range: the flat plates lie very close to each other
    camera.position.setFromSphericalCoords(distance, THREE.MathUtils.degToRad(lean), THREE.MathUtils.degToRad(turn)).add(new THREE.Vector3(x, 0, z));
    camera.lookAt(x, 0, z);
    camera.setViewOffset(camera.aspect, 1, (0.5 - shot.x) * camera.aspect, 0.5 - shot.y, camera.aspect, 1);
    controls?.target.set(x, 0, z);
    this.runtime.invalidate();
  }
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
