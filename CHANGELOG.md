# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [1.1.0] - 2026-12-20

### Added

- Interactive charts on every calculator: distribution curves with shaded areas, test
  statistics on their null distribution with rejection regions, histograms with a fitted
  normal curve and box plot, scatter plots with the regression line, observed vs expected
  bars and group comparison plots.
- Import data from Excel (.xlsx) and CSV/TSV files, choosing which column to use.
- Excel formulas next to results, with a copy button, plus tests of parity with Excel.
- Percent rank using Excel's PERCENTRANK.INC method.

### Changed

- New design: dark sidebar, home page banner, category colours, headline result tiles,
  clearer significant / not significant banners, dark mode and a better phone layout.

## [1.0.0] - 2026-12-20

### Added

- Web app with 30 statistics and probability calculators, search and shareable URLs.
- Pure TypeScript statistics library (`src/stats`) tested against SciPy reference values.
- Unit and UI test suite with enforced coverage thresholds.
- CI for dependency audit, typecheck, lint, formatting, tests and build; GitHub Pages deploy; Dependabot.
- Dockerfile and compose file.

### Changed

- Replaced the pygame desktop script `Survey27.py` with the web app. Its two-group
  comparison is now the "Compare two groups (table)" calculator.

### Fixed

- Welch's t-test no longer truncates the degrees of freedom to an integer, which
  had made the original script's p-values slightly wrong.
