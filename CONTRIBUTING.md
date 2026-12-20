# Contributing

1. Install with `npm ci` and start the dev server with `npm run dev`.
2. Put math in `src/stats/` as pure functions, and keep React out of it.
3. Add tests in the same commit as the change. For numerical code, take reference
   values from an established library such as SciPy or R, and note the source in the test.
4. Run `npm run check` before pushing. CI runs the same checks and blocks merges on failure.
5. Keep commits small and focused, with one feature or fix and its tests.

Style is enforced by ESLint and Prettier (`npm run format`). Files are capped at
400 lines by lint. Split a file before it reaches that limit.
