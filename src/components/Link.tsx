'use client';

import NextLink from 'next/link';
import { useState, type ComponentProps } from 'react';

/**
 * next/link that prefetches a page when the pointer or focus reaches the link, not when the link scrolls into
 * view. A page with forty links otherwise sends over a hundred requests nobody asked for, and GitHub Pages
 * answers 429 (Too Many Requests) to an address that sends too many: a class behind one campus address would.
 */
export default function Link({ onPointerEnter, onFocus, ...props }: ComponentProps<typeof NextLink>) {
  const [wanted, setWanted] = useState(false);
  return (
    <NextLink
      {...props}
      prefetch={wanted ? null : false}
      onPointerEnter={(e) => {
        setWanted(true);
        onPointerEnter?.(e);
      }}
      onFocus={(e) => {
        setWanted(true);
        onFocus?.(e);
      }}
    />
  );
}
