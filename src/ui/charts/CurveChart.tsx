import { type PointerEvent } from 'react';
import { fmt } from '../format';
import { ChartFrame, HEIGHT, MARGIN, WIDTH, XAxis, svgX, useTip, type LegendItem } from './Frame';
import { linearScale, niceTicks, tickLabel } from './scale';
import type { Region } from './testCurve';

export interface Marker {
  x: number;
  label: string;
}

interface CurveChartProps {
  title: string;
  density: (x: number) => number;
  range: readonly [number, number];
  discrete?: boolean;
  /** Areas to shade, e.g. P(X ≤ x) or a confidence interval. */
  regions?: readonly Region[];
  regionLabel?: string;
  /** Rejection regions drawn in the critical colour. */
  rejectRegions?: readonly Region[];
  markers?: readonly Marker[];
  xLabel?: string;
  caption?: string;
}

const SAMPLES = 240;

function inside(x: number, regions: readonly Region[] | undefined): boolean {
  return regions?.some((r) => x >= r.from - 1e-9 && x <= r.to + 1e-9) ?? false;
}

/**
 * A probability density (smooth curve) or mass function (bars) with shaded
 * regions, marker lines and a crosshair tooltip.
 */
export function CurveChart(props: CurveChartProps) {
  const {
    title,
    density,
    discrete = false,
    regions,
    regionLabel,
    rejectRegions,
    markers = [],
    xLabel,
    caption,
  } = props;
  const { tip, show, hide } = useTip();
  const [lo, hi] = props.range;
  const xs = samplePoints(lo, hi, discrete);
  const ys = xs.map((x) => {
    const y = density(x);
    return Number.isFinite(y) ? y : 0;
  });
  const yMax = Math.max(...ys, 1e-12) * 1.08;
  const pad = discrete ? 0.6 : 0;
  const sx = linearScale([lo - pad, hi + pad], [MARGIN.left, WIDTH - MARGIN.right]);
  const sy = linearScale([0, yMax], [HEIGHT - MARGIN.bottom, MARGIN.top]);
  const base = HEIGHT - MARGIN.bottom;
  const ticks = discrete && hi - lo <= 12 ? xs : niceTicks(lo, hi, 6);

  const area = (r: Region) => {
    const pts = xs
      .map((x, i) => [x, ys[i] as number] as const)
      .filter(([x]) => x >= r.from && x <= r.to);
    if (pts.length === 0) return '';
    const from = Math.max(lo, r.from);
    const to = Math.min(hi, r.to);
    return `M${sx(from)},${base} L${sx(from)},${sy(density(from) || 0)} ${pts.map(([x, y]) => `L${sx(x)},${sy(y)}`).join(' ')} L${sx(to)},${sy(density(to) || 0)} L${sx(to)},${base} Z`;
  };

  const onMove = (e: PointerEvent<SVGRectElement>) => {
    const px = svgX(e);
    let best = 0;
    xs.forEach((x, i) => {
      if (Math.abs(sx(x) - px) < Math.abs(sx(xs[best] as number) - px)) best = i;
    });
    const x = xs[best] as number;
    show({
      x: sx(x),
      y: sy(ys[best] as number),
      lines: [[fmt(ys[best] as number, 5), discrete ? `P(X = ${x})` : `f(${fmt(x, 3)})`]],
    });
  };

  const legend = buildLegend(discrete, regions, regionLabel, rejectRegions);
  const hoverX = tip ? tip.x : null;
  const bw = discrete
    ? Math.max(2, Math.min(28, (WIDTH - MARGIN.left - MARGIN.right) / (xs.length + 1.2) - 2))
    : 0;

  return (
    <ChartFrame
      title={title}
      summary={`${title}. ${caption ?? ''}`}
      legend={legend}
      tip={tip}
      caption={caption}
    >
      {discrete ? (
        xs.map((x, i) => {
          const y = ys[i] as number;
          const cls = inside(x, rejectRegions)
            ? 'mark-reject'
            : inside(x, regions)
              ? 'mark-area-strong'
              : 'mark-bar';
          const top = sy(y);
          const h = Math.max(0, base - top);
          return <path key={x} className={cls} d={roundedTop(sx(x) - bw / 2, top, bw, h)} />;
        })
      ) : (
        <>
          {regions?.map((r, i) => (
            <path key={`a${i}`} className="mark-area" d={area(r)} />
          ))}
          {rejectRegions?.map((r, i) => (
            <path key={`r${i}`} className="mark-reject" d={area(r)} />
          ))}
          <polyline
            className="mark-line"
            points={xs.map((x, i) => `${sx(x)},${sy(ys[i] as number)}`).join(' ')}
          />
        </>
      )}
      {markers.map((m) =>
        m.x >= lo - pad && m.x <= hi + pad ? (
          <g key={m.label} className="marker">
            <line x1={sx(m.x)} x2={sx(m.x)} y1={MARGIN.top} y2={base} />
            <text x={sx(m.x)} y={MARGIN.top - 4} textAnchor="middle">
              {m.label}
            </text>
          </g>
        ) : null,
      )}
      <XAxis ticks={ticks} scale={sx} y={base} format={tickLabel} label={xLabel} />
      {hoverX !== null && !discrete && (
        <line className="crosshair" x1={hoverX} x2={hoverX} y1={MARGIN.top} y2={base} />
      )}
      <rect
        className="hit"
        x={MARGIN.left}
        y={MARGIN.top}
        width={WIDTH - MARGIN.left - MARGIN.right}
        height={base - MARGIN.top}
        onPointerMove={onMove}
        onPointerLeave={hide}
      />
    </ChartFrame>
  );
}

/** Bar path with 4px rounded top corners and a square base on the axis. */
export function roundedTop(x: number, y: number, w: number, h: number): string {
  const r = Math.min(4, w / 2, h);
  return `M${x},${y + h} L${x},${y + r} Q${x},${y} ${x + r},${y} L${x + w - r},${y} Q${x + w},${y} ${x + w},${y + r} L${x + w},${y + h} Z`;
}

function buildLegend(
  discrete: boolean,
  regions: readonly Region[] | undefined,
  regionLabel: string | undefined,
  rejectRegions: readonly Region[] | undefined,
): LegendItem[] {
  const items: LegendItem[] = [
    discrete
      ? { label: 'Probability', kind: 'rect', className: 'mark-bar' }
      : { label: 'Density', kind: 'line', className: 'mark-line' },
  ];
  if (regions?.length)
    items.push({ label: regionLabel ?? 'Shaded area', kind: 'rect', className: 'mark-area' });
  if (rejectRegions?.length)
    items.push({ label: 'Rejection region', kind: 'rect', className: 'mark-reject' });
  return items;
}

/** Integer points for a mass function, or evenly spaced samples for a density. */
function samplePoints(lo: number, hi: number, discrete: boolean): number[] {
  if (discrete) {
    const count = Math.max(0, Math.min(400, Math.floor(hi) - Math.ceil(lo) + 1));
    return Array.from({ length: count }, (_, i) => Math.ceil(lo) + i);
  }
  return Array.from({ length: SAMPLES + 1 }, (_, i) => lo + ((hi - lo) * i) / SAMPLES);
}
