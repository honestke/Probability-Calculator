import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  columnLetter,
  gridToText,
  numericColumns,
  parseDelimited,
  readSpreadsheet,
} from '../src/ui/spreadsheet';

const fixture = (name: string) => `${process.cwd()}/tests/fixtures/${name}`;

describe('parseDelimited', () => {
  it('reads comma, semicolon and tab separated text with quotes and a BOM', () => {
    expect(parseDelimited('\ufeffa,b\n1,"2,5"\r\n"say ""hi""",4\n')).toEqual([
      ['a', 'b'],
      ['1', '2,5'],
      ['say "hi"', '4'],
    ]);
    expect(parseDelimited('x;y\n1;2')).toEqual([
      ['x', 'y'],
      ['1', '2'],
    ]);
    expect(parseDelimited('x\ty\n1\t2')).toEqual([
      ['x', 'y'],
      ['1', '2'],
    ]);
    expect(parseDelimited('  \n')).toEqual([]);
  });
});

describe('numericColumns', () => {
  it('uses headers, skips text columns and blank cells', () => {
    const cols = numericColumns([
      {
        name: 'S',
        grid: [
          ['Name', 'Score', ''],
          ['A', '1', '5'],
          ['B', '', '6'],
          ['C', '3', '7'],
        ],
      },
    ]);
    expect(cols).toEqual([
      { label: 'Score', values: [1, 3] },
      { label: 'Column C', values: [5, 6, 7] },
    ]);
  });

  it('names columns by letter without headers and prefixes sheets when there are several', () => {
    const cols = numericColumns([
      { name: 'One', grid: [['1'], ['2']] },
      { name: 'Two', grid: [['x'], ['3']] },
    ]);
    expect(cols.map((c) => c.label)).toEqual(['One · Column A', 'Two · x']);
  });

  it('spells Excel column letters', () => {
    expect([0, 25, 26, 51, 701, 702].map(columnLetter)).toEqual([
      'A',
      'Z',
      'AA',
      'AZ',
      'ZZ',
      'AAA',
    ]);
  });
});

describe('gridToText', () => {
  it('joins cells with tabs and drops blank rows', () => {
    expect(
      gridToText([
        ['a', 'b'],
        ['', ''],
        ['1', '2'],
      ]),
    ).toBe('a\tb\n1\t2');
  });
});

describe('readSpreadsheet', () => {
  it('reads every sheet of an Excel workbook', async () => {
    const bytes = readFileSync(fixture('survey.xlsx'));
    const file = new File([bytes], 'survey.xlsx');
    const sheets = await readSpreadsheet(file);
    expect(sheets.map((s) => s.name)).toEqual(['Survey', 'Notes']);
    expect(sheets[0]?.grid[0]).toEqual(['Name', 'Score', 'Hours']);
    expect(numericColumns(sheets)).toEqual([
      { label: 'Survey · Score', values: [72, 85, 64, 90] },
      { label: 'Survey · Hours', values: [3.5, 5, 2, 6.25] },
    ]);
  });

  it('reads CSV files and rejects other formats', async () => {
    const sheets = await readSpreadsheet(new File(['v\n1\n2'], 'data.csv'));
    expect(sheets).toEqual([{ name: 'data.csv', grid: [['v'], ['1'], ['2']] }]);
    await expect(readSpreadsheet(new File(['x'], 'old.xls'))).rejects.toThrow('.xlsx');
  });
});
