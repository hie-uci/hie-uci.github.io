'use client';

import { useState } from 'react';
import Image from 'next/image';

interface YouTubePlayerProps {
  id: string;
  title: string;
}

/** The clip's thumbnail until it is clicked: YouTube's player (about 1 MB each) loads only for a clip someone plays. */
export default function YouTubePlayer({ id, title }: YouTubePlayerProps) {
  const [playing, setPlaying] = useState(false);
  if (playing) {
    return (
      <iframe
        className="absolute inset-0 h-full w-full"
        src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1`}
        title={title}
        allow="autoplay; encrypted-media; picture-in-picture"
        allowFullScreen
      />
    );
  }
  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      aria-label={`Play video: ${title}`}
      className="group absolute inset-0 h-full w-full cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white"
    >
      <Image src={`https://img.youtube.com/vi/${id}/maxresdefault.jpg`} alt="" fill unoptimized className="object-cover transition-[filter] duration-300 group-hover:brightness-110" />
      <span aria-hidden="true" className="absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/70 text-on-accent transition-colors group-hover:bg-uci-blue">
        <svg className="ml-1 h-6 w-6" viewBox="0 0 10 10" fill="currentColor"><path d="M1.5 0.5v9l8-4.5z" /></svg>
      </span>
    </button>
  );
}
