'use client';

import { useEffect, useRef, useState } from 'react';
import { useInView } from 'framer-motion';
import Link from '@/components/Link';
import { FILM_SIZE, films, type FilmCut, type FilmId } from '@/data/films';
import { useMediaQuery } from '@/lib/useMediaQuery';
import { useMotionMode } from '@/lib/useMotionMode';

/** Labels and lengths over the last frame; drawn as text and SVG so they stay sharp and can be read out. */
function Overlay({ id, cut, shown }: { id: FilmId; cut: FilmCut; shown: boolean }) {
  const film = films[id];
  const { width, height } = FILM_SIZE[cut];
  return (
    <div className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${shown ? 'opacity-100' : 'opacity-0'}`} aria-hidden={!shown}>
      <svg viewBox={`0 0 ${width} ${height}`} className="absolute inset-0 h-full w-full" aria-hidden="true">
        {film.scales.map((s) => {
          const { from, to } = s[cut];
          const [[x1, y1], [x2, y2]] = [from, to].map(([x, y]) => [(x / 100) * width, (y / 100) * height]);
          const length = Math.hypot(x2 - x1, y2 - y1);
          const [nx, ny] = [(-(y2 - y1) / length) * 12, ((x2 - x1) / length) * 12];
          return (
            <path
              key={s.text}
              d={`M${x1 - nx} ${y1 - ny}L${x1 + nx} ${y1 + ny}M${x1} ${y1}L${x2} ${y2}M${x2 - nx} ${y2 - ny}L${x2 + nx} ${y2 + ny}`}
              stroke="#ffffff"
              strokeOpacity={0.8}
              strokeWidth={cut === 'wide' ? 2 : 3}
              fill="none"
            />
          );
        })}
      </svg>
      {film.scales.map((s) => {
        const [x, y] = s[cut].label;
        return (
          <span key={s.text} className="absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded bg-[#020305]/70 px-1.5 text-xs font-semibold tabular-nums text-[#ffffff] sm:text-sm" style={{ left: `${x}%`, top: `${y}%` }}>
            {s.text}
          </span>
        );
      })}
      {film.labels.map((l) => {
        const at = l[cut];
        if (!at) return null;
        const place = { style: { left: `${at[0]}%`, top: `${at[1]}%` } };
        const look = 'absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded bg-black/55 text-[11px] font-medium text-[#ffffff]/90 sm:text-xs';
        return l.href ? (
          <Link key={l.text} href={l.href} tabIndex={shown ? undefined : -1} {...place} className={`${look} px-2 py-1.5 underline decoration-[#ffffff]/35 underline-offset-4 transition-colors hover:bg-black/80 hover:text-uci-gold hover:decoration-current focus-visible:outline-2 focus-visible:outline-[#ffffff] sm:text-sm ${shown ? 'pointer-events-auto' : ''}`}>
            {l.text}
          </Link>
        ) : (
          <span key={l.text} {...place} className={`${look} px-1.5 py-0.5`}>
            {l.text}
          </span>
        );
      })}
    </div>
  );
}

/**
 * A film in its own dark band. It loads when it comes near and plays by itself when half of it is on screen. It waits while it is out
 * of sight, so nobody misses a part, and rests on its last frame, where the labels appear. Who comes back later sees it again. Until
 * it runs, under reduced motion, and where the browser refuses to play, a still of that last frame stands in for it.
 */
export default function FilmBand({ id, className = '', onRunning }: { id: FilmId; className?: string; onRunning?: (running: boolean) => void }) {
  const film = films[id];
  const cut: FilmCut = useMediaQuery('(max-width: 639px)') ? 'tall' : 'wide';
  const still = useMotionMode() === 'reduced';
  const boxRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const near = useInView(boxRef, { once: true, margin: '300px 0px' }); // its picture
  const close = useInView(boxRef, { once: true, margin: '60px 0px' }); // the film itself: on Home it lies right under the first screen, which must not wait for it
  const watched = useInView(boxRef, { amount: 0.5 });
  const inSight = useInView(boxRef);
  const left = useRef(false);
  const [ended, setEnded] = useState(false);
  const [refused, setRefused] = useState(false);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || still) return;
    if (!inSight) {
      left.current = true;
      return video.pause();
    }
    if (!watched || (video.ended && !left.current)) return;
    if (video.ended) setEnded(false);
    left.current = false;
    // Low Power Mode and some browsers block autoplay. Any other error is no refusal: a reader who scrolls on also breaks off a start.
    video.play().catch((e: DOMException) => e.name === 'NotAllowedError' && setRefused(true));
  }, [watched, inSight, still, cut]);

  const { width, height } = FILM_SIZE[cut];
  const atEnd = still || refused || ended;
  const replay = () => {
    setEnded(false);
    setRefused(false);
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = 0;
    video.play().catch(() => setRefused(true)); // also when the file is missing: the button comes back
  };

  return (
    <figure className={className}>
      <div ref={boxRef} className="relative w-full overflow-hidden bg-[#020305]" style={{ aspectRatio: `${width} / ${height}` }}>
        {!still && (
          <video key={cut} ref={videoRef} className="absolute inset-0 h-full w-full object-cover" muted playsInline preload={close ? 'auto' : 'none'} src={close ? `/films/${id}-${cut}.mp4` : undefined} onPlaying={() => { setStarted(true); onRunning?.(true); }} onPause={() => onRunning?.(false)} onEnded={() => setEnded(true)} onError={() => setRefused(true)} aria-label={film.headline} />
        )}
        {/* The last frame stands in until the film runs, so its dark opening does not look like a video that failed to load. */}
        {near && (
          // eslint-disable-next-line @next/next/no-img-element -- the film's own last frame, already sized for this cut
          <img
            src={`/films/${id}-${cut}.webp`}
            srcSet={film.sharpRest && cut === 'wide' ? `/films/${id}-wide.webp 1920w, /films/${id}-wide-l.webp 2880w` : undefined}
            sizes="(min-width: 1280px) 1216px, 100vw"
            alt=""
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${atEnd || !started ? 'opacity-100' : 'opacity-0'}`}
          />
        )}
        <Overlay id={id} cut={cut} shown={atEnd} />
        {!still && atEnd && (
          <button type="button" onClick={replay} className="absolute bottom-3 left-3 rounded-md bg-black/60 px-3 py-1.5 text-xs font-semibold text-[#ffffff]/90 transition-colors hover:bg-black/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:bottom-5 sm:left-5">
            {refused ? 'Play' : 'Play again'}
          </button>
        )}
      </div>
      <figcaption className="mx-auto mt-5 max-w-3xl px-4 text-center">
        <span className="block font-semibold text-eng-blue dark:text-slate-100">{film.headline}</span>
        <span className="mt-1 block text-sm leading-relaxed text-slate-600 dark:text-slate-400">{film.caption}</span>
      </figcaption>
    </figure>
  );
}
