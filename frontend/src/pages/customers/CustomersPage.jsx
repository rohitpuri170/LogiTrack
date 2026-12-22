import { Link } from 'react-router-dom';
import CrudPage from '../../components/common/CrudPage';
import { customerService } from '../../services/resources';
import { formatDate } from '../../utils/format';

const FIELDS = [
  { name: 'name', label: 'Name', required: true, maxLength: 120 },
  { name: 'email', label: 'Email', type: 'email', maxLength: 150 },
  { name: 'phone', label: 'Phone', maxLength: 40 },
  { name: 'company', label: 'Company', maxLength: 120 },
  { name: 'address', label: 'Address', maxLength: 255, span: 2 },
];

const COLUMNS = [
  { key: 'name', header: 'Name', render: (c) => <span className="font-medium text-slate-900">{c.name}</span> },
  { key: 'email', header: 'Email' },
  { key: 'phone', header: 'Phone' },
  { key: 'company', header: 'Company' },
  { key: 'shipmentCount', header: 'Shipments', render: (c) => (c.shipmentCount > 0
    ? <Link className="font-medium text-indigo-600 hover:underline" to={`/shipments?customerId=${c.id}`}>{c.shipmentCount} · view history</Link>
    : <span className="text-slate-400">0</span>) },
  { key: 'hasAccount', header: 'Login', render: (c) => (c.hasAccount ? 'Registered' : '—') },
  { key: 'createdAt', header: 'Added', render: (c) => formatDate(c.createdAt) },
];

export default function CustomersPage() {
  return (
    <CrudPage
      title="Customers" subtitle="Manage customer records and see their shipment history." entity="Customer"
      service={customerService} columns={COLUMNS} fields={FIELDS} searchPlaceholder="Search by name, email, company or phone…"
      toDefaults={(c) => ({ name: c.name, email: c.email ?? '', phone: c.phone ?? '', company: c.company ?? '', address: c.address ?? '' })}
      emptyHint="Add your first customer to link shipments to them."
    />
  );
}
