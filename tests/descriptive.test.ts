import { describe, expect, it } from 'vitest';
import {
  kurtosis,
  mean,
  median,
  modes,
  percentileRank,
  quantile,
  skewness,
  standardDeviation,
  sum,
  summarize,
  variance,
  zScore,
} from '../src/stats/descriptive';

const data = [2, 4, 4, 4, 5, 5, 7, 9];

// Reference values computed with NumPy / SciPy.
describe('central tendency and spread', () => {
  it('computes mean, median, variance and standard deviation', () => {
    expect(sum(data)).toBe(40);
    expect(mean(data)).toBe(5);
    expect(median(data)).toBe(4.5);
    expect(median([3, 1, 2])).toBe(2);
    expect(variance(data)).toBeCloseTo(4.571428571428571, 12);
    expect(variance(data, true)).toBe(4);
    expect(standardDeviation(data)).toBeCloseTo(2.138089935299395, 12);
    expect(standardDeviation(data, true)).toBe(2);
  });

  it('sums many small values accurately', () => {
    expect(sum(Array.from({ length: 10 }, () => 0.1))).toBe(1);
  });

  it('computes interpolated quantiles', () => {
    expect(quantile(data, 0.25)).toBe(4);
    expect(quantile(data, 0.75)).toBe(5.5);
    expect(quantile(data, 0)).toBe(2);
    expect(quantile(data, 1)).toBe(9);
    expect(() => quantile(data, 2)).toThrow(RangeError);
  });

  it('finds every mode and none when all values are unique', () => {
    expect(modes(data)).toEqual([4]);
    expect(modes([1, 1, 2, 2, 3])).toEqual([1, 2]);
    expect(modes([1, 2, 3])).toEqual([]);
  });

  it('computes shape statistics', () => {
    expect(skewness(data)).toBeCloseTo(0.8184875533567996, 12);
    expect(kurtosis(data)).toBeCloseTo(0.9406249999999998, 12);
    expect(() => skewness([1, 2])).toThrow();
    expect(() => kurtosis([1, 2, 3])).toThrow();
  });

  it('rejects empty input and too-small samples', () => {
    expect(() => mean([])).toThrow('Enter at least one number');
    expect(() => variance([3])).toThrow('at least two');
  });
});

describe('summarize', () => {
  it('reports every statistic for a normal sample', () => {
    const s = summarize(data);
    expect(s).toMatchObject({ count: 8, mean: 5, median: 4.5, min: 2, max: 9, range: 7, iqr: 1.5 });
    expect(s.standardError).toBeCloseTo(2.138089935299395 / Math.sqrt(8), 12);
    expect(s.coefficientOfVariation).toBeCloseTo(2.138089935299395 / 5, 12);
    expect(s.skewness).not.toBeNull();
    expect(s.kurtosis).not.toBeNull();
  });

  it('returns null for statistics that need more data', () => {
    const s = summarize([0]);
    expect(s.sampleVariance).toBeNull();
    expect(s.standardError).toBeNull();
    expect(s.coefficientOfVariation).toBeNull();
    expect(s.skewness).toBeNull();
    expect(s.kurtosis).toBeNull();
  });

  it('skips shape statistics when every value is the same', () => {
    const s = summarize([3, 3, 3, 3]);
    expect(s.sampleSd).toBe(0);
    expect(s.skewness).toBeNull();
    expect(s.kurtosis).toBeNull();
  });
});

describe('z-scores and percentile ranks', () => {
  it('standardizes a value', () => {
    expect(zScore(130, 100, 15)).toBe(2);
    expect(() => zScore(1, 0, 0)).toThrow(RangeError);
  });

  it('ranks a value within a sample', () => {
    expect(percentileRank(data, 5)).toBe(62.5);
    expect(percentileRank(data, 100)).toBe(100);
  });
});
