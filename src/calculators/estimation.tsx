import { useState } from 'react';
import { normalPdf, tPdf } from '../stats/distributions';
import { parseNumbers } from '../stats/parse';
import {
  meanInterval,
  meanIntervalFromData,
  proportionInterval,
  sampleSizeForMean,
  sampleSizeForProportion,
  type Interval,
} from '../stats/intervals';
import { mean, standardDeviation } from '../stats/descriptive';
import { linearRegression, pearson, spearman } from '../stats/regression';
import { CurveChart } from '../ui/charts/CurveChart';
import { ScatterChart } from '../ui/charts/ScatterChart';
import { RANGE_1, RANGE_2, xl } from '../ui/excel';
import {
  Inputs,
  NumberField,
  Output,
  ResultTable,
  SelectField,
  StatTiles,
  TextField,
} from '../ui/fields';
import { attempt, fmt, fmtP, num } from '../ui/format';

function IntervalView({
  ci,
  density,
  spread,
  excel,
}: {
  ci: Interval;
  density: (x: number) => number;
  spread: number;
  excel?: string;
}) {
  const lo = ci.estimate - spread;
  const hi = ci.estimate + spread;
  const pct = `${Number((ci.level * 100).toFixed(2))}%`;
  return (
    <>
      <StatTiles
        tiles={[
          { label: 'Estimate', value: fmt(ci.estimate) },
          { label: `${pct} confidence interval`, value: `${fmt(ci.lower)} – ${fmt(ci.upper)}` },
          { label: 'Margin of error', value: `± ${fmt(ci.marginOfError)}` },
        ]}
      />
      <CurveChart
        title="Sampling distribution of the estimate"
        density={density}
        range={[lo, hi]}
        regions={[{ from: ci.lower, to: ci.upper }]}
        regionLabel={`${pct} confidence interval`}
        markers={[
          { x: ci.lower, label: fmt(ci.lower, 3) },
          { x: ci.upper, label: fmt(ci.upper, 3) },
        ]}
      />
      <ResultTable
        rows={[
          ['Estimate', fmt(ci.estimate, 6)],
          ['Lower bound', fmt(ci.lower, 6)],
          ['Upper bound', fmt(ci.upper, 6)],
          ['Margin of error', fmt(ci.marginOfError, 6), excel],
        ]}
      />
    </>
  );
}

