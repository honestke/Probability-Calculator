import { useState } from 'react';
import { amortize, fv, nper, pmt, pv, rate, type PaymentTiming } from '../finance/tvm';
import { cumulative, FREQUENCIES, rateArg, ScheduleTable, type Frequency } from './financeShared';
import { LineChart } from '../ui/charts/LineChart';
import { ExportButton } from '../ui/ExportButton';
import { xl } from '../ui/excel';
import { Inputs, NumberField, Output, ResultTable, SelectField, StatTiles } from '../ui/fields';
import { attempt, fmt, fmtMoney, fmtPercent, num, pct } from '../ui/format';

export function LoanCalculator() {
  const [amount, setAmount] = useState('250000');
  const [annual, setAnnual] = useState('8');
  const [years, setYears] = useState('20');
  const [freq, setFreq] = useState<Frequency>('12');
  const [extra, setExtra] = useState('0');
  const outcome = attempt(() => {
    const p = num(amount, 'the loan amount');
    const r = pct(annual, 'the interest rate');
    const k = Number(freq);
    const n = Math.round(num(years, 'the term') * k);
    const plan = amortize(p, r / k, n, num(extra, 'the extra payment'));
    const base = extra === '0' || extra.trim() === '' ? plan : amortize(p, r / k, n);
    return { p, r, k, n, plan, saved: base.totalInterest - plan.totalInterest };
  });
  return (
    <>
      <Inputs>
        <NumberField label="Loan amount" value={amount} onChange={setAmount} />
        <NumberField label="Annual interest rate (%)" value={annual} onChange={setAnnual} />
        <NumberField label="Term (years)" value={years} onChange={setYears} />
        <SelectField label="Payments" value={freq} onChange={setFreq} options={FREQUENCIES} />
        <NumberField
          label="Extra payment each period"
          value={extra}
          onChange={setExtra}
          hint="Optional: pays the loan off sooner."
        />
      </Inputs>
      <Output
        outcome={outcome}
        render={({ p, r, k, n, plan, saved }) => {
          const ra = rateArg(r * 100, k);
          const rows = plan.rows;
          return (
            <>
              <StatTiles
                tiles={[
                  { label: 'Payment per period', value: fmtMoney(plan.payment) },
                  { label: 'Total interest', value: fmtMoney(plan.totalInterest) },
                  { label: 'Total paid', value: fmtMoney(plan.totalPaid) },
                  ...(rows.length < n
                    ? [
                        {
                          label: 'Paid off after',
                          value: `${rows.length} payments`,
                          note: `saves ${fmtMoney(saved)} interest`,
                        },
                      ]
                    : []),
                ]}
              />
              <LineChart
                title="Balance and interest paid over time"
                x={[0, ...rows.map((row) => row.period)]}
                series={[
                  {
                    name: 'Remaining balance',
                    values: [p, ...rows.map((row) => row.balance)],
                    area: true,
                  },
                  {
                    name: 'Interest paid so far',
                    values: [0, ...cumulative(rows.map((row) => row.interest))],
                  },
                  {
                    name: 'Principal paid so far',
                    values: [0, ...cumulative(rows.map((row) => row.principal + row.extra))],
                  },
                ]}
                xLabel="Payment number"
                format={fmtMoney}
              />
              <ResultTable
                rows={[
                  ['Payment per period', fmtMoney(plan.payment), xl('PMT', ra, n, -p)],
                  [
                    'Interest in first payment',
                    fmtMoney(rows[0]?.interest ?? 0),
                    xl('IPMT', ra, 1, n, -p),
                  ],
                  [
                    'Principal in first payment',
                    fmtMoney(rows[0]?.principal ?? 0),
                    xl('PPMT', ra, 1, n, -p),
                  ],
                  [
                    'Total interest (no extra payments)',
                    fmtMoney(plan.payment * n - p),
                    `=CUMIPMT(${ra}, ${n}, ${p}, 1, ${n}, 0)*-1`,
                  ],
                  ['Number of payments', String(rows.length)],
                ]}
              />
              <ExportButton
                fileName="loan-schedule"
                sheets={[
                  {
                    name: 'Amortization',
                    headers: [
                      'Payment',
                      'Payment amount',
                      'Interest',
                      'Principal',
                      'Extra',
                      'Balance',
                    ],
                    rows: rows.map((row) => [
                      row.period,
                      row.payment,
                      row.interest,
                      row.principal,
                      row.extra,
                      row.balance,
                    ]),
                  },
                ]}
              />
              <ScheduleTable
                headers={['#', 'Payment', 'Interest', 'Principal', 'Balance']}
                rows={rows.map((row) => [
                  row.period,
                  row.payment + row.extra,
                  row.interest,
                  row.principal + row.extra,
                  row.balance,
                ])}
              />
            </>
          );
        }}
      />
    </>
  );
}

