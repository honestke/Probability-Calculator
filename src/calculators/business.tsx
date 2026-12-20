import { useState } from 'react';
import {
  applyDiscounts,
  breakEven,
  cagr,
  percentChange,
  priceForMargin,
  priceForMarkup,
  pricingFromPrice,
  realReturn,
  roi,
  unitsForProfit,
  vat,
} from '../finance/business';
import { BarCompareChart } from '../ui/charts/BarCompareChart';
import { LineChart } from '../ui/charts/LineChart';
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

export function BreakEvenCalculator() {
  const [fixed, setFixed] = useState('50000');
  const [price, setPrice] = useState('25');
  const [variable, setVariable] = useState('15');
  const [target, setTarget] = useState('20000');
  const outcome = attempt(() => {
    const f = num(fixed, 'the fixed costs');
    const p = num(price, 'the price per unit');
    const v = num(variable, 'the variable cost per unit');
    const t = num(target, 'the target profit');
    const b = breakEven(f, p, v);
    return { f, p, v, t, b, needed: unitsForProfit(f, p, v, t) };
  });
  return (
    <>
      <Inputs>
        <NumberField label="Fixed costs (rent, salaries…)" value={fixed} onChange={setFixed} />
        <NumberField label="Selling price per unit" value={price} onChange={setPrice} />
        <NumberField label="Variable cost per unit" value={variable} onChange={setVariable} />
        <NumberField label="Target profit" value={target} onChange={setTarget} />
      </Inputs>
      <Output
        outcome={outcome}
        render={({ f, p, v, t, b, needed }) => {
          const top = Math.max(needed, b.units) * 1.3;
          const xs = Array.from({ length: 41 }, (_, i) => (top * i) / 40);
          return (
            <>
              <StatTiles
                tiles={[
                  {
                    label: 'Break-even units',
                    value: fmt(Math.ceil(b.units)),
                    note: `exactly ${fmt(b.units, 2)}`,
                  },
                  { label: 'Break-even sales', value: fmtMoney(b.revenue) },
                  { label: `Units for ${fmtMoney(t)} profit`, value: fmt(Math.ceil(needed)) },
                ]}
              />
              <LineChart
                title="Revenue against total cost"
                x={xs}
                series={[
                  { name: 'Revenue', values: xs.map((u) => u * p) },
                  { name: 'Total cost', values: xs.map((u) => f + u * v) },
                ]}
                xLabel="Units sold"
                xFormat={(u) => fmt(Math.round(u))}
                format={fmtMoney}
                caption="The lines cross at the break-even point. To the right of it you make a profit."
              />
              <ResultTable
                rows={[
                  ['Contribution margin per unit', fmtMoney(b.contributionMargin), `=${p}-${v}`],
                  [
                    'Contribution margin ratio',
                    fmtPercent(b.contributionRatio),
                    `=(${p}-${v})/${p}`,
                  ],
                  ['Break-even units', fmt(b.units, 4), `=${f}/(${p}-${v})`],
                  ['Units for target profit', fmt(needed, 4), `=(${f}+${t})/(${p}-${v})`],
                ]}
              />
            </>
          );
        }}
      />
    </>
  );
}

type PriceMode = 'price' | 'margin' | 'markup';

