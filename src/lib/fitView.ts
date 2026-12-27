export type Point = readonly [x: number, y: number, z: number];

export interface Fit {
  /** From the camera to the origin, which it looks at. */
  distance: number;
  /** Where the middle of what is seen lies above the middle of the picture, as a share of the picture's height. */
  middle: number;
}

/**
 * How far a camera has to stand to see all points, from each of the given directions around them.
 * `lean`: angle from straight above (the y axis); `turns`: angles around it; `tanHalf`: tangent of half the camera's
 * vertical field of view; `fill`: share of the picture the points may take.
 */
export function fitView(points: Point[], lean: number, turns: number[], tanHalf: number, aspect: number, fill: number): Fit {
  const seen = turns.map((turn) => {
    const [sl, cl, st, ct] = [Math.sin(lean), Math.cos(lean), Math.sin(turn), Math.cos(turn)];
    // Each point as (right, up, towards the camera).
    return points.map(([x, y, z]) => [x * ct - z * st, y * sl - (x * st + z * ct) * cl, y * cl + (x * st + z * ct) * sl] as const);
  });
  const spread = (distance: number) => {
    let [side, top, bottom] = [0, -Infinity, Infinity];
    for (const [right, up, near] of seen.flat()) {
      const depth = (distance - near) * tanHalf;
      side = Math.max(side, Math.abs(right) / depth / aspect);
      top = Math.max(top, up / depth);
      bottom = Math.min(bottom, up / depth);
    }
    return { size: Math.max(side, (top - bottom) / 2), middle: (top + bottom) / 4 };
  };
  let near = Math.max(...seen.flat().map((p) => p[2])) + 1e-3;
  let far = near + 1;
  while (spread(far).size > fill) far = near + (far - near) * 2;
  for (let i = 0; i < 40; i++) {
    const half = (near + far) / 2;
    if (spread(half).size > fill) near = half;
    else far = half;
  }
  return { distance: far, middle: spread(far).middle };
}
