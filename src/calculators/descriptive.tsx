import { useState } from 'react';
import { percentileRank, summarize, zScore } from '../stats/descriptive';
import { normalCdf } from '../stats/distributions';
import { parseNumbers } from '../stats/parse';
import { Inputs, NumberField, Output, ResultTable, TextField } from '../ui/fields';
import { attempt, fmt, fmtPercent, num } from '../ui/format';

export function DescriptiveStats() {
  const [data, setData] = useState('2, 4, 4, 4, 5, 5, 7, 9');
  const outcome = attempt(() => summarize(parseNumbers(data)));
  return (
    <>
      <Inputs>
        <TextField
          label="Data"
          value={data}
          onChange={setData}
          hint="Separate values with commas, spaces or new lines, or paste a spreadsheet column."
        />
      </Inputs>
      <Output
        outcome={outcome}
        render={(s) => (
          <ResultTable
            rows={[
              ['Count (n)', fmt(s.count)],
              ['Sum', fmt(s.sum)],
              ['Mean', fmt(s.mean)],
              ['Median', fmt(s.median)],
              ['Mode', s.modes.length ? s.modes.map((m) => fmt(m)).join(', ') : 'No mode'],
              ['Minimum', fmt(s.min)],
              ['Maximum', fmt(s.max)],
              ['Range', fmt(s.range)],
              ['First quartile (Q1)', fmt(s.q1)],
              ['Third quartile (Q3)', fmt(s.q3)],
              ['Interquartile range', fmt(s.iqr)],
              ['Sample variance (s²)', fmt(s.sampleVariance)],
              ['Sample standard deviation (s)', fmt(s.sampleSd)],
              ['Population variance (σ²)', fmt(s.populationVariance)],
              ['Population standard deviation (σ)', fmt(s.populationSd)],
              ['Standard error of the mean', fmt(s.standardError)],
              [
                'Coefficient of variation',
                s.coefficientOfVariation === null ? '—' : fmtPercent(s.coefficientOfVariation),
              ],
              ['Skewness', fmt(s.skewness)],
              ['Excess kurtosis', fmt(s.kurtosis)],
            ]}
          />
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
    const z = zScore(
      num(x, 'the value'),
      num(mu, 'the mean'),
      num(sigma, 'the standard deviation'),
    );
    return { z, below: normalCdf(z) };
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
        render={({ z, below }) => (
          <ResultTable
            rows={[
              ['z-score', fmt(z)],
              ['P(Z < z), percentile', fmtPercent(below)],
              ['P(Z > z)', fmtPercent(1 - below)],
              ['P(−|z| < Z < |z|)', fmtPercent(1 - 2 * normalCdf(-Math.abs(z)))],
            ]}
          />
        )}
      />
    </>
  );
}

export function PercentileRankCalculator() {
  const [data, setData] = useState('55, 61, 67, 70, 72, 75, 78, 81, 85, 92');
  const [x, setX] = useState('78');
  const outcome = attempt(() => percentileRank(parseNumbers(data), num(x, 'the value')));
  return (
    <>
      <Inputs>
        <TextField label="Data" value={data} onChange={setData} />
        <NumberField label="Value" value={x} onChange={setX} />
      </Inputs>
      <Output
        outcome={outcome}
        render={(rank) => <ResultTable rows={[['Percentile rank', `${fmt(rank, 3)}th`]]} />}
      />
    </>
  );
}
