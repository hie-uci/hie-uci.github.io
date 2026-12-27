'use client';

import { useCallback, useEffect, useEffectEvent, useState } from 'react';
import { decodeParams, defaultsOf, encodeParams, type Schema } from './urlParams';

const FLUSH_EVENT = 'rf-toolbox:flush-url';
const WRITE_DELAY_MS = 250;

/** Write any pending input change to the address bar now, e.g. before copying the link. */
export function flushUrlState() {
  window.dispatchEvent(new Event(FLUSH_EVENT));
}

/**
 * Tool inputs that live in the query string. The server render and the first client render show
 * the defaults; the URL is applied after mount, and later changes replace the history entry.
 *
 * Args:
 *   schema: A module-level constant; a new object on every render would reschedule the write.
 *   onRestore: Called once after mount with the decoded values. It may apply them to state held
 *     elsewhere, or return a patch that corrects values which only make sense together.
 *
 * Returns:
 *   The values, a setter that merges a patch, and whether the URL has been applied.
 */
export function useUrlState<S extends object>(schema: Schema<S>, onRestore?: (values: S) => Partial<S> | void) {
  const [values, setValues] = useState<S>(() => defaultsOf(schema));
  const [ready, setReady] = useState(false);

  const restore = useEffectEvent(() => {
    const restored = decodeParams(window.location.search, schema);
    setValues({ ...restored, ...onRestore?.(restored) });
    setReady(true);
  });

  // The URL only exists on the client and the server HTML shows the defaults, so it is read into
  // state after mount.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => restore(), []);

  useEffect(() => {
    if (!ready) return;
    const write = () => {
      window.clearTimeout(timer);
      const search = encodeParams(values, schema, window.location.search);
      if (search !== window.location.search) window.history.replaceState(null, '', window.location.pathname + search + window.location.hash);
    };
    const timer = window.setTimeout(write, WRITE_DELAY_MS);
    window.addEventListener(FLUSH_EVENT, write);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(FLUSH_EVENT, write);
    };
  }, [values, ready, schema]);

  const set = useCallback((patch: Partial<S>) => setValues((previous) => ({ ...previous, ...patch })), []);

  return [values, set, ready] as const;
}
