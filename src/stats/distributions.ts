/**
 * Probability distributions: density/mass, cumulative and inverse functions.
 * Continuous: normal, Student t, chi-square, F, exponential, uniform.
 * Discrete: binomial, Poisson, geometric, hypergeometric.
 */
import { betaInc, erfc, gammaP, gammaQ, invertMonotone, logChoose, logGamma } from './special';

function assertProbability(p: number): void {
  if (!(p >= 0 && p <= 1)) throw new RangeError('Probability must be between 0 and 1');
}

function assertPositive(value: number, name: string): void {
  if (!(value > 0)) throw new RangeError(`${name} must be greater than 0`);
}

function assertCount(value: number, name: string): void {
  if (!Number.isInteger(value) || value < 0) {
    throw new RangeError(`${name} must be a non-negative whole number`);
  }
}

// ---------- Normal ----------

export function normalPdf(x: number, mean = 0, sd = 1): number {
  assertPositive(sd, 'Standard deviation');
  const z = (x - mean) / sd;
  return Math.exp(-0.5 * z * z) / (sd * Math.sqrt(2 * Math.PI));
}

export function normalCdf(x: number, mean = 0, sd = 1): number {
  assertPositive(sd, 'Standard deviation');
  return 0.5 * erfc(-(x - mean) / (sd * Math.SQRT2));
}

/** Inverse normal CDF (Acklam's rational approximation plus one Halley step). */
export function normalInv(p: number, mean = 0, sd = 1): number {
  assertProbability(p);
  assertPositive(sd, 'Standard deviation');
  if (p === 0) return -Infinity;
  if (p === 1) return Infinity;
  const a = [
    -39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716,
    2.506628277459239,
  ];
  const b = [
    -54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972,
    -13.28068155288572,
  ];
  const c = [
    -0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734,
    4.374664141464968, 2.938163982698783,
  ];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const [a0, a1, a2, a3, a4, a5] = a as [number, number, number, number, number, number];
  const [b0, b1, b2, b3, b4] = b as [number, number, number, number, number];
  const [c0, c1, c2, c3, c4, c5] = c as [number, number, number, number, number, number];
  const [d0, d1, d2, d3] = d as [number, number, number, number];
  const pLow = 0.02425;
  let x: number;
  if (p < pLow) {
    const q = Math.sqrt(-2 * Math.log(p));
    x =
      (((((c0 * q + c1) * q + c2) * q + c3) * q + c4) * q + c5) /
      ((((d0 * q + d1) * q + d2) * q + d3) * q + 1);
  } else if (p <= 1 - pLow) {
    const q = p - 0.5;
    const r = q * q;
    x =
      ((((((a0 * r + a1) * r + a2) * r + a3) * r + a4) * r + a5) * q) /
      (((((b0 * r + b1) * r + b2) * r + b3) * r + b4) * r + 1);
  } else {
    const q = Math.sqrt(-2 * Math.log(1 - p));
    x =
      -(((((c0 * q + c1) * q + c2) * q + c3) * q + c4) * q + c5) /
      ((((d0 * q + d1) * q + d2) * q + d3) * q + 1);
  }
  // Halley refinement brings the result to full double precision.
  const e = normalCdf(x) - p;
  const u = e * Math.sqrt(2 * Math.PI) * Math.exp((x * x) / 2);
  x = x - u / (1 + (x * u) / 2);
  return mean + sd * x;
}

// ---------- Student t ----------

export function tPdf(x: number, df: number): number {
  assertPositive(df, 'Degrees of freedom');
  const logC = logGamma((df + 1) / 2) - logGamma(df / 2) - 0.5 * Math.log(df * Math.PI);
  return Math.exp(logC - ((df + 1) / 2) * Math.log(1 + (x * x) / df));
}

export function tCdf(x: number, df: number): number {
  assertPositive(df, 'Degrees of freedom');
  const tail = 0.5 * betaInc(df / (df + x * x), df / 2, 0.5);
  return x >= 0 ? 1 - tail : tail;
}

export function tInv(p: number, df: number): number {
  assertProbability(p);
  assertPositive(df, 'Degrees of freedom');
  if (p === 0) return -Infinity;
  if (p === 1) return Infinity;
  if (p === 0.5) return 0;
  if (p < 0.5) return -tInv(1 - p, df);
  return invertMonotone((x) => tCdf(x, df), p, 0, 10);
}

// ---------- Chi-square ----------

export function chiSquarePdf(x: number, df: number): number {
  assertPositive(df, 'Degrees of freedom');
  if (x < 0) return 0;
  if (x === 0) return df === 2 ? 0.5 : df < 2 ? Infinity : 0;
  const k = df / 2;
  return Math.exp((k - 1) * Math.log(x) - x / 2 - k * Math.log(2) - logGamma(k));
}

export function chiSquareCdf(x: number, df: number): number {
  assertPositive(df, 'Degrees of freedom');
  return x <= 0 ? 0 : gammaP(df / 2, x / 2);
}

/** Upper-tail probability, accurate for very small p-values. */
export function chiSquareSf(x: number, df: number): number {
  assertPositive(df, 'Degrees of freedom');
  return x <= 0 ? 1 : gammaQ(df / 2, x / 2);
}

