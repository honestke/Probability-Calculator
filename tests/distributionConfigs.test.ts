import { describe, expect, it } from 'vitest';
import { DISTRIBUTIONS } from '../src/calculators/distributionConfigs';

const byId = (id: string) => {
  const c = DISTRIBUTIONS.find((d) => d.id === id);
  if (!c) throw new Error(`missing ${id}`);
  return c;
};

describe('distribution configs', () => {
  it('every config has a valid support for its default parameters', () => {
    for (const c of DISTRIBUTIONS) {
      const p = Object.fromEntries(c.params.map((def) => [def.key, Number(def.initial)]));
      const [lo, hi] = c.support(p);
      expect(hi, c.id).toBeGreaterThan(lo);
      expect(c.cdf(hi, p), c.id).toBeGreaterThan(0.9);
    }
  });

  it('t moments are undefined or infinite for small df', () => {
    const t = byId('student-t');
    expect(t.moments({ df: 1 }).mean).toBeNaN();
    expect(t.moments({ df: 1 }).variance).toBeNaN();
    expect(t.moments({ df: 2 }).variance).toBe(Infinity);
    expect(t.moments({ df: 5 }).variance).toBeCloseTo(5 / 3, 12);
  });

  it('F moments are undefined for small denominator df', () => {
    const f = byId('f');
    expect(f.moments({ d1: 3, d2: 2 }).mean).toBeNaN();
    expect(f.moments({ d1: 3, d2: 4 }).variance).toBeNaN();
    expect(f.moments({ d1: 3, d2: 10 }).mean).toBeCloseTo(1.25, 12);
  });

  it('closed-form moments match known values', () => {
    const binom = byId('binomial').moments({ n: 10, p: 0.4 });
    expect(binom.mean).toBeCloseTo(4, 12);
    expect(binom.variance).toBeCloseTo(2.4, 12);
    expect(byId('geometric').moments({ p: 0.5 })).toEqual({ mean: 2, variance: 2 });
    expect(byId('hypergeometric').moments({ N: 1, K: 1, n: 1 }).variance).toBe(0);
    expect(byId('uniform').inverse?.(0.25, { min: 0, max: 8 })).toBe(2);
    expect(byId('exponential').moments({ rate: 2 })).toEqual({ mean: 0.5, variance: 0.25 });
  });
});
