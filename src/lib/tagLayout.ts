export interface TagSpot {
  /** Point on the picture that the tag names, in px. */
  x: number;
  y: number;
  /** Size of the written tag in px. */
  w: number;
  h: number;
}

/**
 * Places a word above each point so that no two words touch and all stay in the picture. Returns the middle of each word's
 * lower edge; a line leads from there down to the point.
 */
export function placeTags(spots: TagSpot[], width: number, height: number, rise = 34, gap = 7): { x: number; y: number }[] {
  const placed: { l: number; r: number; t: number; b: number }[] = [];
  const at = new Array<{ x: number; y: number }>(spots.length);
  const order = spots.map((_, i) => i).sort((a, b) => spots[b].y - spots[a].y); // the nearest first: words of far parts move up behind them
  for (const i of order) {
    const { x, y, w, h } = spots[i];
    const middle = Math.min(width - w / 2 - gap, Math.max(w / 2 + gap, x));
    let bottom = Math.max(h + gap, y - rise);
    for (let tries = 0; tries < 40; tries++) {
      const hit = placed.find((p) => middle - w / 2 < p.r + gap && middle + w / 2 > p.l - gap && bottom - h < p.b + gap && bottom > p.t - gap);
      if (!hit) break;
      bottom = hit.t - gap - 0.5;
    }
    placed.push({ l: middle - w / 2, r: middle + w / 2, t: bottom - h, b: bottom });
    at[i] = { x: middle, y: Math.min(height, bottom) };
  }
  return at;
}

type Rectangle = readonly [x: number, y: number, w: number, h: number];

/** How far a point lies inside a rectangle (positive) or outside it (negative). */
const depthIn = (x: number, y: number, [l, t, w, h]: Rectangle) => Math.min(x - l, l + w - x, y - t, t + h - y);

/**
 * The spot that best stands for one part among all: deep inside one of its own boxes and well away from those of the others.
 * A part like the supply lines lies all round the circuits; the middle of its largest box may belong to something else.
 */
export function markOf(parts: { boxes: Rectangle[] }[], index: number): { x: number; y: number } {
  let best = { x: 50, y: 50, score: -Infinity };
  for (const box of parts[index].boxes) {
    const [l, t, w, h] = box;
    for (let i = 1; i < 24; i++) {
      for (let j = 1; j < 24; j++) {
        const [x, y] = [l + (w * i) / 24, t + (h * j) / 24];
        const own = depthIn(x, y, box);
        const others = Math.max(-6, ...parts.flatMap((p, k) => (k === index ? [] : p.boxes.map((b) => (b[2] * b[3] > w * h ? -6 : depthIn(x, y, b))))));
        const middle = 0.02 * Math.hypot(x - l - w / 2, y - t - h / 2); // where all is equal, the middle
        const score = Math.min(own, 4) - 2 * Math.max(0, others + 2) + 0.15 * Math.min(w, h) - middle;
        if (score > best.score) best = { x, y, score };
      }
    }
  }
  return best;
}
