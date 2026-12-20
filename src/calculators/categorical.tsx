import { useState } from 'react';
import { chiSquareGoodnessOfFit, chiSquareIndependence, oneWayAnova } from '../stats/hypothesis';
import { parseMatrix, parseNumbers } from '../stats/parse';
import { Inputs, NumberField, Output, TestResultView, TextField } from '../ui/fields';
import { attempt, num } from '../ui/format';

export function GoodnessOfFitCalculator() {
  const [observed, setObserved] = useState('18, 22, 30, 30');
  const [expected, setExpected] = useState('');
  const [alpha, setAlpha] = useState('0.05');
  const outcome = attempt(() =>
    chiSquareGoodnessOfFit(
      parseNumbers(observed),
      expected.trim() === '' ? undefined : parseNumbers(expected),
      num(alpha, 'the significance level'),
    ),
  );
  return (
    <>
      <Inputs>
        <TextField label="Observed counts" value={observed} onChange={setObserved} rows={2} />
        <TextField
          label="Expected counts or proportions (optional)"
          value={expected}
          onChange={setExpected}
          rows={2}
          hint="Leave blank to test against equal frequencies."
        />
        <NumberField label="Significance level (α)" value={alpha} onChange={setAlpha} />
      </Inputs>
      <Output outcome={outcome} render={(r) => <TestResultView result={r} />} />
    </>
  );
}

export function IndependenceCalculator() {
  const [table, setTable] = useState('10 20 30\n20 25 15');
  const [alpha, setAlpha] = useState('0.05');
  const outcome = attempt(() =>
    chiSquareIndependence(parseMatrix(table), num(alpha, 'the significance level')),
  );
  return (
    <>
      <Inputs>
        <TextField
          label="Contingency table (one row per line)"
          value={table}
          onChange={setTable}
          rows={5}
        />
        <NumberField label="Significance level (α)" value={alpha} onChange={setAlpha} />
      </Inputs>
      <Output outcome={outcome} render={(r) => <TestResultView result={r} />} />
    </>
  );
}

export function AnovaCalculator() {
  const [groups, setGroups] = useState('4, 5, 6, 5\n7, 8, 6, 9\n5, 6, 5, 4');
  const [alpha, setAlpha] = useState('0.05');
  const outcome = attempt(() =>
    oneWayAnova(parseMatrix(groups), num(alpha, 'the significance level')),
  );
  return (
    <>
      <Inputs>
        <TextField
          label="Groups (one group per line)"
          value={groups}
          onChange={setGroups}
          rows={5}
        />
        <NumberField label="Significance level (α)" value={alpha} onChange={setAlpha} />
      </Inputs>
      <Output outcome={outcome} render={(r) => <TestResultView result={r} />} />
    </>
  );
}
