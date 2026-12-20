import { describe, expect, it } from 'vitest';
import {
  applyDiscounts,
  breakEven,
  cagr,
  customerLifetimeValue,
  eoq,
  financialRatios,
  movingAverage,
  percentChange,
  priceForMargin,
  priceForMarkup,
  pricingFromPrice,
  realReturn,
  roi,
  unitsForProfit,
  vat,
} from '../src/finance/business';

describe('break-even', () => {
  it('finds units and revenue where profit is zero', () => {
    const b = breakEven(50000, 25, 15);
    expect(b.units).toBe(5000);
    expect(b.revenue).toBe(125000);
    expect(b.contributionRatio).toBe(0.4);
    expect(b.profitAt(6000)).toBe(10000);
    expect(unitsForProfit(50000, 25, 15, 20000)).toBe(7000);
  });

  it('rejects prices that never cover variable cost', () => {
    expect(() => breakEven(100, 10, 10)).toThrow('never break even');
    expect(() => breakEven(-1, 10, 5)).toThrow(RangeError);
    expect(() => breakEven(1, 0, 5)).toThrow(RangeError);
    expect(() => breakEven(1, 10, -5)).toThrow(RangeError);
  });
});

describe('pricing', () => {
  it('margin and markup', () => {
    const p = pricingFromPrice(60, 80);
    expect(p.profit).toBe(20);
    expect(p.margin).toBe(0.25);
    expect(p.markup).toBeCloseTo(1 / 3, 12);
    expect(pricingFromPrice(0, 10).markup).toBe(Infinity);
    expect(priceForMargin(60, 0.25)).toBe(80);
    expect(priceForMarkup(60, 0.5)).toBe(90);
    expect(() => priceForMargin(60, 1)).toThrow(RangeError);
    expect(() => priceForMarkup(60, -1)).toThrow(RangeError);
    expect(() => pricingFromPrice(-1, 10)).toThrow(RangeError);
  });

  it('VAT added and removed (Kenya 16%)', () => {
    expect(vat(1000, 0.16, false)).toEqual({ net: 1000, vat: 160, gross: 1160 });
    const inc = vat(1160, 0.16, true);
    expect(inc.net).toBeCloseTo(1000, 10);
    expect(inc.vat).toBeCloseTo(160, 10);
    expect(() => vat(100, -0.1, false)).toThrow(RangeError);
  });

  it('percentages and discounts', () => {
    expect(percentChange(80, 100)).toBe(0.25);
    expect(percentChange(-50, -25)).toBe(0.5);
    expect(() => percentChange(0, 5)).toThrow('undefined');
    expect(applyDiscounts(100, [0.2, 0.1])).toBeCloseTo(72, 10);
    expect(() => applyDiscounts(100, [1.2])).toThrow(RangeError);
  });
});

describe('growth and returns', () => {
  it('CAGR matches Excel RRI, plus ROI and real return', () => {
    expect(cagr(10000, 16105.1, 5)).toBeCloseTo(0.1, 6); // =RRI(5,10000,16105.1)
    expect(roi(1500, 1000)).toBe(0.5);
    expect(realReturn(0.1, 0.05)).toBeCloseTo(0.047619047619, 10);
    expect(() => cagr(0, 1, 1)).toThrow(RangeError);
    expect(() => cagr(1, -1, 1)).toThrow(RangeError);
    expect(() => roi(1, 0)).toThrow(RangeError);
    expect(() => realReturn(0.1, -1)).toThrow(RangeError);
  });
});

describe('inventory', () => {
  it('EOQ balances ordering and holding cost', () => {
    const e = eoq(1000, 50, 2.5, 7, 20);
    expect(e.quantity).toBe(200);
    expect(e.orderingCost).toBe(250);
    expect(e.holdingCost).toBe(250);
    expect(e.totalCost).toBe(500);
    expect(e.ordersPerYear).toBe(5);
    expect(e.reorderPoint).toBeCloseTo((1000 / 365) * 7 + 20, 10);
    expect(() => eoq(0, 1, 1)).toThrow(RangeError);
  });
});

describe('customers', () => {
  it('lifetime value with and without discounting', () => {
    const c = customerLifetimeValue(50, 4, 0.3, 0.25, 0, 100);
    expect(c.annualProfit).toBe(60);
    expect(c.lifetimeYears).toBe(4);
    expect(c.lifetimeValue).toBeCloseTo(240, 10);
    expect(c.ltvToCac).toBeCloseTo(2.4, 10);
    const d = customerLifetimeValue(50, 4, 0.3, 0.25, 0.1);
    expect(d.lifetimeValue).toBeCloseTo((60 * 1.1) / 0.35, 10);
    expect(d.ltvToCac).toBeNull();
    expect(() => customerLifetimeValue(50, 4, 0.3, 0)).toThrow(RangeError);
  });
});

describe('ratios and moving average', () => {
  it('computes ratios and guards against division by zero', () => {
    const r = financialRatios({
      currentAssets: 300,
      inventory: 100,
      currentLiabilities: 150,
      totalAssets: 1000,
      totalLiabilities: 400,
      equity: 600,
      revenue: 2000,
      grossProfit: 800,
      netIncome: 120,
    });
    expect(r['Current ratio']).toBe(2);
    expect(r['Quick ratio']).toBeCloseTo(4 / 3, 12);
    expect(r['Debt to equity']).toBeCloseTo(2 / 3, 12);
    expect(r['Return on equity (ROE)']).toBe(0.2);
    expect(r['Asset turnover']).toBe(2);
    const z = financialRatios({
      currentAssets: 1,
      inventory: 0,
      currentLiabilities: 0,
      totalAssets: 0,
      totalLiabilities: 0,
      equity: 0,
      revenue: 0,
      grossProfit: 0,
      netIncome: 0,
    });
    expect(z['Current ratio']).toBeNull();
  });

  it('moving average', () => {
    expect(movingAverage([1, 2, 3, 4, 5], 3)).toEqual([null, null, 2, 3, 4]);
    expect(() => movingAverage([1], 0)).toThrow(RangeError);
  });
});
