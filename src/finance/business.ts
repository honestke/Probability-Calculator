/**
 * Everyday business formulas: break-even, margins, VAT, percentages, growth,
 * inventory (EOQ), customer value and financial ratios.
 */

function positive(value: number, label: string): void {
  if (!(value > 0)) throw new RangeError(`${label} must be greater than 0`);
}

export interface BreakEven {
  contributionMargin: number;
  contributionRatio: number;
  units: number;
  revenue: number;
  profitAt: (units: number) => number;
}

export function breakEven(fixedCosts: number, price: number, variableCost: number): BreakEven {
  if (!(fixedCosts >= 0)) throw new RangeError('Fixed costs cannot be negative');
  positive(price, 'Price per unit');
  if (!(variableCost >= 0)) throw new RangeError('Variable cost cannot be negative');
  const cm = price - variableCost;
  if (!(cm > 0))
    throw new Error(
      'Price must be higher than the variable cost per unit, or you never break even',
    );
  const units = fixedCosts / cm;
  return {
    contributionMargin: cm,
    contributionRatio: cm / price,
    units,
    revenue: units * price,
    profitAt: (u) => u * cm - fixedCosts,
  };
}

/** Units needed to reach a target profit. */
export function unitsForProfit(
  fixedCosts: number,
  price: number,
  variableCost: number,
  targetProfit: number,
): number {
  return (
    (fixedCosts + targetProfit) / breakEven(fixedCosts, price, variableCost).contributionMargin
  );
}

export interface Pricing {
  cost: number;
  price: number;
  profit: number;
  margin: number;
  markup: number;
}

/** From cost and selling price. */
export function pricingFromPrice(cost: number, price: number): Pricing {
  if (!(cost >= 0)) throw new RangeError('Cost cannot be negative');
  positive(price, 'Selling price');
  const profit = price - cost;
  return {
    cost,
    price,
    profit,
    margin: profit / price,
    markup: cost === 0 ? Infinity : profit / cost,
  };
}

/** Selling price that gives a target gross margin (0.25 = 25%). */
export function priceForMargin(cost: number, margin: number): number {
  if (!(margin < 1)) throw new RangeError('Margin must be below 100%');
  return cost / (1 - margin);
}

/** Selling price from a markup on cost (0.25 = 25%). */
export function priceForMarkup(cost: number, markup: number): number {
  if (!(markup > -1)) throw new RangeError('Markup must be above -100%');
  return cost * (1 + markup);
}

export interface Vat {
  net: number;
  vat: number;
  gross: number;
}

/** Adds VAT to a net price, or extracts it from a VAT-inclusive price. */
export function vat(amount: number, rate: number, inclusive: boolean): Vat {
  if (!(rate >= 0)) throw new RangeError('VAT rate cannot be negative');
  const net = inclusive ? amount / (1 + rate) : amount;
  return { net, vat: net * rate, gross: net * (1 + rate) };
}

export function percentChange(from: number, to: number): number {
  if (from === 0) throw new Error('Percent change from 0 is undefined');
  return (to - from) / Math.abs(from);
}

/** Price after successive discounts, e.g. 20% then 10%. */
export function applyDiscounts(price: number, discounts: readonly number[]): number {
  return discounts.reduce((p, d) => {
    if (!(d >= 0 && d <= 1)) throw new RangeError('Each discount must be between 0% and 100%');
    return p * (1 - d);
  }, price);
}

/** Compound annual growth rate; matches Excel RRI(years, start, end). */
export function cagr(start: number, end: number, years: number): number {
  positive(start, 'Starting value');
  if (!(end >= 0)) throw new RangeError('Ending value cannot be negative');
  positive(years, 'Number of years');
  return (end / start) ** (1 / years) - 1;
}

export function roi(gain: number, cost: number): number {
  positive(cost, 'Investment cost');
  return (gain - cost) / cost;
}

