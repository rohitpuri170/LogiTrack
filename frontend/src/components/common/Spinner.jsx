export function Spinner({ label = 'Loading…' }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500" role="status">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-indigo-600" />
      {label}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="card flex flex-col items-center gap-2 px-4 py-12 text-center" role="alert">
      <p className="text-sm font-medium text-slate-800">Couldn’t load this page</p>
      <p className="text-sm text-slate-500">{message}</p>
      {onRetry && <button type="button" className="btn btn-secondary mt-2" onClick={onRetry}>Try again</button>}
    </div>
  );
}
