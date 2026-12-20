import { mean, quantile, standardDeviation } from '../../stats/descriptive';
import { normalPdf } from '../../stats/distributions';
import { fmt } from '../format';
import { roundedTop } from './CurveChart';
import { ChartFrame, MARGIN, WIDTH, XAxis, useTip } from './Frame';
import { histogramBins, linearScale, niceTicks, tickLabel } from './scale';

const H = 300;
const BOX_Y = H - MARGIN.bottom - 26;

/**
 * Histogram of the data with a fitted normal (bell) curve and a box plot
 * underneath. The curve is scaled to counts so both share one axis.
 */
export function HistogramChart({ data }: { data: readonly number[] }) {
  const { tip, show, hide } = useTip();
  const bins = histogramBins(data);
  const n = data.length;
  const first = bins[0];
  const last = bins[bins.length - 1];
  if (!first || !last || n < 2) return null;
  const m = mean(data);
  const sd = standardDeviation(data);
  const width = first.to - first.from;
  const lo = Math.min(first.from, sd > 0 ? m - 3.5 * sd : first.from);
  const hi = Math.max(last.to, sd > 0 ? m + 3.5 * sd : last.to);
  const fit = (x: number) => (sd > 0 ? normalPdf(x, m, sd) * n * width : 0);
  const peak = Math.max(...bins.map((b) => b.count), sd > 0 ? fit(m) : 0) * 1.1;
  const sx = linearScale([lo, hi], [MARGIN.left, WIDTH - MARGIN.right]);
  const plotBottom = BOX_Y - 20;
  const sy = linearScale([0, peak], [plotBottom, MARGIN.top]);
  const curve = Array.from({ length: 161 }, (_, i) => lo + ((hi - lo) * i) / 160);
  const [q1, med, q3] = [quantile(data, 0.25), quantile(data, 0.5), quantile(data, 0.75)];
  const [min, max] = [Math.min(...data), Math.max(...data)];

  return (
    <ChartFrame
      title="Distribution of your data"
      summary={`Histogram of ${n} values with a fitted normal curve (mean ${fmt(m)}, SD ${fmt(sd)}) and a box plot.`}
      legend={[
        { label: 'Your data', kind: 'rect', className: 'mark-bar' },
        { label: 'Normal curve fitted to your data', kind: 'line', className: 'mark-line' },
      ]}
      tip={tip}
      height={H}
      caption="The bell curve uses your sample's mean and standard deviation. Bars that follow it closely suggest roughly normal data."
    >
      <line
        className="baseline"
        x1={MARGIN.left}
        x2={WIDTH - MARGIN.right}
        y1={plotBottom}
        y2={plotBottom}
      />
      {bins.map((b) => {
        const x0 = sx(b.from) + 1;
        const w = Math.max(1, sx(b.to) - sx(b.from) - 2);
        const top = sy(b.count);
        return (
          <path
            key={b.from}
            className="mark-bar hoverable"
            d={roundedTop(x0, top, w, plotBottom - top)}
            onPointerEnter={() =>
              show({
                x: x0 + w / 2,
                y: top,
                lines: [[String(b.count), `values from ${fmt(b.from)} to ${fmt(b.to)}`]],
              })
            }
            onPointerLeave={hide}
          />
        );
      })}
      {sd > 0 && (
        <polyline
          className="mark-line"
          points={curve.map((x) => `${sx(x)},${sy(fit(x))}`).join(' ')}
        />
      )}
      <g
        className="boxplot hoverable"
        onPointerEnter={() =>
          show({
            x: sx(med),
            y: BOX_Y - 12,
            lines: [
              [fmt(min), 'minimum'],
              [fmt(q1), 'Q1'],
              [fmt(med), 'median'],
              [fmt(q3), 'Q3'],
              [fmt(max), 'maximum'],
            ],
          })
        }
        onPointerLeave={hide}
      >
        <line x1={sx(min)} x2={sx(q1)} y1={BOX_Y} y2={BOX_Y} />
        <line x1={sx(q3)} x2={sx(max)} y1={BOX_Y} y2={BOX_Y} />
        <line x1={sx(min)} x2={sx(min)} y1={BOX_Y - 6} y2={BOX_Y + 6} />
        <line x1={sx(max)} x2={sx(max)} y1={BOX_Y - 6} y2={BOX_Y + 6} />
        <rect x={sx(q1)} y={BOX_Y - 10} width={Math.max(2, sx(q3) - sx(q1))} height={20} rx={4} />
        <line className="median" x1={sx(med)} x2={sx(med)} y1={BOX_Y - 10} y2={BOX_Y + 10} />
      </g>
      <XAxis ticks={niceTicks(lo, hi, 7)} scale={sx} y={H - MARGIN.bottom} format={tickLabel} />
    </ChartFrame>
  );
}
