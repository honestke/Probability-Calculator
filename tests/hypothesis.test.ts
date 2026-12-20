import { describe, expect, it } from 'vitest';
import {
  chiSquareGoodnessOfFit,
  chiSquareIndependence,
  oneProportionZTest,
  oneSampleTTest,
  oneSampleTTestSummary,
  oneSampleZTest,
  oneWayAnova,
  pairedTTest,
  twoProportionZTest,
  twoSampleTTest,
} from '../src/stats/hypothesis';

const a = [12.1, 14.3, 11.8, 15.2, 13.9, 12.7, 14.8];
const b = [10.4, 11.9, 12.2, 10.8, 11.5, 13.1];

// Reference values computed with scipy.stats (ttest_ind, ttest_rel, chisquare, ...).
describe('t-tests', () => {
  it("Welch's two-sample test matches SciPy, including fractional df", () => {
    const r = twoSampleTTest(a, b);
    expect(r.statistic).toBeCloseTo(2.9288771897945405, 10);
    expect(r.df).toBeCloseTo(10.765661269865967, 10);
    expect(r.pValue).toBeCloseTo(0.014007921893225025, 10);
    expect(r.reject).toBe(true);
  });

  it('pooled two-sample test matches SciPy', () => {
    const r = twoSampleTTest(a, b, { equalVariances: true });
    expect(r.statistic).toBeCloseTo(2.8540257834993783, 10);
    expect(r.df).toBe(11);
    expect(r.pValue).toBeCloseTo(0.01568336988601625, 10);
  });

  it('one-tailed alternatives split the two-sided p-value', () => {
    const greater = twoSampleTTest(a, b, { alternative: 'greater' });
    const less = twoSampleTTest(a, b, { alternative: 'less' });
    expect(greater.pValue).toBeCloseTo(0.014007921893225025 / 2, 10);
    expect(less.pValue).toBeCloseTo(1 - 0.014007921893225025 / 2, 10);
  });

  it('one-sample and paired tests match SciPy', () => {
    const one = oneSampleTTest(a, 12);
    expect(one.statistic).toBeCloseTo(3.034538029524692, 10);
    expect(one.pValue).toBeCloseTo(0.022963515625422835, 10);
    const paired = pairedTTest([5.1, 4.8, 6.0, 5.5, 5.9], [4.9, 4.7, 5.2, 5.0, 5.6]);
    expect(paired.statistic).toBeCloseTo(3.0621272632964436, 10);
    expect(paired.pValue).toBeCloseTo(0.03758038861303335, 10);
    expect(paired.details['Mean difference']).toBeCloseTo(0.38, 12);
  });

  it('rejects invalid input', () => {
    expect(() => twoSampleTTest([1], b)).toThrow('Sample 1 needs at least 2 values');
    expect(() => twoSampleTTest([1, 1], [2, 2])).toThrow('zero variance');
    expect(() => pairedTTest([1, 2], [1])).toThrow('same length');
    expect(() => oneSampleTTestSummary(1, 0, 5, 0)).toThrow(RangeError);
    expect(() => oneSampleTTestSummary(1, 1, 1, 0)).toThrow(RangeError);
    expect(() => oneSampleTTest(a, 12, 'two-sided', 1.5)).toThrow('Significance level');
  });
});

