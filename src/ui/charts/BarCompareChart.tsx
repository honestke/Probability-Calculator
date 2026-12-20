import { fmt } from '../format';
import { roundedTop } from './CurveChart';
import { ChartFrame, HEIGHT, MARGIN, WIDTH, useTip } from './Frame';
import { linearScale, niceTicks, tickLabel } from './scale';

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
}: {
  title: string;
  categories: readonly string[];
  series: readonly BarSeries[];
  caption?: string;
}) {
  const { tip, show, hide } = useTip();
  const shown = series.slice(0, 3);
  const peak = Math.max(...shown.flatMap((s) => s.values), 1e-12) * 1.1;
  const left = MARGIN.left + 30;
  const base = HEIGHT - MARGIN.bottom;
  const sy = linearScale([0, peak], [base, MARGIN.top]);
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
      {niceTicks(0, peak, 4).map((t) => (
        <g key={t} className="grid">
          <line x1={left} x2={WIDTH - MARGIN.right} y1={sy(t)} y2={sy(t)} />
          <text x={left - 6} y={sy(t) + 4} textAnchor="end">
            {tickLabel(t)}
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
              return (
                <path
                  key={s.name}
                  className={`mark-series-${i + 1} hoverable`}
                  d={roundedTop(x, sy(v), barW, base - sy(v))}
                  onPointerEnter={() =>
                    show({ x: x + barW / 2, y: sy(v), lines: [[fmt(v), `${s.name}, ${cat}`]] })
                  }
                  onPointerLeave={hide}
                />
              );
            })}
            <text
              className="cat-label"
              x={left + band * c + band / 2}
              y={base + 16}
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
