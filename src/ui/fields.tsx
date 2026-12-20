import { useId, useState, type ReactNode } from 'react';
import type { Alternative, TestResult } from '../stats/hypothesis';
import { fmt, fmtP, type Outcome } from './format';
import { ImportButton, type ImportMode } from './ImportButton';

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

interface TextFieldProps extends FieldProps {
  rows?: number;
  /** Adds an "Import Excel / CSV" button: one column, or a whole table. */
  importMode?: ImportMode;
}

export function TextField({ label, value, onChange, hint, rows = 4, importMode }: TextFieldProps) {
  const id = useId();
  return (
    <div className="field field-wide">
      <div className="field-head">
        <label htmlFor={id}>{label}</label>
        {importMode && <ImportButton mode={importMode} onImport={onChange} />}
      </div>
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
  return (
    <section className="panel inputs" aria-label="Inputs">
      {children}
    </section>
  );
}

/** A result row: label, value and, optionally, the Excel formula that reproduces it. */
export type Row = readonly [label: string, value: ReactNode, excel?: string];

function CopyFormula({ formula }: { formula: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    void navigator.clipboard?.writeText(formula).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };
  return (
    <button type="button" className="formula" onClick={copy} title="Copy formula">
      <code>{formula}</code>
      <span className="copy-hint">{copied ? 'Copied' : 'Copy'}</span>
    </button>
  );
}

export function ResultTable({ rows }: { rows: readonly Row[] }) {
  const hasExcel = rows.some((r) => r[2]);
  return (
    <div className="table-wrap">
      <table className="results">
        {hasExcel && (
          <thead>
            <tr>
              <th scope="col">Result</th>
              <th scope="col">Value</th>
              <th scope="col">Same result in Excel</th>
            </tr>
          </thead>
        )}
        <tbody>
          {rows.map(([label, value, excel]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td className="value">{value}</td>
              {hasExcel && <td>{excel ? <CopyFormula formula={excel} /> : null}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export interface Tile {
  label: string;
  value: string;
  note?: string;
}

/** The two to four headline numbers of a result, shown large. */
export function StatTiles({ tiles }: { tiles: readonly Tile[] }) {
  return (
    <div className="tiles">
      {tiles.map((t) => (
        <div key={t.label} className="tile">
          <span className="tile-label">{t.label}</span>
          <span className="tile-value">{t.value}</span>
          {t.note && <span className="tile-note">{t.note}</span>}
        </div>
      ))}
    </div>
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
    <section className="output" aria-live="polite" aria-label="Results">
      {outcome.ok ? (
        render(outcome.value)
      ) : (
        <p className="error" role="alert">
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            <circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <path
              d="M8 4.5v4.2M8 11.2v.3"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
          {outcome.error}
        </p>
      )}
    </section>
  );
}

export function Panel({ children }: { children: ReactNode }) {
  return <div className="panel">{children}</div>;
}

export function Verdict({ result }: { result: TestResult }) {
  return (
    <p className={result.reject ? 'verdict reject' : 'verdict keep'}>
      <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" strokeWidth="1.6" />
        {result.reject ? (
          <path
            d="M5.5 5.5l5 5m0-5l-5 5"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        ) : (
          <path
            d="M5 8.3l2 2 4-4.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        )}
      </svg>
      <span>
        <strong>{result.reject ? 'Significant result. ' : 'Not significant. '}</strong>
        {result.reject
          ? `Reject the null hypothesis at α = ${result.alpha} (p = ${fmtP(result.pValue)} < ${result.alpha}).`
          : `Do not reject the null hypothesis at α = ${result.alpha} (p = ${fmtP(result.pValue)} ≥ ${result.alpha}).`}
      </span>
    </p>
  );
}

/** Headline tiles, verdict and detail table for any hypothesis test. */
export function TestResultView({ result, excel }: { result: TestResult; excel?: { p?: string } }) {
  const rows: Row[] = [
    ['Test', result.name],
    [`Test statistic (${result.statisticLabel})`, fmt(result.statistic, 6)],
    ...(result.df === undefined ? [] : [['Degrees of freedom', fmt(result.df, 6)] as const]),
    ['p-value', fmtP(result.pValue), excel?.p],
    ...Object.entries(result.details).map(([k, v]) => [k, fmt(v, 6)] as const),
  ];
  return (
    <>
      <Verdict result={result} />
      <StatTiles
        tiles={[
          { label: `${result.statisticLabel} statistic`, value: fmt(result.statistic) },
          { label: 'p-value', value: fmtP(result.pValue) },
          ...(result.df === undefined
            ? []
            : [{ label: 'Degrees of freedom', value: fmt(result.df) }]),
        ]}
      />
      <ResultTable rows={rows} />
    </>
  );
}
