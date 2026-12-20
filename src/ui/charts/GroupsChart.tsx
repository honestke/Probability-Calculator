import { mean, standardDeviation } from '../../stats/descriptive';
import { tCritical } from '../../stats/intervals';
import { fmt } from '../format';
import { ChartFrame, HEIGHT, MARGIN, WIDTH, useTip } from './Frame';
import { linearScale, niceTicks, tickLabel } from './scale';

export interface Group {
  name: string;
  values: readonly number[];
}

/**
 * Strip plot: every value as a dot, plus each group's mean and 95% confidence
 * interval. Groups are separated by position, so they share one colour.
 */
export function GroupsChart({
  groups,
  title = 'Groups compared',
}: {
  groups: readonly Group[];
  title?: string;
}) {
  const { tip, show, hide } = useTip();
  const all = groups.flatMap((g) => g.values);
  const stats = groups.map((g) => {
    const m = mean(g.values);
    const half =
      g.values.length >= 2
        ? (tCritical(0.95, g.values.length - 1) * standardDeviation(g.values)) /
          Math.sqrt(g.values.length)
        : 0;
    return { m, lo: m - half, hi: m + half };
  });
  const lo = Math.min(...all, ...stats.map((s) => s.lo));
  const hi = Math.max(...all, ...stats.map((s) => s.hi));
  const pad = (hi - lo || 1) * 0.1;
  const left = MARGIN.left + 30;
  const sy = linearScale([lo - pad, hi + pad], [HEIGHT - MARGIN.bottom, MARGIN.top]);
  const band = (WIDTH - MARGIN.right - left) / groups.length;

  return (
    <ChartFrame
      title={title}
      summary={`${groups.length} groups: ${groups.map((g, i) => `${g.name} mean ${fmt(stats[i]?.m)}`).join(', ')}.`}
      legend={[
        { label: 'Individual values', kind: 'dot', className: 'mark-dot-soft' },
        { label: 'Mean with 95% CI', kind: 'line', className: 'mark-mean' },
      ]}
      tip={tip}
    >
      {niceTicks(lo - pad, hi + pad, 5).map((t) => (
        <g key={t} className="grid">
          <line x1={left} x2={WIDTH - MARGIN.right} y1={sy(t)} y2={sy(t)} />
          <text x={left - 6} y={sy(t) + 4} textAnchor="end">
            {tickLabel(t)}
          </text>
        </g>
      ))}
      {groups.map((g, gi) => {
        const cx = left + band * gi + band / 2;
        const s = stats[gi] as { m: number; lo: number; hi: number };
        return (
          <g key={g.name}>
            {g.values.map((v, i) => {
              // Deterministic jitter so dots with equal values do not hide each other.
              const jitter = (((i * 37) % 11) / 10 - 0.5) * Math.min(40, band * 0.4);
              return <circle key={i} className="mark-dot-soft" cx={cx + jitter} cy={sy(v)} r={4} />;
            })}
            <g
              className="hoverable"
              onPointerEnter={() =>
                show({
                  x: cx,
                  y: sy(s.hi),
                  lines: [
                    [fmt(s.m), `${g.name} mean`],
                    [`${fmt(s.lo)} to ${fmt(s.hi)}`, '95% CI'],
                    [String(g.values.length), 'values'],
                  ],
                })
              }
              onPointerLeave={hide}
            >
              <line className="mark-mean" x1={cx + 30} x2={cx + 30} y1={sy(s.lo)} y2={sy(s.hi)} />
              <line className="mark-mean" x1={cx + 24} x2={cx + 36} y1={sy(s.lo)} y2={sy(s.lo)} />
              <line className="mark-mean" x1={cx + 24} x2={cx + 36} y1={sy(s.hi)} y2={sy(s.hi)} />
              <circle className="mark-mean-dot" cx={cx + 30} cy={sy(s.m)} r={5} />
              <rect
                className="hit"
                x={cx - band / 2}
                y={MARGIN.top}
                width={band}
                height={HEIGHT - MARGIN.top - MARGIN.bottom}
              />
            </g>
            <text className="cat-label" x={cx} y={HEIGHT - MARGIN.bottom + 18} textAnchor="middle">
              {g.name}
            </text>
          </g>
        );
      })}
    </ChartFrame>
  );
}
