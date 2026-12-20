import { fmt } from '../format';
import { ChartFrame, HEIGHT, MARGIN, WIDTH, XAxis, useTip } from './Frame';
import { linearScale, niceTicks, tickLabel } from './scale';

interface ScatterProps {
  x: readonly number[];
  y: readonly number[];
  slope: number;
  intercept: number;
}

/** Scatter plot with the least-squares line. Each point has a 24px hover target. */
export function ScatterChart({ x, y, slope, intercept }: ScatterProps) {
  const { tip, show, hide } = useTip();
  const pad = (a: number, b: number) => (b - a || 1) * 0.08;
  const [x0, x1] = [Math.min(...x), Math.max(...x)];
  const [y0, y1] = [Math.min(...y), Math.max(...y)];
  const sx = linearScale(
    [x0 - pad(x0, x1), x1 + pad(x0, x1)],
    [MARGIN.left + 30, WIDTH - MARGIN.right],
  );
  const yLo = y0 - pad(y0, y1);
  const yHi = y1 + pad(y0, y1);
  const sy = linearScale([yLo, yHi], [HEIGHT - MARGIN.bottom, MARGIN.top]);
  const yTicks = niceTicks(yLo, yHi, 4);
  const lineX = [x0 - pad(x0, x1), x1 + pad(x0, x1)];

  return (
    <ChartFrame
      title="Scatter plot with regression line"
      summary={`${x.length} points with the fitted line y = ${fmt(intercept)} + ${fmt(slope)}x.`}
      legend={[
        { label: 'Data points', kind: 'dot', className: 'mark-dot' },
        { label: 'Least-squares line', kind: 'line', className: 'mark-line-2' },
      ]}
      tip={tip}
    >
      {yTicks.map((t) => (
        <g key={t} className="grid">
          <line x1={MARGIN.left + 30} x2={WIDTH - MARGIN.right} y1={sy(t)} y2={sy(t)} />
          <text x={MARGIN.left + 24} y={sy(t) + 4} textAnchor="end">
            {tickLabel(t)}
          </text>
        </g>
      ))}
      <line
        className="mark-line-2"
        x1={sx(lineX[0] as number)}
        x2={sx(lineX[1] as number)}
        y1={sy(intercept + slope * (lineX[0] as number))}
        y2={sy(intercept + slope * (lineX[1] as number))}
      />
      {x.map((xi, i) => {
        const yi = y[i] as number;
        return (
          <g
            key={i}
            onPointerEnter={() =>
              show({
                x: sx(xi),
                y: sy(yi),
                lines: [[`(${fmt(xi)}, ${fmt(yi)})`, `point ${i + 1}`]],
              })
            }
            onPointerLeave={hide}
          >
            <circle className="mark-dot" cx={sx(xi)} cy={sy(yi)} r={5} />
            <circle className="hit" cx={sx(xi)} cy={sy(yi)} r={12} />
          </g>
        );
      })}
      <XAxis
        ticks={niceTicks(x0, x1, 6)}
        scale={sx}
        y={HEIGHT - MARGIN.bottom}
        format={tickLabel}
        label="X"
      />
    </ChartFrame>
  );
}
