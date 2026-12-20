import { describe, expect, it } from 'vitest';
import {
  betaInc,
  erf,
  erfc,
  gammaP,
  gammaQ,
  invertMonotone,
  logChoose,
  logFactorial,
  logGamma,
} from '../src/stats/special';

// Reference values computed with SciPy 1.18 (scipy.special).
describe('logGamma', () => {
  it('matches reference values across small, integer and large inputs', () => {
    expect(logGamma(0.3)).toBeCloseTo(1.0957979948180756, 12);
    expect(logGamma(5)).toBeCloseTo(Math.log(24), 12);
    expect(logGamma(100.5)).toBeCloseTo(361.43554046777757, 9);
  });

  it('rejects non-positive input', () => {
    expect(() => logGamma(0)).toThrow(RangeError);
    expect(() => logGamma(-2)).toThrow(RangeError);
  });
});

describe('logFactorial and logChoose', () => {
  it('computes factorials and binomial coefficients', () => {
    expect(logFactorial(0)).toBe(0);
    expect(Math.exp(logFactorial(6))).toBeCloseTo(720, 8);
    expect(Math.exp(logChoose(10, 3))).toBeCloseTo(120, 8);
    expect(logChoose(5, 7)).toBe(-Infinity);
  });

  it('rejects non-integers', () => {
    expect(() => logFactorial(2.5)).toThrow(RangeError);
  });
});

describe('incomplete gamma', () => {
  it('matches reference values on both sides of the series/fraction split', () => {
    expect(gammaP(2.5, 1.7)).toBeCloseTo(0.36143007689620493, 12);
    expect(gammaP(10, 15)).toBeCloseTo(0.9301463393005901, 12);
    expect(gammaQ(3, 0.5)).toBeCloseTo(0.9856123220330293, 12);
    expect(gammaQ(10, 15)).toBeCloseTo(1 - 0.9301463393005901, 12);
  });

  it('handles boundaries', () => {
    expect(gammaP(2, 0)).toBe(0);
    expect(gammaP(2, Infinity)).toBe(1);
    expect(gammaQ(2, 0)).toBe(1);
    expect(gammaQ(2, Infinity)).toBe(0);
    expect(() => gammaP(0, 1)).toThrow(RangeError);
    expect(() => gammaQ(-1, 1)).toThrow(RangeError);
  });
});

describe('betaInc', () => {
  it('matches reference values', () => {
    expect(betaInc(0.4, 2, 3)).toBeCloseTo(0.5248, 12);
    expect(betaInc(0.9, 0.5, 0.5)).toBeCloseTo(0.7951672353008665, 12);
    expect(betaInc(0.3, 10, 20)).toBeCloseTo(0.3640040810719437, 12);
  });

  it('handles boundaries and bad parameters', () => {
    expect(betaInc(0, 2, 3)).toBe(0);
    expect(betaInc(1, 2, 3)).toBe(1);
    expect(() => betaInc(0.5, 0, 1)).toThrow(RangeError);
  });
});

describe('erf / erfc', () => {
  it('matches reference values', () => {
    expect(erf(0)).toBe(0);
    expect(erf(0.5)).toBeCloseTo(0.5204998778130465, 12);
    expect(erf(-1.2)).toBeCloseTo(-0.9103139782296353, 12);
    expect(erfc(0)).toBe(1);
    expect(erfc(3)).toBeCloseTo(2.2090496998585445e-5, 15);
    expect(erfc(-1)).toBeCloseTo(1 + erf(1), 12);
  });
});

describe('invertMonotone', () => {
  it('inverts an increasing function and grows the bracket when needed', () => {
    expect(invertMonotone((x) => x * x, 2, 0, 1)).toBeCloseTo(Math.SQRT2, 10);
    expect(invertMonotone((x) => x, 500, 0, 1)).toBeCloseTo(500, 8);
  });
});
