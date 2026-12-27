/**
 * FMCW ranging with sound: a loudspeaker repeats a short linear sweep, each echo is compressed against the known sweep,
 * echoes that stay the same are subtracted, and what moves is left. Range resolution c / 2B, as for a radar
 * (M. A. Richards, Fundamentals of Radar Signal Processing). Moving-target cancellation as in a delay-line canceller.
 */
export const SOUND_SPEED = 343; // m/s, dry air at 20 °C
/** Samples in one sweep; public/worklets/sound-radar.js hands over blocks of the same length. */
export const PERIOD = 1024;
export const SAMPLE_RATE = 48000;
export const SWEEP_HZ = { from: 14500, to: 19500 };
/** How far the profiles reach, in metres. */
export const REACH = 1.5;

/** The strongest of some 400 noise samples lies about 10 dB above their median; a hand has to stand clear of that. */
const THRESHOLD_DB = 16;
/** The echo is compared with those of so many periods ago. Two lags, so that no hand speed is invisible to both. */
const LAGS = [3, 5];
const BLIND_ZONE = 0.08; // metres next to the loudspeaker
const LOST_AFTER = 14; // periods

export const resolution = () => SOUND_SPEED / (2 * (SWEEP_HZ.to - SWEEP_HZ.from));

interface Spectrum {
  re: Float64Array;
  im: Float64Array;
}

/** Complex FFT in place (radix 2); the length has to be a power of two. */
export function fft({ re, im }: Spectrum, inverse = false) {
  const n = re.length;
  if (n & (n - 1)) throw new RangeError(`FFT length must be a power of two, got ${n}.`);
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let size = 2; size <= n; size <<= 1) {
    const angle = ((inverse ? 2 : -2) * Math.PI) / size;
    const half = size >> 1;
    for (let k = 0; k < half; k++) {
      const [c, s] = [Math.cos(angle * k), Math.sin(angle * k)];
      for (let u = k; u < n; u += size) {
        const v = u + half;
        const [x, y] = [re[v] * c - im[v] * s, re[v] * s + im[v] * c];
        [re[v], im[v]] = [re[u] - x, im[u] - y];
        re[u] += x;
        im[u] += y;
      }
    }
  }
  if (!inverse) return;
  for (let i = 0; i < n; i++) {
    re[i] /= n;
    im[i] /= n;
  }
}

/** One period of the sweep, soft at both ends so that the loop does not click. */
export function sweepPeriod(): Float32Array<ArrayBuffer> {
  const seconds = PERIOD / SAMPLE_RATE;
  const slope = (SWEEP_HZ.to - SWEEP_HZ.from) / seconds;
  const edge = PERIOD * 0.12;
  return Float32Array.from({ length: PERIOD }, (_, i) => {
    const t = i / SAMPLE_RATE;
    const rise = Math.min(1, i / edge, (PERIOD - 1 - i) / edge);
    return Math.sin(2 * Math.PI * (SWEEP_HZ.from * t + (slope * t * t) / 2)) * (0.5 - 0.5 * Math.cos(Math.PI * rise));
  });
}

export interface Reading {
  /** dB above the noise, by distance; one entry every `Ranger.step` metres. */
  profile: Float32Array;
  /** Metres to what moves, or null. */
  range: number | null;
}

/** Turns periods of microphone samples into readings. */
export class Ranger {
  /** Metres per sample of delay, there and back. */
  readonly step = SOUND_SPEED / SAMPLE_RATE / 2;
  private readonly bins = Math.floor(REACH / this.step);
  private readonly match: Spectrum;
  private readonly strength = new Float64Array(PERIOD);
  private past: Spectrum[] = [];
  private zero = -1;
  private frames = 0;
  private floor = 0;
  private range: number | null = null;
  private misses = 0;

  constructor() {
    const sweep = { re: Float64Array.from(sweepPeriod()), im: new Float64Array(PERIOD) };
    fft(sweep);
    const [lo, hi] = [Math.ceil((SWEEP_HZ.from / SAMPLE_RATE) * PERIOD), Math.floor((SWEEP_HZ.to / SAMPLE_RATE) * PERIOD)];
    this.match = { re: new Float64Array(PERIOD), im: new Float64Array(PERIOD) };
    for (let k = lo; k <= hi; k++) {
      const taper = 0.54 - 0.46 * Math.cos((2 * Math.PI * (k - lo)) / (hi - lo)); // Hamming, against range side lobes
      this.match.re[k] = sweep.re[k] * taper;
      this.match.im[k] = -sweep.im[k] * taper;
    }
  }

