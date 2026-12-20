/**
 * Cash-flow analysis matching Excel's NPV, IRR, MIRR, XNPV and XIRR, plus
 * payback periods and the profitability index.
 */
import { bisectRoot } from './tvm';

function assertFlows(flows: readonly number[]): void {
  if (flows.length < 2) throw new Error('Enter at least two cash flows');
  if (!flows.some((c) => c < 0) || !flows.some((c) => c > 0)) {
    throw new Error(
      'Cash flows need at least one negative (money out) and one positive (money in) value',
    );
  }
}

/**
 * Excel NPV(rate, values): discounts every value, the first one by a full
 * period. For an investment made today, add it separately:
 * =NPV(rate, later flows) + initial flow. `npvToday` does that.
 */
export function npv(rate: number, values: readonly number[]): number {
  if (!(rate > -1)) throw new RangeError('Rate must be greater than -100%');
  return values.reduce((s, v, i) => s + v / (1 + rate) ** (i + 1), 0);
}

/** NPV where the first flow happens today (period 0) and is not discounted. */
export function npvToday(rate: number, flows: readonly number[]): number {
  const [first = 0, ...rest] = flows;
  return first + npv(rate, rest);
}

/** Excel IRR(values, [guess]); flows are one period apart, the first at period 0. */
export function irr(flows: readonly number[], guess = 0.1): number {
  assertFlows(flows);
  const f = (r: number) => flows.reduce((s, v, i) => s + v / (1 + r) ** i, 0);
  const df = (r: number) => flows.reduce((s, v, i) => s - (i * v) / (1 + r) ** (i + 1), 0);
  let r = guess;
  for (let i = 0; i < 100; i++) {
    const d = df(r);
    if (d === 0 || !Number.isFinite(d)) break;
    const next = r - f(r) / d;
    if (!Number.isFinite(next) || next <= -1) break;
    if (Math.abs(next - r) < 1e-12) return next;
    r = next;
  }
  return bisectRoot(f, -0.99, 10, 'IRR');
}

/** Excel MIRR(values, finance_rate, reinvest_rate). */
export function mirr(flows: readonly number[], financeRate: number, reinvestRate: number): number {
  assertFlows(flows);
  const n = flows.length - 1;
  const pvNeg = flows.reduce((s, v, i) => (v < 0 ? s + v / (1 + financeRate) ** i : s), 0);
  const fvPos = flows.reduce((s, v, i) => (v > 0 ? s + v * (1 + reinvestRate) ** (n - i) : s), 0);
  return (fvPos / -pvNeg) ** (1 / n) - 1;
}

const DAY_MS = 86400000;

/** Excel XNPV(rate, values, dates): actual days between flows over 365. */
export function xnpv(rate: number, values: readonly number[], dates: readonly Date[]): number {
  if (values.length !== dates.length) throw new Error('Enter one date for every cash flow');
  if (!(rate > -1)) throw new RangeError('Rate must be greater than -100%');
  const d0 = dates[0] as Date;
  if (dates.some((d) => d < d0)) throw new Error('No date may come before the first date');
  return values.reduce(
    (s, v, i) =>
      s + v / (1 + rate) ** (((dates[i] as Date).getTime() - d0.getTime()) / DAY_MS / 365),
    0,
  );
}

/** Excel XIRR(values, dates, [guess]). */
export function xirr(values: readonly number[], dates: readonly Date[], guess = 0.1): number {
  assertFlows(values);
  const f = (r: number) => xnpv(r, values, dates);
  let r = guess;
  for (let i = 0; i < 100; i++) {
    const h = 1e-7;
    const d = (f(r + h) - f(r - h)) / (2 * h);
    if (d === 0 || !Number.isFinite(d)) break;
    const next = r - f(r) / d;
    if (!Number.isFinite(next) || next <= -1) break;
    if (Math.abs(next - r) < 1e-12) return next;
    r = next;
  }
  return bisectRoot(f, -0.99, 10, 'XIRR');
}

/**
 * Years (periods) until cumulative cash flow turns non-negative, interpolating
 * within the period. Null when the investment never pays back.
 */
export function paybackPeriod(flows: readonly number[], discountRate = 0): number | null {
  let cumulative = 0;
  for (let i = 0; i < flows.length; i++) {
    const v = (flows[i] as number) / (1 + discountRate) ** i;
    const before = cumulative;
    cumulative += v;
    if (i > 0 && before < 0 && cumulative >= 0) return i - 1 + -before / v;
    if (i === 0 && cumulative >= 0) return 0;
  }
  return null;
}

/** Present value of future inflows divided by the initial outlay. */
export function profitabilityIndex(rate: number, flows: readonly number[]): number {
  const [first = 0, ...rest] = flows;
  if (!(first < 0))
    throw new Error('The first cash flow must be the (negative) initial investment');
  return npv(rate, rest) / -first;
}

/**
 * Parses YYYY-MM-DD or DD/MM/YYYY (also with - or . separators) as a UTC date.
 * Day-first is used because that is the common format outside the US.
 */
export function parseDate(text: string): Date {
  const t = text.trim();
  let y: number;
  let m: number;
  let d: number;
  let match = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(t);
  if (match) [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  else {
    match = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(t);
    if (!match) throw new Error(`"${text}" is not a date; use YYYY-MM-DD or DD/MM/YYYY`);
    [d, m, y] = [Number(match[1]), Number(match[2]), Number(match[3])];
  }
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d)
    throw new Error(`"${text}" is not a real date`);
  return date;
}