export function MeanIntervalCalculator() {
  const [mode, setMode] = useState<'data' | 'summary'>('data');
  const [data, setData] = useState('12.1, 14.3, 11.8, 15.2, 13.9, 12.7, 14.8');
  const [meanText, setMean] = useState('50');
  const [sd, setSd] = useState('10');
  const [n, setN] = useState('25');
  const [known, setKnown] = useState<'no' | 'yes'>('no');
  const [level, setLevel] = useState('0.95');
  const outcome = attempt(() => {
    const lv = num(level, 'the confidence level');
    const alpha = Number((1 - lv).toPrecision(10));
    if (mode === 'data') {
      const xs = parseNumbers(data);
      const ci = meanIntervalFromData(xs, lv);
      const se = standardDeviation(xs) / Math.sqrt(xs.length);
      return {
        ci,
        se,
        density: (x: number) => tPdf((x - mean(xs)) / se, xs.length - 1) / se,
        excel: `=CONFIDENCE.T(${alpha}, STDEV.S(${RANGE_1}), COUNT(${RANGE_1}))`,
      };
    }
    const m = num(meanText, 'the mean');
    const s = num(sd, 'the standard deviation');
    const nn = num(n, 'n');
    const sigmaKnown = known === 'yes';
    const ci = meanInterval(m, s, nn, lv, sigmaKnown);
    const se = s / Math.sqrt(nn);
    return {
      ci,
      se,
      density: (x: number) => (sigmaKnown ? normalPdf(x, m, se) : tPdf((x - m) / se, nn - 1) / se),
      excel: xl(sigmaKnown ? 'CONFIDENCE.NORM' : 'CONFIDENCE.T', alpha, s, nn),
    };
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
          <TextField label="Data" value={data} onChange={setData} rows={3} importMode="column" />
        ) : (
          <>
            <NumberField label="Sample mean" value={meanText} onChange={setMean} />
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
      <Output
        outcome={outcome}
        render={({ ci, se, density, excel }) => (
          <IntervalView
            ci={ci}
            density={density}
            spread={Math.max(4.5 * se, ci.marginOfError * 1.6)}
            excel={excel}
          />
        )}
      />
    </>
  );
}

export function ProportionIntervalCalculator() {
  const [x, setX] = useState('40');
  const [n, setN] = useState('100');
  const [level, setLevel] = useState('0.95');
  const outcome = attempt(() => {
    const nn = num(n, 'n');
    const ci = proportionInterval(num(x, 'successes'), nn, num(level, 'the confidence level'));
    const se = Math.sqrt(Math.max(ci.estimate * (1 - ci.estimate), 0.25 / nn) / nn);
    return { ci, se };
  });
  return (
    <>
      <Inputs>
        <NumberField label="Successes" value={x} onChange={setX} />
        <NumberField label="Sample size (n)" value={n} onChange={setN} />
        <NumberField label="Confidence level" value={level} onChange={setLevel} />
      </Inputs>
      <Output
        outcome={outcome}
        render={({ ci, se }) => (
          <>
            <IntervalView
              ci={ci}
              density={(v) => normalPdf(v, ci.estimate, se)}
              spread={Math.max(4.5 * se, ci.marginOfError * 1.6)}
            />
            <p className="note">
              Uses the Wilson score interval, which Excel has no single function for. The curve is
              the normal approximation.
            </p>
          </>
        )}
      />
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
    const e = num(margin, 'the margin');
    const pp = num(p, 'the expected proportion');
    const s = num(sigma, 'σ');
    const em = num(meanMargin, 'the margin for the mean');
    const z = `NORM.S.INV(1-(1-${lv})/2)`;
    return {
      proportion: sampleSizeForProportion(e, lv, pp),
      mean: sampleSizeForMean(s, em, lv),
      excelP: `=ROUNDUP(${z}^2*${pp}*(1-${pp})/${e}^2, 0)`,
      excelM: `=ROUNDUP((${z}*${s}/${em})^2, 0)`,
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
          <>
            <StatTiles
              tiles={[
                {
                  label: 'To estimate a proportion',
                  value: fmt(v.proportion),
                  note: 'people / observations',
                },
                { label: 'To estimate a mean', value: fmt(v.mean), note: 'people / observations' },
              ]}
            />
            <ResultTable
              rows={[
                ['Sample size to estimate a proportion', fmt(v.proportion), v.excelP],
                ['Sample size to estimate a mean', fmt(v.mean), v.excelM],
              ]}
            />
          </>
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
    return { xs, ys, fit: linearRegression(xs, ys), r: pearson(xs, ys), rho: spearman(xs, ys) };
  });
  const predictable = predictAt.trim() !== '' && Number.isFinite(Number(predictAt));
  return (
    <>
      <Inputs>
        <TextField label="X values" value={x} onChange={setX} rows={2} importMode="column" />
        <TextField label="Y values" value={y} onChange={setY} rows={2} importMode="column" />
        <NumberField label="Predict Y at X =" value={predictAt} onChange={setPredictAt} />
      </Inputs>
      <Output
        outcome={outcome}
        render={({ xs, ys, fit, r, rho }) => (
          <>
            <StatTiles
              tiles={[
                { label: 'Line', value: `ŷ = ${fmt(fit.intercept)} + ${fmt(fit.slope)}x` },
                { label: 'Pearson r', value: fmt(r.r), note: `p = ${fmtP(r.pValue)}` },
                { label: 'R²', value: fmt(fit.rSquared) },
              ]}
            />
            <ScatterChart x={xs} y={ys} slope={fit.slope} intercept={fit.intercept} />
            <ResultTable
              rows={[
                ['Slope', fmt(fit.slope, 6), xl('SLOPE', RANGE_2, RANGE_1)],
                ['Intercept', fmt(fit.intercept, 6), xl('INTERCEPT', RANGE_2, RANGE_1)],
                ['Slope standard error', fmt(fit.slopeStdErr, 6)],
                ['Intercept standard error', fmt(fit.interceptStdErr, 6)],
                ['R²', fmt(fit.rSquared, 6), xl('RSQ', RANGE_2, RANGE_1)],
                ['Pearson r', fmt(r.r, 6), xl('CORREL', RANGE_1, RANGE_2)],
                ['Pearson p-value', fmtP(r.pValue)],
                ['Spearman ρ (p-value)', `${fmt(rho.r)} (p = ${fmtP(rho.pValue)})`],
                [
                  `Predicted Y at X = ${predictable ? predictAt : ''}`.trim(),
                  predictable ? fmt(fit.predict(Number(predictAt))) : '—',
                  predictable
                    ? xl('FORECAST.LINEAR', Number(predictAt), RANGE_2, RANGE_1)
                    : undefined,
                ],
              ]}
            />
          </>
        )}
      />
    </>
  );
}
