import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ComponentType } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { findCalculator } from '../src/calculators/registry';
import { parseDatedFlows } from '../src/calculators/investment';
import { LineChart } from '../src/ui/charts/LineChart';
import { compactLabel } from '../src/ui/charts/scale';
import { ExportButton, toSheetData } from '../src/ui/ExportButton';
import { fmtMoney, pct } from '../src/ui/format';

const toFile = vi.fn(() => Promise.resolve());
const writer = vi.fn(() => ({ toFile }));
vi.mock('write-excel-file/browser', () => ({ default: writer }));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  toFile.mockClear();
  writer.mockClear();
});

function show(id: string) {
  const Component = findCalculator(id)?.Component as ComponentType;
  return render(<Component />);
}

function cell(label: string | RegExp) {
  const table = document.querySelector('table.results') as HTMLElement;
  return within(table).getByRole('rowheader', { name: label }).nextElementSibling as HTMLElement;
}

const type = (label: string | RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe('helpers', () => {
  it('formats money, percentages and compact ticks', () => {
    expect(fmtMoney(1234.5)).toBe('1,234.50');
    expect(fmtMoney(-2)).toBe('−2.00');
    expect(fmtMoney(Infinity)).toBe('∞');
    expect(pct('8%', 'x')).toBeCloseTo(0.08, 12);
    expect(compactLabel(950)).toBe('950');
    expect(compactLabel(12500)).toBe('12.5k');
    expect(compactLabel(-1_200_000)).toBe('-1.2M');
    expect(compactLabel(3e9)).toBe('3B');
  });

  it('parses dated cash flows with a heading row', () => {
    const r = parseDatedFlows('Date\tAmount\n2024-01-01\t-1,000\n\n31/12/2024\t1100');
    expect(r.values).toEqual([-1000, 1100]);
    expect(r.dates[1]?.toISOString().slice(0, 10)).toBe('2024-12-31');
    expect(() => parseDatedFlows('2024-01-01, -1\n2024-02-01, x')).toThrow('needs a date');
    expect(() => parseDatedFlows('2024-01-01, -1')).toThrow('at least two');
  });

  it('builds sheet data with a bold header and number formats', () => {
    const data = toSheetData({
      name: 'S',
      headers: ['A', 'B', 'C'],
      rows: [
        [1, 2.5, 'x'],
        [null, 3, null],
      ],
    });
    expect(data[0]?.[0]).toEqual({ value: 'A', fontWeight: 'bold' });
    expect(data[1]?.[0]).toMatchObject({ value: 1, format: '0' });
    expect(data[1]?.[1]).toMatchObject({ value: 2.5, format: '#,##0.00' });
    expect(data[1]?.[2]).toMatchObject({ value: 'x' });
    expect(data[2]?.[0]).toBeNull();
  });
});

describe('Excel download', () => {
  it('writes an .xlsx file and reports success', async () => {
    render(
      <ExportButton fileName="plan" sheets={[{ name: 'Plan', headers: ['P'], rows: [[1]] }]} />,
    );
    fireEvent.click(screen.getByRole('button', { name: /Download Excel/ }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('plan.xlsx'));
    expect(toFile).toHaveBeenCalledWith('plan.xlsx');
  });

  it('reports a failure', async () => {
    toFile.mockImplementationOnce(() => Promise.reject(new Error('disk')));
    render(<ExportButton fileName="plan" sheets={[{ name: 'Plan', headers: ['P'], rows: [] }]} />);
    fireEvent.click(screen.getByRole('button', { name: /Download Excel/ }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Could not create'));
  });
});

describe('LineChart', () => {
  it('shows every series at the hovered point and skips gaps', () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      width: 640,
      height: 260,
      right: 640,
      bottom: 260,
      toJSON: () => ({}),
    } as DOMRect);
    const { container } = render(
      <LineChart
        title="Lines"
        x={[1, 2, 3]}
        series={[
          { name: 'A', values: [1, 2, null], area: true },
          { name: 'B', values: [3, 2, 1] },
        ]}
        xLabel="Period"
        format={String}
      />,
    );
    const hit = container.querySelector('rect.hit') as Element;
    fireEvent.pointerMove(hit, { clientX: 620 });
    expect(screen.getByRole('status')).toHaveTextContent('1 B');
    expect(screen.getByRole('status')).not.toHaveTextContent(' A');
    fireEvent.pointerMove(hit, { clientX: 60 });
    expect(screen.getByRole('status')).toHaveTextContent('1 A');
    fireEvent.pointerLeave(hit);
    expect(screen.queryByRole('status')).toBeNull();
  });
});

describe('finance calculators', () => {
  it('loan: payment, schedule, extra payments and errors', () => {
    show('loan');
    expect(cell('Payment per period')).toHaveTextContent('2,091.10');
    expect(screen.getByText('=PMT(8%/12, 240, -250000)')).toBeInTheDocument();
    expect(document.querySelectorAll('.schedule tbody tr')).toHaveLength(240);
    type('Extra payment each period', '500');
    expect(screen.getByText('Paid off after')).toBeInTheDocument();
    type('Payments', '1');
    expect(screen.getByText('=PMT(8%, 20, -250000)')).toBeInTheDocument();
    type('Loan amount', '0');
    expect(screen.getByRole('alert')).toHaveTextContent('Loan amount');
  });

  it('time value of money solves each unknown', () => {
    show('tvm');
    expect(cell(/Payment/)).toHaveTextContent('-193.328');
    const solve = (v: string) => type('Solve for', v);
    solve('pv');
    expect(cell(/Present value/)).toHaveTextContent('10345');
    solve('fv');
    expect(screen.getByText(/=FV\(/)).toBeInTheDocument();
    solve('nper');
    expect(screen.getByText(/=NPER\(/)).toBeInTheDocument();
    solve('rate');
    expect(screen.getByText(/=RATE\(/)).toBeInTheDocument();
    type('Payments made at', '1');
    type('Number of periods', '');
    expect(screen.getByRole('alert')).toHaveTextContent('number of periods');
  });

  it('savings growth and rate conversion', () => {
    show('savings');
    expect(screen.getByText('Final balance', { selector: '.tile-label' })).toBeInTheDocument();
    expect(screen.getByText(/=FV\(10%\/12, 120, -5000, -10000\)/)).toBeInTheDocument();
    type('Years', '0');
    expect(screen.getByRole('alert')).toBeInTheDocument();
    cleanup();
    show('interest-rate');
    expect(cell(/Effective/)).toHaveTextContent('12.682503%');
    type('Convert', 'nominal');
    expect(screen.getByText('=NOMINAL(0.12, 12)')).toBeInTheDocument();
  });

  it('NPV, IRR and payback', () => {
    show('npv-irr');
    expect(cell('Net present value')).toHaveTextContent('6,698.93');
    expect(cell('Internal rate of return')).toHaveTextContent('15.0158%');
    expect(screen.getByText('Worth doing at this rate.')).toBeInTheDocument();
    type(/Cash flows/, '-100\n10\n10');
    expect(cell('Payback period')).toHaveTextContent('Never');
    expect(screen.getByText('Not worth doing at this rate.')).toBeInTheDocument();
    type(/Cash flows/, '100\n-10');
    expect(cell('Profitability index')).toHaveTextContent('—');
  });

  it('XNPV and XIRR match the Excel examples', () => {
    show('xnpv-xirr');
    expect(cell('XNPV')).toHaveTextContent('2,086.65');
    expect(cell('XIRR')).toHaveTextContent('37.3363%');
    type(/Dates and cash flows/, 'nonsense');
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('depreciation schedules for each method', () => {
    show('depreciation');
    expect(cell('Year 1 depreciation')).toHaveTextContent('180,000.00');
    for (const m of ['ddb', 'db', 'syd']) {
      type('Method', m);
      expect(screen.getByText(new RegExp(`=${m.toUpperCase()}\\(`))).toBeInTheDocument();
    }
    type('Useful life (years)', '2.5');
    expect(screen.getByRole('alert')).toHaveTextContent('whole number');
  });

  it('bond price and yield', () => {
    show('bond');
    expect(cell('Price')).toHaveTextContent('929.76');
    expect(screen.getByText('discount')).toBeInTheDocument();
    type('Find', 'yield');
    expect(cell('Yield to maturity')).toHaveTextContent('13.99');
    type('Market price', '1100');
    expect(screen.getByText('premium')).toBeInTheDocument();
    type('Market price', '1000');
    expect(screen.getByText('at par')).toBeInTheDocument();
  });
});

describe('business calculators', () => {
  it('break-even', () => {
    show('break-even');
    expect(cell('Break-even units')).toHaveTextContent('5,000');
    expect(cell('Units for target profit')).toHaveTextContent('7,000');
    type('Variable cost per unit', '30');
    expect(screen.getByRole('alert')).toHaveTextContent('never break even');
  });

  it('margin and markup in every mode', () => {
    show('pricing');
    expect(cell('Selling price')).toHaveTextContent('800.00');
    type('I know', 'markup');
    expect(cell('Selling price')).toHaveTextContent('750.00');
    type('I know', 'price');
    type('Selling price', '900');
    expect(cell('Gross margin')).toHaveTextContent('33.3333%');
    type('Cost per unit', '0');
    expect(cell('Markup')).toHaveTextContent('—');
  });

  it('VAT added and removed', () => {
    show('vat');
    expect(cell('Gross')).toHaveTextContent('1,160.00');
    type('Amount is', 'remove');
    expect(cell('Net')).toHaveTextContent('862.07');
  });

  it('percentage change and stacked discounts', () => {
    show('percentage');
    expect(cell('Percent change')).toHaveTextContent('25.0000%');
    expect(screen.getByText('Increase')).toBeInTheDocument();
    expect(screen.getAllByRole('table')[1]).toHaveTextContent('3,600.00');
    type('New value', '60');
    expect(screen.getByText('Decrease')).toBeInTheDocument();
    type('Price', '0');
    expect(screen.getByText('You save')).toBeInTheDocument();
    type('Old value', '0');
    expect(screen.getByRole('alert')).toHaveTextContent('undefined');
  });

  it('growth: CAGR, ROI and real return', () => {
    show('growth');
    expect(cell('CAGR')).toHaveTextContent('12.4746%');
    expect(cell('ROI')).toHaveTextContent('80.0000%');
    expect(screen.getByText('=RRI(5, 10000, 18000)')).toBeInTheDocument();
  });

  it('forecast, EOQ, customer value and ratios', () => {
    show('forecast');
    expect(cell('Next period forecast')).toHaveTextContent('233.378788');
    type('Periods to forecast', '0');
    expect(screen.getByRole('alert')).toBeInTheDocument();
    cleanup();
    show('eoq');
    expect(cell('Economic order quantity')).toHaveTextContent('948.6833');
    cleanup();
    show('clv');
    expect(cell('Lifetime value')).toHaveTextContent('14,142.86');
    expect(screen.getByText('healthy (3 or more)')).toBeInTheDocument();
    type(/Cost to win/, '6000');
    expect(screen.getByText('below the usual 3 : 1 target')).toBeInTheDocument();
    type(/Cost to win/, '0');
    expect(screen.queryByText(/LTV : CAC/)).toBeNull();
    cleanup();
    show('ratios');
    expect(cell('Current ratio')).toHaveTextContent('2');
    expect(cell('Return on equity (ROE)')).toHaveTextContent('20.00%');
    type('Current liabilities', '0');
    expect(cell('Current ratio')).toHaveTextContent('—');
    type('Inventory', '');
    expect(screen.getByRole('alert')).toHaveTextContent('inventory');
  });
});
