/**
 * Builds Excel formulas that reproduce a result, so users can check any number
 * in their own spreadsheet. Data ranges use placeholders such as A:A.
 */

/** Formats a number argument without thousands separators or exponent noise. */
function arg(v: number | string): string {
  if (typeof v === 'string') return v;
  if (Number.isInteger(v)) return String(v);
  return String(Number(v.toPrecision(10)));
}

export function xl(name: string, ...args: (number | string | boolean)[]): string {
  return `=${name}(${args.map((a) => (typeof a === 'boolean' ? (a ? 'TRUE' : 'FALSE') : arg(a))).join(', ')})`;
}

/** Placeholder ranges for data typed into the first and second data boxes. */
export const RANGE_1 = 'A:A';
export const RANGE_2 = 'B:B';

interface PInput {
  statisticLabel: 't' | 'z' | 'χ²' | 'F';
  statistic: number;
  df?: number;
  details: Record<string, number>;
}

/**
 * Excel formula for a test's p-value. Returns undefined for fractional degrees
 * of freedom: Excel's T.DIST functions truncate df, so they would not match.
 */
export function pValueFormula(
  r: PInput,
  alternative: 'two-sided' | 'less' | 'greater',
): string | undefined {
  const s = r.statistic;
  if (r.statisticLabel === 'z') {
    if (alternative === 'less') return xl('NORM.S.DIST', s, true);
    if (alternative === 'greater') return `=1-NORM.S.DIST(${arg(s)}, TRUE)`;
    return `=2*(1-NORM.S.DIST(ABS(${arg(s)}), TRUE))`;
  }
  const df = r.df as number;
  if (r.statisticLabel === 'χ²') return xl('CHISQ.DIST.RT', s, df);
  if (r.statisticLabel === 'F')
    return xl('F.DIST.RT', s, df, r.details['Within-groups df'] as number);
  if (!Number.isInteger(df)) return undefined;
  if (alternative === 'less') return xl('T.DIST', s, df, true);
  if (alternative === 'greater') return xl('T.DIST.RT', s, df);
  return `=T.DIST.2T(ABS(${arg(s)}), ${df})`;
}