type Solve = 'pmt' | 'pv' | 'fv' | 'nper' | 'rate';
const SOLVE_OPTIONS = [
  { value: 'pmt', label: 'Payment (PMT)' },
  { value: 'pv', label: 'Present value (PV)' },
  { value: 'fv', label: 'Future value (FV)' },
  { value: 'nper', label: 'Number of periods (NPER)' },
  { value: 'rate', label: 'Rate per period (RATE)' },
] as const satisfies readonly { value: Solve; label: string }[];

/** Excel-style time value of money: solve for any one of the five values. */
export function TvmCalculator() {
  const [solve, setSolve] = useState<Solve>('pmt');
  const [r, setR] = useState('0.5');
  const [n, setN] = useState('60');
  const [payment, setPayment] = useState('-200');
  const [present, setPresent] = useState('10000');
  const [future, setFuture] = useState('0');
  const [timing, setTiming] = useState<'0' | '1'>('0');
  const outcome = attempt(() => {
    const t = Number(timing) as PaymentTiming;
    const v = {
      rate: solve === 'rate' ? 0 : pct(r, 'the rate per period'),
      nper: solve === 'nper' ? 0 : num(n, 'the number of periods'),
      pmt: solve === 'pmt' ? 0 : num(payment, 'the payment'),
      pv: solve === 'pv' ? 0 : num(present, 'the present value'),
      fv: solve === 'fv' ? 0 : num(future, 'the future value'),
    };
    const rArg = `${fmt(v.rate * 100, 8)}%`;
    switch (solve) {
      case 'pmt':
        return {
          value: pmt(v.rate, v.nper, v.pv, v.fv, t),
          formula: xl('PMT', rArg, v.nper, v.pv, v.fv, t),
        };
      case 'pv':
        return {
          value: pv(v.rate, v.nper, v.pmt, v.fv, t),
          formula: xl('PV', rArg, v.nper, v.pmt, v.fv, t),
        };
      case 'fv':
        return {
          value: fv(v.rate, v.nper, v.pmt, v.pv, t),
          formula: xl('FV', rArg, v.nper, v.pmt, v.pv, t),
        };
      case 'nper':
        return {
          value: nper(v.rate, v.pmt, v.pv, v.fv, t),
          formula: xl('NPER', rArg, v.pmt, v.pv, v.fv, t),
        };
      default:
        return {
          value: rate(v.nper, v.pmt, v.pv, v.fv, t),
          formula: xl('RATE', v.nper, v.pmt, v.pv, v.fv, t),
        };
    }
  });
  const label = SOLVE_OPTIONS.find((o) => o.value === solve)?.label ?? '';
  return (
    <>
      <Inputs>
        <SelectField label="Solve for" value={solve} onChange={setSolve} options={SOLVE_OPTIONS} />
        {solve !== 'rate' && (
          <NumberField
            label="Rate per period (%)"
            value={r}
            onChange={setR}
            hint="Annual rate ÷ periods per year, e.g. 6 ÷ 12 = 0.5"
          />
        )}
        {solve !== 'nper' && <NumberField label="Number of periods" value={n} onChange={setN} />}
        {solve !== 'pmt' && (
          <NumberField label="Payment per period" value={payment} onChange={setPayment} />
        )}
        {solve !== 'pv' && (
          <NumberField label="Present value" value={present} onChange={setPresent} />
        )}
        {solve !== 'fv' && <NumberField label="Future value" value={future} onChange={setFuture} />}
        <SelectField
          label="Payments made at"
          value={timing}
          onChange={setTiming}
          options={[
            { value: '0', label: 'End of each period' },
            { value: '1', label: 'Start of each period' },
          ]}
        />
      </Inputs>
      <p className="note">
        Uses Excel's sign convention: money you receive is positive and money you pay out is
        negative. A loan of 10,000 you receive is +10,000, so its payments come out negative.
      </p>
      <Output
        outcome={outcome}
        render={({ value, formula }) => (
          <>
            <StatTiles
              tiles={[
                {
                  label,
                  value:
                    solve === 'rate'
                      ? fmtPercent(value, 4)
                      : solve === 'nper'
                        ? fmt(value, 4)
                        : fmtMoney(value),
                },
              ]}
            />
            <ResultTable rows={[[label, fmt(value, 8), formula]]} />
          </>
        )}
      />
    </>
  );
}

