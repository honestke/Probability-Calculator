import { useState } from 'react';

export type ExportCell = string | number | null;

export interface ExportSheet {
  name: string;
  headers: readonly string[];
  rows: readonly (readonly ExportCell[])[];
}

/** Builds the cell grid for write-excel-file: bold header row, money-formatted numbers. */
export function toSheetData(sheet: ExportSheet, numberFormat = '#,##0.00') {
  return [
    sheet.headers.map((h) => ({ value: h, fontWeight: 'bold' as const })),
    ...sheet.rows.map((row) =>
      row.map((cell) =>
        typeof cell === 'number'
          ? { value: cell, type: Number, format: Number.isInteger(cell) ? '0' : numberFormat }
          : cell === null
            ? null
            : { value: cell, type: String },
      ),
    ),
  ];
}

/** Downloads one or more tables as a real .xlsx workbook (loaded on demand). */
export function ExportButton({
  fileName,
  sheets,
}: {
  fileName: string;
  sheets: readonly ExportSheet[];
}) {
  const [status, setStatus] = useState<'idle' | 'busy' | 'done' | 'error'>('idle');
  const download = async () => {
    setStatus('busy');
    try {
      const { default: writeXlsxFile } = await import('write-excel-file/browser');
      await writeXlsxFile(
        sheets.map((s) => ({
          data: toSheetData(s),
          sheet: s.name.slice(0, 31),
          columns: s.headers.map((h) => ({ width: Math.max(12, h.length + 2) })),
          stickyRowsCount: 1,
        })),
      ).toFile(`${fileName}.xlsx`);
      setStatus('done');
    } catch {
      setStatus('error');
    }
  };
  return (
    <div className="export">
      <button
        type="button"
        className="import-button"
        onClick={() => void download()}
        disabled={status === 'busy'}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <path
            d="M8 2v8m-3.5-3.5L8 10l3.5-3.5M2.5 13.5h11"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {status === 'busy' ? 'Preparing…' : 'Download Excel (.xlsx)'}
      </button>
      {status === 'done' && (
        <span className="import-status" role="status">
          Downloaded {fileName}.xlsx
        </span>
      )}
      {status === 'error' && (
        <span className="import-status error" role="alert">
          Could not create the file. Try again.
        </span>
      )}
    </div>
  );
}
