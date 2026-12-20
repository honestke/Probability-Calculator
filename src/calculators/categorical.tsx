import { useState } from 'react';
import { sum } from '../stats/descriptive';
import { chiSquareGoodnessOfFit, chiSquareIndependence, oneWayAnova } from '../stats/hypothesis';
import { parseMatrix, parseNumbers } from '../stats/parse';
import { BarCompareChart } from '../ui/charts/BarCompareChart';
import { GroupsChart } from '../ui/charts/GroupsChart';
import { TestChart } from '../ui/charts/TestChart';
import { pValueFormula, RANGE_1, RANGE_2 } from '../ui/excel';
import { Inputs, NumberField, Output, TestResultView, TextField } from '../ui/fields';
import { attempt, num } from '../ui/format';

export function GoodnessOfFitCalculator() {
  const [observed, setObserved] = useState('18, 22, 30, 30');
  const [expected, setExpected] = useState('');
  const [alpha, setAlpha] = useState('0.05');
  const outcome = attempt(() => {
    const obs = parseNumbers(observed);
    const raw = expected.trim() === '' ? undefined : parseNumbers(expected);
    const r = chiSquareGoodnessOfFit(obs, raw, num(alpha, 'the significance level'));
    const total = sum(obs);
    const exp = raw ? raw.map((e) => (e * total) / sum(raw)) : obs.map(() => total / obs.length);
    return { r, obs, exp };
  });
  return (
    <>
      <Inputs>
        <TextField
          label="Observed counts"
          value={observed}
          onChange={setObserved}
          rows={2}
          importMode="column"
        />
        <TextField
          label="Expected counts or proportions (optional)"
          value={expected}
          onChange={setExpected}
          rows={2}
          importMode="column"
          hint="Leave blank to test against equal frequencies."
        />
        <NumberField label="Significance level (α)" value={alpha} onChange={setAlpha} />
      </Inputs>
      <Output
        outcome={outcome}
        render={({ r, obs, exp }) => (
          <>
            <TestResultView result={r} excel={{ p: `=CHISQ.TEST(${RANGE_1}, ${RANGE_2})` }} />
            <BarCompareChart
              title="Observed vs expected counts"
              categories={obs.map((_, i) => `Category ${i + 1}`)}
              series={[
                { name: 'Observed', values: obs },
                { name: 'Expected', values: exp },
              ]}
            />
            <TestChart result={r} />
          </>
        )}
      />
    </>
  );
}

export function IndependenceCalculator() {
  const [table, setTable] = useState('10 20 30\n20 25 15');
  const [alpha, setAlpha] = useState('0.05');
  const outcome = attempt(() => {
    const m = parseMatrix(table);
    return { m, r: chiSquareIndependence(m, num(alpha, 'the significance level')) };
  });
  return (
    <>
      <Inputs>
        <TextField
          label="Contingency table (one row per line)"
          value={table}
          onChange={setTable}
          rows={5}
          importMode="table"
          hint="Counts only; leave out row and column labels."
        />
        <NumberField label="Significance level (α)" value={alpha} onChange={setAlpha} />
      </Inputs>
      <Output
        outcome={outcome}
        render={({ m, r }) => (
          <>
            <TestResultView result={r} excel={{ p: pValueFormula(r, 'two-sided') }} />
            {m.length <= 3 && (
              <BarCompareChart
                title="Counts by column, one colour per row"
                categories={(m[0] ?? []).map((_, j) => `Column ${j + 1}`)}
                series={m.map((row, i) => ({ name: `Row ${i + 1}`, values: row }))}
              />
            )}
            <TestChart result={r} />
          </>
        )}
      />
    </>
  );
}

export function AnovaCalculator() {
  const [groups, setGroups] = useState('4, 5, 6, 5\n7, 8, 6, 9\n5, 6, 5, 4');
  const [alpha, setAlpha] = useState('0.05');
  const outcome = attempt(() => {
    const g = parseMatrix(groups);
    return { g, r: oneWayAnova(g, num(alpha, 'the significance level')) };
  });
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
      <Output
        outcome={outcome}
        render={({ g, r }) => (
          <>
            <TestResultView result={r} excel={{ p: pValueFormula(r, 'two-sided') }} />
            <GroupsChart groups={g.map((values, i) => ({ name: `Group ${i + 1}`, values }))} />
            <TestChart result={r} />
          </>
        )}
      />
    </>
  );
}
