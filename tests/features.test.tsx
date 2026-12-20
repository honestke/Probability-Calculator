import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import { CurveChart } from '../src/ui/charts/CurveChart';
import { HistogramChart } from '../src/ui/charts/HistogramChart';
import { ScatterChart } from '../src/ui/charts/ScatterChart';
import { BarCompareChart } from '../src/ui/charts/BarCompareChart';
import { GroupsChart } from '../src/ui/charts/GroupsChart';

function go(id: string) {
  act(() => {
    window.location.hash = `#/${id}`;
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  });
}

/** jsdom has no layout, so give SVGs a size for pointer-to-chart conversion. */
function stubLayout() {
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
}

beforeEach(() => {
  window.location.hash = '';
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('charts', () => {
  it('curve chart shows a crosshair tooltip and hides it on leave', () => {
    stubLayout();
    const { container } = render(
      <CurveChart
        title="Bell"
        density={(x) => Math.exp((-x * x) / 2)}
        range={[-3, 3]}
        regions={[{ from: -3, to: 0 }]}
        markers={[
          { x: 0, label: 'x = 0' },
          { x: 99, label: 'off-chart' },
        ]}
      />,
    );
    const hit = container.querySelector('rect.hit') as Element;
    fireEvent.pointerMove(hit, { clientX: 320 });
    expect(screen.getByRole('status')).toHaveTextContent('f(0)');
    expect(container.querySelector('.crosshair')).not.toBeNull();
    expect(screen.queryByText('off-chart')).toBeNull();
    fireEvent.pointerLeave(hit);
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('discrete curve chart reads P(X = k) and colours rejected bars', () => {
    stubLayout();
    const { container } = render(
      <CurveChart
        title="Mass"
        discrete
        density={(k) => (k >= 0 && k <= 4 ? 0.2 : 0)}
        range={[0, 4]}
        rejectRegions={[{ from: 4, to: 4 }]}
      />,
    );
    expect(container.querySelectorAll('path.mark-reject')).toHaveLength(1);
    fireEvent.pointerMove(container.querySelector('rect.hit') as Element, { clientX: 630 });
    expect(screen.getByRole('status')).toHaveTextContent('P(X = 4)');
    expect(screen.getByText('Rejection region')).toBeInTheDocument();
  });

  it('histogram shows bin counts, the box plot summary and a fitted curve', () => {
    const { container } = render(<HistogramChart data={[2, 4, 4, 4, 5, 5, 7, 9]} />);
    expect(container.querySelector('polyline.mark-line')).not.toBeNull();
    fireEvent.pointerEnter(container.querySelector('path.mark-bar') as Element);
    expect(screen.getByRole('status')).toHaveTextContent(/values from/);
    fireEvent.pointerLeave(container.querySelector('path.mark-bar') as Element);
    fireEvent.pointerEnter(container.querySelector('.boxplot') as Element);
    expect(screen.getByRole('status')).toHaveTextContent('median');
    fireEvent.pointerLeave(container.querySelector('.boxplot') as Element);
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('histogram handles constant data and skips tiny samples', () => {
    const { container } = render(<HistogramChart data={[3, 3, 3]} />);
    expect(container.querySelector('polyline.mark-line')).toBeNull();
    cleanup();
    const single = render(<HistogramChart data={[3]} />);
    expect(single.container.querySelector('figure')).toBeNull();
  });

  it('scatter, bar and group charts expose values on hover', () => {
    const scatter = render(
      <ScatterChart x={[1, 2, 3]} y={[2, 4, 5]} slope={1.5} intercept={0.67} />,
    );
    fireEvent.pointerEnter(scatter.container.querySelector('circle.hit')?.parentElement as Element);
    expect(screen.getByRole('status')).toHaveTextContent('(1, 2)');
    fireEvent.pointerLeave(scatter.container.querySelector('circle.hit')?.parentElement as Element);
    cleanup();

    const bars = render(
      <BarCompareChart
        title="Counts"
        categories={['a', 'b']}
        series={[
          { name: 'Observed', values: [3, 5] },
          { name: 'Expected', values: [4, 4] },
        ]}
      />,
    );
    fireEvent.pointerEnter(bars.container.querySelector('path.mark-series-2') as Element);
    expect(screen.getByRole('status')).toHaveTextContent('Expected, a');
    fireEvent.pointerLeave(bars.container.querySelector('path.mark-series-2') as Element);
    cleanup();

    const groups = render(
      <GroupsChart
        groups={[
          { name: 'G1', values: [1, 2, 3] },
          { name: 'G2', values: [5] },
        ]}
      />,
    );
    fireEvent.pointerEnter(groups.container.querySelector('g.hoverable') as Element);
    expect(screen.getByRole('status')).toHaveTextContent('G1 mean');
    fireEvent.pointerLeave(groups.container.querySelector('g.hoverable') as Element);
    expect(screen.queryByRole('status')).toBeNull();
  });
});

describe('Excel and CSV import', () => {
  function upload(file: File) {
    const input = screen.getAllByTestId('file-input')[0] as HTMLInputElement;
    fireEvent.change(input, { target: { files: [file] } });
  }

  it('imports a CSV column and lets the user switch columns', async () => {
    render(<App />);
    go('descriptive');
    upload(new File(['Score,Hours\n10,1\n20,2\n30,3'], 'class.csv'));
    await waitFor(() => expect(screen.getByLabelText('Data')).toHaveValue('10\n20\n30'));
    expect(screen.getByRole('status')).toHaveTextContent('Imported “Score” from class.csv');
    fireEvent.change(screen.getByLabelText('Column to use'), { target: { value: '1' } });
    expect(screen.getByLabelText('Data')).toHaveValue('1\n2\n3');
  });

  it('imports a whole table for the group comparison', async () => {
    render(<App />);
    go('group-comparison');
    upload(new File(['A\tB\n1\t2\n3\t4'], 'g1.tsv'));
    await waitFor(() =>
      expect(screen.getByLabelText('Group 1 table')).toHaveValue('A\tB\n1\t2\n3\t4'),
    );
  });

  it('reports unsupported, empty and text-only files', async () => {
    render(<App />);
    go('descriptive');
    upload(new File(['x'], 'old.xls'));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('.xlsx'));
    upload(new File(['name\nAmina\nBrian'], 'names.csv'));
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('No column with only numbers'),
    );
    go('group-comparison');
    upload(new File([''], 'empty.csv'));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('The file is empty'));
  });

  it('ignores a cancelled file dialog', () => {
    render(<App />);
    go('descriptive');
    fireEvent.change(screen.getAllByTestId('file-input')[0] as HTMLInputElement, {
      target: { files: [] },
    });
    expect(screen.queryByRole('status')).toBeNull();
  });
});

describe('Excel formulas', () => {
  it('copies a formula to the clipboard', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<App />);
    go('descriptive');
    const table = document.querySelector('table.results') as HTMLElement;
    fireEvent.click(within(table).getByRole('button', { name: /=AVERAGE\(A:A\)/ }));
    expect(writeText).toHaveBeenCalledWith('=AVERAGE(A:A)');
    await waitFor(() => expect(within(table).getByText('Copied')).toBeInTheDocument());
  });

  it('shows Excel formulas on distributions and tests', () => {
    render(<App />);
    go('binomial');
    expect(screen.getByText('=BINOM.DIST(3, 10, 0.4, FALSE)')).toBeInTheDocument();
    go('paired-t');
    expect(screen.getByText('=T.TEST(A:A, B:B, 2, 1)')).toBeInTheDocument();
    go('geometric');
    expect(screen.getByText('=NEGBINOM.DIST(2, 1, 0.2, FALSE)')).toBeInTheDocument();
  });
});

describe('verdicts and notes', () => {
  it('explains significant and non-significant results', () => {
    render(<App />);
    go('two-sample-t');
    expect(screen.getByText('Significant result.')).toBeInTheDocument();
    expect(screen.getByText(/Welch–Satterthwaite/)).toBeInTheDocument();
    go('z-test');
    expect(screen.getByText('Not significant.')).toBeInTheDocument();
  });

  it('switches proportion and interval inputs', () => {
    render(<App />);
    go('ci-mean');
    fireEvent.change(screen.getByLabelText('Input'), { target: { value: 'summary' } });
    expect(screen.getByText('=CONFIDENCE.T(0.05, 10, 25)')).toBeInTheDocument();
    go('chi-square-independence');
    fireEvent.change(screen.getByLabelText('Contingency table (one row per line)'), {
      target: { value: '1 2\n3 4\n5 6\n7 8' },
    });
    expect(screen.queryByText('Counts by column, one colour per row')).toBeNull();
  });
});
