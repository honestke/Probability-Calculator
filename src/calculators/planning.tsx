import { useState } from 'react';
import { customerLifetimeValue, eoq, financialRatios, movingAverage } from '../finance/business';
import { parseNumbers } from '../stats/parse';
import { linearRegression } from '../stats/regression';
import { BarCompareChart } from '../ui/charts/BarCompareChart';
import { LineChart } from '../ui/charts/LineChart';
import { ExportButton } from '../ui/ExportButton';
import { RANGE_1 } from '../ui/excel';
import { Inputs, NumberField, Output, ResultTable, StatTiles, TextField } from '../ui/fields';
import { attempt, fmt, fmtMoney, fmtPercent, num, pct } from '../ui/format';

export function EoqCalculator() {
  const [demand, setDemand] = useState('12000');
  const [orderCost, setOrderCost] = useState('1500');
  const [holding, setHolding] = useState('40');
  const [lead, setLead] = useState('7');
  const [safety, setSafety] = useState('100');
  const outcome = attempt(() => {
    const d = num(demand, 'the annual demand');
    const s = num(orderCost, 'the cost per order');
    const h = num(holding, 'the holding cost');
    return {
      d,
      s,
      h,
      e: eoq(d, s, h, num(lead, 'the lead time'), num(safety, 'the safety stock')),
    };
  });
  return (
    <>
      <Inputs>
        <NumberField label="Annual demand (units)" value={demand} onChange={setDemand} />
        <NumberField label="Cost per order" value={orderCost} onChange={setOrderCost} />
        <NumberField label="Holding cost per unit per year" value={holding} onChange={setHolding} />
        <NumberField label="Lead time (days)" value={lead} onChange={setLead} />
        <NumberField label="Safety stock (units)" value={safety} onChange={setSafety} />
      </Inputs>
      <Output
        outcome={outcome}
        render={({ d, s, h, e }) => {
          const xs = Array.from({ length: 50 }, (_, i) => (e.quantity * 3 * (i + 1)) / 50);
          return (
            <>
              <StatTiles
                tiles={[
                  {
                    label: 'Best order size (EOQ)',
                    value: fmt(Math.round(e.quantity)),
                    note: 'units',
                  },
                  { label: 'Orders per year', value: fmt(e.ordersPerYear, 2) },
                  {
                    label: 'Reorder point',
                    value: fmt(Math.ceil(e.reorderPoint)),
                    note: 'units in stock',
                  },
                  { label: 'Yearly ordering + holding cost', value: fmtMoney(e.totalCost) },
                ]}
              />
              <LineChart
                title="Yearly inventory cost by order size"
                x={xs}
                series={[
                  { name: 'Total cost', values: xs.map((q) => (d / q) * s + (q / 2) * h) },
                  { name: 'Ordering cost', values: xs.map((q) => (d / q) * s) },
                  { name: 'Holding cost', values: xs.map((q) => (q / 2) * h) },
                ]}
                xLabel="Units per order"
                xFormat={(q) => fmt(Math.round(q))}
                format={fmtMoney}
                caption="Total cost is lowest where ordering cost equals holding cost: that order size is the EOQ."
              />
              <ResultTable
                rows={[
                  ['Economic order quantity', fmt(e.quantity, 4), `=SQRT(2*${d}*${s}/${h})`],
                  ['Reorder point', fmt(e.reorderPoint, 4), `=${d}/365*${lead}+${safety}`],
                  ['Ordering cost per year', fmtMoney(e.orderingCost)],
                  ['Holding cost per year', fmtMoney(e.holdingCost)],
                ]}
              />
            </>
          );
        }}
      />
    </>
  );
}

