/**
 * Reads Excel (.xlsx) and delimited text (.csv, .tsv, .txt) files into a grid
 * of strings, and pulls numeric columns out of that grid.
 */

export type Grid = string[][];

export interface SheetGrid {
  name: string;
  grid: Grid;
}

export interface NumericColumn {
  /** Sheet and column, e.g. "Sheet1 · Score". */
  label: string;
  values: number[];
}

const EXCEL = /\.xlsx$/i;
const TEXT = /\.(csv|tsv|txt)$/i;

export const ACCEPTED_FILES = '.xlsx,.csv,.tsv,.txt';

/** Splits one CSV/TSV line, honouring double-quoted cells. */
function splitLine(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i] as string;
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delimiter) {
      cells.push(cell.trim());
      cell = '';
    } else cell += ch;
  }
  cells.push(cell.trim());
  return cells;
}

/** Parses CSV or TSV text; the delimiter is guessed from the first line. */
export function parseDelimited(text: string): Grid {
  const lines = text
    .replace(/^\ufeff/, '')
    .replace(/\r/g, '')
    .split('\n')
    .filter((l) => l.trim() !== '');
  if (lines.length === 0) return [];
  const first = lines[0] as string;
  const delimiter = first.includes('\t')
    ? '\t'
    : first.includes(';') && !first.includes(',')
      ? ';'
      : ',';
  return lines.map((l) => splitLine(l, delimiter));
}

function cellText(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value);
}

export async function readSpreadsheet(file: File): Promise<SheetGrid[]> {
  if (EXCEL.test(file.name)) {
    // Loaded on demand so the Excel reader only downloads when someone uses it.
    const { default: readXlsxFile } = await import('read-excel-file/browser');
    const sheets = await readXlsxFile(file);
    return sheets.map((s) => ({ name: s.sheet, grid: s.data.map((row) => row.map(cellText)) }));
  }
  if (TEXT.test(file.name)) {
    return [{ name: file.name, grid: parseDelimited(await file.text()) }];
  }
  throw new Error('Choose an Excel (.xlsx) or CSV file. Save older .xls files as .xlsx first.');
}

const isNumber = (s: string) => s.trim() !== '' && Number.isFinite(Number(s));

/**
 * Numeric columns of every sheet. A non-numeric first row is used as headers;
 * blank cells are skipped and columns holding any text are ignored.
 */
export function numericColumns(sheets: readonly SheetGrid[]): NumericColumn[] {
  const out: NumericColumn[] = [];
  for (const { name, grid } of sheets) {
    const width = Math.max(0, ...grid.map((r) => r.length));
    const header = grid[0] ?? [];
    const hasHeader = header.some((c) => c.trim() !== '' && !isNumber(c));
    const body = hasHeader ? grid.slice(1) : grid;
    for (let c = 0; c < width; c++) {
      const cells = body.map((r) => r[c] ?? '').filter((s) => s.trim() !== '');
      if (cells.length === 0 || !cells.every(isNumber)) continue;
      const title =
        hasHeader && header[c]?.trim() ? header[c]?.trim() : `Column ${columnLetter(c)}`;
      out.push({
        label: sheets.length > 1 ? `${name} · ${title}` : String(title),
        values: cells.map(Number),
      });
    }
  }
  return out;
}

/** 0 → A, 25 → Z, 26 → AA, as in Excel. */
export function columnLetter(index: number): string {
  let s = '';
  let n = index + 1;
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

/** A sheet as tab-separated text with empty rows dropped, for table inputs. */
export function gridToText(grid: Grid): string {
  return grid
    .filter((row) => row.some((c) => c.trim() !== ''))
    .map((row) => row.join('\t'))
    .join('\n');
}
