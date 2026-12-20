import { describe, expect, it } from 'vitest';
import {
  percentRankInc,
  quantile,
  kurtosis,
  skewness,
  standardDeviation,
  variance,
} from '../src/stats/descriptive';
import * as d from '../src/stats/distributions';
import {
  oneSampleTTest,
  oneSampleZTest,
  oneWayAnova,
  chiSquareGoodnessOfFit,
  twoSampleTTest,
  pairedTTest,
} from '../src/stats/hypothesis';
import { meanInterval } from '../src/stats/intervals';
import { combinations, combinationsWithRepetition, permutations } from '../src/stats/probability';
import { pValueFormula, xl } from '../src/ui/excel';

/**
 * Values Excel returns for the same inputs (Excel shows up to 15 significant
 * digits; these are checked to 9 decimals). This proves the site follows
 * Excel's conventions, e.g. STDEV.S rather than STDEV.P, QUARTILE.INC
 * rather than QUARTILE.EXC, and the bias-corrected SKEW and KURT.
 */
describe('parity with Excel functions', () => {
  const data = [2, 4, 4, 4, 5, 5, 7, 9];

  it('descriptive functions', () => {
    expect(variance(data)).toBeCloseTo(4.571428571, 9); // =VAR.S
    expect(standardDeviation(data)).toBeCloseTo(2.138089935, 9); // =STDEV.S
    expect(standardDeviation(data, true)).toBe(2); // =STDEV.P
    expect(quantile(data, 0.25)).toBe(4); // =QUARTILE.INC(…,1)
    expect(quantile(data, 0.75)).toBe(5.5); // =QUARTILE.INC(…,3)
    expect(skewness(data)).toBeCloseTo(0.818487553, 9); // =SKEW
    expect(kurtosis(data)).toBeCloseTo(0.940625, 9); // =KURT
    const scores = [55, 61, 67, 70, 72, 75, 78, 81, 85, 92];
    expect(percentRankInc(scores, 78)).toBeCloseTo(0.666666667, 9); // =PERCENTRANK.INC shows 0.666
    expect(percentRankInc(scores, 73.5)).toBeCloseTo(0.5, 9);
    expect(percentRankInc([4], 4)).toBe(1);
    expect(() => percentRankInc(scores, 100)).toThrow(RangeError);
  });

  it('distribution functions', () => {
    expect(d.normalCdf(1.96)).toBeCloseTo(0.975002105, 9); // =NORM.S.DIST(1.96,TRUE)
    expect(d.normalInv(0.975)).toBeCloseTo(1.959963985, 9); // =NORM.S.INV(0.975)
    expect(d.tInv(0.975, 10)).toBeCloseTo(2.228138852, 9); // =T.INV.2T(0.05,10)
    expect(d.chiSquareInv(0.95, 4)).toBeCloseTo(9.487729037, 8); // =CHISQ.INV.RT(0.05,4)
    expect(d.fInv(0.95, 2, 30)).toBeCloseTo(3.315829501, 8); // =F.INV.RT(0.05,2,30)
    expect(d.binomialPmf(3, 10, 0.4)).toBeCloseTo(0.214990848, 9); // =BINOM.DIST(3,10,0.4,FALSE)
    expect(d.poissonCdf(4, 2.5)).toBeCloseTo(0.891178019, 9); // =POISSON.DIST(4,2.5,TRUE)
    expect(d.hypergeometricPmf(2, 50, 10, 8)).toBeCloseTo(0.321724658, 9); // =HYPGEOM.DIST(2,8,10,50,FALSE)
  });

  it('tests, intervals and counting', () => {
    const a = [12.1, 14.3, 11.8, 15.2, 13.9, 12.7, 14.8];
    const b = [10.4, 11.9, 12.2, 10.8, 11.5, 13.1];
    expect(twoSampleTTest(a, b, { equalVariances: true }).pValue).toBeCloseTo(0.01568337, 9); // =T.TEST(A,B,2,2)
    expect(pairedTTest([5.1, 4.8, 6.0, 5.5, 5.9], [4.9, 4.7, 5.2, 5.0, 5.6]).pValue).toBeCloseTo(
      0.037580389,
      9,
    ); // =T.TEST(A,B,2,1)
    expect(meanInterval(50, 10, 25, 0.95).marginOfError).toBeCloseTo(4.127797123, 9); // =CONFIDENCE.T(0.05,10,25)
    expect(meanInterval(100, 15, 36, 0.95, true).marginOfError).toBeCloseTo(4.899909961, 9); // =CONFIDENCE.NORM(0.05,15,36)
    expect(permutations(10, 3)).toBe(720); // =PERMUT(10,3)
    expect(combinations(52, 5)).toBe(2598960); // =COMBIN(52,5)
    expect(combinationsWithRepetition(5, 3)).toBe(35); // =COMBINA(5,3)
  });
});

describe('formula builders', () => {
  it('formats arguments the way Excel expects', () => {
    expect(xl('NORM.DIST', 1.96, 0, 1, true)).toBe('=NORM.DIST(1.96, 0, 1, TRUE)');
    expect(xl('STDEV.S', 'A:A')).toBe('=STDEV.S(A:A)');
    expect(xl('T.DIST', 1 / 3, 4, false)).toBe('=T.DIST(0.3333333333, 4, FALSE)');
  });

  it('builds p-value formulas for each kind of test', () => {
    const t = oneSampleTTest([12.1, 14.3, 11.8, 15.2, 13.9, 12.7, 14.8], 12);
    expect(pValueFormula(t, 'two-sided')).toBe('=T.DIST.2T(ABS(3.03453803), 6)');
    expect(pValueFormula(t, 'less')).toBe('=T.DIST(3.03453803, 6, TRUE)');
    expect(pValueFormula(t, 'greater')).toBe('=T.DIST.RT(3.03453803, 6)');
    const welch = twoSampleTTest([1, 2, 3, 5], [2, 4, 9, 12, 13]);
    expect(pValueFormula(welch, 'two-sided')).toBeUndefined();
    const z = oneSampleZTest(52, 8, 36, 50);
    expect(pValueFormula(z, 'two-sided')).toBe('=2*(1-NORM.S.DIST(ABS(1.5), TRUE))');
    expect(pValueFormula(z, 'less')).toBe('=NORM.S.DIST(1.5, TRUE)');
    expect(pValueFormula(z, 'greater')).toBe('=1-NORM.S.DIST(1.5, TRUE)');
    expect(pValueFormula(chiSquareGoodnessOfFit([18, 22, 30, 30]), 'two-sided')).toBe(
      '=CHISQ.DIST.RT(4.32, 3)',
    );
    const anova = oneWayAnova([
      [4, 5, 6, 5],
      [7, 8, 6, 9],
      [5, 6, 5, 4],
    ]);
    expect(pValueFormula(anova, 'two-sided')).toBe('=F.DIST.RT(8.333333333, 2, 9)');
  });
});
