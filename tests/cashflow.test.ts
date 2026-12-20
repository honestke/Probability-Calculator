import { describe, expect, it } from 'vitest';
import {
  irr,
  mirr,
  npv,
  npvToday,
  parseDate,
  paybackPeriod,
  profitabilityIndex,
  xirr,
  xnpv,
} from '../src/finance/cashflow';
import { db, ddb, depreciationSchedule, sln, syd } from '../src/finance/depreciation';

// Expected values are the worked examples in Excel's function documentation
// (rounded there to 2 decimals) and numpy-financial for extra precision.
describe('NPV', () => {
  it("matches Excel's NPV, which discounts the first value", () => {
    expect(npv(0.1, [-10000, 3000, 4200, 6800])).toBeCloseTo(1188.44, 2);
    expect(npv(0.1, [3000, 4200, 6800])).toBeCloseTo(11307.287753568744, 8);
    expect(npvToday(0.1, [-10000, 3000, 4200, 6800])).toBeCloseTo(1307.287753568743, 8);
    expect(npvToday(0.1, [])).toBe(0);
    expect(() => npv(-1, [1])).toThrow(RangeError);
  });
});

describe('IRR and MIRR', () => {
  it('match Excel', () => {
    expect(irr([-70000, 12000, 15000, 18000, 21000, 26000])).toBeCloseTo(0.08663094803653215, 10);
    expect(irr([-10000, 3000, 4200, 6800])).toBeCloseTo(0.16340560068898902, 10);
    expect(mirr([-120000, 39000, 30000, 21000, 37000, 46000], 0.1, 0.12)).toBeCloseTo(
      0.1260941303659051,
      10,
    );
  });

  it('falls back to bisection from a bad guess', () => {
    expect(irr([-100, 230, -132], 50)).toBeCloseTo(0.1, 6);
  });

  it('needs money out and money in', () => {
    expect(() => irr([100, 200])).toThrow('at least one negative');
    expect(() => irr([-100])).toThrow('at least two');
  });
});

describe('XNPV and XIRR', () => {
  const values = [-10000, 2750, 4250, 3250, 2750];
  const dates = ['2008-01-01', '2008-03-01', '2008-10-30', '2009-02-15', '2009-04-01'].map(
    parseDate,
  );

  it('match the Excel documentation examples', () => {
    expect(xnpv(0.09, values, dates)).toBeCloseTo(2086.6476020315354, 8);
    expect(xirr(values, dates)).toBeCloseTo(0.3733625335188314, 9);
    expect(xirr(values, dates, 40)).toBeCloseTo(0.3733625335188314, 9);
  });

  it('validate dates', () => {
    expect(() => xnpv(0.09, values, dates.slice(1))).toThrow('one date for every');
    expect(() => xnpv(0.09, [1, 2], [dates[1] as Date, dates[0] as Date])).toThrow(
      'before the first date',
    );
    expect(() => xnpv(-2, values, dates)).toThrow(RangeError);
  });
});

describe('parseDate', () => {
  it('reads ISO and day-first dates', () => {
    expect(parseDate('2024-02-29').toISOString()).toBe('2024-02-29T00:00:00.000Z');
    expect(parseDate('31/12/2025').toISOString()).toBe('2025-12-31T00:00:00.000Z');
    expect(parseDate('1.3.2025').toISOString()).toBe('2025-03-01T00:00:00.000Z');
    expect(parseDate('2025-06-01T00:00:00.000Z').getUTCDate()).toBe(1);
  });

  it('rejects text and impossible dates', () => {
    expect(() => parseDate('soon')).toThrow('not a date');
    expect(() => parseDate('31/02/2025')).toThrow('not a real date');
  });
});

describe('payback and profitability index', () => {
  it('interpolates the payback period', () => {
    expect(paybackPeriod([-10000, 3000, 4200, 6800])).toBeCloseTo(2 + 2800 / 6800, 12);
    expect(paybackPeriod([0, 5])).toBe(0);
    expect(paybackPeriod([-100, 10, 10])).toBeNull();
    expect(paybackPeriod([-10000, 3000, 4200, 6800], 0.1)).toBeGreaterThan(2.41);
  });

  it('profitability index', () => {
    expect(profitabilityIndex(0.1, [-10000, 3000, 4200, 6800])).toBeCloseTo(1.1307287753568744, 10);
    expect(() => profitabilityIndex(0.1, [100, 3])).toThrow('initial investment');
  });
});

describe('depreciation (Excel documentation examples)', () => {
  it('SLN and SYD', () => {
    expect(sln(30000, 7500, 10)).toBe(2250);
    expect(syd(30000, 7500, 10, 1)).toBeCloseTo(4090.91, 2);
    expect(syd(30000, 7500, 10, 10)).toBeCloseTo(409.09, 2);
  });

  it('DDB', () => {
    expect(ddb(2400, 300, 3650, 1)).toBeCloseTo(1.32, 2);
    expect(ddb(2400, 300, 120, 1, 2)).toBeCloseTo(40, 2);
    expect(ddb(2400, 300, 10, 1, 2)).toBeCloseTo(480, 2);
    expect(ddb(2400, 300, 10, 2, 1.5)).toBeCloseTo(306, 2);
    expect(ddb(2400, 300, 10, 10)).toBeCloseTo(22.12, 2);
    expect(() => ddb(2400, 300, 10, 1, 0)).toThrow(RangeError);
  });

  it('DB with a partial first year', () => {
    expect(db(1000000, 100000, 6, 1, 7)).toBeCloseTo(186083.33, 2);
    expect(db(1000000, 100000, 6, 2, 7)).toBeCloseTo(259639.42, 2);
    expect(db(1000000, 100000, 6, 3, 7)).toBeCloseTo(176814.44, 2);
    expect(db(1000000, 100000, 6, 7, 7)).toBeCloseTo(15845.1, 2);
    expect(() => db(1000000, 100000, 6, 7)).toThrow(RangeError);
    expect(() => db(1000000, 100000, 6, 1, 13)).toThrow(RangeError);
  });

  it('schedules end at the salvage value', () => {
    for (const method of ['sln', 'syd', 'ddb'] as const) {
      const rows = depreciationSchedule(method, 30000, 7500, 10);
      expect(rows).toHaveLength(10);
      expect(rows[9]?.bookValue).toBeGreaterThanOrEqual(7500 - 1e-6);
    }
    expect(depreciationSchedule('sln', 30000, 7500, 10)[9]?.bookValue).toBeCloseTo(7500, 8);
    expect(depreciationSchedule('db', 1000000, 100000, 6)[0]?.depreciation).toBeCloseTo(319000, 2);
  });

  it('rejects invalid assets', () => {
    expect(() => sln(0, 0, 5)).toThrow(RangeError);
    expect(() => sln(100, 200, 5)).toThrow('Salvage');
    expect(() => sln(100, 10, 2.5)).toThrow('whole number');
    expect(() => syd(100, 10, 5, 6)).toThrow('Period');
  });
});
