/**
 * Pure helpers for charts: linear scales, "nice" axis ticks and histogram bins.
 */

export type Scale = (value: number) => number;

/** Maps [d0, d1] onto [r0, r1]. A zero-width domain maps to the middle of the range. */
export function linearScale(
  domain: readonly [number, number],
  range: readonly [number, number],
): Scale {
  const [d0, d1] = domain;
  const [r0, r1] = range;
  const span = d1 - d0;
  if (span === 0) return () => (r0 + r1) / 2;
  return (v) => r0 + ((v - d0) / span) * (r1 - r0);
}

/** Step of 1, 2 or 5 × 10ⁿ that gives about `count` ticks across the span. */
export function niceStep(span: number, count = 5): number {
  if (!(span > 0)) return 1;
  const raw = span / count;
  const power = 10 ** Math.floor(Math.log10(raw));
  const fraction = raw / power;
  const nice = fraction < 1.5 ? 1 : fraction < 3 ? 2 : fraction < 7 ? 5 : 10;
  return nice * power;
}

/** Round-number ticks inside [lo, hi]. */
export function niceTicks(lo: number, hi: number, count = 5): number[] {
  if (!Number.isFinite(lo) || !Number.isFinite(hi) || hi <= lo) return [lo];
  const step = niceStep(hi - lo, count);
  const start = Math.ceil(lo / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= hi + step * 1e-9; v += step) {
    // Clean floating-point noise such as 0.30000000000000004.
    ticks.push(Number((Math.round(v / step) * step).toPrecision(12)));
  }
  return ticks;
}

/** Short tick label: integers plain, others to a few significant digits. */
export function tickLabel(v: number): string {
  if (v === 0) return '0';
  const abs = Math.abs(v);
  if (abs >= 1e5 || abs < 1e-3) return v.toExponential(1);
  return String(Number(v.toPrecision(4)));
}

export interface Bin {
  from: number;
  to: number;
  count: number;
}

/**
 * Histogram bins of equal width. The bin count follows Sturges' rule
 * (ceil(log2 n) + 1), capped at 30, and edges fall on nice numbers.
 */
export function histogramBins(xs: readonly number[], binCount?: number): Bin[] {
  if (xs.length === 0) return [];
  const min = Math.min(...xs);
  const max = Math.max(...xs);
  if (min === max) return [{ from: min - 0.5, to: max + 0.5, count: xs.length }];
  const target = binCount ?? Math.min(30, Math.ceil(Math.log2(xs.length)) + 1);
  const width = niceStep(max - min, target);
  const start = Math.floor(min / width) * width;
  const n = Math.max(1, Math.ceil((max - start) / width + 1e-9));
  const bins: Bin[] = Array.from({ length: n }, (_, i) => ({
    from: start + i * width,
    to: start + (i + 1) * width,
    count: 0,
  }));
  for (const x of xs) {
    // Values on an upper edge go to the next bin; the maximum goes in the last bin.
    const i = Math.min(n - 1, Math.floor((x - start) / width + 1e-9));
    (bins[i] as Bin).count++;
  }
  return bins;
}

/** Compact money-style tick label: 950, 12.5k, 1.2M, 3B. */
export function compactLabel(v: number): string {
  const abs = Math.abs(v);
  const units: readonly [number, string][] = [
    [1e9, 'B'],
    [1e6, 'M'],
    [1e3, 'k'],
  ];
  for (const [size, suffix] of units) {
    if (abs >= size) return `${Number((v / size).toPrecision(3))}${suffix}`;
  }
  return String(Number(v.toPrecision(4)));
}
