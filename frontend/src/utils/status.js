// Mirrors the backend enums (ShipmentStatus, DeliveryStatus). The backend remains the authority
// on which transitions are valid; these maps only decide which options the UI offers.

export const SHIPMENT_STATUSES = [
  'CREATED', 'PICKED_UP', 'IN_WAREHOUSE', 'OUT_FOR_DELIVERY', 'DELIVERED', 'FAILED_DELIVERY', 'CANCELLED',
];

export const SHIPMENT_TRANSITIONS = {
  CREATED: ['PICKED_UP', 'CANCELLED'],
  PICKED_UP: ['IN_WAREHOUSE', 'OUT_FOR_DELIVERY', 'CANCELLED'],
  IN_WAREHOUSE: ['OUT_FOR_DELIVERY', 'CANCELLED'],
  OUT_FOR_DELIVERY: ['DELIVERED', 'FAILED_DELIVERY'],
  FAILED_DELIVERY: ['OUT_FOR_DELIVERY', 'IN_WAREHOUSE', 'CANCELLED'],
  DELIVERED: [],
  CANCELLED: [],
};

export const DELIVERY_STATUSES = ['ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'FAILED'];

export const DELIVERY_TRANSITIONS = {
  ASSIGNED: ['IN_PROGRESS'],
  IN_PROGRESS: ['COMPLETED', 'FAILED'],
  FAILED: ['IN_PROGRESS'],
  COMPLETED: [],
};

export const ROLES = ['ROLE_ADMIN', 'ROLE_CUSTOMER', 'ROLE_DELIVERY_AGENT'];

export function statusLabel(status) {
  if (!status) return '—';
  const text = status.replace(/^ROLE_/, '').replace(/_/g, ' ').toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// Full class names so Tailwind can detect them.
export const STATUS_STYLES = {
  CREATED: 'bg-slate-100 text-slate-700 ring-slate-200',
  PICKED_UP: 'bg-sky-50 text-sky-700 ring-sky-200',
  IN_WAREHOUSE: 'bg-amber-50 text-amber-700 ring-amber-200',
  OUT_FOR_DELIVERY: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  DELIVERED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  FAILED_DELIVERY: 'bg-rose-50 text-rose-700 ring-rose-200',
  CANCELLED: 'bg-zinc-100 text-zinc-600 ring-zinc-200',
  ASSIGNED: 'bg-slate-100 text-slate-700 ring-slate-200',
  IN_PROGRESS: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  COMPLETED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  FAILED: 'bg-rose-50 text-rose-700 ring-rose-200',
  ROLE_ADMIN: 'bg-violet-50 text-violet-700 ring-violet-200',
  ROLE_CUSTOMER: 'bg-sky-50 text-sky-700 ring-sky-200',
  ROLE_DELIVERY_AGENT: 'bg-amber-50 text-amber-700 ring-amber-200',
};

export const STATUS_COLORS = {
  CREATED: '#94a3b8',
  PICKED_UP: '#0ea5e9',
  IN_WAREHOUSE: '#f59e0b',
  OUT_FOR_DELIVERY: '#6366f1',
  DELIVERED: '#10b981',
  FAILED_DELIVERY: '#f43f5e',
  CANCELLED: '#a1a1aa',
};
