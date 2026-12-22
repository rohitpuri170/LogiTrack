import CrudPage from '../../components/common/CrudPage';
import { agentService } from '../../services/resources';

const FIELDS = [
  { name: 'name', label: 'Name', required: true, maxLength: 120 },
  { name: 'email', label: 'Email', type: 'email', maxLength: 150, hint: 'Matches the agent’s login if they have one' },
  { name: 'phone', label: 'Phone', maxLength: 40 },
  { name: 'vehicle', label: 'Vehicle', maxLength: 80 },
  { name: 'active', label: 'Active', type: 'checkbox', checkboxLabel: 'Available for new deliveries' },
];

const COLUMNS = [
  { key: 'name', header: 'Name', render: (a) => <span className="font-medium text-slate-900">{a.name}</span> },
  { key: 'email', header: 'Email' },
  { key: 'phone', header: 'Phone' },
  { key: 'vehicle', header: 'Vehicle' },
  { key: 'activeDeliveries', header: 'Open deliveries' },
  { key: 'active', header: 'Status', render: (a) => (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${a.active ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-slate-100 text-slate-600 ring-slate-200'}`}>{a.active ? 'Active' : 'Inactive'}</span>
  ) },
];

export default function AgentsPage() {
  return (
    <CrudPage
      title="Delivery agents" subtitle="Drivers and couriers who can be assigned to deliveries." entity="Agent"
      service={agentService} columns={COLUMNS} fields={FIELDS} searchPlaceholder="Search by name, email, phone or vehicle…"
      filters={[{ param: 'active', label: 'All agents', options: [{ value: 'true', label: 'Active' }, { value: 'false', label: 'Inactive' }] }]}
      toDefaults={(a) => ({ name: a.name, email: a.email ?? '', phone: a.phone ?? '', vehicle: a.vehicle ?? '', active: a.active })}
      emptyHint="Add delivery agents so you can assign shipments to them."
    />
  );
}
