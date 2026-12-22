import CrudPage from '../../components/common/CrudPage';
import { warehouseService } from '../../services/resources';

const FIELDS = [
  { name: 'name', label: 'Name', required: true, maxLength: 120 },
  { name: 'city', label: 'City', required: true, maxLength: 120 },
  { name: 'address', label: 'Address', maxLength: 255, span: 2 },
  { name: 'capacity', label: 'Capacity (shipments)', type: 'number', positive: true },
  { name: 'active', label: 'Active', type: 'checkbox', checkboxLabel: 'Accepting shipments' },
];

function Load({ w }) {
  if (!w.capacity) return <span>{w.shipmentCount} shipments</span>;
  const pct = Math.min(100, Math.round((w.shipmentCount / w.capacity) * 100));
  return (
    <div className="min-w-32">
      <div className="mb-1 text-xs text-slate-600">{w.shipmentCount} / {w.capacity} ({pct}%)</div>
      <div className="h-1.5 rounded-full bg-slate-100"><div className={`h-1.5 rounded-full ${pct >= 90 ? 'bg-rose-500' : pct >= 70 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${pct}%` }} /></div>
    </div>
  );
}

const COLUMNS = [
  { key: 'name', header: 'Name', render: (w) => <span className="font-medium text-slate-900">{w.name}</span> },
  { key: 'city', header: 'City' },
  { key: 'address', header: 'Address' },
  { key: 'load', header: 'Load', render: (w) => <Load w={w} /> },
  { key: 'active', header: 'Status', render: (w) => (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${w.active ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-slate-100 text-slate-600 ring-slate-200'}`}>{w.active ? 'Active' : 'Inactive'}</span>
  ) },
];

export default function WarehousesPage() {
  return (
    <CrudPage
      title="Warehouses" subtitle="Storage locations and how full they are." entity="Warehouse"
      service={warehouseService} columns={COLUMNS} fields={FIELDS} searchPlaceholder="Search by name, city or address…"
      initialParams={{ sortBy: 'name', direction: 'asc' }}
      filters={[{ param: 'active', label: 'All warehouses', options: [{ value: 'true', label: 'Active' }, { value: 'false', label: 'Inactive' }] }]}
      toDefaults={(w) => ({ name: w.name, city: w.city, address: w.address ?? '', capacity: w.capacity ?? '', active: w.active })}
      emptyHint="Add a warehouse to track where shipments are stored."
    />
  );
}
