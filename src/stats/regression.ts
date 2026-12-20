/**
 * Correlation and simple linear regression.
 */
import { mean, sum } from './descriptive';
import { tCdf } from './distributions';

function assertPairs(x: readonly number[], y: readonly number[], min: number): void {
  if (x.length !== y.length) throw new Error('X and Y need the same number of values');
  if (x.length < min) throw new Error(`Enter at least ${min} pairs`);
}

export interface Correlation {
  r: number;
  rSquared: number;
  t: number;
  df: number;
  pValue: number;
}

function correlationTest(r: number, n: number): Correlation {
  const df = n - 2;
  const rr = Math.min(1, Math.abs(r));
  const t = rr === 1 ? Infinity : (r * Math.sqrt(df)) / Math.sqrt(1 - r * r);
  const pValue = rr === 1 ? 0 : 2 * (1 - tCdf(Math.abs(t), df));
  return { r, rSquared: r * r, t, df, pValue };
}

export function pearson(x: readonly number[], y: readonly number[]): Correlation {
  assertPairs(x, y, 3);
  const mx = mean(x);
  const my = mean(y);
  const sxy = sum(x.map((xi, i) => (xi - mx) * ((y[i] as number) - my)));
  const sxx = sum(x.map((xi) => (xi - mx) ** 2));
  const syy = sum(y.map((yi) => (yi - my) ** 2));
  if (sxx === 0 || syy === 0)
    throw new Error('Correlation is undefined when a variable is constant');
  return correlationTest(sxy / Math.sqrt(sxx * syy), x.length);
}

/** Average ranks (ties share the mean of their positions). */
export function ranks(xs: readonly number[]): number[] {
  const order = xs.map((v, i) => [v, i] as const).sort((a, b) => a[0] - b[0]);
  const out = new Array<number>(xs.length);
  let i = 0;
  while (i < order.length) {
    let j = i;
    while (
      j + 1 < order.length &&
      (order[j + 1] as readonly [number, number])[0] === (order[i] as readonly [number, number])[0]
    )
      j++;
    const avg = (i + j) / 2 + 1;
    for (let k = i; k <= j; k++) out[(order[k] as readonly [number, number])[1]] = avg;
    i = j + 1;
  }
  return out;
}

export function spearman(x: readonly number[], y: readonly number[]): Correlation {
  assertPairs(x, y, 3);
  return pearson(ranks(x), ranks(y));
}

export interface Regression {
  slope: number;
  intercept: number;
  r: number;
  rSquared: number;
  slopeStdErr: number;
  interceptStdErr: number;
  pValue: number;
  predict: (x: number) => number;
}

/** Ordinary least squares fit of y = intercept + slope · x. */
export function linearRegression(x: readonly number[], y: readonly number[]): Regression {
  assertPairs(x, y, 3);
  const n = x.length;
  const mx = mean(x);
  const my = mean(y);
  const sxx = sum(x.map((xi) => (xi - mx) ** 2));
  if (sxx === 0) throw new Error('Regression is undefined when every X value is the same');
  const sxy = sum(x.map((xi, i) => (xi - mx) * ((y[i] as number) - my)));
  const slope = sxy / sxx;
  const intercept = my - slope * mx;
  const sse = sum(y.map((yi, i) => (yi - (intercept + slope * (x[i] as number))) ** 2));
  const syy = sum(y.map((yi) => (yi - my) ** 2));
  const s = Math.sqrt(sse / (n - 2));
  const slopeStdErr = s / Math.sqrt(sxx);
  const interceptStdErr = s * Math.sqrt(1 / n + (mx * mx) / sxx);
  const rSquared = syy === 0 ? 1 : 1 - sse / syy;
  const r = Math.sign(slope) * Math.sqrt(rSquared);
  const t = slopeStdErr === 0 ? Infinity : slope / slopeStdErr;
  const pValue = slopeStdErr === 0 ? 0 : 2 * (1 - tCdf(Math.abs(t), n - 2));
  return {
    slope,
    intercept,
    r,
    rSquared,
    slopeStdErr,
    interceptStdErr,
    pValue,
    predict: (v) => intercept + slope * v,
  };
}
