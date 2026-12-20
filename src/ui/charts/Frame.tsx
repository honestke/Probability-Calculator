import { useState, type PointerEvent, type ReactNode } from 'react';

export const WIDTH = 640;
export const HEIGHT = 260;
export const MARGIN = { top: 16, right: 20, bottom: 36, left: 20 };

export interface LegendItem {
  label: string;
  kind: 'line' | 'rect' | 'dot';
  className: string;
}

export interface Tip {
  x: number;
  y: number;
  lines: readonly (readonly [value: string, label: string])[];
}

/** Hover state shared by every chart; the tooltip is positioned in SVG units. */
export function useTip() {
  const [tip, setTip] = useState<Tip | null>(null);
  return { tip, show: setTip, hide: () => setTip(null) };
}

/** Converts a pointer event to x in SVG units (the SVG scales with its container). */
export function svgX(event: PointerEvent<SVGElement>): number {
  const svg = event.currentTarget.ownerSVGElement ?? (event.currentTarget as SVGSVGElement);
  const box = svg.getBoundingClientRect();
  return box.width > 0 ? ((event.clientX - box.left) / box.width) * WIDTH : 0;
}

interface FrameProps {
  title: string;
  summary: string;
  legend?: readonly LegendItem[];
  tip: Tip | null;
  height?: number;
  children: ReactNode;
  caption?: ReactNode;
}

export function ChartFrame({
  title,
  summary,
  legend,
  tip,
  height = HEIGHT,
  children,
  caption,
}: FrameProps) {
  return (
    <figure className="chart">
      <figcaption>
        <span className="chart-title">{title}</span>
        {legend && legend.length > 1 && (
          <span className="legend">
            {legend.map((item) => (
              <span key={item.label} className="legend-item">
                <svg width="16" height="10" aria-hidden="true">
                  {item.kind === 'line' ? (
                    <line x1="0" x2="16" y1="5" y2="5" className={item.className} />
                  ) : item.kind === 'dot' ? (
                    <circle cx="8" cy="5" r="4" className={item.className} />
                  ) : (
                    <rect x="2" y="0" width="12" height="10" rx="2" className={item.className} />
                  )}
                </svg>
                {item.label}
              </span>
            ))}
          </span>
        )}
      </figcaption>
      <div className="chart-body">
        <svg viewBox={`0 0 ${WIDTH} ${height}`} role="img" aria-label={summary}>
          {children}
        </svg>
        {tip && (
          <div
            className="tooltip"
            role="status"
            style={{
              left: `${(tip.x / WIDTH) * 100}%`,
              top: `${(tip.y / height) * 100}%`,
            }}
          >
            {tip.lines.map(([value, label]) => (
              <div key={label}>
                <strong>{value}</strong> <span>{label}</span>
              </div>
            ))}
          </div>
        )}
      </div>
      {caption && <p className="chart-caption">{caption}</p>}
    </figure>
  );
}

interface AxisProps {
  ticks: readonly number[];
  scale: (v: number) => number;
  y: number;
  format: (v: number) => string;
  label?: string;
}

export function XAxis({ ticks, scale, y, format, label }: AxisProps) {
  return (
    <g className="axis">
      <line x1={MARGIN.left} x2={WIDTH - MARGIN.right} y1={y} y2={y} />
      {ticks.map((t) => (
        <g key={t} transform={`translate(${scale(t)},${y})`}>
          <line y2="4" />
          <text y="16" textAnchor="middle">
            {format(t)}
          </text>
        </g>
      ))}
      {label && (
        <text x={WIDTH - MARGIN.right} y={y + 30} textAnchor="end" className="axis-label">
          {label}
        </text>
      )}
    </g>
  );
}
