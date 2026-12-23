import { useState } from 'preact/hooks';

export interface TableColumn {
  key: string;
  label: string;
}

export type TableRow = Record<string, string | number>;

function escapeCsvCell(val: string | number): string {
  const s = String(val);
  if (/[",\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function downloadCsv(filename: string, columns: TableColumn[], rows: TableRow[]) {
  const header = columns.map((c) => escapeCsvCell(c.label)).join(',');
  const body = rows.map((r) => columns.map((c) => escapeCsvCell(r[c.key] ?? '')).join(',')).join('\n');
  const blob = new Blob([`${header}\n${body}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function ScheduleTable({
  title,
  columns,
  rows,
  csvFilename = 'schedule.csv',
  pageSize = 20,
  toggleMode,
}: {
  title: string;
  columns: TableColumn[];
  rows: TableRow[];
  csvFilename?: string;
  pageSize?: number;
  toggleMode?: {
    mode: 'yearly' | 'monthly';
    onChange: (mode: 'yearly' | 'monthly') => void;
  };
}) {
  const [page, setPage] = useState(0);
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const start = safePage * pageSize;
  const visible = rows.slice(start, start + pageSize);

  if (rows.length === 0) return null;

  return (
    <div class="table-block">
      <div class="table-toolbar">
        <div class="chart-title" style={{ marginBottom: 0 }}>
          {title}
        </div>
        <div class="table-actions">
          {toggleMode && (
            <>
              <button
                type="button"
                class={`btn ${toggleMode.mode === 'yearly' ? 'btn-primary' : ''}`}
                onClick={() => {
                  setPage(0);
                  toggleMode.onChange('yearly');
                }}
              >
                Yearly
              </button>
              <button
                type="button"
                class={`btn ${toggleMode.mode === 'monthly' ? 'btn-primary' : ''}`}
                onClick={() => {
                  setPage(0);
                  toggleMode.onChange('monthly');
                }}
              >
                Monthly
              </button>
            </>
          )}
          <button type="button" class="btn" onClick={() => downloadCsv(csvFilename, columns, rows)}>
            Export CSV
          </button>
        </div>
      </div>

      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.key}>{c.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((r, idx) => (
              <tr key={start + idx}>
                {columns.map((c) => (
                  <td key={c.key}>{r[c.key]}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div class="pagination">
          <span>
            Showing {start + 1}–{Math.min(start + pageSize, rows.length)} of {rows.length}
          </span>
          <div class="table-actions">
            <button
              type="button"
              class="btn"
              disabled={safePage === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
            >
              Previous
            </button>
            <button
              type="button"
              class="btn"
              disabled={safePage >= totalPages - 1}
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
