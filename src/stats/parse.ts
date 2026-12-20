/**
 * Turns pasted text (from a spreadsheet, CSV file or typed by hand) into numbers.
 */

/** Splits on commas, semicolons, tabs, spaces and new lines. */
export function parseNumbers(text: string): number[] {
  const tokens = text
    .replace(/\u00a0/g, ' ')
    .split(/[\s,;]+/)
    .filter((t) => t.length > 0);
  return tokens.map((token) => {
    const value = Number(token);
    if (!Number.isFinite(value)) throw new Error(`"${token}" is not a number`);
    return value;
  });
}

export interface Table {
  headers: string[];
  columns: number[][];
}

/**
 * Parses a table with one row per line (tab, comma or space separated).
 * If the first row is not numeric it is used as the column headers.
 */
export function parseTable(text: string): Table {
  const rows = text
    .replace(/\u00a0/g, ' ')
    .replace(/\r/g, '')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line) => line.split(/\t|,|;|\s{1,}/).filter((cell) => cell.length > 0));
  if (rows.length === 0) return { headers: [], columns: [] };

  const first = rows[0] as string[];
  const hasHeader = first.some((cell) => !Number.isFinite(Number(cell)));
  const dataRows = hasHeader ? rows.slice(1) : rows;
  const width = first.length;
  const headers = hasHeader ? first : first.map((_, i) => `Column ${i + 1}`);
  const columns: number[][] = Array.from({ length: width }, () => []);

  dataRows.forEach((row, r) => {
    if (row.length !== width) {
      throw new Error(`Row ${r + 1} has ${row.length} values, expected ${width}`);
    }
    row.forEach((cell, c) => {
      const value = Number(cell);
      if (!Number.isFinite(value)) throw new Error(`"${cell}" is not a number`);
      (columns[c] as number[]).push(value);
    });
  });
  return { headers, columns };
}

/** Parses a grid of counts (rows on lines) for contingency tables. */
export function parseMatrix(text: string): number[][] {
  return text
    .replace(/\r/g, '')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map(parseNumbers);
}
