'use client';

import { useState } from 'react';
import Image from 'next/image';
import JustifiedRows from './JustifiedRows';
import Lightbox from './Lightbox';
import { imageVariant } from '@/lib/imageLoader';

export interface Figure {
  src: string;
  /** What the picture shows; printed under it and read out as its alternative text. */
  caption: string;
  width: number;
  height: number;
  /** A muted loop shown in place of the still; `src` is then its poster. */
  videoSrc?: string;
}

/** Captioned figures in justified rows; a click enlarges one. No figure is cropped, which matters for plots. */
export default function FigureGallery({ figures }: { figures: Figure[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const stills = figures.filter((f) => !f.videoSrc);
  const shown = open === null ? null : stills[open];
  const step = (by: number) => setOpen((i) => (i === null ? null : (i + by + stills.length) % stills.length));

  return (
    <>
      <JustifiedRows items={figures} ratio={(f) => f.width / f.height} itemKey={(f) => f.src} perRow={4.6} className="gap-x-3 gap-y-5 [--row:112px]" rowClassName="gap-x-3">
        {(f) => (
          <>
            {f.videoSrc ? (
              <video
                className="w-full rounded-lg border border-panel-line"
                style={{ aspectRatio: f.width / f.height }}
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                poster={imageVariant(f.src, 800)}
                aria-label={f.caption}
              >
                <source src={f.videoSrc} type="video/mp4" />
              </video>
            ) : (
              <button
                type="button"
                onClick={() => setOpen(stills.indexOf(f))}
                aria-label={`Enlarge: ${f.caption}`}
                className="block w-full cursor-zoom-in overflow-hidden rounded-lg border border-panel-line bg-[#ffffff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uci-blue-light"
              >
                <Image src={f.src} alt="" width={f.width} height={f.height} sizes="(min-width: 640px) 420px, 60vw" className="h-auto w-full" />
              </button>
            )}
            {/* width 0 + min-width 100%: the text wraps to the picture and never widens it. */}
            <p className="mt-2 w-0 min-w-full text-xs leading-snug text-gray-600">{f.caption}</p>
          </>
        )}
      </JustifiedRows>
      <Lightbox
        isOpen={shown !== null}
        onClose={() => setOpen(null)}
        src={shown ? imageVariant(shown.src, 1600) : ''}
        alt={shown?.caption ?? ''}
        description={shown?.caption}
        onPrev={stills.length > 1 ? () => step(-1) : undefined}
        onNext={stills.length > 1 ? () => step(1) : undefined}
      />
    </>
  );
}
