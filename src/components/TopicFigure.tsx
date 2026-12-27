'use client';

import { useEffect, useRef, useState } from 'react';
import { useInView } from 'framer-motion';
import { BASE_PATH } from '@/lib/basePath';

/**
 * The playable figure of a topic page: a self-contained file, public/figures/<slug>.html, in a frame that takes the
 * figure's own height. It loads when it comes near.
 */
export default function TopicFigure({ slug, title }: { slug: string; title: string }) {
  const ref = useRef<HTMLIFrameElement>(null);
  const near = useInView(ref, { once: true, margin: '500px 0px' });
  const [height, setHeight] = useState(680);

  useEffect(() => {
    const frame = ref.current;
    if (!frame || !near) return;
    let watch: ResizeObserver | null = null;
    const measure = () => {
      const page = frame.contentDocument?.body;
      if (!page) return;
      watch?.disconnect();
      watch = new ResizeObserver(() => setHeight(Math.ceil(page.scrollHeight) + frame.offsetHeight - frame.clientHeight)); // plus the border
      watch.observe(page);
    };
    frame.addEventListener('load', measure);
    return () => {
      frame.removeEventListener('load', measure);
      watch?.disconnect();
    };
  }, [near]);

  return (
    <iframe
      ref={ref}
      src={near ? `${BASE_PATH}/figures/${slug}.html` : undefined}
      title={title}
      className="block w-full rounded-2xl border border-panel-line bg-[#090e17]"
      style={{ height }}
    />
  );
}
