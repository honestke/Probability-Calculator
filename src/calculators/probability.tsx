import { useState } from 'react';
import { parseNumbers } from '../stats/parse';
import {
  bayes,
  combinations,
  combinationsWithRepetition,
  discreteMoments,
  factorial,
  log10Factorial,
  permutations,
  twoEvents,
} from '../stats/probability';
import { BarCompareChart } from '../ui/charts/BarCompareChart';
import { RANGE_1, RANGE_2, xl } from '../ui/excel';
import { Inputs, NumberField, Output, ResultTable, StatTiles, TextField } from '../ui/fields';
import { attempt, fmt, fmtPercent, num } from '../ui/format';

export function CountingCalculator() {
  const [n, setN] = useState('10');
  const [r, setR] = useState('3');
  const outcome = attempt(() => {
    const nn = num(n, 'n');
    const rr = num(r, 'r');
    return {
      nn,
      rr,
      nFact: factorial(nn),
      nFactLog: log10Factorial(nn),
      perm: permutations(nn, rr),
      comb: combinations(nn, rr),
      combRep: combinationsWithRepetition(nn, rr),
      permRep: nn ** rr,
    };
  });
  return (
    <>
      <Inputs>
        <NumberField label="Total items (n)" value={n} onChange={setN} />
        <NumberField label="Items chosen (r)" value={r} onChange={setR} />
      </Inputs>
      <Output
        outcome={outcome}
        render={(v) => (
          <>
            <StatTiles
              tiles={[
                { label: 'Permutations nPr', value: fmt(v.perm), note: 'order matters' },
                { label: 'Combinations nCr', value: fmt(v.comb), note: 'order does not matter' },
              ]}
            />
            <ResultTable
              rows={[
                ['Permutations nPr (order matters)', fmt(v.perm), xl('PERMUT', v.nn, v.rr)],
                ['Combinations nCr (order does not matter)', fmt(v.comb), xl('COMBIN', v.nn, v.rr)],
                [
                  'Permutations with repetition (nʳ)',
                  fmt(v.permRep),
                  xl('PERMUTATIONA', v.nn, v.rr),
                ],
                ['Combinations with repetition', fmt(v.combRep), xl('COMBINA', v.nn, v.rr)],
                [
                  'n!',
                  Number.isFinite(v.nFact) ? fmt(v.nFact) : `≈ 10^${v.nFactLog.toFixed(2)}`,
                  xl('FACT', v.nn),
                ],
              ]}
            />
          </>
        )}
      />
    </>
  );
}

export function TwoEventsCalculator() {
  const [pA, setPA] = useState('0.5');
  const [pB, setPB] = useState('0.4');
  const [pAB, setPAB] = useState('');
  const outcome = attempt(() =>
    twoEvents(
      num(pA, 'P(A)'),
      num(pB, 'P(B)'),
      pAB.trim() === '' ? undefined : num(pAB, 'P(A and B)'),
    ),
  );
  return (
    <>
      <Inputs>
        <NumberField label="P(A)" value={pA} onChange={setPA} />
        <NumberField label="P(B)" value={pB} onChange={setPB} />
        <NumberField
          label="P(A and B), optional"
          value={pAB}
          onChange={setPAB}
          hint="Leave blank if A and B are independent."
        />
      </Inputs>
      <Output
        outcome={outcome}
        render={(v) => (
          <>
            <StatTiles
              tiles={[
                { label: 'P(A and B)', value: fmt(v.and) },
                { label: 'P(A or B)', value: fmt(v.or) },
                { label: 'P(A | B)', value: fmt(v.aGivenB) },
              ]}
            />
            <BarCompareChart
              title="Probabilities compared"
              categories={['A', 'B', 'A and B', 'A or B', 'Neither']}
              series={[{ name: 'Probability', values: [v.pA, v.pB, v.and, v.or, v.neither] }]}
            />
            <ResultTable
              rows={[
                ['P(A and B)', fmt(v.and)],
                ['P(A or B)', fmt(v.or)],
                ['P(not A)', fmt(v.notA)],
                ['P(not B)', fmt(v.notB)],
                ['P(A | B)', fmt(v.aGivenB)],
                ['P(B | A)', fmt(v.bGivenA)],
                ['P(exactly one)', fmt(v.exactlyOne)],
                ['P(neither)', fmt(v.neither)],
              ]}
            />
          </>
        )}
      />
    </>
  );
}

