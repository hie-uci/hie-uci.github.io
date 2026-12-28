'use client';

import { useEffect, useRef, useState } from 'react';
import { BASE_PATH } from '@/lib/basePath';
import { useMotionMode } from '@/lib/useMotionMode';

export type CardFilmId = 'radar' | 'thz' | 'oscillator' | 'layout' | 'crystal';

interface CardFilmProps {
  id: CardFilmId;
  alt: string;
  playing: boolean;
  /** Its number among the cards, handed to `finish` when the film is over. */
  turn: number;
  finish: (turn: number) => void;
}

/** A short path-traced film on a card. It rests on its last frame, which is also the picture shown before it runs. */
export default function CardFilm({ id, alt, playing, turn, finish }: CardFilmProps) {
  const still = useMotionMode() === 'reduced';
  const film = useRef<HTMLVideoElement>(null);
  const [asked, setAsked] = useState(false);
  const [running, setRunning] = useState(false);
  if (playing && !still && !asked) setAsked(true);

  useEffect(() => {
    const video = film.current;
    if (!video || !asked) return;
    if (!playing) return video.pause();
    if (video.ended) video.currentTime = 0;
    video.play().catch(() => finish(turn)); // a browser that saves power keeps the picture; the next card gets its turn
  }, [playing, asked, turn, finish]);

  const src = `${BASE_PATH}/films/card-${id}`;
  return (
    <>
      {asked && <video ref={film} src={`${src}.mp4`} muted playsInline preload="auto" aria-hidden="true" onPlaying={() => setRunning(true)} onEnded={() => finish(turn)} className="absolute inset-0 h-full w-full object-cover" />}
      {/* eslint-disable-next-line @next/next/no-img-element -- the film's own last frame, already sized for a card */}
      <img src={`${src}.webp`} alt={alt} loading="lazy" decoding="async" className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${running ? 'opacity-0' : 'opacity-100'}`} />
    </>
  );
}
