/** Formats a number for display: fixed decimals for ordinary values, scientific for extremes. */
export function fmt(x: number | null | undefined, digits = 4): string {
  if (x === null || x === undefined) return '—';
  if (Number.isNaN(x)) return 'NaN';
  if (!Number.isFinite(x)) return x > 0 ? '∞' : '−∞';
  if (x === 0) return '0';
  const abs = Math.abs(x);
  if (abs < 1e-4 || abs >= 1e9) return x.toExponential(digits - 1);
  if (Number.isInteger(x)) return x.toLocaleString('en-US');
  return Number(x.toFixed(digits)).toString();
}

/** Formats a p-value the way journals report it. */
export function fmtP(p: number): string {
  if (p < 0.0001) return '< 0.0001';
  return p.toFixed(4);
}

export function fmtPercent(p: number, digits = 2): string {
  return `${(p * 100).toFixed(digits)}%`;
}

/** Parses a field value, naming the field in the error message. */
export function num(value: string, label: string): number {
  if (value.trim() === '') throw new Error(`Enter ${label}`);
  const n = Number(value);
  if (!Number.isFinite(n)) throw new Error(`${label} must be a number`);
  return n;
}

export type Outcome<T> = { ok: true; value: T } | { ok: false; error: string };

/** Runs a computation and captures any thrown error as a message for the UI. */
export function attempt<T>(fn: () => T): Outcome<T> {
  try {
    return { ok: true, value: fn() };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

/** Money-style number: thousands separators and two decimals. */
export function fmtMoney(x: number): string {
  if (!Number.isFinite(x)) return fmt(x);
  const s = Math.abs(x).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return x < 0 ? `−${s}` : s;
}

/** Parses a percentage typed as e.g. "8" or "8%" into a rate (0.08). */
export function pct(value: string, label: string): number {
  return num(value.replace('%', ''), label) / 100;
}
