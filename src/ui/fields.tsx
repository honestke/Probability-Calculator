import { useId, type ReactNode } from 'react';
import type { Alternative, TestResult } from '../stats/hypothesis';
import { fmt, fmtP, type Outcome } from './format';

interface FieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
}

export function NumberField({ label, value, onChange, hint }: FieldProps) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        inputMode="decimal"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        spellCheck={false}
      />
      {hint && <small>{hint}</small>}
    </div>
  );
}

export function TextField({
  label,
  value,
  onChange,
  hint,
  rows = 4,
}: FieldProps & { rows?: number }) {
  const id = useId();
  return (
    <div className="field field-wide">
      <label htmlFor={id}>{label}</label>
      <textarea
        id={id}
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        spellCheck={false}
      />
      {hint && <small>{hint}</small>}
    </div>
  );
}

interface SelectProps<T extends string> {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: readonly { value: T; label: string }[];
}

export function SelectField<T extends string>({ label, value, onChange, options }: SelectProps<T>) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export const ALTERNATIVES = [
  { value: 'two-sided', label: 'Two-tailed (≠)' },
  { value: 'less', label: 'Left-tailed (<)' },
  { value: 'greater', label: 'Right-tailed (>)' },
] as const satisfies readonly { value: Alternative; label: string }[];

export function Inputs({ children }: { children: ReactNode }) {
  return <div className="inputs">{children}</div>;
}

export type Row = readonly [label: string, value: ReactNode];

export function ResultTable({ rows }: { rows: readonly Row[] }) {
  return (
    <table className="results">
      <tbody>
        {rows.map(([label, value]) => (
          <tr key={label}>
            <th scope="row">{label}</th>
            <td>{value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Shows either the rendered result or the error message from a computation. */
export function Output<T>({
  outcome,
  render,
}: {
  outcome: Outcome<T>;
  render: (v: T) => ReactNode;
}) {
  return (
    <section className="output" aria-live="polite">
      {outcome.ok ? (
        render(outcome.value)
      ) : (
        <p className="error" role="alert">
          {outcome.error}
        </p>
      )}
    </section>
  );
}

export function TestResultView({ result }: { result: TestResult }) {
  const rows: Row[] = [
    ['Test', result.name],
    [`Test statistic (${result.statisticLabel})`, fmt(result.statistic)],
    ...(result.df === undefined ? [] : [['Degrees of freedom', fmt(result.df)] as const]),
    ['p-value', fmtP(result.pValue)],
    ...Object.entries(result.details).map(([k, v]) => [k, fmt(v)] as const),
  ];
  return (
    <>
      <ResultTable rows={rows} />
      <p className={result.reject ? 'verdict reject' : 'verdict keep'}>
        {result.reject
          ? `Reject the null hypothesis at α = ${result.alpha} (p < α).`
          : `Do not reject the null hypothesis at α = ${result.alpha} (p ≥ α).`}
      </p>
    </>
  );
}