export function ClvCalculator() {
  const [order, setOrder] = useState('2500');
  const [orders, setOrders] = useState('6');
  const [margin, setMargin] = useState('30');
  const [churn, setChurn] = useState('25');
  const [discount, setDiscount] = useState('10');
  const [cac, setCac] = useState('3000');
  const outcome = attempt(() =>
    customerLifetimeValue(
      num(order, 'the average order value'),
      num(orders, 'the orders per year'),
      pct(margin, 'the gross margin'),
      pct(churn, 'the churn rate'),
      pct(discount, 'the discount rate'),
      num(cac, 'the acquisition cost'),
    ),
  );
  return (
    <>
      <Inputs>
        <NumberField label="Average order value" value={order} onChange={setOrder} />
        <NumberField label="Orders per customer per year" value={orders} onChange={setOrders} />
        <NumberField label="Gross margin (%)" value={margin} onChange={setMargin} />
        <NumberField label="Customers lost per year (churn, %)" value={churn} onChange={setChurn} />
        <NumberField label="Discount rate (%)" value={discount} onChange={setDiscount} />
        <NumberField label="Cost to win a customer (CAC)" value={cac} onChange={setCac} />
      </Inputs>
      <Output
        outcome={outcome}
        render={(c) => (
          <>
            <StatTiles
              tiles={[
                { label: 'Customer lifetime value', value: fmtMoney(c.lifetimeValue) },
                { label: 'Profit per customer per year', value: fmtMoney(c.annualProfit) },
                { label: 'Expected lifetime', value: `${fmt(c.lifetimeYears, 2)} years` },
                ...(c.ltvToCac === null
                  ? []
                  : [
                      {
                        label: 'LTV : CAC',
                        value: `${fmt(c.ltvToCac, 2)} : 1`,
                        note:
                          c.ltvToCac >= 3 ? 'healthy (3 or more)' : 'below the usual 3 : 1 target',
                      },
                    ]),
              ]}
            />
            <ResultTable
              rows={[
                [
                  'Yearly profit per customer',
                  fmtMoney(c.annualProfit),
                  `=${order}*${orders}*${margin}%`,
                ],
                [
                  'Lifetime value',
                  fmtMoney(c.lifetimeValue),
                  `=${fmt(c.annualProfit, 8)}*(1+${discount}%)/(${discount}%+${churn}%)`,
                ],
              ]}
            />
          </>
        )}
      />
    </>
  );
}

const RATIO_FIELDS = [
  ['currentAssets', 'Current assets', '300000'],
  ['inventory', 'Inventory', '100000'],
  ['currentLiabilities', 'Current liabilities', '150000'],
  ['totalAssets', 'Total assets', '1000000'],
  ['totalLiabilities', 'Total liabilities', '400000'],
  ['equity', "Shareholders' equity", '600000'],
  ['revenue', 'Revenue (sales)', '2000000'],
  ['grossProfit', 'Gross profit', '800000'],
  ['netIncome', 'Net income', '120000'],
] as const;
type RatioKey = (typeof RATIO_FIELDS)[number][0];

const PERCENT_RATIOS = new Set([
  'Debt ratio',
  'Gross margin',
  'Net profit margin',
  'Return on assets (ROA)',
  'Return on equity (ROE)',
]);

export function RatiosCalculator() {
  const [values, setValues] = useState<Record<RatioKey, string>>(
    () => Object.fromEntries(RATIO_FIELDS.map(([k, , v]) => [k, v])) as Record<RatioKey, string>,
  );
  const outcome = attempt(() =>
    financialRatios(
      Object.fromEntries(
        RATIO_FIELDS.map(([k, label]) => [k, num(values[k], label.toLowerCase())]),
      ) as Record<RatioKey, number>,
    ),
  );
  return (
    <>
      <Inputs>
        {RATIO_FIELDS.map(([k, label]) => (
          <NumberField
            key={k}
            label={label}
            value={values[k]}
            onChange={(v) => setValues((old) => ({ ...old, [k]: v }))}
          />
        ))}
      </Inputs>
      <Output
        outcome={outcome}
        render={(r) => {
          const show = (name: string, v: number | null) =>
            v === null ? '—' : PERCENT_RATIOS.has(name) ? fmtPercent(v) : fmt(v, 2);
          return (
            <>
              <StatTiles
                tiles={[
                  'Current ratio',
                  'Debt to equity',
                  'Net profit margin',
                  'Return on equity (ROE)',
                ].map((name) => ({
                  label: name,
                  value: show(name, r[name] ?? null),
                }))}
              />
              <ResultTable
                rows={Object.entries(r).map(([name, v]) => [name, show(name, v)] as const)}
              />
              <p className="note">
                A current ratio above 1 means short-term assets cover short-term debts. A quick
                ratio leaves out inventory, which is slower to turn into cash.
              </p>
            </>
          );
        }}
      />
    </>
  );
}

