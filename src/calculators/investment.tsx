import { useState } from 'react';
import {
  irr,
  mirr,
  npvToday,
  parseDate,
  paybackPeriod,
  profitabilityIndex,
  xirr,
  xnpv,
} from '../finance/cashflow';
import { depreciationSchedule, type DepreciationMethod } from '../finance/depreciation';
import { parseNumbers } from '../stats/parse';
import { BarCompareChart } from '../ui/charts/BarCompareChart';
import { LineChart } from '../ui/charts/LineChart';
import { ExportButton } from '../ui/ExportButton';
import { xl } from '../ui/excel';
import {
  Inputs,
  NumberField,
  Output,
  ResultTable,
  SelectField,
  StatTiles,
  TextField,
} from '../ui/fields';
import { attempt, fmt, fmtMoney, fmtPercent, num, pct } from '../ui/format';
import { cumulative, ScheduleTable } from './financeShared';

const tryOr = <T,>(fn: () => T): T | null => {
  try {
    return fn();
  } catch {
    return null;
  }
};

const periodsText = (p: number | null) => (p === null ? 'Never' : `${fmt(p, 2)} periods`);

export function NpvIrrCalculator() {
  const [flows, setFlows] = useState('-50000\n12000\n15000\n18000\n20000\n10000');
  const [discount, setDiscount] = useState('10');
  const [reinvest, setReinvest] = useState('8');
  const outcome = attempt(() => {
    const cf = parseNumbers(flows);
    const r = pct(discount, 'the discount rate');
    const rr = pct(reinvest, 'the reinvestment rate');
    return {
      cf,
      r,
      rr,
      npv: npvToday(r, cf),
      irr: tryOr(() => irr(cf)),
      mirr: tryOr(() => mirr(cf, r, rr)),
      payback: paybackPeriod(cf),
      discounted: paybackPeriod(cf, r),
      pi: tryOr(() => profitabilityIndex(r, cf)),
    };
  });
  return (
    <>
      <Inputs>
        <TextField
          label="Cash flows, one per period (period 0 first)"
          value={flows}
          onChange={setFlows}
          rows={6}
          importMode="column"
          hint="Money out is negative. The first value is the investment made today."
        />
        <NumberField label="Discount rate per period (%)" value={discount} onChange={setDiscount} />
        <NumberField
          label="Reinvestment rate for MIRR (%)"
          value={reinvest}
          onChange={setReinvest}
        />
      </Inputs>
      <Output
        outcome={outcome}
        render={(o) => {
          const n = o.cf.length;
          const range = `A2:A${n + 1}`;
          const later = `A3:A${n + 1}`;
          return (
            <>
              <p className={o.npv >= 0 ? 'verdict keep' : 'verdict reject'}>
                <span>
                  <strong>
                    {o.npv >= 0 ? 'Worth doing at this rate. ' : 'Not worth doing at this rate. '}
                  </strong>
                  The net present value is {o.npv >= 0 ? 'positive' : 'negative'} at{' '}
                  {fmtPercent(o.r)} per period.
                </span>
              </p>
              <StatTiles
                tiles={[
                  { label: 'Net present value (NPV)', value: fmtMoney(o.npv) },
                  {
                    label: 'Internal rate of return (IRR)',
                    value: o.irr === null ? 'None' : fmtPercent(o.irr),
                  },
                  { label: 'Payback', value: periodsText(o.payback) },
                ]}
              />
              <BarCompareChart
                title="Cash flow and running total by period"
                categories={o.cf.map((_, i) => String(i))}
                series={[
                  { name: 'Cash flow', values: o.cf },
                  { name: 'Running total', values: cumulative(o.cf) },
                ]}
                compact
              />
              <ResultTable
                rows={[
                  [
                    'Net present value',
                    fmtMoney(o.npv),
                    `=NPV(${fmt(o.r * 100, 6)}%, ${later})+A2`,
                  ],
                  [
                    'Internal rate of return',
                    o.irr === null ? 'No solution' : fmtPercent(o.irr, 4),
                    `=IRR(${range})`,
                  ],
                  [
                    'Modified IRR',
                    o.mirr === null ? 'No solution' : fmtPercent(o.mirr, 4),
                    `=MIRR(${range}, ${fmt(o.r * 100, 6)}%, ${fmt(o.rr * 100, 6)}%)`,
                  ],
                  ['Payback period', periodsText(o.payback)],
                  ['Discounted payback period', periodsText(o.discounted)],
                  ['Profitability index', o.pi === null ? '—' : fmt(o.pi, 4)],
                ]}
              />
              <p className="note">
                Excel formulas assume the cash flows are in cells {range} (with a heading in A1).
              </p>
            </>
          );
        }}
      />
    </>
  );
}

/** Reads "date, amount" lines (or a pasted two-column table); header rows are skipped. */
export function parseDatedFlows(text: string): { dates: Date[]; values: number[] } {
  const dates: Date[] = [];
  const values: number[] = [];
  for (const line of text.split(/\r?\n/)) {
    if (line.trim() === '') continue;
    const parts = line.includes('\t') ? line.split('\t') : line.split(/[,;]/);
    const [d = '', v = ''] = parts.map((p) => p.trim());
    const amount = Number(v.replace(/[\s,]/g, ''));
    if (v === '' || !Number.isFinite(amount)) {
      if (dates.length === 0 && values.length === 0) continue; // heading row
      throw new Error(`"${line.trim()}" needs a date and an amount`);
    }
    dates.push(parseDate(d));
    values.push(amount);
  }
  if (values.length < 2) throw new Error('Enter at least two dated cash flows');
  return { dates, values };
}

