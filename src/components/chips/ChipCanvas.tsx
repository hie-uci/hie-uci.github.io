'use client';

import { useCallback, useEffect, useRef } from 'react';
import ThreeCanvas from '@/components/rf/three/ThreeCanvas';
import type { StageRuntime } from '@/components/rf/three/stageRuntime';
import type { Cut } from '@/lib/chipViews';
import { ChipStage, type Lit, type Place } from './chipStage';

interface ChipCanvasProps {
  slug: string;
  name: string;
  image: string;
  parts: Lit[];
  cut: Cut;
  /** Where the camera goes: 0 the whole chip, 1 and up a part, -1 the flat photo. */
  stop: number;
  photoAt: () => Place;
  onArrive: (stop: number) => void;
  onLeave: () => void;
  /** The live view cannot be had: the pictures stay. */
  onFail: () => void;
}

/** The live view of a chip under the path-traced pictures: it carries the camera from one to the next and can be turned by hand. */
export default function ChipCanvas({ slug, name, image, parts, cut, stop, photoAt, onArrive, onLeave, onFail }: ChipCanvasProps) {
  const stage = useRef<ChipStage | null>(null);
  const latest = useRef({ cut, stop, photoAt, onArrive, onLeave, onFail });

  useEffect(() => {
    latest.current = { cut, stop, photoAt, onArrive, onLeave, onFail };
    stage.current?.resize();
  }, [cut, stop, photoAt, onArrive, onLeave, onFail]);

  useEffect(() => {
    stage.current?.go(stop);
  }, [stop]);

  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!box.current) return;
    const sizes = new ResizeObserver(() => stage.current?.resize());
    sizes.observe(box.current);
    return () => sizes.disconnect();
  }, []);

  const onReady = useCallback(
    (runtime: StageRuntime | null) => {
      stage.current?.dispose();
      stage.current = null;
      if (!runtime) return;
      const next = new ChipStage(runtime, {
        parts,
        cut: () => latest.current.cut,
        photoAt: () => latest.current.photoAt(),
        onArrive: (at) => latest.current.onArrive(at),
        onLeave: () => latest.current.onLeave(),
        onTooSlow: () => latest.current.onFail(),
      });
      stage.current = next;
      next.go(latest.current.stop);
      next.open(slug, image).catch((error: Error) => {
        if (stage.current !== next) return;
        console.error(`The live view of ${slug} did not open:`, error);
        latest.current.onFail();
      });
    },
    [slug, image, parts],
  );

  return (
    <div ref={box} className="absolute inset-0">
      <ThreeCanvas init={{ cameraPosition: [0, 20, 0.01], fov: 22, requireGpu: true }} onReady={onReady} onFail={onFail} label={`The ${name} as a simplified 3D model; drag to turn it`} fallback={null} className="cursor-grab active:cursor-grabbing" />
    </div>
  );
}
