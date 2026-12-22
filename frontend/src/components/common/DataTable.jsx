import { AlertTriangle, Inbox } from 'lucide-react';
import Pagination from './Pagination';

/**
 * columns: [{ key, header, render?(row), className? }]
 * `page` is the Spring Page object (for pagination); `rows` defaults to page.content.
 */
export default function DataTable({ columns, page, loading, error, onPage, onRetry, emptyTitle = 'Nothing here yet', emptyHint, emptyAction, rowKey = 'id' }) {
  const rows = page?.content ?? [];

  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50">
            <tr>
              {columns.map((c) => (
                <th key={c.key} scope="col" className={`whitespace-nowrap px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 ${c.className || ''}`}>
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading && rows.length === 0 && Array.from({ length: 5 }).map((_, i) => (
              <tr key={`sk-${i}`} aria-hidden="true">
                {columns.map((c) => (
                  <td key={c.key} className="px-4 py-3"><div className="h-4 animate-pulse rounded bg-slate-100" /></td>
                ))}
              </tr>
            ))}
            {!loading && !error && rows.map((row) => (
              <tr key={row[rowKey]} className="transition hover:bg-slate-50">
                {columns.map((c) => (
                  <td key={c.key} className={`px-4 py-3 align-middle text-slate-700 ${c.className || ''}`}>
                    {c.render ? c.render(row) : row[c.key] ?? '—'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {error && (
        <div className="flex flex-col items-center gap-2 px-4 py-12 text-center" role="alert">
          <AlertTriangle className="h-8 w-8 text-rose-400" />
          <p className="text-sm font-medium text-slate-800">Couldn’t load data</p>
          <p className="text-sm text-slate-500">{error}</p>
          {onRetry && <button type="button" className="btn btn-secondary mt-2" onClick={onRetry}>Try again</button>}
        </div>
      )}
      {!loading && !error && rows.length === 0 && (
        <div className="flex flex-col items-center gap-1 px-4 py-12 text-center">
          <Inbox className="h-8 w-8 text-slate-300" />
          <p className="text-sm font-medium text-slate-800">{emptyTitle}</p>
          {emptyHint && <p className="text-sm text-slate-500">{emptyHint}</p>}
          {emptyAction && <div className="mt-3">{emptyAction}</div>}
        </div>
      )}
      {!error && <Pagination data={page} onPage={onPage} />}
    </div>
  );
}
