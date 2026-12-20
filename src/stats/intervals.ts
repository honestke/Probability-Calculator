/**
 * Confidence intervals and sample-size planning.
 */
import { mean, standardDeviation } from './descriptive';
import { normalInv, tInv } from './distributions';

export interface Interval {
  estimate: number;
  lower: number;
  upper: number;
  marginOfError: number;
  level: number;
}

function assertLevel(level: number): void {
  if (!(level > 0 && level < 1)) throw new RangeError('Confidence level must be between 0 and 1');
}

/** Critical value for a two-sided interval. */
export function zCritical(level: number): number {
  assertLevel(level);
  return normalInv(1 - (1 - level) / 2);
}

export function tCritical(level: number, df: number): number {
  assertLevel(level);
  return tInv(1 - (1 - level) / 2, df);
}

/** Interval for a mean from summary statistics; uses z when sigma is known, t otherwise. */
export function meanInterval(
  sampleMean: number,
  sd: number,
  n: number,
  level = 0.95,
  sigmaKnown = false,
): Interval {
  if (!(sd > 0)) throw new RangeError('Standard deviation must be greater than 0');
  if (!(n >= 2)) throw new RangeError('Sample size must be at least 2');
  const crit = sigmaKnown ? zCritical(level) : tCritical(level, n - 1);
  const moe = (crit * sd) / Math.sqrt(n);
  return {
    estimate: sampleMean,
    lower: sampleMean - moe,
    upper: sampleMean + moe,
    marginOfError: moe,
    level,
  };
}

export function meanIntervalFromData(xs: readonly number[], level = 0.95): Interval {
  if (xs.length < 2) throw new Error('Enter at least two numbers');
  return meanInterval(mean(xs), standardDeviation(xs), xs.length, level);
}

/** Wilson score interval for a proportion; reliable even near 0 or 1. */
export function proportionInterval(successes: number, n: number, level = 0.95): Interval {
  if (!(n > 0) || successes < 0 || successes > n) throw new RangeError('Need 0 ≤ successes ≤ n');
  const z = zCritical(level);
  const p = successes / n;
  const denom = 1 + (z * z) / n;
  const centre = (p + (z * z) / (2 * n)) / denom;
  const half = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / denom;
  return {
    estimate: p,
    lower: successes === 0 ? 0 : Math.max(0, centre - half),
    upper: successes === n ? 1 : Math.min(1, centre + half),
    marginOfError: half,
    level,
  };
}

/** Sample size needed to estimate a mean within ±margin. */
export function sampleSizeForMean(sigma: number, margin: number, level = 0.95): number {
  if (!(sigma > 0) || !(margin > 0))
    throw new RangeError('Standard deviation and margin must be positive');
  return Math.ceil(((zCritical(level) * sigma) / margin) ** 2);
}

/** Sample size needed to estimate a proportion within ±margin (p = 0.5 is the conservative default). */
export function sampleSizeForProportion(margin: number, level = 0.95, p = 0.5): number {
  if (!(margin > 0 && margin < 1)) throw new RangeError('Margin must be between 0 and 1');
  if (!(p >= 0 && p <= 1)) throw new RangeError('Proportion must be between 0 and 1');
  return Math.ceil((zCritical(level) ** 2 * p * (1 - p)) / margin ** 2);
}