export function PricingCalculator() {
  const [mode, setMode] = useState<PriceMode>('margin');
  const [cost, setCost] = useState('600');
  const [value, setValue] = useState('25');
  const outcome = attempt(() => {
    const c = num(cost, 'the cost');
    if (mode === 'price') return pricingFromPrice(c, num(value, 'the selling price'));
    const r = pct(value, mode === 'margin' ? 'the margin' : 'the markup');
    return pricingFromPrice(c, mode === 'margin' ? priceForMargin(c, r) : priceForMarkup(c, r));
  });
  return (
    <>
      <Inputs>
        <SelectField
          label="I know"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'margin', label: 'Cost and the margin I want' },
            { value: 'markup', label: 'Cost and the markup I want' },
            { value: 'price', label: 'Cost and selling price' },
          ]}
        />
        <NumberField label="Cost per unit" value={cost} onChange={setCost} />
        <NumberField
          label={
            mode === 'price'
              ? 'Selling price'
              : mode === 'margin'
                ? 'Gross margin (%)'
                : 'Markup (%)'
          }
          value={value}
          onChange={setValue}
        />
      </Inputs>
      <Output
        outcome={outcome}
        render={(r) => (
          <>
            <StatTiles
              tiles={[
                { label: 'Selling price', value: fmtMoney(r.price) },
                { label: 'Profit per unit', value: fmtMoney(r.profit) },
                { label: 'Gross margin', value: fmtPercent(r.margin) },
                { label: 'Markup', value: Number.isFinite(r.markup) ? fmtPercent(r.markup) : '—' },
              ]}
            />
            <ResultTable
              rows={[
                [
                  'Selling price',
                  fmtMoney(r.price),
                  mode === 'margin'
                    ? `=${r.cost}/(1-${value}%)`
                    : mode === 'markup'
                      ? `=${r.cost}*(1+${value}%)`
                      : undefined,
                ],
                [
                  'Gross margin',
                  fmtPercent(r.margin, 4),
                  `=(${fmt(r.price, 8)}-${r.cost})/${fmt(r.price, 8)}`,
                ],
                [
                  'Markup',
                  Number.isFinite(r.markup) ? fmtPercent(r.markup, 4) : '—',
                  r.cost > 0 ? `=(${fmt(r.price, 8)}-${r.cost})/${r.cost}` : undefined,
                ],
              ]}
            />
            <p className="note">
              Margin is profit as a share of the selling price; markup is profit as a share of cost.
            </p>
          </>
        )}
      />
    </>
  );
}

export function VatCalculator() {
  const [amount, setAmount] = useState('1000');
  const [rateText, setRate] = useState('16');
  const [mode, setMode] = useState<'add' | 'remove'>('add');
  const outcome = attempt(() => {
    const a = num(amount, 'the amount');
    return {
      a,
      r: pct(rateText, 'the VAT rate'),
      v: vat(a, pct(rateText, 'the VAT rate'), mode === 'remove'),
    };
  });
  return (
    <>
      <Inputs>
        <SelectField
          label="Amount is"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'add', label: 'Before VAT (add VAT)' },
            { value: 'remove', label: 'Including VAT (remove VAT)' },
          ]}
        />
        <NumberField label="Amount" value={amount} onChange={setAmount} />
        <NumberField
          label="VAT / sales tax rate (%)"
          value={rateText}
          onChange={setRate}
          hint="Kenya's standard VAT rate is 16%."
        />
      </Inputs>
      <Output
        outcome={outcome}
        render={({ a, v }) => (
          <>
            <StatTiles
              tiles={[
                { label: 'Net (before VAT)', value: fmtMoney(v.net) },
                { label: 'VAT', value: fmtMoney(v.vat) },
                { label: 'Gross (with VAT)', value: fmtMoney(v.gross) },
              ]}
            />
            <ResultTable
              rows={
                mode === 'add'
                  ? [
                      ['VAT', fmtMoney(v.vat), `=${a}*${rateText}%`],
                      ['Gross', fmtMoney(v.gross), `=${a}*(1+${rateText}%)`],
                    ]
                  : [
                      ['Net', fmtMoney(v.net), `=${a}/(1+${rateText}%)`],
                      ['VAT', fmtMoney(v.vat), `=${a}-${a}/(1+${rateText}%)`],
                    ]
              }
            />
          </>
        )}
      />
    </>
  );
}

