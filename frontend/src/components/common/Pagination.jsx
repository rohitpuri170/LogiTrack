import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ data, onPage }) {
  if (!data || data.totalElements === 0) return null;
  const { number, size, totalPages, totalElements, numberOfElements } = data;
  const from = number * size + 1;
  const to = number * size + (numberOfElements ?? size);
  return (
    <div className="flex flex-col items-center justify-between gap-2 border-t border-slate-200 px-4 py-3 text-sm text-slate-600 sm:flex-row">
      <span>Showing {from}–{to} of {totalElements}</span>
      <div className="flex items-center gap-1">
        <button type="button" className="btn btn-secondary !px-2" disabled={data.first} onClick={() => onPage(number - 1)} aria-label="Previous page">
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="px-2">Page {number + 1} of {Math.max(totalPages, 1)}</span>
        <button type="button" className="btn btn-secondary !px-2" disabled={data.last} onClick={() => onPage(number + 1)} aria-label="Next page">
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
