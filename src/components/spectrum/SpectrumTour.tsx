'use client';

import { useRef } from 'react';
import dynamic from 'next/dynamic';
import { useInView } from 'framer-motion';
import { spectrumWorks } from '@/data/spectrumWorks';

/** The 3D library loads only for visitors who come near this section. */
const SpectrumCorridor = dynamic(() => import('./SpectrumCorridor'), { ssr: false });

const chipsOnAxis = spectrumWorks.filter((w) => w.chip);

/** The frequency axis on Home: it travels by itself, and the page scrolls past it like past any other section. */
export default function SpectrumTour() {
  const box = useRef<HTMLDivElement>(null);
  const near = useInView(box, { once: true, margin: '900px 0px' });
  return (
    <div ref={box} className="h-[650px] bg-[#020409] sm:h-[695px]">
      {near && <SpectrumCorridor works={chipsOnAxis} tour />}
    </div>
  );
}
