import * as THREE from 'three';
import { disposeObject, type StageRuntime } from '@/components/rf/three/stageRuntime';
import { BASE_PATH } from '@/lib/basePath';
import type { ChipModel } from '@/lib/chipModel';
import { fitView } from '@/lib/fitView';
import { imageVariant } from '@/lib/imageLoader';
import { BACKDROP, buildChipScene, prepareStudio, type ChipScene } from './chipScene';

export const FOV = 27;
const TAN_HALF = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
const RISE_S = 2.4;
/** The resting view: angle from straight above, and around the chip. */
const LEAN = THREE.MathUtils.degToRad(49);
const TURN = THREE.MathUtils.degToRad(-35);
/** At rest the chip sways this far to both sides, so that the light travels over the metal. */
const SWAY = { angle: THREE.MathUtils.degToRad(10), period: 16, start: 4 };

/** Where the camera stands around the chip, and how far the picture's middle is moved, as a share of its height. */
interface Stand {
  distance: number;
  lean: number;
  turn: number;
  middle: number;
}

const smooth = (t: number) => t * t * (3 - 2 * t);
const modelUrl = (slug: string) => `${BASE_PATH}/chips3d/${slug}.json`;

async function loadModel(slug: string): Promise<ChipModel> {
  const response = await fetch(modelUrl(slug));
  if (!response.ok) throw new Error(`the model could not be loaded (${response.status})`);
  return (await response.json()) as ChipModel;
}

async function loadPhoto(image: string): Promise<THREE.Texture> {
  const photo = await new THREE.TextureLoader().loadAsync(imageVariant(image, 1600));
  await (photo.image as HTMLImageElement).decode();
  photo.colorSpace = THREE.SRGBColorSpace;
  photo.anisotropy = 8;
  return photo;
}

/** Puts a chip's model into the browser's cache, for a visitor whose pointer is on the button. */
export function warmUp(slug: string) {
  void fetch(modelUrl(slug)).catch(() => undefined); // opening the chip reports what is wrong
}

/**
 * One chip on a stage: its photo lies flat, exactly over the picture on the page, until the metal rises from it. Nothing is
 * shown before all is ready, so the page's photo stays in sight while the model loads.
 */
export class ChipStage {
  private chip: ChipScene | null = null;
  private rest: Stand = { distance: 1, lean: LEAN, turn: TURN, middle: 0 };
  private up = false;
  private lift = 0;
  private stopFrame: (() => void) | null = null;
  private gone = false;
  private readonly tidy: () => void;

  constructor(private readonly runtime: StageRuntime, private readonly onFlat: () => void) {
    this.tidy = prepareStudio(runtime);
    if (runtime.controls) runtime.controls.enabled = false;
    runtime.controls?.addEventListener('start', this.hold);
  }

  /** Loads the model and builds it; it stands up at once if `raise(true)` was called in the meantime. */
  async open(slug: string, image: string) {
    const { renderer, scene, camera } = this.runtime;
    const [model, photo] = await Promise.all([loadModel(slug), loadPhoto(image)]);
    if (this.gone) return photo.dispose();
    const chip = buildChipScene(model, photo, camera.aspect);
    // The shaders are compiled beside the page's own work; the photo on the page is still what is seen.
    await renderer.compileAsync(chip.root, camera, scene);
    if (this.gone) return disposeObject(chip.root);
    this.chip = chip;
    scene.background = new THREE.Color(BACKDROP);
    scene.add(chip.root);
    this.move();
  }

  /** true lets the metal rise, false lets it sink back into the photo. */
  raise(up: boolean) {
    this.up = up;
    if (this.chip) this.move();
  }

  dispose() {
    this.gone = true;
    this.stopFrame?.();
    this.runtime.controls?.removeEventListener('start', this.hold);
    if (this.chip) disposeObject(this.chip.root);
    this.tidy();
  }

  /** A hand on the chip stops its swaying. */
  private readonly hold = () => this.play(null);

  private play(frame: ((elapsed: number) => void) | null) {
    this.stopFrame?.();
    this.stopFrame = null;
    if (!frame) return;
    let elapsed = 0;
    this.stopFrame = this.runtime.onFrame((_, dt) => frame((elapsed += dt)));
  }

  private move() {
    const { chip, runtime } = this;
    if (!chip) return;
    const { camera, controls } = runtime;
    if (controls) controls.enabled = false;
    if (this.lift === 0) {
      const { distance, middle } = fitView(chip.reach, LEAN, [-1, 0, 1].map((s) => TURN + s * SWAY.angle), TAN_HALF, camera.aspect, 0.93);
      this.rest = { distance, lean: LEAN, turn: TURN, middle };
    } else if (this.lift === 1) {
      // Sink from where the visitor has turned it to, the short way round.
      const at = new THREE.Spherical().setFromVector3(camera.position);
      this.rest = { distance: at.radius, lean: at.phi, turn: at.theta, middle: this.rest.middle };
    }
    const from = this.lift;
    const goal = this.up ? 1 : 0;
    if (!runtime.motionAllowed) {
      this.play(null);
      return this.show(goal);
    }
    this.play((elapsed) => this.show(from + Math.sign(goal - from) * Math.min(Math.abs(goal - from), elapsed / RISE_S)));
  }

  private show(lift: number) {
    const { chip, rest, runtime } = this;
    if (!chip) return;
    this.lift = lift;
    const share = smooth(lift);
    chip.raise(share);
    const flat = chip.depth / 2 / TAN_HALF;
    this.stand({
      distance: THREE.MathUtils.lerp(flat, rest.distance, share),
      lean: THREE.MathUtils.lerp(0.0005, rest.lean, share),
      turn: rest.turn * share,
      middle: rest.middle * share,
    });
    runtime.invalidate();
    if (lift !== (this.up ? 1 : 0)) return;
    this.play(null);
    if (!this.up) return this.onFlat();
    if (runtime.controls) runtime.controls.enabled = true;
    runtime.setHome();
    if (runtime.motionAllowed) this.play(this.sway);
  }

  private readonly sway = (elapsed: number) => {
    const share = smooth(Math.min(1, elapsed / SWAY.start));
    this.stand({ ...this.rest, turn: this.rest.turn + SWAY.angle * share * Math.sin((2 * Math.PI * elapsed) / SWAY.period) });
  };

  private stand({ distance, lean, turn, middle }: Stand) {
    const { camera, controls } = this.runtime;
    camera.position.setFromSphericalCoords(distance, lean, turn);
    camera.lookAt(0, 0, 0);
    camera.setViewOffset(camera.aspect, 1, 0, -middle, camera.aspect, 1);
    controls?.target.set(0, 0, 0);
  }
}