export function BayesCalculator() {
  const [prior, setPrior] = useState('0.01');
  const [hit, setHit] = useState('0.99');
  const [falseAlarm, setFalseAlarm] = useState('0.05');
  const outcome = attempt(() => {
    const p = num(prior, 'the prior');
    const h = num(hit, 'P(E | H)');
    const f = num(falseAlarm, 'P(E | not H)');
    return { p, h, f, ...bayes(p, h, f) };
  });
  return (
    <>
      <Inputs>
        <NumberField
          label="Prior P(H)"
          value={prior}
          onChange={setPrior}
          hint="e.g. disease prevalence"
        />
        <NumberField label="P(E | H)" value={hit} onChange={setHit} hint="e.g. test sensitivity" />
        <NumberField
          label="P(E | not H)"
          value={falseAlarm}
          onChange={setFalseAlarm}
          hint="e.g. false-positive rate"
        />
      </Inputs>
      <Output
        outcome={outcome}
        render={(v) => (
          <>
            <StatTiles
              tiles={[
                { label: 'Before the evidence', value: fmtPercent(v.p), note: 'prior P(H)' },
                {
                  label: 'After the evidence',
                  value: fmtPercent(v.posterior),
                  note: 'posterior P(H | E)',
                },
              ]}
            />
            <BarCompareChart
              title="How the evidence changes the probability"
              categories={['Prior P(H)', 'Posterior P(H | E)']}
              series={[{ name: 'Probability', values: [v.p, v.posterior] }]}
            />
            <ResultTable
              rows={[
                [
                  'Posterior P(H | E)',
                  fmt(v.posterior, 6),
                  `=${v.h}*${v.p}/(${v.h}*${v.p}+${v.f}*(1-${v.p}))`,
                ],
                [
                  'P(E), total probability of the evidence',
                  fmt(v.evidence, 6),
                  `=${v.h}*${v.p}+${v.f}*(1-${v.p})`,
                ],
              ]}
            />
          </>
        )}
      />
    </>
  );
}

export function ExpectedValueCalculator() {
  const [values, setValues] = useState('0, 1, 2, 3');
  const [probs, setProbs] = useState('0.1, 0.3, 0.4, 0.2');
  const outcome = attempt(() => {
    const xs = parseNumbers(values);
    const ps = parseNumbers(probs);
    return { xs, ps, ...discreteMoments(xs, ps) };
  });
  return (
    <>
      <Inputs>
        <TextField
          label="Values (x)"
          value={values}
          onChange={setValues}
          rows={2}
          importMode="column"
        />
        <TextField
          label="Probabilities P(x)"
          value={probs}
          onChange={setProbs}
          rows={2}
          importMode="column"
        />
      </Inputs>
      <Output
        outcome={outcome}
        render={(v) => (
          <>
            <StatTiles
              tiles={[
                { label: 'Expected value E[X]', value: fmt(v.expectedValue) },
                { label: 'Standard deviation', value: fmt(v.standardDeviation) },
              ]}
            />
            <BarCompareChart
              title="Probability distribution"
              categories={v.xs.map((x) => fmt(x))}
              series={[{ name: 'P(x)', values: v.ps }]}
            />
            <ResultTable
              rows={[
                [
                  'Expected value E[X]',
                  fmt(v.expectedValue, 6),
                  xl('SUMPRODUCT', RANGE_1, RANGE_2),
                ],
                [
                  'Variance',
                  fmt(v.variance, 6),
                  `=SUMPRODUCT((${RANGE_1}-SUMPRODUCT(${RANGE_1},${RANGE_2}))^2,${RANGE_2})`,
                ],
                ['Standard deviation', fmt(v.standardDeviation, 6)],
              ]}
            />
          </>
        )}
      />
    </>
  );
}
