'use client';

import { useRef } from 'react';
import dynamic from 'next/dynamic';
import { useInView } from 'framer-motion';
import { spectrumWorks } from '@/data/spectrumWorks';

/** The 3D library loads only for visitors who come near this section. */
const RideStage = dynamic(() => import('./RideStage'), { ssr: false });

const chipsOnAxis = spectrumWorks.filter((w) => w.chip);
/** Screen heights of scrolling from one chip to the next. */
const STEP = 0.22;

/** Scrolling past this section rides along the frequency axis: the picture stays put and each chip turns to face the visitor in turn. */
export default function SpectrumRide() {
  const track = useRef<HTMLDivElement>(null);
  const near = useInView(track, { once: true, margin: '900px 0px' });
  return (
    <div ref={track} className="relative bg-[#020409]" style={{ height: `${Math.round(100 + (chipsOnAxis.length - 1) * STEP * 100)}svh` }}>
      <div className="sticky top-0 h-svh overflow-hidden text-[#ffffff]">{near && <RideStage works={chipsOnAxis} track={track} />}</div>
    </div>
  );
}
