import { describe, expect, it } from 'vitest';
import * as d from '../src/stats/distributions';

// Reference values computed with SciPy 1.18 (scipy.stats).
describe('normal distribution', () => {
  it('pdf, cdf and inverse match reference values', () => {
    expect(d.normalPdf(0.5)).toBeCloseTo(0.35206532676429947, 12);
    expect(d.normalCdf(1.96)).toBeCloseTo(0.9750021048517795, 12);
    expect(d.normalCdf(110, 100, 15)).toBeCloseTo(0.7475074624530771, 12);
    expect(d.normalInv(0.975)).toBeCloseTo(1.959963984540054, 10);
    expect(d.normalInv(0.001)).toBeCloseTo(-3.090232306167813, 10);
    expect(d.normalInv(0.999)).toBeCloseTo(3.090232306167813, 10);
    expect(d.normalInv(0.5, 10, 2)).toBeCloseTo(10, 10);
  });

  it('handles edge probabilities and invalid input', () => {
    expect(d.normalInv(0)).toBe(-Infinity);
    expect(d.normalInv(1)).toBe(Infinity);
    expect(() => d.normalInv(1.5)).toThrow(RangeError);
    expect(() => d.normalCdf(0, 0, 0)).toThrow(RangeError);
  });
});

describe('Student t distribution', () => {
  it('pdf, cdf and inverse match reference values', () => {
    expect(d.tPdf(1, 5)).toBeCloseTo(0.2196797973509805, 12);
    expect(d.tCdf(2.1, 10)).toBeCloseTo(0.9689613778988907, 12);
    expect(d.tCdf(-1.5, 2.5)).toBeCloseTo(0.12391822654314809, 12);
    expect(d.tInv(0.975, 10)).toBeCloseTo(2.228138851986274, 9);
    expect(d.tInv(0.95, 3)).toBeCloseTo(2.3533634348018233, 9);
    expect(d.tInv(0.025, 10)).toBeCloseTo(-2.228138851986274, 9);
  });

  it('handles special probabilities', () => {
    expect(d.tInv(0.5, 4)).toBe(0);
    expect(d.tInv(0, 4)).toBe(-Infinity);
    expect(d.tInv(1, 4)).toBe(Infinity);
    expect(() => d.tCdf(1, 0)).toThrow(RangeError);
  });
});

describe('chi-square distribution', () => {
  it('pdf, cdf, sf and inverse match reference values', () => {
    expect(d.chiSquarePdf(2, 3)).toBeCloseTo(0.2075537487102974, 12);
    expect(d.chiSquareCdf(3.84, 1)).toBeCloseTo(0.9499564787512949, 12);
    expect(d.chiSquareSf(12, 5)).toBeCloseTo(0.03478778050624185, 12);
    expect(d.chiSquareInv(0.95, 4)).toBeCloseTo(9.487729036781154, 8);
  });

  it('handles the support boundary', () => {
    expect(d.chiSquarePdf(-1, 3)).toBe(0);
    expect(d.chiSquarePdf(0, 2)).toBe(0.5);
    expect(d.chiSquarePdf(0, 1)).toBe(Infinity);
    expect(d.chiSquarePdf(0, 4)).toBe(0);
    expect(d.chiSquareCdf(0, 3)).toBe(0);
    expect(d.chiSquareSf(0, 3)).toBe(1);
    expect(d.chiSquareInv(1, 3)).toBe(Infinity);
  });
});

describe('F distribution', () => {
  it('pdf, cdf, sf and inverse match reference values', () => {
    expect(d.fPdf(1, 5, 10)).toBeCloseTo(0.4954797834866395, 12);
    expect(d.fCdf(3.5, 3, 20)).toBeCloseTo(0.9655068961148755, 12);
    expect(d.fSf(3.5, 3, 20)).toBeCloseTo(1 - 0.9655068961148755, 12);
    expect(d.fInv(0.95, 2, 30)).toBeCloseTo(3.3158295010135213, 8);
  });

  it('handles the support boundary', () => {
    expect(d.fPdf(0, 3, 4)).toBe(0);
    expect(d.fCdf(-1, 3, 4)).toBe(0);
    expect(d.fSf(0, 3, 4)).toBe(1);
    expect(d.fInv(1, 3, 4)).toBe(Infinity);
    expect(() => d.fCdf(1, 0, 4)).toThrow(RangeError);
  });
});

