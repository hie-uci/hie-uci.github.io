'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import Contained from '@/components/Contained';
import Lightbox from '@/components/Lightbox';
import { imageVariant } from '@/lib/imageLoader';
import type { Chip } from '@/data/chips';

const Chip3D = dynamic(() => import('./Chip3D'), { ssr: false });

/** Photo: as printed. Up: the 3D model is shown or rising. Down: it sinks back into the photo. */
type View = 'photo' | 'up' | 'down';

/**
 * The die photo with its blocks: pointing at a block, on the photo or in the list, lights it up in both
 * places and dims the rest of the die. Boxes are percentages of the photo. A button raises the metal from the photo
 * in 3D, in the same place.
 */
export default function DieExplorer({ chip }: { chip: Chip }) {
  const [active, setActive] = useState<number | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const [view, setView] = useState<View>('photo');
  const [trouble, setTrouble] = useState('');
  const { blocks } = chip;
  const box = active === null ? null : blocks[active];
  const stayFlat = (message: string) => {
    setTrouble(message);
    setView('photo');
  };
  const toggle = () => {
    setTrouble('');
    setView((v) => (v === 'up' ? 'down' : 'up'));
  };
  /** Fetches the 3D view's code and the model while the pointer is still on its way to the click. */
  const warm = () => void import('./Chip3D').then((m) => m.warmUp(chip.slug), () => undefined); // a click says what is wrong
  // A block can lie inside another one (the coil inside its choke): the smaller box has to be on top to be reached.
  const hitOrder = blocks.map((_, i) => i).sort((a, b) => blocks[b].w * blocks[b].h - blocks[a].w * blocks[a].h);

  return (
    <div className={blocks.length > 0 ? 'grid gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]' : 'mx-auto max-w-3xl'}>
      <div>
        <div className="relative overflow-hidden rounded-xl border border-panel-line">
          <Image src={chip.image} alt={`Die photograph of the ${chip.name}`} width={chip.width} height={chip.height} sizes="(min-width: 1024px) 660px, 100vw" className="h-auto w-full" priority />
          {view === 'photo' && box && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute rounded-[3px] outline-2 outline-uci-gold transition-all duration-200 ease-out"
              style={{ left: `${box.x}%`, top: `${box.y}%`, width: `${box.w}%`, height: `${box.h}%`, boxShadow: '0 0 0 200vmax rgba(2, 6, 23, 0.62)' }}
            />
          )}
          {view === 'photo' && hitOrder.map((i) => {
            const b = blocks[i];
            return (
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
            );
          })}
          {view !== 'photo' && (
            <Contained onFail={() => stayFlat('The 3D view did not load. Reload the page to try again.')}>
              <Chip3D slug={chip.slug} name={chip.name} image={chip.image} raised={view === 'up'} onFlat={() => setView('photo')} onError={stayFlat} />
            </Contained>
          )}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
          <button type="button" onPointerEnter={warm} onFocus={warm} onClick={toggle} className="btn btn-outline">
            {view === 'up' ? 'Back to the photograph' : 'See it in 3D'}
          </button>
          <button type="button" onClick={() => setZoomed(true)} className="link-more">
            Open the full photograph
          </button>
        </div>
        <p className="mt-3 min-h-10 text-sm leading-snug text-gray-500" role="status">
          {trouble || (view === 'photo' ? '' : 'Traced from the photograph; drag to turn it. Heights are for the eye only, and what the photograph does not show is a guess.')}
        </p>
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
