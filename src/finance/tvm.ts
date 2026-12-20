/**
 * Time value of money, following Excel's PV, FV, PMT, NPER, RATE, IPMT and
 * PPMT exactly, including the sign convention: money paid out is negative and
 * money received is positive. `type` is 0 for payments at the end of each
 * period and 1 for payments at the start.
 */

export type PaymentTiming = 0 | 1;

function assertTiming(type: number): void {
  if (type !== 0 && type !== 1) throw new RangeError('Payment timing must be 0 (end) or 1 (start)');
}

/** Excel FV(rate, nper, pmt, [pv], [type]). */
export function fv(
  rate: number,
  nper: number,
  pmt: number,
  pv = 0,
  type: PaymentTiming = 0,
): number {
  assertTiming(type);
  if (rate === 0) return -(pv + pmt * nper);
  const g = (1 + rate) ** nper;
  return -(pv * g + (pmt * (1 + rate * type) * (g - 1)) / rate);
}

/** Excel PV(rate, nper, pmt, [fv], [type]). */
export function pv(
  rate: number,
  nper: number,
  pmt: number,
  fvalue = 0,
  type: PaymentTiming = 0,
): number {
  assertTiming(type);
  if (rate === 0) return -(fvalue + pmt * nper);
  const g = (1 + rate) ** nper;
  return -(fvalue + (pmt * (1 + rate * type) * (g - 1)) / rate) / g;
}

/** Excel PMT(rate, nper, pv, [fv], [type]). */
export function pmt(
  rate: number,
  nper: number,
  pvalue: number,
  fvalue = 0,
  type: PaymentTiming = 0,
): number {
  assertTiming(type);
  if (!(nper > 0)) throw new RangeError('Number of periods must be greater than 0');
  if (rate === 0) return -(pvalue + fvalue) / nper;
  const g = (1 + rate) ** nper;
  return (-(fvalue + pvalue * g) * rate) / ((1 + rate * type) * (g - 1));
}

/** Excel NPER(rate, pmt, pv, [fv], [type]). */
export function nper(
  rate: number,
  payment: number,
  pvalue: number,
  fvalue = 0,
  type: PaymentTiming = 0,
): number {
  assertTiming(type);
  if (rate === 0) {
    if (payment === 0) throw new RangeError('Payment cannot be 0 when the rate is 0');
    return -(pvalue + fvalue) / payment;
  }
  const k = payment * (1 + rate * type);
  const ratio = (k - fvalue * rate) / (k + pvalue * rate);
  if (!(ratio > 0))
    throw new RangeError('No number of periods solves these values; check the signs');
  return Math.log(ratio) / Math.log(1 + rate);
}

/**
 * Excel RATE(nper, pmt, pv, [fv], [type], [guess]): solved with Newton's
 * method, falling back to bisection when Newton does not converge.
 */
export function rate(
  n: number,
  payment: number,
  pvalue: number,
  fvalue = 0,
  type: PaymentTiming = 0,
  guess = 0.1,
): number {
  assertTiming(type);
  if (!(n > 0)) throw new RangeError('Number of periods must be greater than 0');
  const f = (r: number) =>
    Math.abs(r) < 1e-12
      ? pvalue + payment * n + fvalue
      : pvalue * (1 + r) ** n + (payment * (1 + r * type) * ((1 + r) ** n - 1)) / r + fvalue;
  let r = guess;
  for (let i = 0; i < 100; i++) {
    const y = f(r);
    const h = 1e-7 * Math.max(1, Math.abs(r));
    const d = (f(r + h) - f(r - h)) / (2 * h);
    if (!Number.isFinite(d) || d === 0) break;
    const next = r - y / d;
    if (!Number.isFinite(next) || next <= -1) break;
    if (Math.abs(next - r) < 1e-12) return next;
    r = next;
  }
  return bisectRoot(f, -0.9999, 10, 'RATE');
}

