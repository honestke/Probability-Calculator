import { useState } from 'react';
import {
  oneProportionZTest,
  oneSampleTTest,
  oneSampleZTest,
  pairedTTest,
  twoProportionZTest,
  twoSampleTTest,
  type Alternative,
} from '../stats/hypothesis';
import { parseNumbers, parseTable } from '../stats/parse';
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

/** Shared alternative-hypothesis and significance-level inputs. */
function useTestOptions() {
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
        <TextField label="Sample data" value={data} onChange={setData} rows={3} />
        <NumberField label="Hypothesized mean (μ₀)" value={mu0} onChange={setMu0} />
        {opts.fields}
      </Inputs>
      <Output outcome={outcome} render={(r) => <TestResultView result={r} />} />
    </>
  );
}

export function TwoSampleTTestCalculator() {
  const [a, setA] = useState('12.1, 14.3, 11.8, 15.2, 13.9, 12.7, 14.8');
  const [b, setB] = useState('10.4, 11.9, 12.2, 10.8, 11.5, 13.1');
  const [pooled, setPooled] = useState<'welch' | 'pooled'>('welch');
  const opts = useTestOptions();
  const outcome = attempt(() =>
    twoSampleTTest(parseNumbers(a), parseNumbers(b), {
      equalVariances: pooled === 'pooled',
      alternative: opts.alternative,
      alpha: opts.alpha(),
    }),
  );
  return (
    <>
      <Inputs>
        <TextField label="Sample 1" value={a} onChange={setA} rows={3} />
        <TextField label="Sample 2" value={b} onChange={setB} rows={3} />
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
      <Output outcome={outcome} render={(r) => <TestResultView result={r} />} />
    </>
  );
}

export function PairedTTestCalculator() {
  const [a, setA] = useState('5.1, 4.8, 6.0, 5.5, 5.9');
  const [b, setB] = useState('4.9, 4.7, 5.2, 5.0, 5.6');
  const opts = useTestOptions();
  const outcome = attempt(() =>
    pairedTTest(parseNumbers(a), parseNumbers(b), opts.alternative, opts.alpha()),
  );
  return (
    <>
      <Inputs>
        <TextField label="Before / condition 1" value={a} onChange={setA} rows={3} />
        <TextField label="After / condition 2" value={b} onChange={setB} rows={3} />
        {opts.fields}
      </Inputs>
      <Output outcome={outcome} render={(r) => <TestResultView result={r} />} />
    </>
  );
}

export function ZTestCalculator() {
  const [mean, setMean] = useState('52');
  const [sigma, setSigma] = useState('8');
  const [n, setN] = useState('36');
  const [mu0, setMu0] = useState('50');
  const opts = useTestOptions();
  const outcome = attempt(() =>
    oneSampleZTest(
      num(mean, 'the sample mean'),
      num(sigma, 'σ'),
      num(n, 'the sample size'),
      num(mu0, 'μ₀'),
      opts.alternative,
      opts.alpha(),
    ),
  );
  return (
    <>
      <Inputs>
        <NumberField label="Sample mean (x̄)" value={mean} onChange={setMean} />
        <NumberField label="Population standard deviation (σ)" value={sigma} onChange={setSigma} />
        <NumberField label="Sample size (n)" value={n} onChange={setN} />
        <NumberField label="Hypothesized mean (μ₀)" value={mu0} onChange={setMu0} />
        {opts.fields}
      </Inputs>
      <Output outcome={outcome} render={(r) => <TestResultView result={r} />} />
    </>
  );
}

export function ProportionTestCalculator() {
  const [x1, setX1] = useState('45');
  const [n1, setN1] = useState('100');
  const [x2, setX2] = useState('30');
  const [n2, setN2] = useState('90');
  const [p0, setP0] = useState('0.5');
  const opts = useTestOptions();
  const outcome = attempt(() => {
    const s1 = num(x1, 'successes in group 1');
    const t1 = num(n1, 'the size of group 1');
    if (x2.trim() === '' && n2.trim() === '') {
      return oneProportionZTest(s1, t1, num(p0, 'p₀'), opts.alternative, opts.alpha());
    }
    return twoProportionZTest(
      s1,
      t1,
      num(x2, 'successes in group 2'),
      num(n2, 'the size of group 2'),
      opts.alternative,
      opts.alpha(),
    );
  });
  return (
    <>
      <Inputs>
        <NumberField label="Successes, group 1" value={x1} onChange={setX1} />
        <NumberField label="Total, group 1" value={n1} onChange={setN1} />
        <NumberField
          label="Successes, group 2"
          value={x2}
          onChange={setX2}
          hint="Leave both group 2 fields blank for a one-proportion test."
        />
        <NumberField label="Total, group 2" value={n2} onChange={setN2} />
        <NumberField
          label="Hypothesized proportion (p₀), one-proportion only"
          value={p0}
          onChange={setP0}
        />
        {opts.fields}
      </Inputs>
      <Output outcome={outcome} render={(r) => <TestResultView result={r} />} />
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
 * Paste two tables with the same columns (e.g. two survey groups) and run a
 * Welch t-test on every column. This replaces the original desktop script.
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
    return t1.headers.map((header, i) => ({
      header,
      result: twoSampleTTest(t1.columns[i] as number[], t2.columns[i] as number[], {
        alternative: opts.alternative,
        alpha: opts.alpha(),
      }),
    }));
  });
  return (
    <>
      <Inputs>
        <TextField
          label="Group 1 table"
          value={g1}
          onChange={setG1}
          rows={6}
          hint="Paste from a spreadsheet; the first row may hold column names."
        />
        <TextField label="Group 2 table" value={g2} onChange={setG2} rows={6} />
        {opts.fields}
      </Inputs>
      <Output
        outcome={outcome}
        render={(rows) =>
          rows.map(({ header, result }) => (
            <div key={header} className="group-result">
              <h3>{header}</h3>
              <TestResultView result={result} />
            </div>
          ))
        }
      />
    </>
  );
}
