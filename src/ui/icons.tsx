import type { Category } from '../calculators/registry';

const PATHS: Record<Category, string> = {
  'Descriptive statistics': 'M3 13V8m4 5V4m4 9V7m4 6V2',
  Probability: 'M3 3h10v10H3zM6 6h.01M10 10h.01M10 6h.01M6 10h.01M8 8h.01',
  Distributions: 'M1 13c2.5 0 3-9 7-9s4.5 9 7 9',
  'Hypothesis tests': 'M2 8.5l3.5 3.5L14 3.5',
  'Estimation & regression': 'M2 13L14 3M3 9h.01M6 10h.01M8 6h.01M11 7h.01M12 4h.01',
  Finance: 'M8 1.5v13M11 4.5H6.5a2 2 0 000 4h3a2 2 0 010 4H5',
  Business: 'M2 5.5h12v8H2zM5.5 5.5V3.5h5v2M2 9h12',
};

export const CATEGORY_CLASS: Record<Category, string> = {
  'Descriptive statistics': 'cat-1',
  Probability: 'cat-2',
  Distributions: 'cat-3',
  'Hypothesis tests': 'cat-4',
  'Estimation & regression': 'cat-5',
  Finance: 'cat-6',
  Business: 'cat-7',
};

export function CategoryIcon({ category, size = 18 }: { category: Category; size?: number }) {
  return (
    <span className={`cat-icon ${CATEGORY_CLASS[category]}`} aria-hidden="true">
      <svg width={size} height={size} viewBox="0 0 16 16">
        <path
          d={PATHS[category]}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

export function Logo() {
  return (
    <span className="logo" aria-hidden="true">
      <svg width="20" height="20" viewBox="0 0 20 20">
        <path
          d="M2 16c3 0 3.5-11 8-11s5 11 8 11"
          fill="none"
          stroke="#fff"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}
