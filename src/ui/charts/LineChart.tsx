import { type PointerEvent } from 'react';
import { ChartFrame, HEIGHT, MARGIN, WIDTH, XAxis, svgX, useTip } from './Frame';
import { compactLabel, linearScale, niceTicks } from './scale';

export interface LineSeries {
  name: string;
  values: readonly (number | null)[];
  /** Fill the area under the line (first series only looks right). */
  area?: boolean;
}

interface LineChartProps {
  title: string;
  x: readonly number[];
  series: readonly LineSeries[];
  xLabel?: string;
  format: (v: number) => string;
  xFormat?: (v: number) => string;
  caption?: string;
}

const LEFT = MARGIN.left + 34;

/**
 * Up to three lines over a shared x axis (balances, forecasts), with a
 * crosshair tooltip that lists every series at the hovered point.
 */
export function LineChart({
  title,
  x,
  series,
  xLabel,
  format,
  xFormat = String,
  caption,
}: LineChartProps) {
  const { tip, show, hide } = useTip();
  const shown = series.slice(0, 3);
  const all = shown.flatMap((s) =>
    s.values.filter((v): v is number => v !== null && Number.isFinite(v)),
  );
  const lo = Math.min(0, ...all);
  const hi = Math.max(...all, lo + 1e-9);
  const pad = (hi - lo) * 0.06;
  const x0 = x[0] ?? 0;
  const x1 = x[x.length - 1] ?? 1;
  const sx = linearScale([x0, x1], [LEFT, WIDTH - MARGIN.right]);
  const sy = linearScale([lo, hi + pad], [HEIGHT - MARGIN.bottom, MARGIN.top]);
  const base = HEIGHT - MARGIN.bottom;

  const path = (values: readonly (number | null)[]) =>
    values
      .map((v, i) => (v === null ? null : `${sx(x[i] as number)},${sy(v)}`))
      .filter((p): p is string => p !== null)
      .join(' ');

  const onMove = (e: PointerEvent<SVGRectElement>) => {
    const px = svgX(e);
    let best = 0;
    x.forEach((xv, i) => {
      if (Math.abs(sx(xv) - px) < Math.abs(sx(x[best] as number) - px)) best = i;
    });
    const xv = x[best] as number;
    const lines = shown
      .map((s) => [s.values[best], s.name] as const)
      .filter((l): l is readonly [number, string] => typeof l[0] === 'number')
      .map(([v, name]) => [format(v), name] as const);
    const firstValue = shown[0]?.values[best];
    show({
      x: sx(xv),
      y: sy(typeof firstValue === 'number' ? firstValue : hi),
      lines: [...lines, [xFormat(xv), xLabel ?? 'x']],
    });
  };

  return (
    <ChartFrame
      title={title}
      summary={`${title}: ${shown.map((s) => s.name).join(', ')} over ${x.length} points.`}
      legend={shown.map((s, i) => ({
        label: s.name,
        kind: 'line' as const,
        className: `line-series-${i + 1}`,
      }))}
      tip={tip}
      caption={caption}
    >
      {niceTicks(lo, hi + pad, 4).map((t) => (
        <g key={t} className="grid">
          <line x1={LEFT} x2={WIDTH - MARGIN.right} y1={sy(t)} y2={sy(t)} />
          <text x={LEFT - 6} y={sy(t) + 4} textAnchor="end">
            {compactLabel(t)}
          </text>
        </g>
      ))}
      {shown.map((s, i) =>
        s.area ? (
          <polygon
            key={`area-${s.name}`}
            className={`area-series-${i + 1}`}
            points={`${sx(x0)},${sy(Math.max(lo, 0))} ${path(s.values)} ${sx(x1)},${sy(Math.max(lo, 0))}`}
          />
        ) : null,
      )}
      {shown.map((s, i) => (
        <polyline key={s.name} className={`line-series-${i + 1}`} points={path(s.values)} />
      ))}
      <XAxis
        ticks={niceTicks(x0, x1, 6).filter((t) => Number.isInteger(t) || x1 - x0 < 6)}
        scale={sx}
        y={base}
        format={xFormat}
        label={xLabel}
      />
      {tip && <line className="crosshair" x1={tip.x} x2={tip.x} y1={MARGIN.top} y2={base} />}
      <rect
        className="hit"
        x={LEFT}
        y={MARGIN.top}
        width={WIDTH - MARGIN.right - LEFT}
        height={base - MARGIN.top}
        onPointerMove={onMove}
        onPointerLeave={hide}
      />
    </ChartFrame>
  );
}
