'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useInView } from 'framer-motion';
import Link from '@/components/Link';
import { FILM_SIZE, films, type FilmCut, type FilmId } from '@/data/films';
import { needsSharp, playsSharp } from '@/lib/filmFile';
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
          const span = s[cut];
          if (!span) return null;
          const [[x1, y1], [x2, y2]] = [span.from, span.to].map(([x, y]) => [(x / 100) * width, (y / 100) * height]);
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
        const span = s[cut];
        if (!span) return null;
        const [x, y] = span.label;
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
          <Link key={l.text} href={l.href} tabIndex={shown ? undefined : -1} {...place} className={`${look} px-2 py-1.5 underline decoration-[#ffffff]/35 underline-offset-4 transition-colors hover:bg-black/80 hover:text-uci-gold hover:decoration-current focus-visible:outline-2 focus-visible:outline-[#ffffff] lg:text-sm ${shown ? 'pointer-events-auto' : ''}`}>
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

/** Milliseconds the sharp film has to begin, once it should play, before the small one takes its place. */
const PATIENCE = 1500;

interface FilmBandProps {
  id: FilmId;
  className?: string;
  onRunning?: (running: boolean) => void;
}

/**
 * A film in its own dark band. It loads when it comes near and plays by itself when half of it is on screen. It waits while it is out
 * of sight, so nobody misses a part, and rests on its last frame, where the labels appear. Who comes back later sees it again. A still
 * of that last frame stands in until the film has its first picture, under reduced motion, and where the browser refuses to play.
 *
 * Sharp screens get the film as large as it was drawn, if it was drawn in 4K. If that file is slow to begin or has to stop for data, the small one goes on
 * from the same place.
 */
export default function FilmBand(props: FilmBandProps) {
  const cut: FilmCut = useMediaQuery('(max-width: 639px)') ? 'tall' : 'wide';
  return <Band key={cut} cut={cut} {...props} />;
}

function Band({ id, cut, className = '', onRunning }: FilmBandProps & { cut: FilmCut }) {
  const film = films[id];
  const { headline, caption } = cut === 'tall' ? { ...film, ...film.onPhones } : film;
  const still = useMotionMode() === 'reduced';
  const boxRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const holdRef = useRef<HTMLCanvasElement>(null);
  const near = useInView(boxRef, { once: true, margin: '300px 0px' }); // its picture
  const close = useInView(boxRef, { once: true, margin: '60px 0px' }); // the film itself: on Home it lies right under the first screen, which must not wait for it
  const watched = useInView(boxRef, { amount: 0.5 });
  const inSight = useInView(boxRef);
  const left = useRef(false);
  const resumeAt = useRef(0);
  const [sharp, setSharp] = useState<{ picture: boolean; film: boolean } | null>(null); // which files to take, null until that is known
  const [begun, setBegun] = useState(false);
  const [ended, setEnded] = useState(false);
  const [refused, setRefused] = useState(false);

  useEffect(() => {
    const box = boxRef.current;
    if (!near || !box) return;
    let here = true;
    const picture = Boolean(film.sharp) && needsSharp(box.clientWidth * window.devicePixelRatio, cut);
    playsSharp().then((plays) => here && setSharp({ picture, film: picture && plays }));
    return () => {
      here = false;
    };
  }, [near, cut, film]);

  const { width, height } = FILM_SIZE[cut];
  const file = `/films/${id}-${cut}`;
  const large = sharp?.film ?? false;
  const src = sharp && close && !still ? `${file}${large ? '-l' : ''}.mp4` : undefined;

  /** The small film goes on where the sharp one stopped; the picture it stopped at stays until then. */
  const takeSmall = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    resumeAt.current = video.currentTime;
    if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) holdRef.current?.getContext('2d')?.drawImage(video, 0, 0, width, height);
    video.removeAttribute('src');
    video.load(); // ends the download
    setSharp((s) => s && { ...s, film: false });
  }, [width, height]);

  const play = useCallback((video: HTMLVideoElement) => {
    // Low Power Mode and some browsers block autoplay. Any other error is no refusal: a reader who scrolls on also breaks off a start.
    video.play().catch((e: DOMException) => e.name === 'NotAllowedError' && setRefused(true));
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (!inSight) {
      left.current = true;
      return video.pause();
    }
    if (!watched || (video.ended && !left.current)) return;
    if (video.ended) setEnded(false);
    left.current = false;
    play(video);
    if (!large) return;
    const patience = setTimeout(() => video.readyState < HTMLMediaElement.HAVE_FUTURE_DATA && takeSmall(), PATIENCE);
    return () => clearTimeout(patience);
  }, [watched, inSight, src, large, play, takeSmall]); // a new `src` is a new video

  const atEnd = still || refused || ended;
  const replay = () => {
    setEnded(false);
    setRefused(false);
    const video = videoRef.current;
    if (!video) return;
    resumeAt.current = 0;
    if (video.error) video.load(); // asks for the file once more
    video.currentTime = 0;
    play(video);
  };

  return (
    <figure className={className}>
      <div className="overflow-hidden bg-[#020305]">
        {/* Never higher than the window under the menu, so that the whole picture is in sight at once. */}
        <div ref={boxRef} className="relative mx-auto" style={{ aspectRatio: `${width} / ${height}`, maxWidth: `calc((100svh - 7rem) * ${(width / height).toFixed(3)})` }}>
          <canvas ref={holdRef} width={width} height={height} aria-hidden="true" className="absolute inset-0 h-full w-full" />
          {src && (
            <video
              key={src}
              ref={videoRef}
              src={src}
              muted
              playsInline
              preload="auto"
              aria-label={headline}
              className="absolute inset-0 h-full w-full object-cover"
              onLoadedMetadata={(e) => {
                if (resumeAt.current) e.currentTarget.currentTime = resumeAt.current;
              }}
              onLoadedData={() => setBegun(true)}
              onPlaying={() => onRunning?.(true)}
              onPause={() => onRunning?.(false)}
              onWaiting={(e) => large && e.currentTarget.currentTime > 0 && !e.currentTarget.seeking && takeSmall()}
              onEnded={() => setEnded(true)}
              onError={() => (large ? takeSmall() : setRefused(true))}
            />
          )}
          {sharp && (
            // eslint-disable-next-line @next/next/no-img-element -- the film's own last frame, already sized for this cut
            <img src={`${file}${sharp.picture ? '-l' : ''}.webp`} alt="" className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${atEnd || !begun ? 'opacity-100' : 'opacity-0'}`} />
          )}
          <Overlay id={id} cut={cut} shown={atEnd} />
          {!still && atEnd && (
            <button
              type="button"
              onClick={replay}
              className={`absolute rounded-md bg-black/60 px-3 py-1.5 text-xs font-semibold text-[#ffffff]/90 transition-colors hover:bg-black/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${film.replay === 'top right' ? 'right-3 top-3 sm:right-5 sm:top-5' : 'bottom-3 left-3 sm:bottom-5 sm:left-5'}`}
            >
              {refused ? 'Play' : 'Play again'}
            </button>
          )}
        </div>
      </div>
      <figcaption className="mx-auto mt-5 max-w-3xl px-4 text-center">
        <span className="block font-semibold text-eng-blue dark:text-slate-100">{headline}</span>
        <span className="mt-1 block text-sm leading-relaxed text-slate-600 dark:text-slate-400">{caption}</span>
      </figcaption>
    </figure>
  );
}
