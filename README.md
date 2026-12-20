# Stats Toolkit

An all-in-one statistics and probability calculator website. It has 30 calculators
in one place, results update as you type, and every calculation runs in the browser
with no server and no data upload.

- **Live charts:** bell curves with shaded areas, rejection regions with your test
  statistic marked, histograms with a fitted normal curve and box plot, scatter plots
  with the regression line, and group comparisons. Hover any chart to read values.
- **Excel & CSV import:** load a column or a whole table from `.xlsx`, `.csv` or `.tsv` files.
- **Excel formulas:** key results show the Excel formula that reproduces them, with a
  copy button, so any number can be checked in a spreadsheet.

| Area                    | Calculators                                                                                                                                                                   |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Descriptive statistics  | Summary statistics (mean, median, mode, SD, quartiles, skewness, kurtosis…), z-score, percentile rank                                                                         |
| Probability             | Permutations & combinations, two-event probability (and/or/conditional), Bayes' theorem, expected value                                                                       |
| Distributions           | Normal, Student t, chi-square, F, exponential, uniform, binomial, Poisson, geometric, hypergeometric                                                                          |
| Hypothesis tests        | One-sample, two-sample (Welch or pooled) and paired t-tests, two-group table comparison, z-test, proportion tests, chi-square goodness of fit and independence, one-way ANOVA |
| Estimation & regression | Confidence intervals for a mean or proportion, sample size, Pearson/Spearman correlation, linear regression                                                                   |

## Quick start

Requirements: Node.js 20 or newer (the version used in CI is in `.nvmrc`).

```bash
npm ci          # install exact locked dependencies
npm run dev     # start the dev server at http://localhost:5173
```

Or with Docker, with no Node install needed:

```bash
docker compose up --build   # serves the built site at http://localhost:8080
```

No environment variables, API keys or external services are needed.

## Scripts

| Command            | What it does                                                |
| ------------------ | ----------------------------------------------------------- |
| `npm run dev`      | Dev server with hot reload                                  |
| `npm run build`    | Typecheck and build the static site into `dist/`            |
| `npm run preview`  | Serve the production build locally                          |
| `npm test`         | Run the test suite once                                     |
| `npm run coverage` | Run tests with coverage; fails below the thresholds         |
| `npm run lint`     | ESLint (TypeScript strict rules, React hooks, size limits)  |
| `npm run format`   | Format everything with Prettier                             |
| `npm run check`    | Everything CI runs: typecheck, lint, format check, coverage |

## Architecture

```
src/
  stats/         Pure math, no DOM or React. Every function is unit tested.
    special.ts        log-gamma, incomplete gamma/beta, erf, root finding
    distributions.ts  pdf/pmf, cdf and inverse for 10 distributions
    descriptive.ts    summary statistics, quantiles, shape, z-scores
    hypothesis.ts     t, z, proportion, chi-square and ANOVA tests
    intervals.ts      confidence intervals and sample-size planning
    regression.ts     correlation and least-squares regression
    probability.ts    counting rules, two-event rules, Bayes, expected value
    parse.ts          turns pasted text and spreadsheet tables into numbers
  ui/            Shared React pieces: form fields, result table, formatting, Excel formulas
    charts/           SVG charts (curve, histogram, scatter, bars, groups) and their math
    spreadsheet.ts    Excel and CSV reading
  calculators/   One React component per calculator, plus registry.tsx listing them all
  App.tsx        Layout, search and hash routing (#/normal, #/anova, …)
tests/           Vitest unit tests for stats/ and UI tests for every calculator
```

To add a calculator, write its math in `src/stats/` with tests, then add a component in
`src/calculators/` and an entry in `registry.tsx`. The UI smoke test picks up every
registry entry automatically.

### Accuracy and Excel

Expected values in the tests come from SciPy 1.18, and most are checked to 10 or more
decimal places. `tests/excel.test.ts` checks the same results against the values Excel's
functions return (STDEV.S, QUARTILE.INC, SKEW, KURT, PERCENTRANK.INC, NORM.DIST,
T.TEST, CONFIDENCE.T and others). Notes on the methods:

- Welch's t-test keeps the fractional Welch–Satterthwaite degrees of freedom.
- Proportion intervals use the Wilson score method, which stays reliable near 0 and 1.
- Quantiles use linear interpolation (Excel `QUARTILE.INC`, R type 7).
- Skewness and kurtosis match Excel's `SKEW` and `KURT`.

## Deployment

The site is fully static. Pushing to `main` runs `.github/workflows/deploy.yml`, which
tests, builds and pushes `dist/` to the `gh-pages` branch, which GitHub Pages serves at
https://honestke.github.io/Probability-Calculator/. The Docker image serves the same build with nginx.

## History

This project began as `Survey27.py`, a pygame desktop app that ran Welch t-tests
comparing two survey groups. That feature lives on as the **Compare two groups (table)**
calculator, and the original script is still in the git history.
