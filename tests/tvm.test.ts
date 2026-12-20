import { describe, expect, it } from 'vitest';
import {
  amortize,
  bisectRoot,
  effect,
  fv,
  ipmt,
  nominal,
  nper,
  pmt,
  ppmt,
  pv,
  rate,
} from '../src/finance/tvm';

// Reference values from numpy-financial, which follows Excel's definitions, and from
// the worked examples in Excel's own documentation (RATE, EFFECT, NOMINAL, IPMT).
describe('Excel time-value-of-money functions', () => {
  it('PMT', () => {
    expect(pmt(0.05 / 12, 360, 200000)).toBeCloseTo(-1073.6432460242797, 9);
    expect(pmt(0.05 / 12, 360, 200000, 0, 1)).toBeCloseTo(-1069.1882947959632, 9);
    expect(pmt(0, 12, 1200)).toBe(-100);
    expect(() => pmt(0.01, 0, 100)).toThrow(RangeError);
  });

  it('FV and PV', () => {
    expect(fv(0.06 / 12, 120, -100, -1000)).toBeCloseTo(18207.33141467809, 8);
    expect(fv(0.06 / 12, 120, -100, -1000, 1)).toBeCloseTo(18289.271088081317, 8);
    expect(fv(0, 10, -100, -50)).toBe(1050);
    expect(pv(0.08 / 12, 60, -500)).toBeCloseTo(24659.216667812845, 8);
    expect(pv(0.08, 10, 0, 10000)).toBeCloseTo(-4631.934880846841, 8);
    expect(pv(0, 10, -100)).toBe(1000);
  });

  it('NPER', () => {
    expect(nper(0.01, -100, 5000)).toBeCloseTo(69.66071689357483, 10);
    expect(nper(0.01, -100, 5000, 0, 1)).toBeCloseTo(68.67056927050612, 10);
    expect(nper(0, -100, 1000)).toBe(10);
    expect(() => nper(0, 0, 1000)).toThrow(RangeError);
    expect(() => nper(0.1, -100, 5000)).toThrow('check the signs'); // Excel: #NUM!
  });

  it('RATE', () => {
    expect(rate(48, -200, 8000)).toBeCloseTo(0.00770147248823337, 12);
    expect(rate(10, 0, -1000, 2000)).toBeCloseTo(0.07177346253629324, 12);
    expect(rate(12, -100, 1200)).toBeCloseTo(0, 7);
    expect(() => rate(0, -100, 1000)).toThrow(RangeError);
    expect(() => rate(10, 100, 1000)).toThrow('could not find');
  });

  it('IPMT and PPMT', () => {
    expect(ipmt(0.1 / 12, 1, 36, 8000)).toBeCloseTo(-66.66666666666667, 10);
    expect(ipmt(0.1 / 12, 3, 36, 8000)).toBeCloseTo(-63.46218956645472, 10);
    expect(ppmt(0.1 / 12, 3, 36, 8000)).toBeCloseTo(-194.67530798424602, 10);
    expect(ipmt(0.1 / 12, 3, 36, 8000, 0, 1)).toBeCloseTo(-62.93770866094683, 10);
    expect(ppmt(0.1 / 12, 3, 36, 8000, 0, 1)).toBeCloseTo(-193.06642114140107, 10);
    expect(ipmt(0.1 / 12, 1, 36, 8000, 0, 1)).toBe(0);
    expect(() => ipmt(0.1, 0, 36, 8000)).toThrow(RangeError);
  });

  it('EFFECT and NOMINAL', () => {
    expect(effect(0.0525, 4)).toBeCloseTo(0.05354266737075819, 12);
    expect(nominal(0.053543, 4)).toBeCloseTo(0.052500319868356016, 12);
    expect(() => effect(0, 4)).toThrow(RangeError);
    expect(() => nominal(0.05, 0)).toThrow(RangeError);
  });

  it('rejects an invalid payment timing', () => {
    expect(() => fv(0.1, 1, 1, 0, 2 as 0)).toThrow('timing');
  });
});

describe('bisectRoot', () => {
  it('finds a root by scanning for a sign change', () => {
    expect(bisectRoot((x) => x * x - 2, 0, 5, 'test')).toBeCloseTo(Math.SQRT2, 10);
    expect(() => bisectRoot((x) => x * x + 1, -1, 1, 'NOPE')).toThrow('NOPE could not find');
  });
});

describe('amortize', () => {
  it('builds a schedule that pays the loan off exactly', () => {
    const a = amortize(200000, 0.05 / 12, 360);
    expect(a.payment).toBeCloseTo(1073.6432460242797, 9);
    expect(a.rows).toHaveLength(360);
    expect(a.rows[0]?.interest).toBeCloseTo(833.3333333333334, 9);
    expect(a.rows[359]?.balance).toBeCloseTo(0, 6);
    expect(a.totalInterest).toBeCloseTo(1073.6432460242797 * 360 - 200000, 4);
    expect(a.rows.every((r) => Math.abs(r.payment - a.payment) < 1e-6)).toBe(true);
  });

  it('shortens the loan with extra payments and handles 0% interest', () => {
    const a = amortize(10000, 0.01, 24, 200);
    expect(a.rows.length).toBeLessThan(24);
    expect(a.rows[a.rows.length - 1]?.balance).toBe(0);
    expect(a.totalPaid).toBeCloseTo(10000 + a.totalInterest, 6);
    const zero = amortize(1200, 0, 12);
    expect(zero.payment).toBe(100);
    expect(zero.totalInterest).toBe(0);
  });

  it('rejects invalid loans', () => {
    expect(() => amortize(0, 0.01, 12)).toThrow(RangeError);
    expect(() => amortize(100, -0.01, 12)).toThrow(RangeError);
    expect(() => amortize(100, 0.01, 1.5)).toThrow(RangeError);
    expect(() => amortize(100, 0.01, 12, -5)).toThrow(RangeError);
  });
});
