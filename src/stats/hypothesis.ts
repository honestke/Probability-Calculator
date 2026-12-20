/**
 * Hypothesis tests. Every test returns the same TestResult shape so the UI
 * can render any of them with one component.
 */
import { mean, sum, variance } from './descriptive';
import { chiSquareSf, fSf, normalCdf, tCdf } from './distributions';

export type Alternative = 'two-sided' | 'less' | 'greater';

export interface TestResult {
  name: string;
  statisticLabel: 't' | 'z' | 'χ²' | 'F';
  statistic: number;
  df?: number;
  pValue: number;
  alpha: number;
  reject: boolean;
  details: Record<string, number>;
}

function pFromCdf(cdf: (x: number) => number, stat: number, alternative: Alternative): number {
  if (alternative === 'less') return cdf(stat);
  if (alternative === 'greater') return 1 - cdf(stat);
  return Math.min(1, 2 * Math.min(cdf(stat), 1 - cdf(stat)));
}

function result(partial: Omit<TestResult, 'reject' | 'alpha'>, alpha: number): TestResult {
  if (!(alpha > 0 && alpha < 1)) throw new RangeError('Significance level must be between 0 and 1');
  return { ...partial, alpha, reject: partial.pValue < alpha };
}

function requireSize(xs: readonly number[], min: number, label: string): void {
  if (xs.length < min) throw new Error(`${label} needs at least ${min} values`);
}

export function oneSampleZTest(
  sampleMean: number,
  sigma: number,
  n: number,
  mu0: number,
  alternative: Alternative = 'two-sided',
  alpha = 0.05,
): TestResult {
  if (!(sigma > 0)) throw new RangeError('Population standard deviation must be greater than 0');
  if (!(n >= 1)) throw new RangeError('Sample size must be at least 1');
  const se = sigma / Math.sqrt(n);
  const z = (sampleMean - mu0) / se;
  return result(
    {
      name: 'One-sample z-test',
      statisticLabel: 'z',
      statistic: z,
      pValue: pFromCdf((x) => normalCdf(x), z, alternative),
      details: { 'Standard error': se },
    },
    alpha,
  );
}

/** One-sample t-test from summary statistics. */
export function oneSampleTTestSummary(
  sampleMean: number,
  sd: number,
  n: number,
  mu0: number,
  alternative: Alternative = 'two-sided',
  alpha = 0.05,
): TestResult {
  if (!(sd > 0)) throw new RangeError('Standard deviation must be greater than 0');
  if (!(n >= 2)) throw new RangeError('Sample size must be at least 2');
  const se = sd / Math.sqrt(n);
  const t = (sampleMean - mu0) / se;
  const df = n - 1;
  return result(
    {
      name: 'One-sample t-test',
      statisticLabel: 't',
      statistic: t,
      df,
      pValue: pFromCdf((x) => tCdf(x, df), t, alternative),
      details: { Mean: sampleMean, 'Standard error': se },
    },
    alpha,
  );
}

export function oneSampleTTest(
  xs: readonly number[],
  mu0: number,
  alternative: Alternative = 'two-sided',
  alpha = 0.05,
): TestResult {
  requireSize(xs, 2, 'The sample');
  return oneSampleTTestSummary(
    mean(xs),
    Math.sqrt(variance(xs)),
    xs.length,
    mu0,
    alternative,
    alpha,
  );
}

/**
 * Two independent samples. Welch's test (unequal variances) by default;
 * pass equalVariances to use the pooled Student's t-test.
 */
export function twoSampleTTest(
  a: readonly number[],
  b: readonly number[],
  { equalVariances = false, alternative = 'two-sided' as Alternative, alpha = 0.05 } = {},
): TestResult {
  requireSize(a, 2, 'Sample 1');
  requireSize(b, 2, 'Sample 2');
  const n1 = a.length;
  const n2 = b.length;
  const m1 = mean(a);
  const m2 = mean(b);
  const v1 = variance(a);
  const v2 = variance(b);
  let se: number;
  let df: number;
  if (equalVariances) {
    const pooled = ((n1 - 1) * v1 + (n2 - 1) * v2) / (n1 + n2 - 2);
    se = Math.sqrt(pooled * (1 / n1 + 1 / n2));
    df = n1 + n2 - 2;
  } else {
    const s1 = v1 / n1;
    const s2 = v2 / n2;
    se = Math.sqrt(s1 + s2);
    // Welch-Satterthwaite degrees of freedom (kept fractional, not truncated).
    df = (s1 + s2) ** 2 / (s1 ** 2 / (n1 - 1) + s2 ** 2 / (n2 - 1));
  }
  if (se === 0) throw new Error('Both samples have zero variance');
  const t = (m1 - m2) / se;
  return result(
    {
      name: equalVariances ? 'Two-sample t-test (pooled)' : "Welch's two-sample t-test",
      statisticLabel: 't',
      statistic: t,
      df,
      pValue: pFromCdf((x) => tCdf(x, df), t, alternative),
      details: { 'Mean 1': m1, 'Mean 2': m2, Difference: m1 - m2, 'Standard error': se },
    },
    alpha,
  );
}

export function pairedTTest(
  a: readonly number[],
  b: readonly number[],
  alternative: Alternative = 'two-sided',
  alpha = 0.05,
): TestResult {
  if (a.length !== b.length) throw new Error('Paired samples must have the same length');
  const diffs = a.map((x, i) => x - (b[i] as number));
  const r = oneSampleTTest(diffs, 0, alternative, alpha);
  return { ...r, name: 'Paired t-test', details: { 'Mean difference': mean(diffs), ...r.details } };
}