export function ForecastCalculator() {
  const [data, setData] = useState('120, 135, 128, 150, 162, 158, 175, 190, 186, 205, 214, 230');
  const [ahead, setAhead] = useState('6');
  const [windowText, setWindow] = useState('3');
  const outcome = attempt(() => {
    const ys = parseNumbers(data);
    const h = num(ahead, 'the periods to forecast');
    if (!Number.isInteger(h) || h < 1 || h > 120)
      throw new RangeError('Periods to forecast must be a whole number from 1 to 120');
    const xs = ys.map((_, i) => i + 1);
    const fit = linearRegression(xs, ys);
    const future = Array.from({ length: h }, (_, i) => ys.length + i + 1);
    return {
      ys,
      xs,
      fit,
      future,
      ma: movingAverage(ys, num(windowText, 'the moving-average window')),
    };
  });
  return (
    <>
      <Inputs>
        <TextField
          label="Past values in time order (sales, demand…)"
          value={data}
          onChange={setData}
          rows={3}
          importMode="column"
        />
        <NumberField label="Periods to forecast" value={ahead} onChange={setAhead} />
        <NumberField label="Moving-average window" value={windowText} onChange={setWindow} />
      </Inputs>
      <Output
        outcome={outcome}
        render={({ ys, xs, fit, future, ma }) => {
          const all = [...xs, ...future];
          const next = fit.predict(ys.length + 1);
          return (
            <>
              <StatTiles
                tiles={[
                  { label: 'Next period forecast', value: fmt(next, 2) },
                  {
                    label: 'Trend per period',
                    value: `${fit.slope >= 0 ? '+' : ''}${fmt(fit.slope, 3)}`,
                  },
                  { label: 'Fit (R²)', value: fmtPercent(fit.rSquared, 1) },
                ]}
              />
              <LineChart
                title="Actual values, trend line and forecast"
                x={all}
                series={[
                  { name: 'Actual', values: [...ys, ...future.map(() => null)] },
                  { name: 'Trend and forecast', values: all.map((x) => fit.predict(x)) },
                  { name: 'Moving average', values: [...ma, ...future.map(() => null)] },
                ]}
                xLabel="Period"
                format={(v) => fmt(v, 2)}
              />
              <BarCompareChart
                title="Forecast for the coming periods"
                categories={future.map(String)}
                series={[{ name: 'Forecast', values: future.map((x) => fit.predict(x)) }]}
                compact
              />
              <ResultTable
                rows={[
                  [
                    'Next period forecast',
                    fmt(next, 6),
                    `=FORECAST.LINEAR(${ys.length + 1}, ${RANGE_1}, B:B)`,
                  ],
                  ['Slope (trend per period)', fmt(fit.slope, 6), `=SLOPE(${RANGE_1}, B:B)`],
                  ['Intercept', fmt(fit.intercept, 6), `=INTERCEPT(${RANGE_1}, B:B)`],
                  ['R²', fmt(fit.rSquared, 6), `=RSQ(${RANGE_1}, B:B)`],
                ]}
              />
              <p className="note">
                Excel formulas assume the values are in column A and the period numbers 1, 2, 3… in
                column B. The forecast assumes the trend so far continues in a straight line.
              </p>
              <ExportButton
                fileName="forecast"
                sheets={[
                  {
                    name: 'Forecast',
                    headers: ['Period', 'Actual', 'Trend / forecast', 'Moving average'],
                    rows: all.map((x, i) => [x, ys[i] ?? null, fit.predict(x), ma[i] ?? null]),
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