describe('z-tests', () => {
  it('one-sample z-test', () => {
    const r = oneSampleZTest(52, 8, 36, 50);
    expect(r.statistic).toBeCloseTo(1.5, 12);
    expect(r.pValue).toBeCloseTo(0.13361440253771614, 10);
    expect(r.reject).toBe(false);
    expect(oneSampleZTest(52, 8, 36, 50, 'greater').pValue).toBeCloseTo(0.06680720126885807, 10);
    expect(() => oneSampleZTest(1, 0, 3, 0)).toThrow(RangeError);
    expect(() => oneSampleZTest(1, 1, 0, 0)).toThrow(RangeError);
  });

  it('one- and two-proportion z-tests', () => {
    const one = oneProportionZTest(58, 100, 0.5);
    expect(one.statistic).toBeCloseTo(1.6, 10);
    expect(one.pValue).toBeCloseTo(0.10959858339911614, 10);
    const two = twoProportionZTest(45, 100, 30, 90);
    expect(two.statistic).toBeCloseTo(1.6427266128719296, 10);
    expect(two.pValue).toBeCloseTo(0.10043950997963545, 10);
    expect(twoProportionZTest(45, 100, 30, 90, 'less').pValue).toBeCloseTo(0.9497802450101823, 10);
  });

  it('rejects impossible proportions', () => {
    expect(() => oneProportionZTest(5, 4, 0.5)).toThrow(RangeError);
    expect(() => oneProportionZTest(1, 4, 1)).toThrow(RangeError);
    expect(() => twoProportionZTest(5, 4, 1, 2)).toThrow(RangeError);
    expect(() => twoProportionZTest(0, 4, 0, 2)).toThrow('undefined');
  });
});

describe('chi-square tests', () => {
  it('goodness of fit with uniform and custom expected counts', () => {
    const uniform = chiSquareGoodnessOfFit([18, 22, 30, 30]);
    expect(uniform.statistic).toBeCloseTo(4.32, 12);
    expect(uniform.pValue).toBeCloseTo(0.22891886433610517, 10);
    const custom = chiSquareGoodnessOfFit([18, 22, 30, 30], [20, 20, 30, 30]);
    expect(custom.statistic).toBeCloseTo(0.4, 12);
    expect(custom.pValue).toBeCloseTo(0.9402424948393607, 10);
    // Expected given as percentages is rescaled to the observed total.
    expect(chiSquareGoodnessOfFit([18, 22, 30, 30], [0.2, 0.2, 0.3, 0.3]).statistic).toBeCloseTo(
      0.4,
      12,
    );
  });

  it('goodness of fit rejects mismatched input', () => {
    expect(() => chiSquareGoodnessOfFit([1])).toThrow();
    expect(() => chiSquareGoodnessOfFit([1, 2], [1])).toThrow('same length');
    expect(() => chiSquareGoodnessOfFit([1, 2], [0, 1])).toThrow(RangeError);
  });

  it('independence matches SciPy (no continuity correction)', () => {
    const r2 = chiSquareIndependence([
      [20, 30],
      [25, 25],
    ]);
    expect(r2.statistic).toBeCloseTo(1.0101010101010102, 10);
    expect(r2.pValue).toBeCloseTo(0.3148786413364169, 10);
    const r3 = chiSquareIndependence([
      [10, 20, 30],
      [20, 25, 15],
    ]);
    expect(r3.statistic).toBeCloseTo(8.88888888888889, 10);
    expect(r3.df).toBe(2);
    expect(r3.pValue).toBeCloseTo(0.011743628457021359, 10);
  });

  it('independence rejects malformed tables', () => {
    expect(() => chiSquareIndependence([[1, 2]])).toThrow('at least 2 rows');
    expect(() => chiSquareIndependence([[1, 2], [3]])).toThrow('same number of columns');
    expect(() =>
      chiSquareIndependence([
        [0, 2],
        [0, 3],
      ]),
    ).toThrow('zero');
  });
});

describe('one-way ANOVA', () => {
  it('matches SciPy f_oneway', () => {
    const r = oneWayAnova([
      [4, 5, 6, 5],
      [7, 8, 6, 9],
      [5, 6, 5, 4],
    ]);
    expect(r.statistic).toBeCloseTo(8.333333333333332, 10);
    expect(r.pValue).toBeCloseTo(0.00895217731089049, 10);
    expect(r.df).toBe(2);
    expect(r.details['Within-groups df']).toBe(9);
  });

  it('rejects invalid groups', () => {
    expect(() => oneWayAnova([[1, 2]])).toThrow('at least two groups');
    expect(() => oneWayAnova([[1, 2], [3]])).toThrow('Group 2');
    expect(() =>
      oneWayAnova([
        [1, 1],
        [2, 2],
      ]),
    ).toThrow('zero variance');
  });
});
