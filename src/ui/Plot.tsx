/**
 * Minimal SVG plot of a density (line) or mass function (bars), shading x ≤ marker.
 */
interface PlotProps {
  discrete: boolean;
  range: readonly [number, number];
  density: (x: number) => number;
  marker?: number;
}

const W = 560;
const H = 200;
const PAD = 24;

export function Plot({ discrete, range, density, marker }: PlotProps) {
  const [lo, hi] = range;
  if (!(hi > lo)) return null;
  const xs = discrete
    ? Array.from(
        { length: Math.min(200, Math.floor(hi) - Math.ceil(lo) + 1) },
        (_, i) => Math.ceil(lo) + i,
      )
    : Array.from({ length: 201 }, (_, i) => lo + ((hi - lo) * i) / 200);
  const ys = xs.map((x) => {
    const y = density(x);
    return Number.isFinite(y) ? y : 0;
  });
  const yMax = Math.max(...ys, 1e-12);
  const sx = (x: number) => PAD + ((x - lo) / (hi - lo || 1)) * (W - 2 * PAD);
  const sy = (y: number) => H - PAD - (y / yMax) * (H - 2 * PAD);
  const shaded = (x: number) => marker !== undefined && x <= marker;

  return (
    <svg className="plot" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Distribution plot">
      <line x1={PAD} x2={W - PAD} y1={H - PAD} y2={H - PAD} className="axis" />
      {discrete ? (
        xs.map((x, i) => {
          const bw = Math.max(2, ((W - 2 * PAD) / xs.length) * 0.7);
          return (
            <rect
              key={x}
              x={sx(x) - bw / 2}
              y={sy(ys[i] as number)}
              width={bw}
              height={H - PAD - sy(ys[i] as number)}
              className={shaded(x) ? 'bar shaded' : 'bar'}
            />
          );
        })
      ) : (
        <>
          {marker !== undefined && (
            <path
              className="area"
              d={
                `M${sx(lo)},${H - PAD} ` +
                xs
                  .map((x, i) => [x, ys[i] as number] as const)
                  .filter(([x]) => x <= marker)
                  .map(([x, y]) => `L${sx(x)},${sy(y)}`)
                  .join(' ') +
                ` L${sx(Math.min(marker, hi))},${H - PAD} Z`
              }
            />
          )}
          <polyline
            className="curve"
            points={xs.map((x, i) => `${sx(x)},${sy(ys[i] as number)}`).join(' ')}
          />
        </>
      )}
      <text x={PAD} y={H - 6} className="tick">
        {Number(lo.toFixed(2))}
      </text>
      <text x={W - PAD} y={H - 6} className="tick" textAnchor="end">
        {Number(hi.toFixed(2))}
      </text>
    </svg>
  );
}