/** Real return after inflation (Fisher equation). */
export function realReturn(nominalRate: number, inflation: number): number {
  if (!(inflation > -1)) throw new RangeError('Inflation must be above -100%');
  return (1 + nominalRate) / (1 + inflation) - 1;
}

export interface Eoq {
  quantity: number;
  ordersPerYear: number;
  orderingCost: number;
  holdingCost: number;
  totalCost: number;
  reorderPoint: number;
}

/** Economic order quantity with a reorder point for a given lead time. */
export function eoq(
  annualDemand: number,
  costPerOrder: number,
  holdingCostPerUnit: number,
  leadTimeDays = 0,
  safetyStock = 0,
  workingDays = 365,
): Eoq {
  positive(annualDemand, 'Annual demand');
  positive(costPerOrder, 'Cost per order');
  positive(holdingCostPerUnit, 'Holding cost per unit');
  const q = Math.sqrt((2 * annualDemand * costPerOrder) / holdingCostPerUnit);
  const orderingCost = (annualDemand / q) * costPerOrder;
  const holdingCost = (q / 2) * holdingCostPerUnit;
  return {
    quantity: q,
    ordersPerYear: annualDemand / q,
    orderingCost,
    holdingCost,
    totalCost: orderingCost + holdingCost,
    reorderPoint: (annualDemand / workingDays) * leadTimeDays + safetyStock,
  };
}

export interface Clv {
  annualProfit: number;
  lifetimeYears: number;
  lifetimeValue: number;
  ltvToCac: number | null;
}

/**
 * Customer lifetime value: yearly profit per customer, kept for an expected
 * 1 / churn years, optionally discounted.
 */
export function customerLifetimeValue(
  avgOrder: number,
  ordersPerYear: number,
  grossMargin: number,
  annualChurn: number,
  discountRate = 0,
  acquisitionCost?: number,
): Clv {
  positive(avgOrder, 'Average order value');
  positive(ordersPerYear, 'Orders per year');
  if (!(annualChurn > 0 && annualChurn <= 1))
    throw new RangeError('Churn must be between 0% and 100%');
  const annualProfit = avgOrder * ordersPerYear * grossMargin;
  const retention = 1 - annualChurn;
  const lifetimeValue = (annualProfit * (1 + discountRate)) / (1 + discountRate - retention);
  return {
    annualProfit,
    lifetimeYears: 1 / annualChurn,
    lifetimeValue,
    ltvToCac: acquisitionCost && acquisitionCost > 0 ? lifetimeValue / acquisitionCost : null,
  };
}

export interface RatioInputs {
  currentAssets: number;
  inventory: number;
  currentLiabilities: number;
  totalAssets: number;
  totalLiabilities: number;
  equity: number;
  revenue: number;
  grossProfit: number;
  netIncome: number;
}

export type Ratios = Record<string, number | null>;

const safe = (a: number, b: number) => (b === 0 ? null : a / b);

export function financialRatios(i: RatioInputs): Ratios {
  return {
    'Current ratio': safe(i.currentAssets, i.currentLiabilities),
    'Quick ratio': safe(i.currentAssets - i.inventory, i.currentLiabilities),
    'Debt to equity': safe(i.totalLiabilities, i.equity),
    'Debt ratio': safe(i.totalLiabilities, i.totalAssets),
    'Gross margin': safe(i.grossProfit, i.revenue),
    'Net profit margin': safe(i.netIncome, i.revenue),
    'Return on assets (ROA)': safe(i.netIncome, i.totalAssets),
    'Return on equity (ROE)': safe(i.netIncome, i.equity),
    'Asset turnover': safe(i.revenue, i.totalAssets),
  };
}

/** Simple moving average; the first `window - 1` points have no value. */
export function movingAverage(xs: readonly number[], window: number): (number | null)[] {
  if (!Number.isInteger(window) || window < 1)
    throw new RangeError('Window must be a whole number of at least 1');
  return xs.map((_, i) =>
    i + 1 < window ? null : xs.slice(i + 1 - window, i + 1).reduce((s, v) => s + v, 0) / window,
  );
}
