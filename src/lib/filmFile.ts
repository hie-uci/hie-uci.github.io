import { FILM_SIZE, SHARP_SIZE, type FilmCut } from '../data/films';

/** What Chrome tells about the line; the other browsers say nothing. Its speed is left out: a new visitor's is always given as 1.5 Mbit/s. */
interface Line {
  saveData?: boolean;
  effectiveType?: string;
}

/** The sharp film as a decoder has to know it: HEVC with 10 bits, level 5.1 (tested against the files). */
export const SHARP_CODEC = 'hvc1.2.4.L153.B0';

/** Whether a band this many screen points wide shows clearly more than the small film holds. */
export function needsSharp(points: number, cut: FilmCut): boolean {
  return cut === 'wide' && points > 1.1 * FILM_SIZE.wide.width;
}

/** Whether this machine plays the sharp film without effort, on a line that is not known to be slow or paid by the byte. */
export async function playsSharp(): Promise<boolean> {
  const line = (navigator as Navigator & { connection?: Line }).connection;
  if (line?.saveData || (line?.effectiveType ?? '4g') !== '4g') return false;
  if (!navigator.mediaCapabilities) return false;
  const video = { contentType: `video/mp4; codecs="${SHARP_CODEC}"`, ...SHARP_SIZE, bitrate: 27_000_000, framerate: 60 };
  const answer = await navigator.mediaCapabilities.decodingInfo({ type: 'file', video }).catch(() => null); // a browser that cannot tell gets the film every one plays
  return answer !== null && answer.supported && answer.smooth && answer.powerEfficient;
}
