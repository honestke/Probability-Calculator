import { describe, expect, it } from 'vitest';
import {
  meanInterval,
  meanIntervalFromData,
  proportionInterval,
  sampleSizeForMean,
  sampleSizeForProportion,
  tCritical,
  zCritical,
} from '../src/stats/intervals';

// Reference values computed with scipy.stats.
describe('critical values', () => {
  it('match standard tables', () => {
    expect(zCritical(0.95)).toBeCloseTo(1.959963984540054, 10);
    expect(tCritical(0.95, 10)).toBeCloseTo(2.228138851986274, 9);
    expect(() => zCritical(1)).toThrow(RangeError);
  });
});

describe('confidence intervals', () => {
  it('t interval for a mean from summary statistics', () => {
    const ci = meanInterval(50, 10, 25, 0.9);
    expect(ci.lower).toBeCloseTo(46.578235840181144, 9);
    expect(ci.upper).toBeCloseTo(53.421764159818856, 9);
  });

  it('z interval when sigma is known', () => {
    const ci = meanInterval(100, 15, 36, 0.95, true);
    expect(ci.marginOfError).toBeCloseTo(1.959963984540054 * 2.5, 9);
  });

  it('t interval from raw data', () => {
    const ci = meanIntervalFromData([12.1, 14.3, 11.8, 15.2, 13.9, 12.7, 14.8]);
    expect(ci.lower).toBeCloseTo(12.298768128071538, 9);
    expect(ci.upper).toBeCloseTo(14.78694615764275, 9);
    expect(() => meanIntervalFromData([1])).toThrow();
  });

  it('Wilson interval for a proportion', () => {
    const ci = proportionInterval(40, 100);
    expect(ci.estimate).toBe(0.4);
    expect(ci.lower).toBeCloseTo(0.3094012864324589, 10);
    expect(ci.upper).toBeCloseTo(0.4979974132089382, 10);
    const edge = proportionInterval(0, 20);
    expect(edge.lower).toBe(0);
    expect(edge.upper).toBeGreaterThan(0);
    expect(proportionInterval(20, 20).upper).toBe(1);
  });

  it('rejects invalid input', () => {
    expect(() => meanInterval(1, 0, 5)).toThrow(RangeError);
    expect(() => meanInterval(1, 1, 1)).toThrow(RangeError);
    expect(() => proportionInterval(5, 4)).toThrow(RangeError);
  });
});

describe('sample size', () => {
  it('for a mean and a proportion', () => {
    expect(sampleSizeForMean(15, 3)).toBe(97);
    expect(sampleSizeForProportion(0.03)).toBe(1068);
    expect(sampleSizeForProportion(0.05, 0.95, 0.2)).toBe(246);
  });

  it('rejects invalid input', () => {
    expect(() => sampleSizeForMean(0, 1)).toThrow(RangeError);
    expect(() => sampleSizeForProportion(1.5)).toThrow(RangeError);
    expect(() => sampleSizeForProportion(0.05, 0.95, 2)).toThrow(RangeError);
  });
});
