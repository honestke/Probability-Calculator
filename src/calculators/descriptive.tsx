import { useState } from 'react';
import { percentRankInc, percentileRank, summarize, zScore } from '../stats/descriptive';
import { normalCdf, normalPdf } from '../stats/distributions';
import { parseNumbers } from '../stats/parse';
import { CurveChart } from '../ui/charts/CurveChart';
import { HistogramChart } from '../ui/charts/HistogramChart';
import { RANGE_1, xl } from '../ui/excel';
import { Inputs, NumberField, Output, ResultTable, StatTiles, TextField } from '../ui/fields';
import { attempt, fmt, fmtPercent, num } from '../ui/format';

const A = RANGE_1;

export function DescriptiveStats() {
  const [data, setData] = useState('2, 4, 4, 4, 5, 5, 7, 9');
  const outcome = attempt(() => {
    const xs = parseNumbers(data);
    return { xs, s: summarize(xs) };
  });
  return (
    <>
      <Inputs>
        <TextField
          label="Data"
          value={data}
          onChange={setData}
          importMode="column"
          hint="Separate values with commas, spaces or new lines, paste a spreadsheet column, or import a file."
        />
      </Inputs>
      <Output
        outcome={outcome}
        render={({ xs, s }) => (
          <>
            <StatTiles
              tiles={[
                { label: 'Mean', value: fmt(s.mean) },
                { label: 'Median', value: fmt(s.median) },
                { label: 'Standard deviation', value: fmt(s.sampleSd), note: 'sample (n − 1)' },
                { label: 'Count', value: fmt(s.count) },
              ]}
            />
            <HistogramChart data={xs} />
            <ResultTable
              rows={[
                ['Count (n)', fmt(s.count), xl('COUNT', A)],
                ['Sum', fmt(s.sum), xl('SUM', A)],
                ['Mean', fmt(s.mean, 6), xl('AVERAGE', A)],
                ['Median', fmt(s.median), xl('MEDIAN', A)],
                [
                  'Mode',
                  s.modes.length ? s.modes.map((m) => fmt(m)).join(', ') : 'No mode',
                  xl('MODE.MULT', A),
                ],
                ['Minimum', fmt(s.min), xl('MIN', A)],
                ['Maximum', fmt(s.max), xl('MAX', A)],
                ['Range', fmt(s.range), `=MAX(${A})-MIN(${A})`],
                ['First quartile (Q1)', fmt(s.q1), xl('QUARTILE.INC', A, 1)],
                ['Third quartile (Q3)', fmt(s.q3), xl('QUARTILE.INC', A, 3)],
                ['Interquartile range', fmt(s.iqr), `=QUARTILE.INC(${A}, 3)-QUARTILE.INC(${A}, 1)`],
                ['Sample variance (s²)', fmt(s.sampleVariance, 6), xl('VAR.S', A)],
                ['Sample standard deviation (s)', fmt(s.sampleSd, 6), xl('STDEV.S', A)],
                ['Population variance (σ²)', fmt(s.populationVariance, 6), xl('VAR.P', A)],
                ['Population standard deviation (σ)', fmt(s.populationSd, 6), xl('STDEV.P', A)],
                [
                  'Standard error of the mean',
                  fmt(s.standardError, 6),
                  `=STDEV.S(${A})/SQRT(COUNT(${A}))`,
                ],
                [
                  'Coefficient of variation',
                  s.coefficientOfVariation === null ? '—' : fmtPercent(s.coefficientOfVariation),
                  `=STDEV.S(${A})/ABS(AVERAGE(${A}))`,
                ],
                ['Skewness', fmt(s.skewness, 6), xl('SKEW', A)],
                ['Excess kurtosis', fmt(s.kurtosis, 6), xl('KURT', A)],
              ]}
            />
          </>
        )}
      />
    </>
  );
}

export function ZScoreCalculator() {
  const [x, setX] = useState('130');
  const [mu, setMu] = useState('100');
  const [sigma, setSigma] = useState('15');
  const outcome = attempt(() => {
    const xv = num(x, 'the value');
    const m = num(mu, 'the mean');
    const s = num(sigma, 'the standard deviation');
    const z = zScore(xv, m, s);
    return { z, xv, m, s, below: normalCdf(z) };
  });
  return (
    <>
      <Inputs>
        <NumberField label="Value (x)" value={x} onChange={setX} />
        <NumberField label="Mean (μ)" value={mu} onChange={setMu} />
        <NumberField label="Standard deviation (σ)" value={sigma} onChange={setSigma} />
      </Inputs>
      <Output
        outcome={outcome}
        render={({ z, xv, m, s, below }) => (
          <>
            <StatTiles
              tiles={[
                { label: 'z-score', value: fmt(z) },
                { label: 'Percentile', value: fmtPercent(below), note: 'share of values below x' },
                { label: 'Above x', value: fmtPercent(1 - below) },
              ]}
            />
            <CurveChart
              title="Where x falls on the bell curve"
              density={(v) => normalPdf(v, m, s)}
              range={[m - 4 * s, m + 4 * s]}
              regions={[{ from: m - 4 * s, to: xv }]}
              regionLabel={`P(X ≤ ${fmt(xv)})`}
              markers={[{ x: xv, label: `x = ${fmt(xv)}` }]}
            />
            <ResultTable
              rows={[
                ['z-score', fmt(z, 6), xl('STANDARDIZE', xv, m, s)],
                [
                  'P(Z < z), percentile',
                  fmtPercent(below),
                  xl('NORM.S.DIST', Number(z.toPrecision(10)), true),
                ],
                [
                  'P(Z > z)',
                  fmtPercent(1 - below),
                  `=1-NORM.S.DIST(${Number(z.toPrecision(10))}, TRUE)`,
                ],
                ['P(−|z| < Z < |z|)', fmtPercent(1 - 2 * normalCdf(-Math.abs(z)))],
              ]}
            />
          </>
        )}
      />
    </>
  );
}

export function PercentileRankCalculator() {
  const [data, setData] = useState('55, 61, 67, 70, 72, 75, 78, 81, 85, 92');
  const [x, setX] = useState('78');
  const outcome = attempt(() => {
    const xs = parseNumbers(data);
    const v = num(x, 'the value');
    return { xs, v, inc: percentRankInc(xs, v), mid: percentileRank(xs, v) };
  });
  return (
    <>
      <Inputs>
        <TextField label="Data" value={data} onChange={setData} importMode="column" />
        <NumberField label="Value" value={x} onChange={setX} />
      </Inputs>
      <Output
        outcome={outcome}
        render={({ xs, inc, mid, v }) => (
          <>
            <StatTiles
              tiles={[
                {
                  label: 'Percent rank (Excel)',
                  value: fmtPercent(inc, 1),
                  note: 'PERCENTRANK.INC',
                },
                {
                  label: 'Percentile rank',
                  value: `${fmt(mid, 3)}th`,
                  note: 'ties counted as half',
                },
              ]}
            />
            <HistogramChart data={xs} />
            <ResultTable
              rows={[
                ['Percent rank, Excel method', fmt(inc, 6), xl('PERCENTRANK.INC', RANGE_1, v)],
                ['Percentile rank, mid-rank method', `${fmt(mid, 4)}%`],
              ]}
            />
          </>
        )}
      />
    </>
  );
}
