import { useState } from 'react';
import { Inputs, NumberField, Output, ResultTable, type Row } from '../ui/fields';
import { attempt, fmt, num } from '../ui/format';
import { Plot } from '../ui/Plot';
import type { DistributionConfig } from './distributionConfigs';

export function DistributionCalculator({ config }: { config: DistributionConfig }) {
  const [params, setParams] = useState<Record<string, string>>(() =>
    Object.fromEntries(config.params.map((p) => [p.key, p.initial])),
  );
  const [x, setX] = useState(config.initialX);
  const [upper, setUpper] = useState('');
  const [prob, setProb] = useState('0.95');

  const outcome = attempt(() => {
    const p = Object.fromEntries(
      config.params.map((def) => [def.key, num(params[def.key] ?? '', def.label)]),
    );
    const xv = num(x, config.discrete ? 'k' : 'x');
    // Validate parameters early so errors name the bad parameter.
    config.density(xv, p);
    const below = config.cdf(xv, p);
    const rows: Row[] = config.discrete
      ? [
          [`P(X = ${xv})`, fmt(config.density(xv, p), 6)],
          [`P(X ≤ ${xv})`, fmt(below, 6)],
          [`P(X < ${xv})`, fmt(config.cdf(xv - 1, p), 6)],
          [`P(X ≥ ${xv})`, fmt(1 - config.cdf(xv - 1, p), 6)],
          [`P(X > ${xv})`, fmt(1 - below, 6)],
        ]
      : [
          [`Density f(${xv})`, fmt(config.density(xv, p), 6)],
          [`P(X ≤ ${xv})`, fmt(below, 6)],
          [`P(X > ${xv})`, fmt(1 - below, 6)],
        ];
    if (upper.trim() !== '') {
      const b = num(upper, 'the upper bound');
      const between = config.discrete
        ? config.cdf(b, p) - config.cdf(xv - 1, p)
        : config.cdf(b, p) - below;
      rows.push([`P(${xv} ≤ X ≤ ${b})`, fmt(Math.max(0, between), 6)]);
    }
    if (config.inverse && prob.trim() !== '') {
      const q = num(prob, 'the probability');
      rows.push([`x with P(X ≤ x) = ${q}`, fmt(config.inverse(q, p), 6)]);
    }
    const m = config.moments(p);
    rows.push(
      ['Mean', fmt(m.mean)],
      ['Variance', fmt(m.variance)],
      ['Standard deviation', fmt(Math.sqrt(m.variance))],
    );
    return { rows, p, xv };
  });

  return (
    <>
      <Inputs>
        {config.params.map((def) => (
          <NumberField
            key={def.key}
            label={def.label}
            value={params[def.key] ?? ''}
            onChange={(v) => setParams((prev) => ({ ...prev, [def.key]: v }))}
          />
        ))}
        <NumberField
          label={config.discrete ? 'Number of successes / events (k)' : 'Value (x)'}
          value={x}
          onChange={setX}
        />
        <NumberField
          label="Upper bound (optional)"
          value={upper}
          onChange={setUpper}
          hint="For P(x ≤ X ≤ upper)."
        />
        {config.inverse && (
          <NumberField
            label="Cumulative probability (inverse)"
            value={prob}
            onChange={setProb}
            hint="Finds x for a percentile."
          />
        )}
      </Inputs>
      <Output
        outcome={outcome}
        render={({ rows, p, xv }) => (
          <>
            <ResultTable rows={rows} />
            <Plot
              discrete={config.discrete}
              range={config.support(p)}
              density={(v) => config.density(v, p)}
              marker={xv}
            />
          </>
        )}
      />
    </>
  );
}
