import { useState } from 'react';
import { effect, nominal, pv, rate } from '../finance/tvm';
import { xl } from '../ui/excel';
import { Inputs, NumberField, Output, ResultTable, SelectField, StatTiles } from '../ui/fields';
import { attempt, fmt, fmtMoney, fmtPercent, num, pct } from '../ui/format';
import { FREQUENCIES, type Frequency } from './financeShared';

export function InterestRateCalculator() {
  const [mode, setMode] = useState<'effective' | 'nominal'>('effective');
  const [value, setValue] = useState('12');
  const [freq, setFreq] = useState<Frequency>('12');
  const outcome = attempt(() => {
    const r = pct(value, 'the rate');
    const k = Number(freq);
    return mode === 'effective'
      ? { result: effect(r, k), label: 'Effective annual rate (APY)', formula: xl('EFFECT', r, k) }
      : { result: nominal(r, k), label: 'Nominal annual rate (APR)', formula: xl('NOMINAL', r, k) };
  });
  return (
    <>
      <Inputs>
        <SelectField
          label="Convert"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'effective', label: 'Nominal (APR) → effective (APY)' },
            { value: 'nominal', label: 'Effective (APY) → nominal (APR)' },
          ]}
        />
        <NumberField
          label={mode === 'effective' ? 'Nominal annual rate (%)' : 'Effective annual rate (%)'}
          value={value}
          onChange={setValue}
        />
        <SelectField label="Compounding" value={freq} onChange={setFreq} options={FREQUENCIES} />
      </Inputs>
      <Output
        outcome={outcome}
        render={({ result, label, formula }) => (
          <>
            <StatTiles tiles={[{ label, value: fmtPercent(result, 4) }]} />
            <ResultTable rows={[[label, fmtPercent(result, 6), formula]]} />
          </>
        )}
      />
    </>
  );
}
export function BondCalculator() {
  const [mode, setMode] = useState<'price' | 'yield'>('price');
  const [face, setFace] = useState('1000');
  const [coupon, setCoupon] = useState('12');
  const [years, setYears] = useState('5');
  const [freq, setFreq] = useState<Frequency>('2');
  const [ytm, setYtm] = useState('14');
  const [price, setPrice] = useState('930');
  const outcome = attempt(() => {
    const f = num(face, 'the face value');
    const k = Number(freq);
    const n = Math.round(num(years, 'the years to maturity') * k);
    const c = (f * pct(coupon, 'the coupon rate')) / k;
    if (mode === 'price') {
      const y = pct(ytm, 'the yield to maturity');
      const p = -pv(y / k, n, c, f);
      return {
        p,
        y,
        c,
        k,
        n,
        f,
        formula: `=-PV(${fmt(y * 100, 6)}%/${k}, ${n}, ${fmt(c, 8)}, ${f})`,
      };
    }
    const p = num(price, 'the price');
    const y = rate(n, c, -p, f) * k;
    return { p, y, c, k, n, f, formula: `=RATE(${n}, ${fmt(c, 8)}, ${-p}, ${f})*${k}` };
  });
  return (
    <>
      <Inputs>
        <SelectField
          label="Find"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'price', label: 'Price from yield' },
            { value: 'yield', label: 'Yield to maturity from price' },
          ]}
        />
        <NumberField label="Face (par) value" value={face} onChange={setFace} />
        <NumberField label="Annual coupon rate (%)" value={coupon} onChange={setCoupon} />
        <NumberField label="Years to maturity" value={years} onChange={setYears} />
        <SelectField
          label="Coupons paid"
          value={freq}
          onChange={setFreq}
          options={FREQUENCIES.filter((o) => o.value !== '52')}
        />
        {mode === 'price' ? (
          <NumberField label="Yield to maturity (%)" value={ytm} onChange={setYtm} />
        ) : (
          <NumberField label="Market price" value={price} onChange={setPrice} />
        )}
      </Inputs>
      <Output
        outcome={outcome}
        render={(o) => (
          <>
            <StatTiles
              tiles={[
                {
                  label: 'Price',
                  value: fmtMoney(o.p),
                  note: o.p > o.f ? 'premium' : o.p < o.f ? 'discount' : 'at par',
                },
                { label: 'Yield to maturity', value: fmtPercent(o.y, 3) },
                { label: 'Current yield', value: fmtPercent((o.c * o.k) / o.p, 3) },
              ]}
            />
            <ResultTable
              rows={[
                [
                  mode === 'price' ? 'Price' : 'Yield to maturity',
                  mode === 'price' ? fmtMoney(o.p) : fmtPercent(o.y, 4),
                  o.formula,
                ],
                ['Coupon per payment', fmtMoney(o.c)],
                ['Number of coupons', String(o.n)],
              ]}
            />
          </>
        )}
      />
    </>
  );
}