/** Finds a sign change of f on [lo, hi] (scanning sub-intervals) and bisects it. */
export function bisectRoot(f: (x: number) => number, lo: number, hi: number, name: string): number {
  const steps = 2000;
  let a = lo;
  let fa = f(a);
  for (let i = 1; i <= steps; i++) {
    const b = lo + ((hi - lo) * i) / steps;
    const fb = f(b);
    if (Number.isFinite(fa) && Number.isFinite(fb) && fa * fb <= 0) {
      let x0 = a;
      let x1 = b;
      let f0 = fa;
      for (let k = 0; k < 200; k++) {
        const mid = (x0 + x1) / 2;
        const fm = f(mid);
        if (f0 * fm <= 0) x1 = mid;
        else {
          x0 = mid;
          f0 = fm;
        }
      }
      return (x0 + x1) / 2;
    }
    a = b;
    fa = fb;
  }
  throw new Error(`${name} could not find a solution; check the signs of the cash flows`);
}

/** Excel IPMT(rate, per, nper, pv, [fv], [type]): interest part of payment `per`. */
export function ipmt(
  r: number,
  per: number,
  n: number,
  pvalue: number,
  fvalue = 0,
  type: PaymentTiming = 0,
): number {
  if (!(per >= 1 && per <= n))
    throw new RangeError('Period must be between 1 and the number of periods');
  if (type === 1 && per === 1) return 0;
  const payment = pmt(r, n, pvalue, fvalue, type);
  const balance = fv(r, per - 1, payment, pvalue, type);
  const interest = balance * r;
  return type === 1 ? interest / (1 + r) : interest;
}

/** Excel PPMT(rate, per, nper, pv, [fv], [type]): principal part of payment `per`. */
export function ppmt(
  r: number,
  per: number,
  n: number,
  pvalue: number,
  fvalue = 0,
  type: PaymentTiming = 0,
): number {
  return pmt(r, n, pvalue, fvalue, type) - ipmt(r, per, n, pvalue, fvalue, type);
}

/** Excel EFFECT(nominal_rate, npery). */
export function effect(nominal: number, periodsPerYear: number): number {
  if (!(nominal > 0) || !(periodsPerYear >= 1))
    throw new RangeError('Need a positive rate and at least 1 period per year');
  const m = Math.floor(periodsPerYear);
  return (1 + nominal / m) ** m - 1;
}

/** Excel NOMINAL(effect_rate, npery). */
export function nominal(effective: number, periodsPerYear: number): number {
  if (!(effective > 0) || !(periodsPerYear >= 1))
    throw new RangeError('Need a positive rate and at least 1 period per year');
  const m = Math.floor(periodsPerYear);
  return m * ((1 + effective) ** (1 / m) - 1);
}

export interface AmortizationRow {
  period: number;
  payment: number;
  interest: number;
  principal: number;
  extra: number;
  balance: number;
}

export interface Amortization {
  payment: number;
  rows: AmortizationRow[];
  totalInterest: number;
  totalPaid: number;
}

/**
 * Loan schedule for a borrowed amount (positive), with optional extra principal
 * each period. Amounts are shown as positive money paid by the borrower.
 */
export function amortize(
  principal: number,
  periodRate: number,
  periods: number,
  extra = 0,
): Amortization {
  if (!(principal > 0)) throw new RangeError('Loan amount must be greater than 0');
  if (!(periodRate >= 0)) throw new RangeError('Interest rate cannot be negative');
  if (!Number.isInteger(periods) || periods < 1 || periods > 1200)
    throw new RangeError('Number of payments must be a whole number from 1 to 1200');
  if (!(extra >= 0)) throw new RangeError('Extra payment cannot be negative');
  const payment = -pmt(periodRate, periods, principal);
  const rows: AmortizationRow[] = [];
  let balance = principal;
  for (let period = 1; period <= periods && balance > 1e-9; period++) {
    const interest = balance * periodRate;
    let principalPart = Math.min(payment - interest, balance);
    const extraPart = Math.min(extra, balance - principalPart);
    principalPart = Math.max(0, principalPart);
    balance = Math.max(0, balance - principalPart - extraPart);
    rows.push({
      period,
      payment: interest + principalPart,
      interest,
      principal: principalPart,
      extra: extraPart,
      balance,
    });
  }
  const totalInterest = rows.reduce((s, r) => s + r.interest, 0);
  const totalPaid = rows.reduce((s, r) => s + r.payment + r.extra, 0);
  return { payment, rows, totalInterest, totalPaid };
}
