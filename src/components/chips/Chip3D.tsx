'use client';

import { useCallback, useEffect, useRef } from 'react';
import ThreeCanvas from '@/components/rf/three/ThreeCanvas';
import type { StageRuntime } from '@/components/rf/three/stageRuntime';
import { ChipStage, FOV } from './chipStage';

export { warmUp } from './chipStage';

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

/** Stands in for the canvas where there is no WebGL: it says so and leaves the photo as it is. */
function NoWebGL({ tell }: { tell: () => void }) {
  useEffect(tell, [tell]);
  return null;
}

/** A die photo that stands up: the metal traced from it rises, and the chip can be turned by hand. */
export default function Chip3D({ slug, name, image, raised, onFlat, onError }: Chip3DProps) {
  const stage = useRef<ChipStage | null>(null);
  const latest = useRef({ raised, onFlat, onError });

  useEffect(() => {
    latest.current = { raised, onFlat, onError };
  }, [raised, onFlat, onError]);

  useEffect(() => {
    stage.current?.raise(raised);
  }, [raised]);

  const onReady = useCallback(
    (runtime: StageRuntime | null) => {
      stage.current?.dispose();
      stage.current = null;
      if (!runtime) return;
      const next = new ChipStage(runtime, () => latest.current.onFlat());
      stage.current = next;
      next.raise(latest.current.raised);
      next.open(slug, image).catch((error: Error) => {
        if (stage.current === next) latest.current.onError(`The 3D model did not open: ${error.message}. The photograph is unchanged.`);
      });
    },
    [slug, image],
  );
  const flat = useCallback(() => latest.current.onError('The 3D view needs WebGL, which this browser has turned off. The photograph is unchanged.'), []);

  return (
    <ThreeCanvas
      init={{ cameraPosition: [0, 20, 0.01], fov: FOV }}
      onReady={onReady}
      label={`The ${name} as a 3D model traced from its die photograph; drag to turn it`}
      className="cursor-grab active:cursor-grabbing"
      fallback={<NoWebGL tell={flat} />}
    />
  );
}