  private compress(samples: Float32Array): Spectrum {
    const s = { re: Float64Array.from(samples), im: new Float64Array(PERIOD) };
    fft(s);
    for (let k = 0; k < PERIOD; k++) {
      const [a, b] = [s.re[k], s.im[k]];
      s.re[k] = a * this.match.re[k] - b * this.match.im[k];
      s.im[k] = a * this.match.im[k] + b * this.match.re[k];
    }
    fft(s, true);
    return s;
  }

  /** The straight way from loudspeaker to microphone is by far the strongest: it marks distance zero. */
  private findZero(echo: Spectrum) {
    for (let i = 0; i < PERIOD; i++) this.strength[i] += 0.1 * (Math.hypot(echo.re[i], echo.im[i]) - this.strength[i]);
    if (this.frames % 24 !== 8) return;
    const best = this.strength.indexOf(this.strength.reduce((a, b) => Math.max(a, b)));
    if (Math.abs(best - this.zero) <= 2) return;
    this.zero = best;
    this.past = [];
  }

  /** One period of samples in; a reading, or null while the first periods are collected. */
  push(samples: Float32Array): Reading | null {
    const echo = this.compress(samples);
    this.frames++;
    this.findZero(echo);
    if (this.zero < 0) return null;
    this.past.unshift(echo);
    if (this.past.length <= LAGS[1]) return null;
    this.past.length = LAGS[1] + 1;

    const power = new Float64Array(this.bins);
    for (let r = 0; r < this.bins; r++) {
      const i = (this.zero + r) % PERIOD;
      for (const lag of LAGS) power[r] += (echo.re[i] - this.past[lag].re[i]) ** 2 + (echo.im[i] - this.past[lag].im[i]) ** 2;
    }
    const noise = Float64Array.from(power).sort()[this.bins >> 1] + 1e-18;
    this.floor = this.floor ? this.floor + 0.05 * (noise - this.floor) : noise;
    // No gain for distance before the decision, or far noise would pass for a hand.
    const profile = Float32Array.from(power, (p) => 10 * Math.log10(p / this.floor + 1e-9));
    this.follow(profile);
    return { profile, range: this.range };
  }

  private follow(profile: Float32Array) {
    let peak = Math.floor(BLIND_ZONE / this.step);
    for (let r = peak; r < this.bins; r++) if (profile[r] > profile[peak]) peak = r;
    if (profile[peak] > THRESHOLD_DB) {
      const metres = peak * this.step;
      this.range = this.range === null || Math.abs(metres - this.range) > 0.35 ? metres : this.range + 0.4 * (metres - this.range);
      this.misses = 0;
    } else if (++this.misses > LOST_AFTER) this.range = null;
  }
}

/** A room for visitors without a microphone, and for the tests: the straight way, walls, noise and a hand. */
export class SimulatedRoom {
  private readonly sweep = sweepPeriod();
  private readonly walls: [metres: number, share: number][] = [[0.62, 0.05], [1.18, 0.09], [1.42, 0.06], [2.3, 0.05]];
  private last: number | null = null;

  constructor(private seed = 5) {}

  private noise() {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 1073741823.5 - 1;
  }

  private at(x: number) {
    const i = Math.floor(x);
    const pick = (k: number) => this.sweep[((k % PERIOD) + PERIOD) % PERIOD];
    return pick(i) + (pick(i + 1) - pick(i)) * (x - i);
  }

  /** What the microphone hears during one period while the hand moves from where it was to `distance` metres. */
  period(distance: number): Float32Array<ArrayBuffer> {
    const from = this.last ?? distance;
    this.last = distance;
    const late = (metres: number) => 300 + (2 * metres * SAMPLE_RATE) / SOUND_SPEED;
    return Float32Array.from({ length: PERIOD }, (_, i) => {
      const d = from + ((distance - from) * i) / PERIOD;
      const still = this.walls.reduce((sum, [m, share]) => sum + share * this.at(i - late(m)), this.at(i - late(0)));
      return still + (0.0036 / (0.12 + d) ** 1.6) * this.at(i - late(d)) + 0.004 * this.noise();
    });
  }
}
