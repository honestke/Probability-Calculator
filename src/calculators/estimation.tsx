import { useState } from 'react';
import { parseNumbers } from '../stats/parse';
import {
  meanInterval,
  meanIntervalFromData,
  proportionInterval,
  sampleSizeForMean,
  sampleSizeForProportion,
  type Interval,
} from '../stats/intervals';
import { linearRegression, pearson, spearman } from '../stats/regression';
import { Inputs, NumberField, Output, ResultTable, SelectField, TextField } from '../ui/fields';
import { attempt, fmt, fmtP, num } from '../ui/format';

function IntervalView({ ci }: { ci: Interval }) {
  return (
    <ResultTable
      rows={[
        ['Estimate', fmt(ci.estimate)],
        [`${ci.level * 100}% confidence interval`, `${fmt(ci.lower)} to ${fmt(ci.upper)}`],
        ['Margin of error', fmt(ci.marginOfError)],
      ]}
    />
  );
}

export function MeanIntervalCalculator() {
  const [mode, setMode] = useState<'data' | 'summary'>('data');
  const [data, setData] = useState('12.1, 14.3, 11.8, 15.2, 13.9, 12.7, 14.8');
  const [mean, setMean] = useState('50');
  const [sd, setSd] = useState('10');
  const [n, setN] = useState('25');
  const [known, setKnown] = useState<'no' | 'yes'>('no');
  const [level, setLevel] = useState('0.95');
  const outcome = attempt(() => {
    const lv = num(level, 'the confidence level');
    return mode === 'data'
      ? meanIntervalFromData(parseNumbers(data), lv)
      : meanInterval(
          num(mean, 'the mean'),
          num(sd, 'the standard deviation'),
          num(n, 'n'),
          lv,
          known === 'yes',
        );
  });
  return (
    <>
      <Inputs>
        <SelectField
          label="Input"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'data', label: 'Raw data' },
            { value: 'summary', label: 'Summary statistics' },
          ]}
        />
        {mode === 'data' ? (
          <TextField label="Data" value={data} onChange={setData} rows={3} />
        ) : (
          <>
            <NumberField label="Sample mean" value={mean} onChange={setMean} />
            <NumberField label="Standard deviation" value={sd} onChange={setSd} />
            <NumberField label="Sample size (n)" value={n} onChange={setN} />
            <SelectField
              label="Population σ known?"
              value={known}
              onChange={setKnown}
              options={[
                { value: 'no', label: 'No (t interval)' },
                { value: 'yes', label: 'Yes (z interval)' },
              ]}
            />
          </>
        )}
        <NumberField
          label="Confidence level"
          value={level}
          onChange={setLevel}
          hint="e.g. 0.90, 0.95, 0.99"
        />
      </Inputs>
      <Output outcome={outcome} render={(ci) => <IntervalView ci={ci} />} />
    </>
  );
}

export function ProportionIntervalCalculator() {
  const [x, setX] = useState('40');
  const [n, setN] = useState('100');
  const [level, setLevel] = useState('0.95');
  const outcome = attempt(() =>
    proportionInterval(num(x, 'successes'), num(n, 'n'), num(level, 'the confidence level')),
  );
  return (
    <>
      <Inputs>
        <NumberField label="Successes" value={x} onChange={setX} />
        <NumberField label="Sample size (n)" value={n} onChange={setN} />
        <NumberField label="Confidence level" value={level} onChange={setLevel} />
      </Inputs>
      <Output outcome={outcome} render={(ci) => <IntervalView ci={ci} />} />
    </>
  );
}

export function SampleSizeCalculator() {
  const [margin, setMargin] = useState('0.03');
  const [level, setLevel] = useState('0.95');
  const [p, setP] = useState('0.5');
  const [sigma, setSigma] = useState('15');
  const [meanMargin, setMeanMargin] = useState('3');
  const outcome = attempt(() => {
    const lv = num(level, 'the confidence level');
    return {
      proportion: sampleSizeForProportion(
        num(margin, 'the margin'),
        lv,
        num(p, 'the expected proportion'),
      ),
      mean: sampleSizeForMean(num(sigma, 'σ'), num(meanMargin, 'the margin for the mean'), lv),
    };
  });
  return (
    <>
      <Inputs>
        <NumberField label="Confidence level" value={level} onChange={setLevel} />
        <NumberField
          label="Margin of error, proportion"
          value={margin}
          onChange={setMargin}
          hint="0.03 = ±3 points"
        />
        <NumberField
          label="Expected proportion"
          value={p}
          onChange={setP}
          hint="0.5 is the safest choice"
        />
        <NumberField label="Standard deviation (σ), mean" value={sigma} onChange={setSigma} />
        <NumberField label="Margin of error, mean" value={meanMargin} onChange={setMeanMargin} />
      </Inputs>
      <Output
        outcome={outcome}
        render={(v) => (
          <ResultTable
            rows={[
              ['Sample size to estimate a proportion', fmt(v.proportion)],
              ['Sample size to estimate a mean', fmt(v.mean)],
            ]}
          />
        )}
      />
    </>
  );
}

export function RegressionCalculator() {
  const [x, setX] = useState('1, 2, 3, 4, 5');
  const [y, setY] = useState('2, 4, 5, 4, 5');
  const [predictAt, setPredictAt] = useState('6');
  const outcome = attempt(() => {
    const xs = parseNumbers(x);
    const ys = parseNumbers(y);
    return { fit: linearRegression(xs, ys), r: pearson(xs, ys), rho: spearman(xs, ys) };
  });
  return (
    <>
      <Inputs>
        <TextField label="X values" value={x} onChange={setX} rows={2} />
        <TextField label="Y values" value={y} onChange={setY} rows={2} />
        <NumberField label="Predict Y at X =" value={predictAt} onChange={setPredictAt} />
      </Inputs>
      <Output
        outcome={outcome}
        render={({ fit, r, rho }) => (
          <ResultTable
            rows={[
              ['Regression line', `ŷ = ${fmt(fit.intercept)} + ${fmt(fit.slope)}x`],
              ['Slope (standard error)', `${fmt(fit.slope)} (${fmt(fit.slopeStdErr)})`],
              ['Intercept (standard error)', `${fmt(fit.intercept)} (${fmt(fit.interceptStdErr)})`],
              ['R²', fmt(fit.rSquared)],
              ['Pearson r (p-value)', `${fmt(r.r)} (p = ${fmtP(r.pValue)})`],
              ['Spearman ρ (p-value)', `${fmt(rho.r)} (p = ${fmtP(rho.pValue)})`],
              [
                `Predicted Y at X = ${predictAt}`,
                predictAt.trim() === '' || !Number.isFinite(Number(predictAt))
                  ? '—'
                  : fmt(fit.predict(Number(predictAt))),
              ],
            ]}
          />
        )}
      />
    </>
  );
}
