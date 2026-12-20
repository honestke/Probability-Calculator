/**
 * Descriptive statistics for a single sample.
 */

function assertNonEmpty(xs: readonly number[]): void {
  if (xs.length === 0) throw new Error('Enter at least one number');
}

export function sum(xs: readonly number[]): number {
  // Kahan summation reduces rounding error for long inputs.
  let total = 0;
  let c = 0;
  for (const x of xs) {
    const y = x - c;
    const t = total + y;
    c = t - total - y;
    total = t;
  }
  return total;
}

export function mean(xs: readonly number[]): number {
  assertNonEmpty(xs);
  return sum(xs) / xs.length;
}

/** Variance; sample (n - 1) by default, population (n) when `population` is true. */
export function variance(xs: readonly number[], population = false): number {
  assertNonEmpty(xs);
  const n = xs.length;
  if (!population && n < 2) throw new Error('Sample variance needs at least two numbers');
  const m = mean(xs);
  const ss = sum(xs.map((x) => (x - m) ** 2));
  return ss / (population ? n : n - 1);
}

export function standardDeviation(xs: readonly number[], population = false): number {
  return Math.sqrt(variance(xs, population));
}

export function sorted(xs: readonly number[]): number[] {
  return [...xs].sort((a, b) => a - b);
}

/** Quantile using linear interpolation between order statistics (Excel QUARTILE.INC, R type 7). */
export function quantile(xs: readonly number[], q: number): number {
  assertNonEmpty(xs);
  if (!(q >= 0 && q <= 1)) throw new RangeError('Quantile must be between 0 and 1');
  const s = sorted(xs);
  const pos = (s.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  const a = s[lo] as number;
  const b = s[hi] as number;
  return a + (b - a) * (pos - lo);
}

export function median(xs: readonly number[]): number {
  return quantile(xs, 0.5);
}

/** All values that occur most often; empty when every value is unique. */
export function modes(xs: readonly number[]): number[] {
  assertNonEmpty(xs);
  const counts = new Map<number, number>();
  for (const x of xs) counts.set(x, (counts.get(x) ?? 0) + 1);
  const top = Math.max(...counts.values());
  if (top === 1) return [];
  return [...counts.entries()]
    .filter(([, c]) => c === top)
    .map(([v]) => v)
    .sort((a, b) => a - b);
}

/** Adjusted Fisher-Pearson sample skewness (as in Excel SKEW). */
export function skewness(xs: readonly number[]): number {
  const n = xs.length;
  if (n < 3) throw new Error('Skewness needs at least three numbers');
  const m = mean(xs);
  const s = standardDeviation(xs);
  const total = sum(xs.map((x) => ((x - m) / s) ** 3));
  return (n / ((n - 1) * (n - 2))) * total;
}

/** Sample excess kurtosis (as in Excel KURT). */
export function kurtosis(xs: readonly number[]): number {
  const n = xs.length;
  if (n < 4) throw new Error('Kurtosis needs at least four numbers');
  const m = mean(xs);
  const s = standardDeviation(xs);
  const total = sum(xs.map((x) => ((x - m) / s) ** 4));
  return (
    ((n * (n + 1)) / ((n - 1) * (n - 2) * (n - 3))) * total -
    (3 * (n - 1) ** 2) / ((n - 2) * (n - 3))
  );
}

export interface Summary {
  count: number;
  sum: number;
  mean: number;
  median: number;
  modes: number[];
  min: number;
  max: number;
  range: number;
  q1: number;
  q3: number;
  iqr: number;
  sampleVariance: number | null;
  sampleSd: number | null;
  populationVariance: number;
  populationSd: number;
  standardError: number | null;
  coefficientOfVariation: number | null;
  skewness: number | null;
  kurtosis: number | null;
}

/** Every descriptive statistic for a sample; values needing more data are null. */
export function summarize(xs: readonly number[]): Summary {
  assertNonEmpty(xs);
  const n = xs.length;
  const s = sorted(xs);
  const m = mean(xs);
  const sampleVariance = n >= 2 ? variance(xs) : null;
  const sampleSd = sampleVariance === null ? null : Math.sqrt(sampleVariance);
  const q1 = quantile(s, 0.25);
  const q3 = quantile(s, 0.75);
  const min = s[0] as number;
  const max = s[n - 1] as number;
  return {
    count: n,
    sum: sum(xs),
    mean: m,
    median: median(s),
    modes: modes(xs),
    min,
    max,
    range: max - min,
    q1,
    q3,
    iqr: q3 - q1,
    sampleVariance,
    sampleSd,
    populationVariance: variance(xs, true),
    populationSd: standardDeviation(xs, true),
    standardError: sampleSd === null ? null : sampleSd / Math.sqrt(n),
    coefficientOfVariation: sampleSd === null || m === 0 ? null : sampleSd / Math.abs(m),
    skewness: n >= 3 && sampleSd !== 0 ? skewness(xs) : null,
    kurtosis: n >= 4 && sampleSd !== 0 ? kurtosis(xs) : null,
  };
}

export function zScore(x: number, mu: number, sigma: number): number {
  if (!(sigma > 0)) throw new RangeError('Standard deviation must be greater than 0');
  return (x - mu) / sigma;
}

/** Percentile rank of x in the sample: share of values below x, counting ties as half. */
export function percentileRank(xs: readonly number[], x: number): number {
  assertNonEmpty(xs);
  let below = 0;
  let equal = 0;
  for (const v of xs) {
    if (v < x) below++;
    else if (v === x) equal++;
  }
  return ((below + 0.5 * equal) / xs.length) * 100;
}

/**
 * Excel's PERCENTRANK.INC: share of values below x, interpolated between data
 * points, on a 0 to 1 scale. Excel truncates its display to 3 digits by default.
 */
export function percentRankInc(xs: readonly number[], x: number): number {
  assertNonEmpty(xs);
  const s = sorted(xs);
  const n = s.length;
  const lo = s[0] as number;
  const hi = s[n - 1] as number;
  if (x < lo || x > hi)
    throw new RangeError('The value must lie between the smallest and largest data values');
  if (n === 1) return 1;
  const below = s.filter((v) => v < x).length;
  if (s.includes(x)) return below / (n - 1);
  // x falls between s[below - 1] and s[below].
  const a = s[below - 1] as number;
  const b = s[below] as number;
  return (below - 1 + (x - a) / (b - a)) / (n - 1);
}
