import { useState } from 'react';
import { CurveChart, type Marker } from '../ui/charts/CurveChart';
import { Inputs, NumberField, Output, ResultTable, StatTiles, type Row } from '../ui/fields';
import { attempt, fmt, fmtPercent, num } from '../ui/format';
import type { DistributionConfig } from './distributionConfigs';
import { EXCEL_FORMULAS } from './distributionExcel';

type Params = Record<string, number>;

function compute(
  config: DistributionConfig,
  params: Record<string, string>,
  x: string,
  upper: string,
  prob: string,
) {
  const p: Params = Object.fromEntries(
    config.params.map((def) => [def.key, num(params[def.key] ?? '', def.label)]),
  );
  const xv = num(x, config.discrete ? 'k' : 'x');
  const ex = EXCEL_FORMULAS[config.id];
  const density = config.density(xv, p); // validates the parameters
  const below = config.cdf(xv, p);
  const rows: Row[] = config.discrete
    ? [
        [`P(X = ${xv})`, fmt(density, 6), ex?.density(xv, p)],
        [`P(X ≤ ${xv})`, fmt(below, 6), ex?.cdf(xv, p)],
        [`P(X < ${xv})`, fmt(config.cdf(xv - 1, p), 6), ex?.cdf(xv - 1, p)],
        [
          `P(X ≥ ${xv})`,
          fmt(1 - config.cdf(xv - 1, p), 6),
          ex ? `=1-${ex.cdf(xv - 1, p).slice(1)}` : undefined,
        ],
        [`P(X > ${xv})`, fmt(1 - below, 6), ex ? `=1-${ex.cdf(xv, p).slice(1)}` : undefined],
      ]
    : [
        [`Density f(${xv})`, fmt(density, 6), ex?.density(xv, p)],
        [`P(X ≤ ${xv})`, fmt(below, 6), ex?.cdf(xv, p)],
        [`P(X > ${xv})`, fmt(1 - below, 6), ex ? `=1-${ex.cdf(xv, p).slice(1)}` : undefined],
      ];
  let between: { b: number; value: number } | null = null;
  if (upper.trim() !== '') {
    const b = num(upper, 'the upper bound');
    const value = Math.max(
      0,
      config.discrete ? config.cdf(b, p) - config.cdf(xv - 1, p) : config.cdf(b, p) - below,
    );
    between = { b, value };
    rows.push([`P(${xv} ≤ X ≤ ${b})`, fmt(value, 6)]);
  }
  let inverse: { q: number; value: number } | null = null;
  if (config.inverse && prob.trim() !== '') {
    const q = num(prob, 'the probability');
    inverse = { q, value: config.inverse(q, p) };
    rows.push([`x with P(X ≤ x) = ${q}`, fmt(inverse.value, 6), ex?.inverse?.(q, p)]);
  }
  const m = config.moments(p);
  rows.push(
    ['Mean', fmt(m.mean)],
    ['Variance', fmt(m.variance)],
    ['Standard deviation', fmt(Math.sqrt(m.variance))],
  );
  return { rows, p, xv, density, below, between, inverse };
}

export function DistributionCalculator({ config }: { config: DistributionConfig }) {
  const [params, setParams] = useState<Record<string, string>>(() =>
    Object.fromEntries(config.params.map((p) => [p.key, p.initial])),
  );
  const [x, setX] = useState(config.initialX);
  const [upper, setUpper] = useState('');
  const [prob, setProb] = useState('0.95');
  const outcome = attempt(() => compute(config, params, x, upper, prob));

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
        render={({ rows, p, xv, density, below, between, inverse }) => {
          const [lo, hi] = config.support(p);
          const markers: Marker[] = [
            { x: xv, label: `${config.discrete ? 'k' : 'x'} = ${fmt(xv)}` },
          ];
          if (between) markers.push({ x: between.b, label: `upper = ${fmt(between.b)}` });
          return (
            <>
              <StatTiles
                tiles={[
                  between
                    ? {
                        label: `P(${fmt(xv)} ≤ X ≤ ${fmt(between.b)})`,
                        value: fmt(between.value, 5),
                        note: fmtPercent(between.value),
                      }
                    : { label: `P(X ≤ ${fmt(xv)})`, value: fmt(below, 5), note: fmtPercent(below) },
                  config.discrete
                    ? { label: `P(X = ${fmt(xv)})`, value: fmt(density, 5) }
                    : { label: `P(X > ${fmt(xv)})`, value: fmt(1 - below, 5) },
                  ...(inverse
                    ? [
                        {
                          label: `${fmt(inverse.q * 100)}th percentile`,
                          value: fmt(inverse.value, 5),
                        },
                      ]
                    : []),
                ]}
              />
              <CurveChart
                title={config.title}
                density={(v) => config.density(v, p)}
                range={[lo, hi]}
                discrete={config.discrete}
                regions={[between ? { from: xv, to: between.b } : { from: lo, to: xv }]}
                regionLabel={
                  between ? `P(${fmt(xv)} ≤ X ≤ ${fmt(between.b)})` : `P(X ≤ ${fmt(xv)})`
                }
                markers={config.discrete ? [] : markers}
                caption="Change any input and the chart redraws. Hover to read values."
              />
              <ResultTable rows={rows} />
            </>
          );
        }}
      />
    </>
  );
}
