// Toolbox inputs as URL query parameters. Pure encode/decode: a parameter that is missing,
// malformed or out of range decodes to its default, and a value equal to its default is left
// out of the URL. The React side is useUrlState.ts.

export interface Param<T> {
  def: T;
  /** The value this text stands for, or undefined when it is malformed or out of range. */
  parse: (text: string) => T | undefined;
  format: (value: T) => string;
}

export type Schema<S> = { [K in keyof S]: Param<S[K]> };

interface Range {
  min?: number;
  max?: number;
  /** Exclusive lower bound, for quantities that must be positive. */
  above?: number;
  /** Exclusive upper bound. */
  below?: number;
  integer?: boolean;
}

// A valid floating-point number as <input type="number"> accepts it.
const NUMBER = /^-?(\d+|\d*\.\d+)([eE][+-]?\d+)?$/;
const MAGNITUDE_LIMIT = 1e15; // beyond any physical input; keeps a crafted link from overflowing

function parseNumber(text: string, { min, max, above, below, integer }: Range): number | undefined {
  if (!NUMBER.test(text)) return undefined;
  const value = Number(text);
  if (!(Math.abs(value) <= MAGNITUDE_LIMIT)) return undefined;
  if (integer && !Number.isInteger(value)) return undefined;
  if (min !== undefined && value < min) return undefined;
  if (max !== undefined && value > max) return undefined;
  if (above !== undefined && value <= above) return undefined;
  if (below !== undefined && value >= below) return undefined;
  return value;
}

/** A number typed into a text box, kept as the typed text. */
export function numberText(def: string, range: Range = {}): Param<string> {
  return { def, parse: (text) => (parseNumber(text, range) === undefined ? undefined : text), format: (value) => value };
}

/** A number set by a slider or stepper. */
export function numberValue(def: number, range: Range = {}): Param<number> {
  return { def, parse: (text) => parseNumber(text, range), format: (value) => String(Number(value.toPrecision(12))) };
}

/** One of a fixed set of strings. */
export function oneOf<T extends string>(def: T, options: readonly T[]): Param<T> {
  return { def, parse: (text) => options.find((option) => option === text), format: (value) => value };
}

/** A comma-separated list. One bad entry, or too many, rejects the whole list. */
export function listOf<T>(def: T[], item: Omit<Param<T>, 'def'>, maxLength: number): Param<T[]> {
  return {
    def,
    parse: (text) => {
      if (text === '') return [];
      const parts = text.split(',');
      if (parts.length > maxLength) return undefined;
      const values = parts.map(item.parse);
      return values.every((value) => value !== undefined) ? (values as T[]) : undefined;
    },
    format: (values) => values.map(item.format).join(','),
  };
}

export function defaultsOf<S>(schema: Schema<S>): S {
  const keys = Object.keys(schema) as (keyof S)[];
  return Object.fromEntries(keys.map((key) => [key, schema[key].def])) as S;
}

export function decodeParams<S>(search: string, schema: Schema<S>): S {
  const params = new URLSearchParams(search);
  const out = defaultsOf(schema);
  for (const key of Object.keys(schema) as (keyof S & string)[]) {
    const text = params.get(key);
    const value = text === null ? undefined : schema[key].parse(text);
    if (value !== undefined) out[key] = value;
  }
  return out;
}

/**
 * The query string for these values: '' or '?...'. Parameters in `current` that the schema does
 * not own are kept.
 */
export function encodeParams<S>(values: NoInfer<S>, schema: Schema<S>, current = ''): string {
  const params = new URLSearchParams(current);
  for (const key of Object.keys(schema) as (keyof S & string)[]) {
    const { def, parse, format } = schema[key];
    const text = format(values[key]);
    params.delete(key);
    if (text !== format(def) && parse(text) !== undefined) params.set(key, text);
  }
  // ':' and ',' are legal in a query string; leaving them unescaped keeps shared links readable.
  const query = params.toString().replace(/%3A/g, ':').replace(/%2C/g, ',');
  return query ? `?${query}` : '';
}

/* ─────────────────────────────── list items ─────────────────────────────── */

export interface ChainStage<K extends string = string> {
  kind: K;
  gain: number;
  nf: number;
  oip3: number;
}

const stageNumber: Range = { min: -1e6, max: 1e6 };

/** One cascade stage as kind:gain:nf:oip3. */
export function chainStage<K extends string>(kinds: readonly K[]): Omit<Param<ChainStage<K>>, 'def'> {
  return {
    parse: (text) => {
      const [name, ...numbers] = text.split(':');
      const kind = kinds.find((k) => k === name);
      const [gain, nf, oip3] = numbers.map((n) => parseNumber(n, stageNumber));
      if (numbers.length !== 3 || kind === undefined || gain === undefined || nf === undefined || oip3 === undefined) return undefined;
      return { kind, gain, nf, oip3 };
    },
    format: ({ kind, gain, nf, oip3 }) => [kind, gain, nf, oip3].join(':'),
  };
}

export interface MatchOp {
  type: 'series' | 'shunt';
  /** Series reactance in Ω, or shunt susceptance in S. */
  value: number;
}

/** One Smith-chart matching element as s:<ohms> or p:<siemens> (p for parallel). */
export const matchOp: Omit<Param<MatchOp>, 'def'> = {
  parse: (text) => {
    const [code, number, ...rest] = text.split(':');
    const type = code === 's' ? 'series' : code === 'p' ? 'shunt' : undefined;
    const value = number === undefined ? undefined : parseNumber(number, { min: -1e12, max: 1e12 });
    return type === undefined || value === undefined || rest.length ? undefined : { type, value };
  },
  format: ({ type, value }) => `${type === 'series' ? 's' : 'p'}:${Number(value.toPrecision(12))}`,
};
