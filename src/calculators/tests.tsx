import { useState } from 'react';
import { oneSampleTTest, pairedTTest, twoSampleTTest, type Alternative } from '../stats/hypothesis';
import { parseNumbers, parseTable } from '../stats/parse';
import { GroupsChart } from '../ui/charts/GroupsChart';
import { TestChart } from '../ui/charts/TestChart';
import { pValueFormula, RANGE_1, RANGE_2 } from '../ui/excel';
import {
  ALTERNATIVES,
  Inputs,
  NumberField,
  Output,
  SelectField,
  TestResultView,
  TextField,
} from '../ui/fields';
import { attempt, num } from '../ui/format';

const TAILS: Record<Alternative, number> = { 'two-sided': 2, less: 1, greater: 1 };

/** Shared alternative-hypothesis and significance-level inputs. */
export function useTestOptions() {
  const [alternative, setAlternative] = useState<Alternative>('two-sided');
  const [alpha, setAlpha] = useState('0.05');
  const fields = (
    <>
      <SelectField
        label="Alternative hypothesis"
        value={alternative}
        onChange={setAlternative}
        options={ALTERNATIVES}
      />
      <NumberField label="Significance level (α)" value={alpha} onChange={setAlpha} />
    </>
  );
  return { alternative, alpha: () => num(alpha, 'the significance level'), fields };
}

export function OneSampleTTestCalculator() {
  const [data, setData] = useState('12.1, 14.3, 11.8, 15.2, 13.9, 12.7, 14.8');
  const [mu0, setMu0] = useState('12');
  const opts = useTestOptions();
  const outcome = attempt(() =>
    oneSampleTTest(
      parseNumbers(data),
      num(mu0, 'the hypothesized mean'),
      opts.alternative,
      opts.alpha(),
    ),
  );
  return (
    <>
      <Inputs>
        <TextField
          label="Sample data"
          value={data}
          onChange={setData}
          rows={3}
          importMode="column"
        />
        <NumberField label="Hypothesized mean (μ₀)" value={mu0} onChange={setMu0} />
        {opts.fields}
      </Inputs>
      <Output
        outcome={outcome}
        render={(r) => (
          <>
            <TestResultView result={r} excel={{ p: pValueFormula(r, opts.alternative) }} />
            <TestChart result={r} alternative={opts.alternative} />
          </>
        )}
      />
    </>
  );
}

export function TwoSampleTTestCalculator() {
  const [a, setA] = useState('12.1, 14.3, 11.8, 15.2, 13.9, 12.7, 14.8');
  const [b, setB] = useState('10.4, 11.9, 12.2, 10.8, 11.5, 13.1');
  const [pooled, setPooled] = useState<'welch' | 'pooled'>('welch');
  const opts = useTestOptions();
  const outcome = attempt(() => {
    const xs = parseNumbers(a);
    const ys = parseNumbers(b);
    return {
      xs,
      ys,
      r: twoSampleTTest(xs, ys, {
        equalVariances: pooled === 'pooled',
        alternative: opts.alternative,
        alpha: opts.alpha(),
      }),
    };
  });
  return (
    <>
      <Inputs>
        <TextField label="Sample 1" value={a} onChange={setA} rows={3} importMode="column" />
        <TextField label="Sample 2" value={b} onChange={setB} rows={3} importMode="column" />
        <SelectField
          label="Variances"
          value={pooled}
          onChange={setPooled}
          options={[
            { value: 'welch', label: "Unequal (Welch's test)" },
            { value: 'pooled', label: 'Equal (pooled test)' },
          ]}
        />
        {opts.fields}
      </Inputs>
      <Output
        outcome={outcome}
        render={({ xs, ys, r }) => (
          <>
            <TestResultView
              result={r}
              excel={{
                p:
                  pooled === 'pooled'
                    ? `=T.TEST(${RANGE_1}, ${RANGE_2}, ${TAILS[opts.alternative]}, 2)`
                    : undefined,
              }}
            />
            <GroupsChart
              groups={[
                { name: 'Sample 1', values: xs },
                { name: 'Sample 2', values: ys },
              ]}
            />
            <TestChart result={r} alternative={opts.alternative} />
            {pooled === 'welch' && (
              <p className="note">
                If Excel's T.TEST(…, 3) gives a slightly different p-value, the cause is how it
                handles fractional degrees of freedom. This site uses the exact Welch–Satterthwaite
                value ({r.df?.toFixed(4)}).
              </p>
            )}
          </>
        )}
      />
    </>
  );
}