export function XnpvCalculator() {
  const [text, setText] = useState(
    '2008-01-01, -10000\n2008-03-01, 2750\n2008-10-30, 4250\n2009-02-15, 3250\n2009-04-01, 2750',
  );
  const [discount, setDiscount] = useState('9');
  const outcome = attempt(() => {
    const { dates, values } = parseDatedFlows(text);
    const r = pct(discount, 'the annual discount rate');
    return {
      r,
      values,
      dates,
      xnpv: xnpv(r, values, dates),
      xirr: tryOr(() => xirr(values, dates)),
    };
  });
  return (
    <>
      <Inputs>
        <TextField
          label="Dates and cash flows (date, amount per line)"
          value={text}
          onChange={setText}
          rows={6}
          importMode="table"
          hint="Dates as YYYY-MM-DD or DD/MM/YYYY. Money out is negative."
        />
        <NumberField label="Annual discount rate (%)" value={discount} onChange={setDiscount} />
      </Inputs>
      <Output
        outcome={outcome}
        render={(o) => {
          const last = o.values.length + 1;
          return (
            <>
              <StatTiles
                tiles={[
                  { label: 'XNPV', value: fmtMoney(o.xnpv) },
                  { label: 'XIRR (annual)', value: o.xirr === null ? 'None' : fmtPercent(o.xirr) },
                ]}
              />
              <BarCompareChart
                title="Cash flows by date"
                categories={o.dates.map((d) => d.toISOString().slice(0, 10))}
                series={[{ name: 'Cash flow', values: o.values }]}
                compact
              />
              <ResultTable
                rows={[
                  [
                    'XNPV',
                    fmtMoney(o.xnpv),
                    `=XNPV(${fmt(o.r * 100, 6)}%, B2:B${last}, A2:A${last})`,
                  ],
                  [
                    'XIRR',
                    o.xirr === null ? 'No solution' : fmtPercent(o.xirr, 4),
                    `=XIRR(B2:B${last}, A2:A${last})`,
                  ],
                ]}
              />
              <p className="note">
                Excel formulas assume dates in column A and amounts in column B, with headings in
                row 1.
              </p>
            </>
          );
        }}
      />
    </>
  );
}

const METHODS = [
  { value: 'sln', label: 'Straight line (SLN)' },
  { value: 'ddb', label: 'Double declining balance (DDB)' },
  { value: 'db', label: 'Fixed declining balance (DB)' },
  { value: 'syd', label: "Sum of years' digits (SYD)" },
] as const satisfies readonly { value: DepreciationMethod; label: string }[];

function methodFormula(m: DepreciationMethod, cost: number, salvage: number, life: number): string {
  if (m === 'sln') return xl('SLN', cost, salvage, life);
  return xl(m.toUpperCase(), cost, salvage, life, 1);
}

export function DepreciationCalculator() {
  const [method, setMethod] = useState<DepreciationMethod>('sln');
  const [cost, setCost] = useState('1000000');
  const [salvage, setSalvage] = useState('100000');
  const [life, setLife] = useState('5');
  const outcome = attempt(() => {
    const c = num(cost, 'the cost');
    const s = num(salvage, 'the salvage value');
    const l = num(life, 'the useful life');
    if (!Number.isInteger(l) || l > 100)
      throw new RangeError('Useful life must be a whole number of years up to 100');
    return { c, s, l, rows: depreciationSchedule(method, c, s, l) };
  });
  return (
    <>
      <Inputs>
        <SelectField label="Method" value={method} onChange={setMethod} options={METHODS} />
        <NumberField label="Asset cost" value={cost} onChange={setCost} />
        <NumberField label="Salvage value" value={salvage} onChange={setSalvage} />
        <NumberField label="Useful life (years)" value={life} onChange={setLife} />
      </Inputs>
      <Output
        outcome={outcome}
        render={({ c, s, l, rows }) => (
          <>
            <StatTiles
              tiles={[
                { label: 'First-year depreciation', value: fmtMoney(rows[0]?.depreciation ?? 0) },
                {
                  label: 'Total depreciation',
                  value: fmtMoney(rows[rows.length - 1]?.accumulated ?? 0),
                },
                {
                  label: 'Final book value',
                  value: fmtMoney(rows[rows.length - 1]?.bookValue ?? c),
                },
              ]}
            />
            <LineChart
              title="Book value over the asset's life"
              x={[0, ...rows.map((r) => r.period)]}
              series={[
                { name: 'Book value', values: [c, ...rows.map((r) => r.bookValue)], area: true },
                {
                  name: 'Accumulated depreciation',
                  values: [0, ...rows.map((r) => r.accumulated)],
                },
              ]}
              xLabel="Year"
              format={fmtMoney}
            />
            <ResultTable
              rows={[
                [
                  'Year 1 depreciation',
                  fmtMoney(rows[0]?.depreciation ?? 0),
                  methodFormula(method, c, s, l),
                ],
              ]}
            />
            <ExportButton
              fileName={`depreciation-${method}`}
              sheets={[
                {
                  name: 'Depreciation',
                  headers: ['Year', 'Depreciation', 'Accumulated', 'Book value'],
                  rows: rows.map((r) => [r.period, r.depreciation, r.accumulated, r.bookValue]),
                },
              ]}
            />
            <ScheduleTable
              headers={['Year', 'Depreciation', 'Accumulated', 'Book value']}
              rows={rows.map((r) => [r.period, r.depreciation, r.accumulated, r.bookValue])}
            />
          </>
        )}
      />
    </>
  );
}
