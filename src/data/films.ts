/**
 * The path-traced films (source and briefs in films/). Each has two cuts under public/films:
 * <id>-wide.mp4 (1920 × 816) and <id>-tall.mp4 (1080 × 1350, phones), and a .webp of each last frame.
 */
export type FilmId = 'pmcw' | 'module' | 'sixteen' | 'coil';

export type FilmCut = 'wide' | 'tall';

export const FILM_SIZE: Record<FilmCut, { width: number; height: number }> = {
  wide: { width: 1920, height: 816 },
  tall: { width: 1080, height: 1350 },
};

/** A name set over the last frame, at a point in percent of the picture. */
export interface FilmLabel {
  text: string;
  wide: [number, number];
  /** Left out where the phone's cut has no room for it. */
  tall?: [number, number];
}

/** A length marked between two points of the last frame. */
export interface FilmScale {
  text: string;
  wide: [[number, number], [number, number]];
  tall?: [[number, number], [number, number]];
}

export interface Film {
  headline: string;
  /** What is to scale, what is computed and what is exaggerated or slowed. */
  caption: string;
  labels: FilmLabel[];
  scales: FilmScale[];
}

export const films: Partial<Record<FilmId, Film>> = {};
