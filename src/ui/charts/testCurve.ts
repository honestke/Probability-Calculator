/**
 * Describes the null distribution of a hypothesis test so it can be drawn as a
 * curve with the rejection region shaded and the observed statistic marked.
 */
import {
  chiSquareInv,
  chiSquarePdf,
  fInv,
  fPdf,
  normalInv,
  normalPdf,
  tInv,
  tPdf,
} from '../../stats/distributions';
import type { Alternative, TestResult } from '../../stats/hypothesis';

export interface Region {
  from: number;
  to: number;
}

export interface CurveSpec {
  label: string;
  density: (x: number) => number;
  range: readonly [number, number];
  regions: Region[];
  marker: number;
}

function symmetricSpec(
  label: string,
  density: (x: number) => number,
  inv: (p: number) => number,
  stat: number,
  alpha: number,
  alternative: Alternative,
): CurveSpec {
  const edge = Math.max(4, Math.abs(stat) * 1.15);
  const range = [-edge, edge] as const;
  let regions: Region[];
  if (alternative === 'less') regions = [{ from: -edge, to: inv(alpha) }];
  else if (alternative === 'greater') regions = [{ from: inv(1 - alpha), to: edge }];
  else {
    const c = inv(1 - alpha / 2);
    regions = [
      { from: -edge, to: -c },
      { from: c, to: edge },
    ];
  }
  return { label, density, range, regions, marker: stat };
}

/**
 * Curve for a test result. ANOVA uses the within-groups df stored in details.
 * Chi-square and F tests are right-tailed by construction.
 */
export function testCurve(result: TestResult, alternative: Alternative = 'two-sided'): CurveSpec {
  const { statistic: stat, alpha, df } = result;
  switch (result.statisticLabel) {
    case 'z':
      return symmetricSpec(
        'Standard normal (null)',
        (x) => normalPdf(x),
        (p) => normalInv(p),
        stat,
        alpha,
        alternative,
      );
    case 't': {
      const d = df as number;
      return symmetricSpec(
        `t distribution, df = ${Number(d.toFixed(2))}`,
        (x) => tPdf(x, d),
        (p) => tInv(p, d),
        stat,
        alpha,
        alternative,
      );
    }
    case 'χ²': {
      const d = df as number;
      const crit = chiSquareInv(1 - alpha, d);
      const hi = Math.max(crit, stat, d + 4 * Math.sqrt(2 * d)) * 1.15;
      return {
        label: `Chi-square distribution, df = ${d}`,
        density: (x) => chiSquarePdf(x, d),
        range: [0, hi],
        regions: [{ from: crit, to: hi }],
        marker: stat,
      };
    }
    case 'F': {
      const d1 = df as number;
      const d2 = result.details['Within-groups df'] as number;
      const crit = fInv(1 - alpha, d1, d2);
      const hi = Math.max(crit, stat, 4) * 1.15;
      return {
        label: `F distribution, df = ${d1}, ${d2}`,
        density: (x) => fPdf(x, d1, d2),
        range: [0, hi],
        regions: [{ from: crit, to: hi }],
        marker: stat,
      };
    }
  }
}
