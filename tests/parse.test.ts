import { describe, expect, it } from 'vitest';
import { parseMatrix, parseNumbers, parseTable } from '../src/stats/parse';

describe('parseNumbers', () => {
  it('accepts commas, spaces, tabs, semicolons, new lines and non-breaking spaces', () => {
    expect(parseNumbers('1, 2;3\t4\n5\u00a06  -7.5e1')).toEqual([1, 2, 3, 4, 5, 6, -75]);
  });

  it('returns an empty list for blank input', () => {
    expect(parseNumbers('   \n ')).toEqual([]);
  });

  it('names the bad token', () => {
    expect(() => parseNumbers('1, two, 3')).toThrow('"two" is not a number');
  });
});

describe('parseTable', () => {
  it('uses a non-numeric first row as headers (spreadsheet paste)', () => {
    const table = parseTable('Service\tStudy\r\n10\t4\n12\t3\n');
    expect(table.headers).toEqual(['Service', 'Study']);
    expect(table.columns).toEqual([
      [10, 12],
      [4, 3],
    ]);
  });

  it('names columns when there is no header', () => {
    const table = parseTable('1,2\n3,4');
    expect(table.headers).toEqual(['Column 1', 'Column 2']);
    expect(table.columns).toEqual([
      [1, 3],
      [2, 4],
    ]);
  });

  it('handles empty input and reports ragged or bad rows', () => {
    expect(parseTable('')).toEqual({ headers: [], columns: [] });
    expect(() => parseTable('a b\n1 2\n3')).toThrow('Row 2 has 1 values, expected 2');
    expect(() => parseTable('1 2\n3 x')).toThrow('"x" is not a number');
  });
});

describe('parseMatrix', () => {
  it('reads one row per line', () => {
    expect(parseMatrix('10 20\n30, 40\n\n')).toEqual([
      [10, 20],
      [30, 40],
    ]);
  });
});
