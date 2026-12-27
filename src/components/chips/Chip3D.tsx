'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import ThreeCanvas from '@/components/rf/three/ThreeCanvas';
import { disposeObject, type StageRuntime } from '@/components/rf/three/stageRuntime';
import { BASE_PATH } from '@/lib/basePath';
import type { ChipModel } from '@/lib/chipModel';
import { imageVariant } from '@/lib/imageLoader';
import { buildChipScene, prepareStudio, setTurning, type ChipScene } from './chipScene';

const FOV = 27;
const RISE_S = 2.6;
/** The resting view: degrees from straight above, and around the chip. */
const LEAN = 49;
const TURN = -35;

interface Chip3DProps {
  slug: string;
  name: string;
  /** The die photo under /images; the model starts and ends as this picture. */
  image: string;
  /** false lets the metal sink back into the photo; `onFlat` follows when it lies flat. */
  raised: boolean;
  onFlat: () => void;
  onError: (message: string) => void;
}

const smooth = (t: number) => t * t * (3 - 2 * t);

async function loadModel(slug: string): Promise<ChipModel> {
  const response = await fetch(`${BASE_PATH}/chips3d/${slug}.json`);
  if (!response.ok) throw new Error(`the model could not be loaded (${response.status})`);
  return (await response.json()) as ChipModel;
}

/** From straight above, where the die fills the box as its photo did, down to the resting view that shows all of it. */
function pose(runtime: StageRuntime, { width, depth }: ChipScene, share: number) {
  const { camera } = runtime;
  const half = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  const [lean, turn] = [THREE.MathUtils.degToRad(LEAN), THREE.MathUtils.degToRad(-TURN)];
  const flat = Math.min(depth / 2 / half, width / 2 / half / camera.aspect);
  const across = (width * Math.cos(turn) + depth * Math.sin(turn)) / 2;
  const along = ((width * Math.sin(turn) + depth * Math.cos(turn)) / 2) * Math.cos(lean);
  const rest = Math.max((across * 1.07) / half / camera.aspect, (along * 1.1) / half) + depth * 0.2;
  const position = new THREE.Vector3().setFromSphericalCoords(
    THREE.MathUtils.lerp(flat, rest, share),
    THREE.MathUtils.lerp(0.0005, lean, share),
    THREE.MathUtils.lerp(0, THREE.MathUtils.degToRad(TURN), share),
  );
  camera.position.copy(position);
  camera.lookAt(0, 0, 0);
  runtime.controls?.target.set(0, 0, 0);
}

/** A die photo that stands up: the metal traced from it rises, and the chip can be turned by hand. */
export default function Chip3D({ slug, name, image, raised, onFlat, onError }: Chip3DProps) {
  const [runtime, setRuntime] = useState<StageRuntime | null>(null);
  const onReady = useCallback((rt: StageRuntime | null) => setRuntime(rt), []);
  const wanted = useRef(raised);
  const callbacks = useRef({ onFlat, onError });
  const restart = useRef<(() => void) | null>(null);

  useEffect(() => {
    callbacks.current = { onFlat, onError };
  }, [onFlat, onError]);

  useEffect(() => {
    wanted.current = raised;
    restart.current?.();
  }, [raised]);

  useEffect(() => {
    if (!runtime) return;
    const { scene, controls } = runtime;
    const tidy = prepareStudio(runtime);
    let gone = false;
    let chip: ChipScene | null = null;
    let stopFrame: (() => void) | null = null;
    let lift = 0;
    let photo: THREE.Texture | null = null;
    const hold = () => setTurning(runtime, true, false); // a hand on the chip stops its turning
    controls?.addEventListener('start', hold);

    const settle = () => {
      stopFrame?.();
      stopFrame = null;
      setTurning(runtime, wanted.current, wanted.current && runtime.motionAllowed);
      runtime.invalidate();
    };
    const move = () => {
      if (!chip) return;
      setTurning(runtime, false, false);
      const goal = wanted.current ? 1 : 0;
      const show = (value: number) => {
        lift = value;
        chip?.raise(smooth(lift));
        if (chip) pose(runtime, chip, smooth(lift));
        if (lift !== goal) return;
        settle();
        if (goal === 0) callbacks.current.onFlat();
      };
      if (!runtime.motionAllowed) return show(goal);
      stopFrame ??= runtime.onFrame((_, dt) => show(Math.min(1, Math.max(0, lift + (wanted.current ? dt : -dt) / RISE_S))));
    };

    Promise.all([loadModel(slug), new THREE.TextureLoader().loadAsync(imageVariant(image, 1600))])
      .then(([model, texture]) => {
        photo = texture;
        if (gone) return texture.dispose();
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = 8;
        chip = buildChipScene(model, texture);
        scene.add(chip.root);
        restart.current = move;
        move();
      })
      .catch((error: Error) => !gone && callbacks.current.onError(`The 3D model did not open: ${error.message}. The photograph is unchanged.`));

    return () => {
      gone = true;
      restart.current = null;
      stopFrame?.();
      controls?.removeEventListener('start', hold);
      if (chip) disposeObject(chip.root);
      photo?.dispose();
      tidy();
    };
  }, [runtime, slug, image]);

  return (
    <ThreeCanvas
      init={{ cameraPosition: [0, 20, 0.01], fov: FOV }}
      onReady={onReady}
      label={`The ${name} as a 3D model traced from its die photograph; drag to turn it`}
      className="cursor-grab active:cursor-grabbing"
    />
  );
}
