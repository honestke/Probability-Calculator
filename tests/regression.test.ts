import { describe, expect, it } from 'vitest';
import { linearRegression, pearson, ranks, spearman } from '../src/stats/regression';

const x = [1, 2, 3, 4, 5];
const y = [2, 4, 5, 4, 5];

// Reference values computed with scipy.stats (pearsonr, spearmanr, linregress).
describe('correlation', () => {
  it('Pearson r and its p-value', () => {
    const c = pearson(x, y);
    expect(c.r).toBeCloseTo(0.7745966692414835, 12);
    expect(c.pValue).toBeCloseTo(0.1240270626575546, 10);
    expect(c.df).toBe(3);
  });

  it('perfect correlation has p = 0', () => {
    const c = pearson([1, 2, 3], [2, 4, 6]);
    expect(c.r).toBeCloseTo(1, 12);
    expect(c.pValue).toBe(0);
  });

  it('Spearman rho, with and without ties', () => {
    const c = spearman([1, 2, 3, 4, 5, 6], [2, 1, 4, 3, 6, 5]);
    expect(c.r).toBeCloseTo(0.8285714285714287, 12);
    expect(c.pValue).toBeCloseTo(0.04156268221574335, 10);
    const tied = spearman([1, 2, 2, 4, 5], [3, 1, 4, 4, 6]);
    expect(tied.r).toBeCloseTo(0.7631578947368421, 12);
    expect(tied.pValue).toBeCloseTo(0.13333911953180624, 10);
  });

  it('assigns average ranks to ties', () => {
    expect(ranks([10, 20, 20, 30])).toEqual([1, 2.5, 2.5, 4]);
  });

  it('rejects mismatched or constant data', () => {
    expect(() => pearson([1, 2, 3], [1, 2])).toThrow('same number');
    expect(() => pearson([1, 2], [1, 2])).toThrow('at least 3');
    expect(() => pearson([1, 1, 1], [1, 2, 3])).toThrow('constant');
  });
});

describe('linear regression', () => {
  it('matches scipy linregress', () => {
    const fit = linearRegression(x, y);
    expect(fit.slope).toBeCloseTo(0.6, 12);
    expect(fit.intercept).toBeCloseTo(2.2, 12);
    expect(fit.r).toBeCloseTo(0.7745966692414833, 12);
    expect(fit.slopeStdErr).toBeCloseTo(0.28284271247461906, 12);
    expect(fit.interceptStdErr).toBeCloseTo(0.9380831519646861, 12);
    expect(fit.pValue).toBeCloseTo(0.12402706265755467, 10);
    expect(fit.predict(10)).toBeCloseTo(8.2, 12);
  });

  it('handles a perfect fit and rejects constant X', () => {
    const fit = linearRegression([1, 2, 3], [3, 5, 7]);
    expect(fit.rSquared).toBeCloseTo(1, 12);
    expect(fit.pValue).toBe(0);
    expect(linearRegression([1, 2, 3], [4, 4, 4]).rSquared).toBe(1);
    expect(() => linearRegression([2, 2, 2], [1, 2, 3])).toThrow('every X value');
  });
});