export function SavingsCalculator() {
  const [initial, setInitial] = useState('10000');
  const [deposit, setDeposit] = useState('5000');
  const [annual, setAnnual] = useState('10');
  const [years, setYears] = useState('10');
  const [freq, setFreq] = useState<Frequency>('12');
  const outcome = attempt(() => {
    const p0 = num(initial, 'the starting amount');
    const d = num(deposit, 'the regular deposit');
    const r = pct(annual, 'the interest rate');
    const k = Number(freq);
    const n = Math.round(num(years, 'the number of years') * k);
    if (!(n >= 1 && n <= 1200))
      throw new RangeError('The number of deposits must be from 1 to 1200');
    const periods = Array.from({ length: n + 1 }, (_, i) => i);
    const balance = periods.map((i) => fv(r / k, i, -d, -p0));
    const contributed = periods.map((i) => p0 + d * i);
    return { p0, d, r, k, n, periods, balance, contributed };
  });
  return (
    <>
      <Inputs>
        <NumberField label="Starting amount" value={initial} onChange={setInitial} />
        <NumberField label="Deposit each period" value={deposit} onChange={setDeposit} />
        <NumberField label="Annual interest rate (%)" value={annual} onChange={setAnnual} />
        <NumberField label="Years" value={years} onChange={setYears} />
        <SelectField
          label="Deposits and compounding"
          value={freq}
          onChange={setFreq}
          options={FREQUENCIES}
        />
      </Inputs>
      <Output
        outcome={outcome}
        render={({ p0, d, r, k, n, periods, balance, contributed }) => {
          const final = balance[n] as number;
          const paidIn = contributed[n] as number;
          return (
            <>
              <StatTiles
                tiles={[
                  { label: 'Final balance', value: fmtMoney(final) },
                  { label: 'Total deposited', value: fmtMoney(paidIn) },
                  { label: 'Interest earned', value: fmtMoney(final - paidIn) },
                ]}
              />
              <LineChart
                title="Savings growth"
                x={periods.map((i) => i / k)}
                series={[
                  { name: 'Balance', values: balance, area: true },
                  { name: 'Money deposited', values: contributed },
                ]}
                xLabel="Years"
                xFormat={(v) => fmt(v, 2)}
                format={fmtMoney}
              />
              <ResultTable
                rows={[
                  ['Final balance', fmtMoney(final), xl('FV', rateArg(r * 100, k), n, -d, -p0)],
                ]}
              />
              <ExportButton
                fileName="savings-growth"
                sheets={[
                  {
                    name: 'Savings',
                    headers: ['Period', 'Deposited so far', 'Balance', 'Interest so far'],
                    rows: periods.map((i) => [
                      i,
                      contributed[i] as number,
                      balance[i] as number,
                      (balance[i] as number) - (contributed[i] as number),
                    ]),
                  },
                ]}
              />
            </>
          );
        }}
      />
    </>
  );
}
