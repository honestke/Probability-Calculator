import { describe, expect, it } from 'vitest';
import {
  bayes,
  combinations,
  combinationsWithRepetition,
  discreteMoments,
  factorial,
  log10Factorial,
  permutations,
  twoEvents,
} from '../src/stats/probability';

describe('counting', () => {
  it('factorials', () => {
    expect(factorial(0)).toBe(1);
    expect(factorial(10)).toBe(3628800);
    expect(factorial(171)).toBe(Infinity);
    expect(log10Factorial(1000)).toBeCloseTo(2567.6046, 3);
    expect(() => factorial(-1)).toThrow(RangeError);
  });

  it('permutations and combinations', () => {
    expect(permutations(10, 3)).toBe(720);
    expect(permutations(3, 5)).toBe(0);
    expect(combinations(52, 5)).toBe(2598960);
    expect(combinations(10, 0)).toBe(1);
    expect(combinations(3, 5)).toBe(0);
    expect(combinations(2000, 2)).toBe(1999000);
    expect(combinationsWithRepetition(5, 3)).toBe(35);
    expect(combinationsWithRepetition(0, 0)).toBe(1);
    expect(combinationsWithRepetition(0, 2)).toBe(0);
    expect(() => combinations(5, 1.5)).toThrow(RangeError);
  });
});

describe('two events', () => {
  it('assumes independence when P(A and B) is not given', () => {
    const r = twoEvents(0.5, 0.4);
    expect(r.and).toBeCloseTo(0.2, 12);
    expect(r.or).toBeCloseTo(0.7, 12);
    expect(r.aGivenB).toBeCloseTo(0.5, 12);
    expect(r.exactlyOne).toBeCloseTo(0.5, 12);
    expect(r.neither).toBeCloseTo(0.3, 12);
  });

  it('uses a given intersection and handles zero probabilities', () => {
    const r = twoEvents(0.6, 0.5, 0.3);
    expect(r.bGivenA).toBeCloseTo(0.5, 12);
    const z = twoEvents(0, 0.5);
    expect(z.bGivenA).toBeNull();
    expect(twoEvents(0.5, 0).aGivenB).toBeNull();
  });

  it('rejects impossible combinations', () => {
    expect(() => twoEvents(0.3, 0.4, 0.5)).toThrow('not consistent');
    expect(() => twoEvents(0.9, 0.9, 0.1)).toThrow('not consistent');
    expect(() => twoEvents(1.2, 0.4)).toThrow(RangeError);
  });
});

describe("Bayes' theorem", () => {
  it('computes the classic medical-test posterior', () => {
    const r = bayes(0.01, 0.99, 0.05);
    expect(r.evidence).toBeCloseTo(0.0594, 12);
    expect(r.posterior).toBeCloseTo(0.16666666666666666, 12);
  });

  it('rejects impossible evidence', () => {
    expect(() => bayes(0, 0.5, 0)).toThrow('probability 0');
  });
});

describe('discrete random variable', () => {
  it('computes expected value and variance of a fair die', () => {
    const r = discreteMoments([1, 2, 3, 4, 5, 6], Array(6).fill(1 / 6));
    expect(r.expectedValue).toBeCloseTo(3.5, 12);
    expect(r.variance).toBeCloseTo(35 / 12, 12);
  });

  it('rejects probabilities that do not sum to one', () => {
    expect(() => discreteMoments([1, 2], [0.5, 0.4])).toThrow('sum to 0.9000');
    expect(() => discreteMoments([1], [0.5, 0.5])).toThrow('same number');
  });
});
