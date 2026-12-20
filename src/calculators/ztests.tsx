import { useState } from 'react';
import { oneProportionZTest, oneSampleZTest, twoProportionZTest } from '../stats/hypothesis';
import { BarCompareChart } from '../ui/charts/BarCompareChart';
import { TestChart } from '../ui/charts/TestChart';
import { pValueFormula } from '../ui/excel';
import { Inputs, NumberField, Output, TestResultView } from '../ui/fields';
import { attempt, num } from '../ui/format';
import { useTestOptions } from './tests';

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
      const p = num(p0, 'p₀');
      return {
        r: oneProportionZTest(s1, t1, p, opts.alternative, opts.alpha()),
        bars: [s1 / t1, p],
        labels: ['Sample', 'Hypothesized (p₀)'],
      };
    }
    const s2 = num(x2, 'successes in group 2');
    const t2 = num(n2, 'the size of group 2');
    return {
      r: twoProportionZTest(s1, t1, s2, t2, opts.alternative, opts.alpha()),
      bars: [s1 / t1, s2 / t2],
      labels: ['Group 1', 'Group 2'],
    };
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
      <Output
        outcome={outcome}
        render={({ r, bars, labels }) => (
          <>
            <TestResultView result={r} excel={{ p: pValueFormula(r, opts.alternative) }} />
            <BarCompareChart
              title="Proportions compared"
              categories={labels}
              series={[{ name: 'Proportion', values: bars }]}
            />
            <TestChart result={r} alternative={opts.alternative} />
          </>
        )}
      />
    </>
  );
}
