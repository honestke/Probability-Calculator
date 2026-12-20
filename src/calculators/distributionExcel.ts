/**
 * Excel formulas matching each distribution calculator's results.
 */
import { xl } from '../ui/excel';

type Params = Record<string, number>;

export interface DistributionFormulas {
  density: (x: number, p: Params) => string;
  cdf: (x: number, p: Params) => string;
  inverse?: (q: number, p: Params) => string;
}

const P = (p: Params, k: string) => p[k] as number;

export const EXCEL_FORMULAS: Record<string, DistributionFormulas> = {
  normal: {
    density: (x, p) => xl('NORM.DIST', x, P(p, 'mean'), P(p, 'sd'), false),
    cdf: (x, p) => xl('NORM.DIST', x, P(p, 'mean'), P(p, 'sd'), true),
    inverse: (q, p) => xl('NORM.INV', q, P(p, 'mean'), P(p, 'sd')),
  },
  'student-t': {
    density: (x, p) => xl('T.DIST', x, P(p, 'df'), false),
    cdf: (x, p) => xl('T.DIST', x, P(p, 'df'), true),
    inverse: (q, p) => xl('T.INV', q, P(p, 'df')),
  },
  'chi-square': {
    density: (x, p) => xl('CHISQ.DIST', x, P(p, 'df'), false),
    cdf: (x, p) => xl('CHISQ.DIST', x, P(p, 'df'), true),
    inverse: (q, p) => xl('CHISQ.INV', q, P(p, 'df')),
  },
  f: {
    density: (x, p) => xl('F.DIST', x, P(p, 'd1'), P(p, 'd2'), false),
    cdf: (x, p) => xl('F.DIST', x, P(p, 'd1'), P(p, 'd2'), true),
    inverse: (q, p) => xl('F.INV', q, P(p, 'd1'), P(p, 'd2')),
  },
  exponential: {
    density: (x, p) => xl('EXPON.DIST', x, P(p, 'rate'), false),
    cdf: (x, p) => xl('EXPON.DIST', x, P(p, 'rate'), true),
    inverse: (q, p) => `=-LN(1-${q})/${P(p, 'rate')}`,
  },
  uniform: {
    density: (_x, p) => `=1/(${P(p, 'max')}-${P(p, 'min')})`,
    cdf: (x, p) => `=MEDIAN(0, (${x}-${P(p, 'min')})/(${P(p, 'max')}-${P(p, 'min')}), 1)`,
    inverse: (q, p) => `=${P(p, 'min')}+${q}*(${P(p, 'max')}-${P(p, 'min')})`,
  },
  binomial: {
    density: (k, p) => xl('BINOM.DIST', k, P(p, 'n'), P(p, 'p'), false),
    cdf: (k, p) => xl('BINOM.DIST', k, P(p, 'n'), P(p, 'p'), true),
  },
  poisson: {
    density: (k, p) => xl('POISSON.DIST', k, P(p, 'lambda'), false),
    cdf: (k, p) => xl('POISSON.DIST', k, P(p, 'lambda'), true),
  },
  geometric: {
    // Excel counts failures before the first success, so trial k is k − 1 failures.
    density: (k, p) => xl('NEGBINOM.DIST', k - 1, 1, P(p, 'p'), false),
    cdf: (k, p) => xl('NEGBINOM.DIST', k - 1, 1, P(p, 'p'), true),
  },
  hypergeometric: {
    density: (k, p) => xl('HYPGEOM.DIST', k, P(p, 'n'), P(p, 'K'), P(p, 'N'), false),
    cdf: (k, p) => xl('HYPGEOM.DIST', k, P(p, 'n'), P(p, 'K'), P(p, 'N'), true),
  },
};
