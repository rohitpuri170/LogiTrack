import { Check, CircleAlert, Circle } from 'lucide-react';
import { formatDateTime } from '../../utils/format';
import { statusLabel } from '../../utils/status';

const STEPS = ['CREATED', 'PICKED_UP', 'IN_WAREHOUSE', 'OUT_FOR_DELIVERY', 'DELIVERED'];

/** Horizontal progress through the normal delivery path. Real status only: nothing is inferred. */
export function ProgressSteps({ status }) {
  if (status === 'CANCELLED' || status === 'FAILED_DELIVERY') {
    return (
      <div className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${status === 'CANCELLED' ? 'bg-zinc-100 text-zinc-700' : 'bg-rose-50 text-rose-700'}`}>
        <CircleAlert className="h-4 w-4" />
        {status === 'CANCELLED' ? 'This shipment was cancelled.' : 'Delivery attempt failed. A new attempt will be scheduled.'}
      </div>
    );
  }
  const current = STEPS.indexOf(status);
  return (
    <ol className="flex items-start" aria-label="Shipment progress">
      {STEPS.map((step, i) => {
        const done = i <= current;
        return (
          <li key={step} className="relative flex flex-1 flex-col items-center text-center">
            {i > 0 && <span className={`absolute right-1/2 top-3 h-0.5 w-full ${i <= current ? 'bg-indigo-600' : 'bg-slate-200'}`} aria-hidden="true" />}
            <span className={`relative z-10 flex h-6 w-6 items-center justify-center rounded-full text-white ${done ? 'bg-indigo-600' : 'bg-slate-300'}`}>
              {done ? <Check className="h-3.5 w-3.5" /> : <Circle className="h-2 w-2" />}
            </span>
            <span className={`mt-2 text-[11px] leading-tight sm:text-xs ${i === current ? 'font-semibold text-slate-900' : 'text-slate-500'}`}>
              {statusLabel(step)}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** Vertical event list, newest first. events: [{ key, status, at, note?, by? }] */
export default function Timeline({ events }) {
  if (!events?.length) return <p className="text-sm text-slate-500">No tracking events recorded yet.</p>;
  const ordered = [...events].reverse();
  return (
    <ol className="relative ml-2 border-l border-slate-200">
      {ordered.map((e, i) => (
        <li key={e.key} className="mb-6 ml-5 last:mb-0">
          <span className={`absolute -left-[7px] mt-1.5 h-3.5 w-3.5 rounded-full border-2 border-white ${i === 0 ? 'bg-indigo-600 ring-4 ring-indigo-100' : 'bg-slate-300'}`} aria-hidden="true" />
          <p className={`text-sm ${i === 0 ? 'font-semibold text-slate-900' : 'font-medium text-slate-700'}`}>{statusLabel(e.status)}</p>
          <p className="text-xs text-slate-500">{formatDateTime(e.at)}{e.by ? ` · ${e.by}` : ''}</p>
          {e.note && <p className="mt-1 text-sm text-slate-600">{e.note}</p>}
        </li>
      ))}
    </ol>
  );
}