describe('exponential and uniform distributions', () => {
  it('compute pdf, cdf and inverse', () => {
    expect(d.exponentialCdf(2, 0.5)).toBeCloseTo(0.6321205588285577, 12);
    expect(d.exponentialPdf(2, 0.5)).toBeCloseTo(0.18393972058572117, 12);
    expect(d.exponentialInv(0.9, 0.5)).toBeCloseTo(4.605170185988092, 12);
    expect(d.exponentialPdf(-1, 1)).toBe(0);
    expect(d.exponentialCdf(-1, 1)).toBe(0);
    expect(d.uniformPdf(3, 0, 10)).toBe(0.1);
    expect(d.uniformPdf(11, 0, 10)).toBe(0);
    expect(d.uniformCdf(2.5, 0, 10)).toBe(0.25);
    expect(d.uniformCdf(-1, 0, 10)).toBe(0);
    expect(d.uniformCdf(12, 0, 10)).toBe(1);
    expect(() => d.uniformCdf(1, 5, 5)).toThrow(RangeError);
    expect(() => d.uniformPdf(1, 5, 5)).toThrow(RangeError);
  });
});

describe('discrete distributions', () => {
  it('binomial matches reference values', () => {
    expect(d.binomialPmf(3, 10, 0.4)).toBeCloseTo(0.21499084799999976, 12);
    expect(d.binomialCdf(3, 10, 0.4)).toBeCloseTo(0.3822806015999999, 12);
    expect(d.binomialPmf(11, 10, 0.4)).toBe(0);
    expect(d.binomialPmf(0, 5, 0)).toBe(1);
    expect(d.binomialPmf(5, 5, 1)).toBe(1);
    expect(d.binomialPmf(2, 5, 1)).toBe(0);
    expect(d.binomialCdf(-1, 5, 0.5)).toBe(0);
    expect(d.binomialCdf(5, 5, 0.5)).toBe(1);
    expect(d.binomialCdf(2, 5, 0)).toBe(1);
    expect(d.binomialCdf(2, 5, 1)).toBe(0);
    expect(() => d.binomialPmf(1, 2.5, 0.5)).toThrow(RangeError);
  });

  it('Poisson matches reference values', () => {
    expect(d.poissonPmf(4, 2.5)).toBeCloseTo(0.13360188578108528, 12);
    expect(d.poissonCdf(4, 2.5)).toBeCloseTo(0.8911780189141513, 12);
    expect(d.poissonPmf(-1, 2.5)).toBe(0);
    expect(d.poissonCdf(-1, 2.5)).toBe(0);
    expect(() => d.poissonPmf(1, 0)).toThrow(RangeError);
  });

  it('geometric matches reference values', () => {
    expect(d.geometricPmf(3, 0.2)).toBeCloseTo(0.128, 12);
    expect(d.geometricCdf(3, 0.2)).toBeCloseTo(0.488, 12);
    expect(d.geometricPmf(0, 0.2)).toBe(0);
    expect(d.geometricCdf(0, 0.2)).toBe(0);
  });

  it('hypergeometric matches reference values', () => {
    expect(d.hypergeometricPmf(2, 50, 10, 8)).toBeCloseTo(0.32172465789056803, 12);
    expect(d.hypergeometricCdf(2, 50, 10, 8)).toBeCloseTo(0.8122270926586482, 12);
    expect(d.hypergeometricPmf(9, 50, 10, 8)).toBe(0);
    expect(() => d.hypergeometricPmf(1, 5, 10, 2)).toThrow(RangeError);
  });
});
