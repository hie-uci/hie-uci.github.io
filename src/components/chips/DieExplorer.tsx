'use client';

import { useState } from 'react';
import Image from 'next/image';
import Lightbox from '@/components/Lightbox';
import { imageVariant } from '@/lib/imageLoader';
import type { Chip } from '@/data/chips';

/**
 * The die photo with its blocks: pointing at a block, on the photo or in the list, lights it up in both
 * places and dims the rest of the die. Boxes are percentages of the photo.
 */
export default function DieExplorer({ chip }: { chip: Chip }) {
  const [active, setActive] = useState<number | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const { blocks } = chip;
  const box = active === null ? null : blocks[active];

  return (
    <div className={blocks.length > 0 ? 'grid gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]' : 'mx-auto max-w-3xl'}>
      <div>
        <div className="relative overflow-hidden rounded-xl border border-panel-line">
          <Image src={chip.image} alt={`Die photograph of the ${chip.name}`} width={chip.width} height={chip.height} sizes="(min-width: 1024px) 660px, 100vw" className="h-auto w-full" priority />
          {box && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute rounded-[3px] outline-2 outline-uci-gold transition-all duration-200 ease-out"
              style={{ left: `${box.x}%`, top: `${box.y}%`, width: `${box.w}%`, height: `${box.h}%`, boxShadow: '0 0 0 200vmax rgba(2, 6, 23, 0.62)' }}
            />
          )}
          {blocks.map((b, i) => (
            <button
              key={b.label}
              type="button"
              tabIndex={-1}
              aria-hidden="true"
              onPointerEnter={() => setActive(i)}
              onPointerLeave={() => setActive(null)}
              onClick={() => setActive(i)}
              className="absolute cursor-help"
              style={{ left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, height: `${b.h}%` }}
            />
          ))}
        </div>
        <button type="button" onClick={() => setZoomed(true)} className="link-more mt-3">
          Open the full photograph
        </button>
      </div>

      {blocks.length > 0 && (
        <div>
          <h2 className="text-xl font-semibold text-eng-blue">On the die</h2>
          <ul className="mt-3 divide-y divide-panel-line border-y border-panel-line">
            {blocks.map((b, i) => (
              <li key={b.label}>
                <button
                  type="button"
                  onPointerEnter={() => setActive(i)}
                  onPointerLeave={() => setActive(null)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  onClick={() => setActive(i)}
                  className={`w-full border-l-2 py-3 pl-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uci-blue-light ${active === i ? 'border-uci-gold bg-uci-gold/10' : 'border-transparent'}`}
                >
                  <span className="block text-sm font-semibold text-eng-blue">{b.label}</span>
                  {b.text && <span className="mt-0.5 block text-sm leading-relaxed text-gray-600">{b.text}</span>}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Lightbox isOpen={zoomed} onClose={() => setZoomed(false)} src={imageVariant(chip.image, 1600)} alt={`Die photograph of the ${chip.name}`} title={chip.name} description={chip.process} />
    </div>
  );
}
