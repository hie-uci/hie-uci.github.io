interface Yielding {
  scheduler?: { yield?: () => Promise<void> };
}

/**
 * Long work in short pieces. Await the returned function between two steps: most of the time it goes straight on, but after `ms` of
 * work the browser first gets a moment for the reader's finger and for the next picture.
 */
export function inPieces(ms = 7): () => Promise<void> {
  let since = performance.now();
  return async () => {
    if (performance.now() - since < ms) return;
    const { scheduler } = globalThis as Yielding;
    await (scheduler?.yield ? scheduler.yield() : new Promise<void>((go) => setTimeout(go)));
    since = performance.now();
  };
}