export function PairedTTestCalculator() {
  const [a, setA] = useState('5.1, 4.8, 6.0, 5.5, 5.9');
  const [b, setB] = useState('4.9, 4.7, 5.2, 5.0, 5.6');
  const opts = useTestOptions();
  const outcome = attempt(() => {
    const xs = parseNumbers(a);
    const ys = parseNumbers(b);
    return { xs, ys, r: pairedTTest(xs, ys, opts.alternative, opts.alpha()) };
  });
  return (
    <>
      <Inputs>
        <TextField
          label="Before / condition 1"
          value={a}
          onChange={setA}
          rows={3}
          importMode="column"
        />
        <TextField
          label="After / condition 2"
          value={b}
          onChange={setB}
          rows={3}
          importMode="column"
        />
        {opts.fields}
      </Inputs>
      <Output
        outcome={outcome}
        render={({ xs, ys, r }) => (
          <>
            <TestResultView
              result={r}
              excel={{ p: `=T.TEST(${RANGE_1}, ${RANGE_2}, ${TAILS[opts.alternative]}, 1)` }}
            />
            <GroupsChart
              title="Differences (condition 1 − condition 2)"
              groups={[{ name: 'Differences', values: xs.map((x, i) => x - (ys[i] as number)) }]}
            />
            <TestChart result={r} alternative={opts.alternative} />
          </>
        )}
      />
    </>
  );
}

const SURVEY_EXAMPLE_1 = `Service\tStudy
10\t4
12\t3
8\t4
15\t5
11\t4`;
const SURVEY_EXAMPLE_2 = `Service\tStudy
7\t4
9\t3
6\t3
10\t4
8\t5`;

/**
 * Paste or import two tables with the same columns (e.g. two survey groups) and
 * run a Welch t-test on every column. This replaces the original desktop script.
 */
export function GroupComparisonCalculator() {
  const [g1, setG1] = useState(SURVEY_EXAMPLE_1);
  const [g2, setG2] = useState(SURVEY_EXAMPLE_2);
  const opts = useTestOptions();
  const outcome = attempt(() => {
    const t1 = parseTable(g1);
    const t2 = parseTable(g2);
    if (t1.columns.length === 0 || t2.columns.length === 0)
      throw new Error('Paste data for both groups');
    if (t1.columns.length !== t2.columns.length)
      throw new Error('Both groups need the same columns');
    return t1.headers.map((header, i) => {
      const a = t1.columns[i] as number[];
      const b = t2.columns[i] as number[];
      return {
        header,
        a,
        b,
        result: twoSampleTTest(a, b, { alternative: opts.alternative, alpha: opts.alpha() }),
      };
    });
  });
  return (
    <>
      <Inputs>
        <TextField
          label="Group 1 table"
          value={g1}
          onChange={setG1}
          rows={6}
          importMode="table"
          hint="Paste from a spreadsheet or import a file; the first row may hold column names."
        />
        <TextField label="Group 2 table" value={g2} onChange={setG2} rows={6} importMode="table" />
        {opts.fields}
      </Inputs>
      <Output
        outcome={outcome}
        render={(rows) =>
          rows.map(({ header, a, b, result }) => (
            <div key={header} className="group-result">
              <h3>{header}</h3>
              <TestResultView result={result} />
              <GroupsChart
                title={`${header}: group 1 vs group 2`}
                groups={[
                  { name: 'Group 1', values: a },
                  { name: 'Group 2', values: b },
                ]}
              />
            </div>
          ))
        }
      />
    </>
  );
}
