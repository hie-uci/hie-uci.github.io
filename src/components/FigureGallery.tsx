'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { useInView } from 'framer-motion';
import JustifiedRows from './JustifiedRows';
import Lightbox from './Lightbox';
import { imageVariant } from '@/lib/imageLoader';
import { useMotionMode } from '@/lib/useMotionMode';

export interface Figure {
  src: string;
  /** What the picture shows; printed under it and read out as its alternative text. */
  caption: string;
  width: number;
  height: number;
  /** A muted loop shown in place of the still; `src` is then its poster. */
  videoSrc?: string;
}

/** A muted loop. It loads when it comes near, stops on request, and does not start by itself under reduced motion. */
function FigureLoop({ figure }: { figure: Figure }) {
  const ref = useRef<HTMLVideoElement>(null);
  const near = useInView(ref, { once: true, margin: '400px 0px' });
  const still = useMotionMode() === 'reduced';
  const [asked, setAsked] = useState<boolean | null>(null);
  const playing = asked ?? !still;

  useEffect(() => {
    const video = ref.current;
    if (!video || !near) return;
    if (playing) video.play().catch(() => setAsked(false)); // Low Power Mode refuses: show the button that starts it
    else video.pause();
  }, [near, playing]);

  return (
    <div className="relative">
      <video
        ref={ref}
        className="w-full rounded-lg border border-panel-line"
        style={{ aspectRatio: figure.width / figure.height }}
        muted
        loop
        playsInline
        preload="none"
        poster={imageVariant(figure.src, 800)}
        aria-label={figure.caption}
        src={near ? figure.videoSrc : undefined}
      />
      <button
        type="button"
        onClick={() => setAsked(!playing)}
        className="absolute bottom-2 right-2 min-h-8 rounded bg-black/70 px-3 text-xs font-medium text-[#ffffff] hover:bg-black/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uci-gold"
      >
        {playing ? 'Pause' : 'Play'}
        <span className="sr-only">: {figure.caption}</span>
      </button>
    </div>
  );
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
              <FigureLoop figure={f} />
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
