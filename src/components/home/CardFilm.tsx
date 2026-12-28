'use client';

import { useEffect, useRef, useState } from 'react';
import { useInView } from 'framer-motion';
import { BASE_PATH } from '@/lib/basePath';
import { useMotionMode } from '@/lib/useMotionMode';

export type CardFilmId = 'radar' | 'thz' | 'oscillator' | 'layout' | 'crystal';

/** Milliseconds a film rests on its last picture before it starts again. */
const REST = 2400;

/**
 * A short path-traced film on a card. It plays by itself as long as the card is in sight and waits while it is not. The picture under it
 * is its last frame: it stands in before the film runs, and it softens the way from the end back to the beginning.
 */
export default function CardFilm({ id, alt }: { id: CardFilmId; alt: string }) {
  const still = useMotionMode() === 'reduced';
  const box = useRef<HTMLDivElement>(null);
  const film = useRef<HTMLVideoElement>(null);
  const near = useInView(box, { once: true, margin: '200px 0px' });
  const seen = useInView(box, { amount: 0.3 });
  const [running, setRunning] = useState(false);
  const [over, setOver] = useState(false);

  useEffect(() => {
    const video = film.current;
    if (!video) return;
    if (!seen) return video.pause();
    if (!over) {
      video.play().catch(() => undefined); // a browser that saves power refuses; the picture stays
      return;
    }
    const again = setTimeout(() => {
      video.currentTime = 0;
      setOver(false);
    }, REST);
    return () => clearTimeout(again);
  }, [seen, over, near, still]);

  const src = `${BASE_PATH}/films/card-${id}`;
  return (
    <div ref={box} className="absolute inset-0">
      {near && !still && (
        <video
          ref={film}
          src={`${src}.mp4`}
          muted
          playsInline
          preload="auto"
          aria-hidden="true"
          onPlaying={() => setRunning(true)}
          onEnded={() => {
            setRunning(false);
            setOver(true);
          }}
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element -- the film's own last frame, already sized for a card */}
      <img src={`${src}.webp`} alt={alt} loading="lazy" decoding="async" className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${running ? 'opacity-0' : 'opacity-100'}`} />
    </div>
  );
}
