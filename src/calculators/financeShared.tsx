import { fmt, fmtMoney } from '../ui/format';

export const FREQUENCIES = [
  { value: '12', label: 'Monthly' },
  { value: '4', label: 'Quarterly' },
  { value: '2', label: 'Half-yearly' },
  { value: '1', label: 'Yearly' },
  { value: '52', label: 'Weekly' },
] as const;
export type Frequency = (typeof FREQUENCIES)[number]['value'];

/** Excel's rate argument as typed, e.g. "8%/12". */
export const rateArg = (annualPct: number, perYear: number) =>
  perYear === 1 ? `${fmt(annualPct, 6)}%` : `${fmt(annualPct, 6)}%/${perYear}`;

export function cumulative(xs: readonly number[]): number[] {
  let total = 0;
  return xs.map((x) => (total += x));
}

/** Scrollable schedule; the first column is a whole number, the rest are money. */
export function ScheduleTable({
  headers,
  rows,
}: {
  headers: readonly string[];
  rows: readonly (readonly number[])[];
}) {
  return (
    <div className="table-wrap schedule">
      <table className="data-table">
        <thead>
          <tr>
            {headers.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row[0]}>
              {row.map((v, i) => (
                <td key={headers[i]}>{i === 0 ? v : fmtMoney(v)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
