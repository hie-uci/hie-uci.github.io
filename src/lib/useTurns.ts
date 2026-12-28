'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * One thing moves at a time. Of several clips the first that is well in view and has not run yet takes its turn, then the next; the
 * one under the pointer goes first. A clip that has left the window may run again when the reader comes back.
 */
export function useTurns(count: number) {
  const boxes = useRef<(HTMLElement | null)[]>([]);
  const [inView, setInView] = useState<boolean[]>(() => Array(count).fill(false));
  const [done, setDone] = useState<boolean[]>(() => Array(count).fill(false));
  const [chosen, setChosen] = useState<number | null>(null);

  useEffect(() => {
    const put = (list: boolean[], i: number, value: boolean) => (list[i] === value ? list : list.map((v, k) => (k === i ? value : v)));
    const watch = new IntersectionObserver(
      (entries) => {
        for (const { target, intersectionRatio } of entries) {
          const i = boxes.current.indexOf(target as HTMLElement);
          setInView((list) => put(list, i, intersectionRatio >= 0.7));
          if (intersectionRatio === 0) setDone((list) => put(list, i, false));
        }
      },
      { threshold: [0, 0.7] },
    );
    for (const box of boxes.current) if (box) watch.observe(box);
    return () => watch.disconnect();
  }, [count]);

  const finish = useCallback((i: number) => {
    setDone((list) => list.map((v, k) => v || k === i));
    setChosen((c) => (c === i ? null : c));
  }, []);
  const playing = chosen ?? inView.findIndex((seen, i) => seen && !done[i]);
  return { place: (i: number) => (box: HTMLElement | null) => { boxes.current[i] = box; }, playing: playing < 0 ? null : playing, choose: setChosen, finish };
}
