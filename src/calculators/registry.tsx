import type { ComponentType } from 'react';
import { AnovaCalculator, GoodnessOfFitCalculator, IndependenceCalculator } from './categorical';
import { DescriptiveStats, PercentileRankCalculator, ZScoreCalculator } from './descriptive';
import { DistributionCalculator } from './DistributionCalculator';
import { DISTRIBUTIONS } from './distributionConfigs';
import {
  MeanIntervalCalculator,
  ProportionIntervalCalculator,
  RegressionCalculator,
  SampleSizeCalculator,
} from './estimation';
import {
  BayesCalculator,
  CountingCalculator,
  ExpectedValueCalculator,
  TwoEventsCalculator,
} from './probability';
import {
  GroupComparisonCalculator,
  OneSampleTTestCalculator,
  PairedTTestCalculator,
  TwoSampleTTestCalculator,
} from './tests';
import { ProportionTestCalculator, ZTestCalculator } from './ztests';

export interface CalculatorEntry {
  id: string;
  title: string;
  category: Category;
  description: string;
  Component: ComponentType;
}

export const CATEGORIES = [
  'Descriptive statistics',
  'Probability',
  'Distributions',
  'Hypothesis tests',
  'Estimation & regression',
] as const;
export type Category = (typeof CATEGORIES)[number];

const entry = (
  id: string,
  title: string,
  category: Category,
  description: string,
  Component: ComponentType,
): CalculatorEntry => ({ id, title, category, description, Component });

export const CALCULATORS: readonly CalculatorEntry[] = [
  entry(
    'descriptive',
    'Descriptive statistics',
    'Descriptive statistics',
    'Mean, median, mode, standard deviation, quartiles, skewness and more.',
    DescriptiveStats,
  ),
  entry(
    'z-score',
    'Z-score',
    'Descriptive statistics',
    'Standardize a value and find its normal percentile.',
    ZScoreCalculator,
  ),
  entry(
    'percentile-rank',
    'Percentile rank',
    'Descriptive statistics',
    'Where a value falls within a data set.',
    PercentileRankCalculator,
  ),

  entry(
    'counting',
    'Permutations & combinations',
    'Probability',
    'nPr, nCr, factorials and selections with repetition.',
    CountingCalculator,
  ),
  entry(
    'two-events',
    'Probability of two events',
    'Probability',
    'And, or, not and conditional probabilities.',
    TwoEventsCalculator,
  ),
  entry(
    'bayes',
    "Bayes' theorem",
    'Probability',
    'Update a prior probability with new evidence.',
    BayesCalculator,
  ),
  entry(
    'expected-value',
    'Expected value',
    'Probability',
    'Mean and variance of a discrete random variable.',
    ExpectedValueCalculator,
  ),

  ...DISTRIBUTIONS.map((config) => {
    const Component = () => <DistributionCalculator config={config} />;
    Component.displayName = `Distribution(${config.id})`;
    return entry(config.id, config.title, 'Distributions', config.description, Component);
  }),

  entry(
    'one-sample-t',
    'One-sample t-test',
    'Hypothesis tests',
    'Compare a sample mean with a hypothesized value.',
    OneSampleTTestCalculator,
  ),
  entry(
    'two-sample-t',
    'Two-sample t-test',
    'Hypothesis tests',
    "Compare two independent means (Welch's or pooled).",
    TwoSampleTTestCalculator,
  ),
  entry(
    'paired-t',
    'Paired t-test',
    'Hypothesis tests',
    'Compare before/after or matched measurements.',
    PairedTTestCalculator,
  ),
  entry(
    'group-comparison',
    'Compare two groups (table)',
    'Hypothesis tests',
    'Paste two spreadsheet tables and t-test every column.',
    GroupComparisonCalculator,
  ),
  entry(
    'z-test',
    'One-sample z-test',
    'Hypothesis tests',
    'Test a mean when the population σ is known.',
    ZTestCalculator,
  ),
  entry(
    'proportion-test',
    'Proportion z-test',
    'Hypothesis tests',
    'One- or two-proportion z-tests.',
    ProportionTestCalculator,
  ),
  entry(
    'chi-square-gof',
    'Chi-square goodness of fit',
    'Hypothesis tests',
    'Do observed counts match the expected ones?',
    GoodnessOfFitCalculator,
  ),
  entry(
    'chi-square-independence',
    'Chi-square independence',
    'Hypothesis tests',
    'Are two categorical variables related?',
    IndependenceCalculator,
  ),
  entry(
    'anova',
    'One-way ANOVA',
    'Hypothesis tests',
    'Compare the means of three or more groups.',
    AnovaCalculator,
  ),

  entry(
    'ci-mean',
    'Confidence interval for a mean',
    'Estimation & regression',
    't or z interval from data or summary statistics.',
    MeanIntervalCalculator,
  ),
  entry(
    'ci-proportion',
    'Confidence interval for a proportion',
    'Estimation & regression',
    'Wilson score interval.',
    ProportionIntervalCalculator,
  ),
  entry(
    'sample-size',
    'Sample size',
    'Estimation & regression',
    'How many observations you need for a given margin of error.',
    SampleSizeCalculator,
  ),
  entry(
    'regression',
    'Correlation & regression',
    'Estimation & regression',
    'Pearson, Spearman and least-squares line.',
    RegressionCalculator,
  ),
];

export function findCalculator(id: string): CalculatorEntry | undefined {
  return CALCULATORS.find((c) => c.id === id);
}

export function searchCalculators(query: string): CalculatorEntry[] {
  const q = query.trim().toLowerCase();
  if (q === '') return [...CALCULATORS];
  return CALCULATORS.filter((c) =>
    `${c.title} ${c.description} ${c.category}`.toLowerCase().includes(q),
  );
}
