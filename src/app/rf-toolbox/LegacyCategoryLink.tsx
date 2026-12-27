'use client';

import { useEffect } from 'react';
import { CATEGORIES } from './tools';

/** Links made before the tools had their own pages used ?category=<id>; take them to the group. */
export default function LegacyCategoryLink() {
  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('category');
    if (CATEGORIES.some((category) => category.id === requested)) document.getElementById(requested!)?.scrollIntoView();
  }, []);
  return null;
}
