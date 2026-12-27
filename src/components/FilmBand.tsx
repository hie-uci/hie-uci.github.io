'use client';

import { useEffect, useRef, useState } from 'react';
import { useInView } from 'framer-motion';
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
        return (
          <span key={l.text} className="absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded bg-black/55 px-1.5 py-0.5 text-[11px] font-medium text-[#ffffff]/90 sm:text-xs" style={{ left: `${at[0]}%`, top: `${at[1]}%` }}>
            {l.text}
          </span>
        );
      })}
    </div>
  );
}

/**
 * A film in its own dark band. It loads when it comes near, plays once when half of it is on screen and
 * rests on its last frame, where the labels appear. Until it runs, under reduced motion, and where the
 * browser refuses to play, a still of that last frame stands in for it.
 */
export default function FilmBand({ id, className = '' }: { id: FilmId; className?: string }) {
  const film = films[id];
  const cut: FilmCut = useMediaQuery('(max-width: 639px)') ? 'tall' : 'wide';
  const still = useMotionMode() === 'reduced';
  const boxRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const near = useInView(boxRef, { once: true, margin: '600px 0px' });
  const watched = useInView(boxRef, { once: true, amount: 0.5 });
  const [ended, setEnded] = useState(false);
  const [refused, setRefused] = useState(false);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (!watched || still) return;
    videoRef.current?.play().catch(() => setRefused(true)); // Low Power Mode and some browsers block autoplay
  }, [watched, still, cut]);

  const { width, height } = FILM_SIZE[cut];
  const atEnd = still || refused || ended;
  const replay = () => {
    setEnded(false);
    setRefused(false);
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = 0;
    video.play().catch(() => setRefused(true));
  };

  return (
    <figure className={className}>
      <div ref={boxRef} className="relative w-full overflow-hidden bg-[#020305]" style={{ aspectRatio: `${width} / ${height}` }}>
        {!still && (
          <video key={cut} ref={videoRef} className="absolute inset-0 h-full w-full object-cover" muted playsInline preload={near ? 'auto' : 'none'} src={near ? `/films/${id}-${cut}.mp4` : undefined} onPlaying={() => setStarted(true)} onEnded={() => setEnded(true)} onError={() => setRefused(true)} aria-label={film.headline} />
        )}
        {/* The last frame stands in until the film runs, so its dark opening does not look like a video that failed to load. */}
        {near && (
          // eslint-disable-next-line @next/next/no-img-element -- the film's own last frame, already sized for this cut
          <img src={`/films/${id}-${cut}.webp`} alt="" className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${still || refused || !started ? 'opacity-100' : 'opacity-0'}`} />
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
