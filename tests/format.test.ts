import { describe, expect, it } from 'vitest';
import { attempt, fmt, fmtP, fmtPercent, num } from '../src/ui/format';

describe('fmt', () => {
  it('formats ordinary, integer, tiny, huge and special numbers', () => {
    expect(fmt(3.14159265)).toBe('3.1416');
    expect(fmt(1234567)).toBe('1,234,567');
    expect(fmt(0)).toBe('0');
    expect(fmt(0.0000123)).toBe('1.230e-5');
    expect(fmt(5e12)).toBe('5.000e+12');
    expect(fmt(null)).toBe('—');
    expect(fmt(undefined)).toBe('—');
    expect(fmt(NaN)).toBe('NaN');
    expect(fmt(Infinity)).toBe('∞');
    expect(fmt(-Infinity)).toBe('−∞');
  });

  it('formats p-values and percentages', () => {
    expect(fmtP(0.0123456)).toBe('0.0123');
    expect(fmtP(0.00001)).toBe('< 0.0001');
    expect(fmtPercent(0.975)).toBe('97.50%');
  });
});

describe('num', () => {
  it('parses numbers and names the field on error', () => {
    expect(num(' 2.5 ', 'x')).toBe(2.5);
    expect(() => num('', 'the mean')).toThrow('Enter the mean');
    expect(() => num('abc', 'the mean')).toThrow('the mean must be a number');
  });
});

describe('attempt', () => {
  it('captures values and errors', () => {
    expect(attempt(() => 4)).toEqual({ ok: true, value: 4 });
    expect(
      attempt(() => {
        throw new Error('bad');
      }),
    ).toEqual({ ok: false, error: 'bad' });
    expect(
      attempt(() => {
        throw 'plain';
      }),
    ).toEqual({ ok: false, error: 'plain' });
  });
});
