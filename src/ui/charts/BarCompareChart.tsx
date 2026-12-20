import { fmt } from '../format';
import { roundedTop } from './CurveChart';
import { ChartFrame, HEIGHT, MARGIN, WIDTH, useTip } from './Frame';
import { compactLabel, linearScale, niceTicks, tickLabel } from './scale';

export interface BarSeries {
  name: string;
  values: readonly number[];
}

/**
 * Grouped bars for up to three series (e.g. observed vs expected counts).
 * Series take categorical colour slots 1-3 in fixed order.
 */
export function BarCompareChart({
  title,
  categories,
  series,
  caption,
  compact = false,
}: {
  title: string;
  categories: readonly string[];
  series: readonly BarSeries[];
  caption?: string;
  /** Money-style axis labels (12k, 1.5M). */
  compact?: boolean;
}) {
  const { tip, show, hide } = useTip();
  const shown = series.slice(0, 3);
  const values = shown.flatMap((s) => s.values);
  const peak = Math.max(...values, 1e-12) * 1.1;
  const floor = Math.min(0, ...values) * 1.1;
  const left = MARGIN.left + 30;
  const bottom = HEIGHT - MARGIN.bottom;
  const sy = linearScale([floor, peak], [bottom, MARGIN.top]);
  const base = sy(0);
  const label = compact ? compactLabel : tickLabel;
  const band = (WIDTH - MARGIN.right - left) / Math.max(1, categories.length);
  const gap = 2;
  const barW = Math.max(3, Math.min(40, (band * 0.75) / shown.length - gap));
  const groupW = shown.length * (barW + gap) - gap;

  return (
    <ChartFrame
      title={title}
      summary={`${title}: ${categories.length} categories, ${shown.map((s) => s.name).join(' and ')}.`}
      legend={shown.map((s, i) => ({
        label: s.name,
        kind: 'rect' as const,
        className: `mark-series-${i + 1}`,
      }))}
      tip={tip}
      caption={caption}
    >
      {niceTicks(floor, peak, 4).map((t) => (
        <g key={t} className="grid">
          <line x1={left} x2={WIDTH - MARGIN.right} y1={sy(t)} y2={sy(t)} />
          <text x={left - 6} y={sy(t) + 4} textAnchor="end">
            {label(t)}
          </text>
        </g>
      ))}
      {categories.map((cat, c) => {
        const gx = left + band * c + (band - groupW) / 2;
        return (
          <g key={cat}>
            {shown.map((s, i) => {
              const v = s.values[c] ?? 0;
              const x = gx + i * (barW + gap);
              const top = Math.min(sy(v), base);
              const h = Math.abs(base - sy(v));
              return (
                <path
                  key={s.name}
                  className={`mark-series-${i + 1} hoverable`}
                  d={v >= 0 ? roundedTop(x, top, barW, h) : roundedBottom(x, top, barW, h)}
                  onPointerEnter={() =>
                    show({ x: x + barW / 2, y: top, lines: [[fmt(v), `${s.name}, ${cat}`]] })
                  }
                  onPointerLeave={hide}
                />
              );
            })}
            <text
              className="cat-label"
              x={left + band * c + band / 2}
              y={bottom + 16}
              textAnchor="middle"
            >
              {cat}
            </text>
          </g>
        );
      })}
      <line className="baseline" x1={left} x2={WIDTH - MARGIN.right} y1={base} y2={base} />
    </ChartFrame>
  );
}

/** Bar hanging below the axis, rounded at the bottom (negative values). */
function roundedBottom(x: number, y: number, w: number, h: number): string {
  const r = Math.min(4, w / 2, h);
  return `M${x},${y} L${x},${y + h - r} Q${x},${y + h} ${x + r},${y + h} L${x + w - r},${y + h} Q${x + w},${y + h} ${x + w},${y + h - r} L${x + w},${y} Z`;
}
