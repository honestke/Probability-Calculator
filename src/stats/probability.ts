/**
 * Counting rules and basic probability rules.
 */
import { logChoose, logFactorial } from './special';

function assertCount(n: number, label: string): void {
  if (!Number.isInteger(n) || n < 0)
    throw new RangeError(`${label} must be a non-negative whole number`);
}

function assertProbability(p: number, label: string): void {
  if (!(p >= 0 && p <= 1)) throw new RangeError(`${label} must be between 0 and 1`);
}

/** n! exactly while it fits in a double's integer range, approximated beyond. */
export function factorial(n: number): number {
  assertCount(n, 'n');
  if (n > 170) return Infinity;
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

/** Ordered arrangements of r items from n: nPr. */
export function permutations(n: number, r: number): number {
  assertCount(n, 'n');
  assertCount(r, 'r');
  if (r > n) return 0;
  let out = 1;
  for (let i = n - r + 1; i <= n; i++) out *= i;
  return out;
}

/** Unordered selections of r items from n: nCr. */
export function combinations(n: number, r: number): number {
  assertCount(n, 'n');
  assertCount(r, 'r');
  if (r > n) return 0;
  const k = Math.min(r, n - r);
  if (n > 1000) return Math.round(Math.exp(logChoose(n, k)));
  let out = 1;
  for (let i = 1; i <= k; i++) out = (out * (n - k + i)) / i;
  return Math.round(out);
}

/** Selections with repetition allowed: C(n + r - 1, r). */
export function combinationsWithRepetition(n: number, r: number): number {
  assertCount(n, 'n');
  assertCount(r, 'r');
  if (n === 0) return r === 0 ? 1 : 0;
  return combinations(n + r - 1, r);
}

/** log10(n!) for numbers too large to show directly. */
export function log10Factorial(n: number): number {
  return logFactorial(n) / Math.LN10;
}

export interface TwoEvents {
  pA: number;
  pB: number;
  notA: number;
  notB: number;
  and: number;
  or: number;
  aGivenB: number | null;
  bGivenA: number | null;
  exactlyOne: number;
  neither: number;
}

/**
 * Probabilities for two events. Without `pAandB` the events are treated as independent.
 */
export function twoEvents(pA: number, pB: number, pAandB?: number): TwoEvents {
  assertProbability(pA, 'P(A)');
  assertProbability(pB, 'P(B)');
  const and = pAandB ?? pA * pB;
  assertProbability(and, 'P(A and B)');
  if (and > Math.min(pA, pB) + 1e-12 || and < pA + pB - 1 - 1e-12) {
    throw new RangeError('P(A and B) is not consistent with P(A) and P(B)');
  }
  const or = pA + pB - and;
  return {
    pA,
    pB,
    notA: 1 - pA,
    notB: 1 - pB,
    and,
    or,
    aGivenB: pB === 0 ? null : and / pB,
    bGivenA: pA === 0 ? null : and / pA,
    exactlyOne: or - and,
    neither: 1 - or,
  };
}

export interface BayesResult {
  posterior: number;
  evidence: number;
}

/**
 * Bayes' theorem: P(H | E) from the prior P(H), P(E | H) and P(E | not H).
 * Example: disease prevalence, test sensitivity and false-positive rate.
 */
export function bayes(prior: number, likelihood: number, falseAlarm: number): BayesResult {
  assertProbability(prior, 'Prior');
  assertProbability(likelihood, 'P(E | H)');
  assertProbability(falseAlarm, 'P(E | not H)');
  const evidence = likelihood * prior + falseAlarm * (1 - prior);
  if (evidence === 0) throw new Error('The evidence has probability 0');
  return { posterior: (likelihood * prior) / evidence, evidence };
}

export interface DiscreteMoments {
  expectedValue: number;
  variance: number;
  standardDeviation: number;
}

/** Expected value and variance of a discrete random variable. */
export function discreteMoments(
  values: readonly number[],
  probs: readonly number[],
): DiscreteMoments {
  if (values.length === 0 || values.length !== probs.length) {
    throw new Error('Enter the same number of values and probabilities');
  }
  probs.forEach((p) => assertProbability(p, 'Each probability'));
  const total = probs.reduce((s, p) => s + p, 0);
  if (Math.abs(total - 1) > 1e-6)
    throw new Error(`Probabilities sum to ${total.toFixed(4)}, not 1`);
  const ev = values.reduce((s, v, i) => s + v * (probs[i] as number), 0);
  const variance = values.reduce((s, v, i) => s + (v - ev) ** 2 * (probs[i] as number), 0);
  return { expectedValue: ev, variance, standardDeviation: Math.sqrt(variance) };
}