export function PercentageCalculator() {
  const [from, setFrom] = useState('80');
  const [to, setTo] = useState('100');
  const [price, setPrice] = useState('5000');
  const [discounts, setDiscounts] = useState('20, 10');
  const change = attempt(() => {
    const a = num(from, 'the old value');
    const b = num(to, 'the new value');
    return { a, b, change: percentChange(a, b) };
  });
  const discount = attempt(() => {
    const p = num(price, 'the price');
    const ds = discounts
      .split(/[,\s]+/)
      .filter(Boolean)
      .map((d) => pct(d, 'each discount'));
    const final = applyDiscounts(p, ds);
    return { p, ds, final };
  });
  return (
    <>
      <Inputs>
        <NumberField label="Old value" value={from} onChange={setFrom} />
        <NumberField label="New value" value={to} onChange={setTo} />
      </Inputs>
      <Output
        outcome={change}
        render={({ a, b, change: c }) => (
          <>
            <StatTiles
              tiles={[
                { label: c >= 0 ? 'Increase' : 'Decrease', value: fmtPercent(Math.abs(c)) },
                { label: 'Difference', value: fmt(b - a, 6) },
              ]}
            />
            <ResultTable rows={[['Percent change', fmtPercent(c, 4), `=(${b}-${a})/ABS(${a})`]]} />
          </>
        )}
      />
      <Inputs>
        <NumberField label="Price" value={price} onChange={setPrice} />
        <TextField
          label="Discounts in order (%)"
          value={discounts}
          onChange={setDiscounts}
          rows={1}
          hint="e.g. 20, 10 for 20% off and then a further 10% off"
        />
      </Inputs>
      <Output
        outcome={discount}
        render={({ p, ds, final }) => (
          <>
            <StatTiles
              tiles={[
                { label: 'Price after discounts', value: fmtMoney(final) },
                { label: 'You save', value: fmtMoney(p - final) },
                { label: 'Total discount', value: fmtPercent(p === 0 ? 0 : 1 - final / p) },
              ]}
            />
            <ResultTable
              rows={[
                [
                  'Final price',
                  fmtMoney(final),
                  `=${p}${ds.map((d) => `*(1-${fmt(d * 100, 6)}%)`).join('')}`,
                ],
              ]}
            />
          </>
        )}
      />
    </>
  );
}

export function GrowthCalculator() {
  const [start, setStart] = useState('10000');
  const [end, setEnd] = useState('18000');
  const [years, setYears] = useState('5');
  const [inflation, setInflation] = useState('5');
  const outcome = attempt(() => {
    const s = num(start, 'the starting value');
    const e = num(end, 'the ending value');
    const y = num(years, 'the number of years');
    const g = cagr(s, e, y);
    const infl = pct(inflation, 'inflation');
    return { s, e, y, g, roi: roi(e, s), real: realReturn(g, infl) };
  });
  return (
    <>
      <Inputs>
        <NumberField label="Starting value (amount invested)" value={start} onChange={setStart} />
        <NumberField label="Ending value" value={end} onChange={setEnd} />
        <NumberField label="Years" value={years} onChange={setYears} />
        <NumberField label="Yearly inflation (%)" value={inflation} onChange={setInflation} />
      </Inputs>
      <Output
        outcome={outcome}
        render={(o) => {
          const xs = Array.from({ length: Math.max(2, Math.ceil(o.y) + 1) }, (_, i) =>
            Math.min(i, o.y),
          );
          return (
            <>
              <StatTiles
                tiles={[
                  { label: 'Total return (ROI)', value: fmtPercent(o.roi) },
                  { label: 'Yearly growth (CAGR)', value: fmtPercent(o.g) },
                  {
                    label: 'Real yearly return',
                    value: fmtPercent(o.real),
                    note: 'after inflation',
                  },
                ]}
              />
              <BarCompareChart
                title="Value at the end of each year at the CAGR"
                categories={xs.map((x) => `Y${fmt(x, 2)}`)}
                series={[{ name: 'Value', values: xs.map((x) => o.s * (1 + o.g) ** x) }]}
                compact
              />
              <ResultTable
                rows={[
                  ['CAGR', fmtPercent(o.g, 4), xl('RRI', o.y, o.s, o.e)],
                  ['ROI', fmtPercent(o.roi, 4), `=(${o.e}-${o.s})/${o.s}`],
                  [
                    'Real return',
                    fmtPercent(o.real, 4),
                    `=(1+${xl('RRI', o.y, o.s, o.e).slice(1)})/(1+${inflation}%)-1`,
                  ],
                ]}
              />
            </>
          );
        }}
      />
    </>
  );
}
