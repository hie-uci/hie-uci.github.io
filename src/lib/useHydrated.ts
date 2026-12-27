'use client';

import { useSyncExternalStore } from 'react';

const noSubscribe = () => () => {};

/** False in the server render and during hydration, true afterwards. */
export function useHydrated(): boolean {
  return useSyncExternalStore(noSubscribe, () => true, () => false);
}
