'use client';

import { useState } from 'react';
import Image from 'next/image';
import Lightbox from '@/components/Lightbox';
import { imageVariant } from '@/lib/imageLoader';
import type { Chip } from '@/data/chips';

/** The die photograph by itself, for a chip that has no tour. */
export default function ChipPhoto({ chip }: { chip: Chip }) {
  const [zoomed, setZoomed] = useState(false);
  const alt = `Die photograph of the ${chip.name}`;
  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6">
      <Image src={chip.image} alt={alt} width={chip.width} height={chip.height} sizes="(min-width: 768px) 720px, 100vw" className="h-auto w-full rounded-xl border border-panel-line" priority />
      <button type="button" onClick={() => setZoomed(true)} className="link-more mt-3">Open the full photograph</button>
      <Lightbox isOpen={zoomed} onClose={() => setZoomed(false)} src={imageVariant(chip.image, 1600)} alt={alt} title={chip.name} description={chip.process} />
    </div>
  );
}