export function chiSquareInv(p: number, df: number): number {
  assertProbability(p);
  assertPositive(df, 'Degrees of freedom');
  if (p === 1) return Infinity;
  return invertMonotone((x) => chiSquareCdf(x, df), p, 0, Math.max(10, df * 3));
}

// ---------- F ----------

export function fPdf(x: number, d1: number, d2: number): number {
  assertPositive(d1, 'Numerator degrees of freedom');
  assertPositive(d2, 'Denominator degrees of freedom');
  if (x <= 0) return 0;
  const logNum =
    0.5 * (d1 * Math.log(d1 * x) + d2 * Math.log(d2) - (d1 + d2) * Math.log(d1 * x + d2));
  const logBeta = logGamma(d1 / 2) + logGamma(d2 / 2) - logGamma((d1 + d2) / 2);
  return Math.exp(logNum - logBeta) / x;
}

export function fCdf(x: number, d1: number, d2: number): number {
  assertPositive(d1, 'Numerator degrees of freedom');
  assertPositive(d2, 'Denominator degrees of freedom');
  return x <= 0 ? 0 : betaInc((d1 * x) / (d1 * x + d2), d1 / 2, d2 / 2);
}

/** Upper-tail probability of the F distribution. */
export function fSf(x: number, d1: number, d2: number): number {
  assertPositive(d1, 'Numerator degrees of freedom');
  assertPositive(d2, 'Denominator degrees of freedom');
  return x <= 0 ? 1 : betaInc(d2 / (d2 + d1 * x), d2 / 2, d1 / 2);
}

export function fInv(p: number, d1: number, d2: number): number {
  assertProbability(p);
  if (p === 1) return Infinity;
  return invertMonotone((x) => fCdf(x, d1, d2), p, 0, 10);
}

// ---------- Exponential & uniform ----------

export function exponentialPdf(x: number, rate: number): number {
  assertPositive(rate, 'Rate');
  return x < 0 ? 0 : rate * Math.exp(-rate * x);
}

export function exponentialCdf(x: number, rate: number): number {
  assertPositive(rate, 'Rate');
  return x < 0 ? 0 : 1 - Math.exp(-rate * x);
}

export function exponentialInv(p: number, rate: number): number {
  assertProbability(p);
  assertPositive(rate, 'Rate');
  return -Math.log(1 - p) / rate;
}

export function uniformPdf(x: number, min: number, max: number): number {
  if (!(max > min)) throw new RangeError('Maximum must be greater than minimum');
  return x < min || x > max ? 0 : 1 / (max - min);
}

export function uniformCdf(x: number, min: number, max: number): number {
  if (!(max > min)) throw new RangeError('Maximum must be greater than minimum');
  if (x <= min) return 0;
  if (x >= max) return 1;
  return (x - min) / (max - min);
}

// ---------- Discrete ----------

export function binomialPmf(k: number, n: number, p: number): number {
  assertCount(n, 'Number of trials');
  assertProbability(p);
  if (!Number.isInteger(k) || k < 0 || k > n) return 0;
  if (p === 0) return k === 0 ? 1 : 0;
  if (p === 1) return k === n ? 1 : 0;
  return Math.exp(logChoose(n, k) + k * Math.log(p) + (n - k) * Math.log(1 - p));
}

export function binomialCdf(k: number, n: number, p: number): number {
  assertCount(n, 'Number of trials');
  assertProbability(p);
  if (k < 0) return 0;
  if (k >= n) return 1;
  const kk = Math.floor(k);
  if (p === 0) return 1;
  if (p === 1) return 0;
  return betaInc(1 - p, n - kk, kk + 1);
}

export function poissonPmf(k: number, lambda: number): number {
  assertPositive(lambda, 'Mean (λ)');
  if (!Number.isInteger(k) || k < 0) return 0;
  return Math.exp(k * Math.log(lambda) - lambda - logGamma(k + 1));
}

export function poissonCdf(k: number, lambda: number): number {
  assertPositive(lambda, 'Mean (λ)');
  if (k < 0) return 0;
  return gammaQ(Math.floor(k) + 1, lambda);
}

/** Geometric distribution: probability the first success occurs on trial k (k = 1, 2, ...). */
export function geometricPmf(k: number, p: number): number {
  assertProbability(p);
  if (!Number.isInteger(k) || k < 1) return 0;
  return Math.pow(1 - p, k - 1) * p;
}

export function geometricCdf(k: number, p: number): number {
  assertProbability(p);
  if (k < 1) return 0;
  return 1 - Math.pow(1 - p, Math.floor(k));
}

/**
 * Hypergeometric: probability of k successes in n draws without replacement
 * from a population of size N containing K successes.
 */
export function hypergeometricPmf(k: number, N: number, K: number, n: number): number {
  assertCount(N, 'Population size');
  assertCount(K, 'Successes in population');
  assertCount(n, 'Sample size');
  if (K > N || n > N)
    throw new RangeError('Successes and sample size cannot exceed the population');
  if (!Number.isInteger(k) || k < Math.max(0, n + K - N) || k > Math.min(n, K)) return 0;
  return Math.exp(logChoose(K, k) + logChoose(N - K, n - k) - logChoose(N, n));
}

export function hypergeometricCdf(k: number, N: number, K: number, n: number): number {
  let total = 0;
  for (let i = 0; i <= Math.floor(k); i++) total += hypergeometricPmf(i, N, K, n);
  return Math.min(1, total);
}
