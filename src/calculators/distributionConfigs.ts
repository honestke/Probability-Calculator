/**
 * Declarative descriptions of each distribution so one generic calculator can serve them all.
 */
import * as d from '../stats/distributions';

export interface Param {
  key: string;
  label: string;
  initial: string;
}

type Params = Record<string, number>;

export interface DistributionConfig {
  id: string;
  title: string;
  description: string;
  discrete: boolean;
  params: readonly Param[];
  initialX: string;
  density: (x: number, p: Params) => number;
  cdf: (x: number, p: Params) => number;
  inverse?: (prob: number, p: Params) => number;
  moments: (p: Params) => { mean: number; variance: number };
  /** Range of x to plot. */
  support: (p: Params) => readonly [number, number];
}

const P = (p: Params, k: string) => p[k] as number;

export const DISTRIBUTIONS: readonly DistributionConfig[] = [
  {
    id: 'normal',
    title: 'Normal distribution',
    description: 'Areas under the bell curve, and values for a given percentile.',
    discrete: false,
    params: [
      { key: 'mean', label: 'Mean (μ)', initial: '0' },
      { key: 'sd', label: 'Standard deviation (σ)', initial: '1' },
    ],
    initialX: '1.96',
    density: (x, p) => d.normalPdf(x, P(p, 'mean'), P(p, 'sd')),
    cdf: (x, p) => d.normalCdf(x, P(p, 'mean'), P(p, 'sd')),
    inverse: (q, p) => d.normalInv(q, P(p, 'mean'), P(p, 'sd')),
    moments: (p) => ({ mean: P(p, 'mean'), variance: P(p, 'sd') ** 2 }),
    support: (p) => [P(p, 'mean') - 4 * P(p, 'sd'), P(p, 'mean') + 4 * P(p, 'sd')],
  },
  {
    id: 'student-t',
    title: 'Student t distribution',
    description: 't probabilities and critical values.',
    discrete: false,
    params: [{ key: 'df', label: 'Degrees of freedom', initial: '10' }],
    initialX: '2.228',
    density: (x, p) => d.tPdf(x, P(p, 'df')),
    cdf: (x, p) => d.tCdf(x, P(p, 'df')),
    inverse: (q, p) => d.tInv(q, P(p, 'df')),
    moments: (p) => {
      const df = P(p, 'df');
      return { mean: df > 1 ? 0 : NaN, variance: df > 2 ? df / (df - 2) : df > 1 ? Infinity : NaN };
    },
    support: () => [-5, 5],
  },
  {
    id: 'chi-square',
    title: 'Chi-square distribution',
    description: 'χ² probabilities and critical values.',
    discrete: false,
    params: [{ key: 'df', label: 'Degrees of freedom', initial: '4' }],
    initialX: '9.488',
    density: (x, p) => d.chiSquarePdf(x, P(p, 'df')),
    cdf: (x, p) => d.chiSquareCdf(x, P(p, 'df')),
    inverse: (q, p) => d.chiSquareInv(q, P(p, 'df')),
    moments: (p) => ({ mean: P(p, 'df'), variance: 2 * P(p, 'df') }),
    support: (p) => [0, Math.max(10, P(p, 'df') + 5 * Math.sqrt(2 * P(p, 'df')))],
  },
  {
    id: 'f',
    title: 'F distribution',
    description: 'F probabilities and critical values, as used in ANOVA.',
    discrete: false,
    params: [
      { key: 'd1', label: 'Numerator df', initial: '2' },
      { key: 'd2', label: 'Denominator df', initial: '30' },
    ],
    initialX: '3.316',
    density: (x, p) => d.fPdf(x, P(p, 'd1'), P(p, 'd2')),
    cdf: (x, p) => d.fCdf(x, P(p, 'd1'), P(p, 'd2')),
    inverse: (q, p) => d.fInv(q, P(p, 'd1'), P(p, 'd2')),
    moments: (p) => {
      const d1 = P(p, 'd1');
      const d2 = P(p, 'd2');
      return {
        mean: d2 > 2 ? d2 / (d2 - 2) : NaN,
        variance: d2 > 4 ? (2 * d2 ** 2 * (d1 + d2 - 2)) / (d1 * (d2 - 2) ** 2 * (d2 - 4)) : NaN,
      };
    },
    support: () => [0, 6],
  },
  {
    id: 'exponential',
    title: 'Exponential distribution',
    description: 'Waiting times between events that occur at a constant rate.',
    discrete: false,
    params: [{ key: 'rate', label: 'Rate (λ)', initial: '0.5' }],
    initialX: '2',
    density: (x, p) => d.exponentialPdf(x, P(p, 'rate')),
    cdf: (x, p) => d.exponentialCdf(x, P(p, 'rate')),
    inverse: (q, p) => d.exponentialInv(q, P(p, 'rate')),
    moments: (p) => ({ mean: 1 / P(p, 'rate'), variance: 1 / P(p, 'rate') ** 2 }),
    support: (p) => [0, 6 / P(p, 'rate')],
  },
  {
    id: 'uniform',
    title: 'Uniform distribution',
    description: 'Every value between a minimum and maximum is equally likely.',
    discrete: false,
    params: [
      { key: 'min', label: 'Minimum (a)', initial: '0' },
      { key: 'max', label: 'Maximum (b)', initial: '10' },
    ],
    initialX: '2.5',
    density: (x, p) => d.uniformPdf(x, P(p, 'min'), P(p, 'max')),
    cdf: (x, p) => d.uniformCdf(x, P(p, 'min'), P(p, 'max')),
    inverse: (q, p) => P(p, 'min') + q * (P(p, 'max') - P(p, 'min')),
    moments: (p) => ({
      mean: (P(p, 'min') + P(p, 'max')) / 2,
      variance: (P(p, 'max') - P(p, 'min')) ** 2 / 12,
    }),
    support: (p) => {
      const pad = (P(p, 'max') - P(p, 'min')) * 0.1;
      return [P(p, 'min') - pad, P(p, 'max') + pad];
    },
  },
  {
    id: 'binomial',
    title: 'Binomial distribution',
    description: 'Number of successes in n independent yes/no trials.',
    discrete: true,
    params: [
      { key: 'n', label: 'Number of trials (n)', initial: '10' },
      { key: 'p', label: 'Probability of success (p)', initial: '0.4' },
    ],
    initialX: '3',
    density: (k, p) => d.binomialPmf(k, P(p, 'n'), P(p, 'p')),
    cdf: (k, p) => d.binomialCdf(k, P(p, 'n'), P(p, 'p')),
    moments: (p) => ({
      mean: P(p, 'n') * P(p, 'p'),
      variance: P(p, 'n') * P(p, 'p') * (1 - P(p, 'p')),
    }),
    support: (p) => [0, P(p, 'n')],
  },
  {
    id: 'poisson',
    title: 'Poisson distribution',
    description: 'Number of events in a fixed interval, given an average rate.',
    discrete: true,
    params: [{ key: 'lambda', label: 'Mean number of events (λ)', initial: '2.5' }],
    initialX: '4',
    density: (k, p) => d.poissonPmf(k, P(p, 'lambda')),
    cdf: (k, p) => d.poissonCdf(k, P(p, 'lambda')),
    moments: (p) => ({ mean: P(p, 'lambda'), variance: P(p, 'lambda') }),
    support: (p) => [0, Math.ceil(P(p, 'lambda') + 5 * Math.sqrt(P(p, 'lambda')) + 2)],
  },
  {
    id: 'geometric',
    title: 'Geometric distribution',
    description: 'Trial on which the first success happens.',
    discrete: true,
    params: [{ key: 'p', label: 'Probability of success (p)', initial: '0.2' }],
    initialX: '3',
    density: (k, p) => d.geometricPmf(k, P(p, 'p')),
    cdf: (k, p) => d.geometricCdf(k, P(p, 'p')),
    moments: (p) => ({ mean: 1 / P(p, 'p'), variance: (1 - P(p, 'p')) / P(p, 'p') ** 2 }),
    support: (p) => [1, Math.max(5, Math.ceil(Math.log(0.01) / Math.log(1 - P(p, 'p'))))],
  },
  {
    id: 'hypergeometric',
    title: 'Hypergeometric distribution',
    description: 'Successes when drawing without replacement, e.g. cards from a deck.',
    discrete: true,
    params: [
      { key: 'N', label: 'Population size (N)', initial: '52' },
      { key: 'K', label: 'Successes in population (K)', initial: '13' },
      { key: 'n', label: 'Draws (n)', initial: '5' },
    ],
    initialX: '2',
    density: (k, p) => d.hypergeometricPmf(k, P(p, 'N'), P(p, 'K'), P(p, 'n')),
    cdf: (k, p) => d.hypergeometricCdf(k, P(p, 'N'), P(p, 'K'), P(p, 'n')),
    moments: (p) => {
      const N = P(p, 'N');
      const K = P(p, 'K');
      const n = P(p, 'n');
      return {
        mean: (n * K) / N,
        variance: N > 1 ? (n * K * (N - K) * (N - n)) / (N * N * (N - 1)) : 0,
      };
    },
    support: (p) => [0, Math.min(P(p, 'n'), P(p, 'K'))],
  },
];
