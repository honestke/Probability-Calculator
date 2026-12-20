import { describe, expect, it } from 'vitest';
import { histogramBins, linearScale, niceStep, niceTicks, tickLabel } from '../src/ui/charts/scale';
import { testCurve } from '../src/ui/charts/testCurve';
import {
  chiSquareGoodnessOfFit,
  oneSampleZTest,
  oneWayAnova,
  twoSampleTTest,
} from '../src/stats/hypothesis';

describe('linearScale', () => {
  it('maps a domain onto a range, including inverted ranges', () => {
    const s = linearScale([0, 10], [100, 0]);
    expect(s(0)).toBe(100);
    expect(s(5)).toBe(50);
    expect(s(10)).toBe(0);
    expect(linearScale([3, 3], [0, 10])(3)).toBe(5);
  });
});

describe('ticks', () => {
  it('chooses 1-2-5 steps', () => {
    expect(niceStep(10)).toBe(2);
    expect(niceStep(1)).toBe(0.2);
    expect(niceStep(100, 4)).toBe(20);
    expect(niceStep(0)).toBe(1);
    expect(niceStep(70, 10)).toBe(10);
  });

  it('produces clean round ticks', () => {
    expect(niceTicks(-4, 4)).toEqual([-4, -2, 0, 2, 4]);
    expect(niceTicks(0, 1)).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1]);
    expect(niceTicks(0.1, 0.35)).toEqual([0.1, 0.15, 0.2, 0.25, 0.3, 0.35]);
    expect(niceTicks(5, 5)).toEqual([5]);
    expect(niceTicks(NaN, 1)).toEqual([NaN]);
  });

  it('labels ticks compactly', () => {
    expect(tickLabel(0)).toBe('0');
    expect(tickLabel(2.5)).toBe('2.5');
    expect(tickLabel(1 / 3)).toBe('0.3333');
    expect(tickLabel(250000)).toBe('2.5e+5');
    expect(tickLabel(0.0001)).toBe('1.0e-4');
  });
});

describe('histogramBins', () => {
  it('bins every value exactly once with equal widths', () => {
    const xs = [2, 4, 4, 4, 5, 5, 7, 9];
    const bins = histogramBins(xs);
    expect(bins.reduce((s, b) => s + b.count, 0)).toBe(xs.length);
    const widths = bins.map((b) => b.to - b.from);
    expect(new Set(widths.map((w) => w.toFixed(9))).size).toBe(1);
    expect(bins[0]?.from).toBeLessThanOrEqual(2);
    expect(bins[bins.length - 1]?.to).toBeGreaterThanOrEqual(9);
  });

  it('honours a requested bin count and handles edge cases', () => {
    expect(histogramBins([0, 10], 5).map((b) => b.count)).toEqual([1, 0, 0, 0, 0, 1]);
    expect(histogramBins([])).toEqual([]);
    expect(histogramBins([3, 3, 3])).toEqual([{ from: 2.5, to: 3.5, count: 3 }]);
  });
});

describe('testCurve', () => {
  const a = [12.1, 14.3, 11.8, 15.2, 13.9, 12.7, 14.8];
  const b = [10.4, 11.9, 12.2, 10.8, 11.5, 13.1];

  it('shades both tails for a two-sided t-test', () => {
    const spec = testCurve(twoSampleTTest(a, b));
    expect(spec.regions).toHaveLength(2);
    const [left, right] = spec.regions;
    expect(left?.to).toBeCloseTo(-(right?.from as number), 10);
    expect(right?.from).toBeGreaterThan(2);
    expect(spec.marker).toBeCloseTo(2.9289, 3);
    expect(spec.range[1]).toBeGreaterThan(spec.marker);
    expect(spec.label).toContain('t distribution');
    expect(spec.density(0)).toBeGreaterThan(0.3);
  });

  it('shades one tail for one-sided z-tests', () => {
    const greater = testCurve(oneSampleZTest(52, 8, 36, 50, 'greater'), 'greater');
    expect(greater.regions).toEqual([{ from: expect.closeTo(1.6449, 3), to: 4 }]);
    const less = testCurve(oneSampleZTest(52, 8, 36, 50, 'less'), 'less');
    expect(less.regions[0]?.to).toBeCloseTo(-1.6449, 3);
    expect(less.density(0)).toBeCloseTo(0.3989, 3);
  });

  it('uses the right tail for chi-square and F tests', () => {
    const chi = testCurve(chiSquareGoodnessOfFit([18, 22, 30, 30]));
    expect(chi.regions[0]?.from).toBeCloseTo(7.8147, 3);
    expect(chi.range[0]).toBe(0);
    expect(chi.density(2)).toBeGreaterThan(0);
    const f = testCurve(
      oneWayAnova([
        [4, 5, 6, 5],
        [7, 8, 6, 9],
        [5, 6, 5, 4],
      ]),
    );
    expect(f.regions[0]?.from).toBeCloseTo(4.2565, 3);
    expect(f.range[1]).toBeGreaterThan(8.33);
    expect(f.label).toBe('F distribution, df = 2, 9');
    expect(f.density(1)).toBeGreaterThan(0);
  });
});