export function oneProportionZTest(
  successes: number,
  n: number,
  p0: number,
  alternative: Alternative = 'two-sided',
  alpha = 0.05,
): TestResult {
  if (!(n > 0) || successes < 0 || successes > n) throw new RangeError('Need 0 ≤ successes ≤ n');
  if (!(p0 > 0 && p0 < 1)) throw new RangeError('Hypothesized proportion must be between 0 and 1');
  const pHat = successes / n;
  const se = Math.sqrt((p0 * (1 - p0)) / n);
  const z = (pHat - p0) / se;
  return result(
    {
      name: 'One-proportion z-test',
      statisticLabel: 'z',
      statistic: z,
      pValue: pFromCdf((x) => normalCdf(x), z, alternative),
      details: { 'Sample proportion': pHat, 'Standard error': se },
    },
    alpha,
  );
}

export function twoProportionZTest(
  x1: number,
  n1: number,
  x2: number,
  n2: number,
  alternative: Alternative = 'two-sided',
  alpha = 0.05,
): TestResult {
  if (!(n1 > 0 && n2 > 0) || x1 < 0 || x2 < 0 || x1 > n1 || x2 > n2) {
    throw new RangeError('Need 0 ≤ successes ≤ n for both groups');
  }
  const p1 = x1 / n1;
  const p2 = x2 / n2;
  const pooled = (x1 + x2) / (n1 + n2);
  const se = Math.sqrt(pooled * (1 - pooled) * (1 / n1 + 1 / n2));
  if (se === 0) throw new Error('Pooled proportion is 0 or 1; the test is undefined');
  const z = (p1 - p2) / se;
  return result(
    {
      name: 'Two-proportion z-test',
      statisticLabel: 'z',
      statistic: z,
      pValue: pFromCdf((x) => normalCdf(x), z, alternative),
      details: { 'Proportion 1': p1, 'Proportion 2': p2, 'Pooled proportion': pooled },
    },
    alpha,
  );
}

/** Chi-square goodness of fit; expected counts default to a uniform distribution. */
export function chiSquareGoodnessOfFit(
  observed: readonly number[],
  expected?: readonly number[],
  alpha = 0.05,
): TestResult {
  requireSize(observed, 2, 'Observed counts');
  const total = sum(observed);
  const exp = expected ?? observed.map(() => total / observed.length);
  if (exp.length !== observed.length) throw new Error('Observed and expected need the same length');
  if (exp.some((e) => !(e > 0))) throw new RangeError('Expected counts must be greater than 0');
  // Rescale expected counts so they sum to the observed total (handles percentages).
  const scale = total / sum(exp);
  const stat = sum(
    observed.map((o, i) => (o - (exp[i] as number) * scale) ** 2 / ((exp[i] as number) * scale)),
  );
  const df = observed.length - 1;
  return result(
    {
      name: 'Chi-square goodness-of-fit test',
      statisticLabel: 'χ²',
      statistic: stat,
      df,
      pValue: chiSquareSf(stat, df),
      details: { Categories: observed.length, Total: total },
    },
    alpha,
  );
}

/** Chi-square test of independence for an r × c contingency table. */
export function chiSquareIndependence(
  table: readonly (readonly number[])[],
  alpha = 0.05,
): TestResult {
  const rows = table.length;
  const cols = table[0]?.length ?? 0;
  if (rows < 2 || cols < 2) throw new Error('The table needs at least 2 rows and 2 columns');
  if (table.some((r) => r.length !== cols))
    throw new Error('Every row needs the same number of columns');
  const rowTotals = table.map((r) => sum(r));
  const colTotals = Array.from({ length: cols }, (_, j) => sum(table.map((r) => r[j] as number)));
  const total = sum(rowTotals);
  let stat = 0;
  table.forEach((r, i) =>
    r.forEach((o, j) => {
      const e = ((rowTotals[i] as number) * (colTotals[j] as number)) / total;
      if (e === 0) throw new Error('A row or column total is zero');
      stat += (o - e) ** 2 / e;
    }),
  );
  const df = (rows - 1) * (cols - 1);
  const cramersV = Math.sqrt(stat / (total * Math.min(rows - 1, cols - 1)));
  return result(
    {
      name: 'Chi-square test of independence',
      statisticLabel: 'χ²',
      statistic: stat,
      df,
      pValue: chiSquareSf(stat, df),
      details: { Total: total, "Cramér's V": cramersV },
    },
    alpha,
  );
}

/** One-way analysis of variance across two or more groups. */
export function oneWayAnova(groups: readonly (readonly number[])[], alpha = 0.05): TestResult {
  if (groups.length < 2) throw new Error('ANOVA needs at least two groups');
  groups.forEach((g, i) => requireSize(g, 2, `Group ${i + 1}`));
  const all = groups.flat();
  const grand = mean(all);
  const ssBetween = sum(groups.map((g) => g.length * (mean(g) - grand) ** 2));
  const ssWithin = sum(
    groups.map((g) => {
      const m = mean(g);
      return sum(g.map((x) => (x - m) ** 2));
    }),
  );
  const dfBetween = groups.length - 1;
  const dfWithin = all.length - groups.length;
  if (ssWithin === 0) throw new Error('Every group has zero variance');
  const f = ssBetween / dfBetween / (ssWithin / dfWithin);
  return result(
    {
      name: 'One-way ANOVA',
      statisticLabel: 'F',
      statistic: f,
      df: dfBetween,
      pValue: fSf(f, dfBetween, dfWithin),
      details: {
        'Between-groups SS': ssBetween,
        'Within-groups SS': ssWithin,
        'Within-groups df': dfWithin,
        'η² (effect size)': ssBetween / (ssBetween + ssWithin),
      },
    },
    alpha,
  );
}
