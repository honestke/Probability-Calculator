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
import { Inputs, NumberField, Output, ResultTable, TextField } from '../ui/fields';
import { attempt, fmt, num } from '../ui/format';

export function CountingCalculator() {
  const [n, setN] = useState('10');
  const [r, setR] = useState('3');
  const outcome = attempt(() => {
    const nn = num(n, 'n');
    const rr = num(r, 'r');
    return {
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
          <ResultTable
            rows={[
              ['Permutations nPr (order matters)', fmt(v.perm)],
              ['Combinations nCr (order does not matter)', fmt(v.comb)],
              ['Permutations with repetition (nʳ)', fmt(v.permRep)],
              ['Combinations with repetition', fmt(v.combRep)],
              ['n!', Number.isFinite(v.nFact) ? fmt(v.nFact) : `≈ 10^${v.nFactLog.toFixed(2)}`],
            ]}
          />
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
        )}
      />
    </>
  );
}

export function BayesCalculator() {
  const [prior, setPrior] = useState('0.01');
  const [hit, setHit] = useState('0.99');
  const [falseAlarm, setFalseAlarm] = useState('0.05');
  const outcome = attempt(() =>
    bayes(num(prior, 'the prior'), num(hit, 'P(E | H)'), num(falseAlarm, 'P(E | not H)')),
  );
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
          <ResultTable
            rows={[
              ['Posterior P(H | E)', fmt(v.posterior)],
              ['P(E), total probability of the evidence', fmt(v.evidence)],
            ]}
          />
        )}
      />
    </>
  );
}

export function ExpectedValueCalculator() {
  const [values, setValues] = useState('0, 1, 2, 3');
  const [probs, setProbs] = useState('0.1, 0.3, 0.4, 0.2');
  const outcome = attempt(() => discreteMoments(parseNumbers(values), parseNumbers(probs)));
  return (
    <>
      <Inputs>
        <TextField label="Values (x)" value={values} onChange={setValues} rows={2} />
        <TextField label="Probabilities P(x)" value={probs} onChange={setProbs} rows={2} />
      </Inputs>
      <Output
        outcome={outcome}
        render={(v) => (
          <ResultTable
            rows={[
              ['Expected value E[X]', fmt(v.expectedValue)],
              ['Variance', fmt(v.variance)],
              ['Standard deviation', fmt(v.standardDeviation)],
            ]}
          />
        )}
      />
    </>
  );
}
