import { useId, useRef, useState, type ChangeEvent } from 'react';
import {
  ACCEPTED_FILES,
  gridToText,
  numericColumns,
  readSpreadsheet,
  type NumericColumn,
} from './spreadsheet';

export type ImportMode = 'column' | 'table';

interface ImportButtonProps {
  mode: ImportMode;
  onImport: (text: string) => void;
}

/**
 * "Import Excel / CSV" control. In column mode the user picks one numeric
 * column; in table mode the first sheet is pasted in as tab-separated text.
 */
export function ImportButton({ mode, onImport }: ImportButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const selectId = useId();
  const [columns, setColumns] = useState<NumericColumn[]>([]);
  const [status, setStatus] = useState<{ error: boolean; text: string } | null>(null);

  const applyColumn = (col: NumericColumn) => onImport(col.values.join('\n'));

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const sheets = await readSpreadsheet(file);
      if (mode === 'table') {
        const first = sheets.find((s) => s.grid.length > 0);
        if (!first) throw new Error('The file is empty');
        onImport(gridToText(first.grid));
        setStatus({ error: false, text: `Imported ${file.name}` });
        return;
      }
      const cols = numericColumns(sheets);
      if (cols.length === 0) throw new Error('No column with only numbers was found');
      setColumns(cols);
      applyColumn(cols[0] as NumericColumn);
      setStatus({ error: false, text: `Imported “${cols[0]?.label}” from ${file.name}` });
    } catch (err) {
      setColumns([]);
      setStatus({ error: true, text: err instanceof Error ? err.message : String(err) });
    }
  };

  return (
    <div className="import">
      <button type="button" className="import-button" onClick={() => inputRef.current?.click()}>
        <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
          <path
            d="M8 1v9m0 0L4.5 6.5M8 10l3.5-3.5M2 11v3h12v-3"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        Import Excel / CSV
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_FILES}
        hidden
        data-testid="file-input"
        onChange={(e) => void onFile(e)}
      />
      {columns.length > 1 && (
        <>
          <label htmlFor={selectId} className="sr-only">
            Column to use
          </label>
          <select
            id={selectId}
            className="import-column"
            onChange={(e) => applyColumn(columns[Number(e.target.value)] as NumericColumn)}
          >
            {columns.map((c, i) => (
              <option key={c.label} value={i}>
                {c.label} ({c.values.length} values)
              </option>
            ))}
          </select>
        </>
      )}
      {status && (
        <small
          className={status.error ? 'import-status error' : 'import-status'}
          role={status.error ? 'alert' : 'status'}
        >
          {status.text}
        </small>
      )}
    </div>
  );
}
