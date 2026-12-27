'use client';

import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useHydrated } from '@/lib/useHydrated';

interface LightboxProps {
  isOpen: boolean;
  onClose: () => void;
  src: string;
  alt: string;
  title?: string;
  description?: string;
  /** Step to the neighbouring picture; leave out for a single picture. */
  onPrev?: () => void;
  onNext?: () => void;
}

const ARROW = 'absolute top-1/2 z-20 -translate-y-1/2 rounded-full bg-black/55 p-2.5 text-white/85 transition-colors hover:bg-black/80 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';

function Arrow({ direction, onClick }: { direction: 'prev' | 'next'; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      aria-label={direction === 'prev' ? 'Previous picture' : 'Next picture'}
      className={`${ARROW} ${direction === 'prev' ? 'left-3 sm:left-6' : 'right-3 sm:right-6'}`}
    >
      <svg aria-hidden="true" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d={direction === 'prev' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} />
      </svg>
    </button>
  );
}

/** A picture enlarged over the page. Escape closes it, the arrow keys step, focus returns to the opener. */
export default function Lightbox({ isOpen, onClose, src, alt, title, description, onPrev, onNext }: LightboxProps) {
  const hydrated = useHydrated();
  const closeRef = useRef<HTMLButtonElement>(null);
  const actions = useRef({ onClose, onPrev, onNext });

  useEffect(() => {
    actions.current = { onClose, onPrev, onNext };
  });

  useEffect(() => {
    if (!isOpen) return;
    const opener = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') actions.current.onClose();
      if (e.key === 'ArrowLeft') actions.current.onPrev?.();
      if (e.key === 'ArrowRight') actions.current.onNext?.();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      opener?.focus();
    };
  }, [isOpen]);

  if (!hydrated) return null;

  // On <body>: inside a glass panel, whose backdrop-filter makes it the frame of reference for
  // `position: fixed`, the overlay would cover the panel instead of the window.
  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={title ?? alt}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4 sm:p-10"
          onClick={onClose}
        >
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="absolute right-3 top-3 z-20 rounded-full p-2 text-white/75 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-white sm:right-6 sm:top-5"
            aria-label="Close"
          >
            <svg aria-hidden="true" className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          {onPrev && <Arrow direction="prev" onClick={onPrev} />}
          {onNext && <Arrow direction="next" onClick={onNext} />}

          <figure className="relative z-10 flex max-h-full max-w-6xl flex-col items-center" onClick={(e) => e.stopPropagation()}>
            {/* White behind the picture: several figures are line art with a transparent ground. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img key={src} src={src} alt={alt} className="max-h-[76vh] max-w-full rounded-lg bg-[#ffffff] object-contain" />
            {(title || description) && (
              <figcaption className="mt-4 max-w-2xl text-center">
                {title && <p className="text-lg font-semibold text-white">{title}</p>}
                {description && <p className="mt-1 text-sm leading-relaxed text-white/80">{description}</p>}
              </figcaption>
            )}
          </figure>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
