import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Eye, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import ShipmentFormModal from '../../components/shipments/ShipmentFormModal';
import { useAuth } from '../../context/AuthContext';
import { useDebounce } from '../../hooks/useDebounce';
import { usePaged } from '../../hooks/usePaged';
import { shipmentService } from '../../services/shipmentService';
import { getErrorMessage } from '../../utils/errors';
import { formatDate } from '../../utils/format';
import { SHIPMENT_STATUSES, statusLabel } from '../../utils/status';

export default function ShipmentsPage() {
  const { user } = useAuth();
  const isAdmin = user.role === 'ROLE_ADMIN';
  const [searchParams, setSearchParams] = useSearchParams();
  const customerId = searchParams.get('customerId') || '';

  const [search, setSearch] = useState('');
  const debounced = useDebounce(search);
  const { data, loading, error, params, update, setPage, reload } = usePaged(shipmentService.list, { sortBy: 'id', direction: 'desc', customerId });
  const [formState, setFormState] = useState({ open: false, shipment: null });
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => { update({ q: debounced.trim() }); }, [debounced, update]);
  useEffect(() => { update({ customerId }); }, [customerId, update]);

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await shipmentService.remove(toDelete.id);
      toast.success(`Deleted ${toDelete.trackingNumber}`);
      setToDelete(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    { key: 'trackingNumber', header: 'Tracking #', render: (s) => <Link to={`/shipments/${s.id}`} className="font-medium text-indigo-600 hover:underline">{s.trackingNumber}</Link> },
    { key: 'parties', header: 'Sender → Receiver', render: (s) => <span>{s.senderName} → {s.receiverName}</span> },
    { key: 'route', header: 'Route', render: (s) => <span>{s.origin} → {s.destination}</span> },
    { key: 'status', header: 'Status', render: (s) => <StatusBadge status={s.status} /> },
    { key: 'estimatedDelivery', header: 'ETA', render: (s) => formatDate(s.estimatedDelivery) },
    { key: 'createdAt', header: 'Created', render: (s) => formatDate(s.createdAt) },
    {
      key: 'actions', header: '', className: 'text-right', render: (s) => (
        <div className="flex justify-end gap-1">
          <Link to={`/shipments/${s.id}`} className="btn btn-ghost !p-1.5" aria-label={`View ${s.trackingNumber}`}><Eye className="h-4 w-4" /></Link>
          {isAdmin && <button type="button" className="btn btn-ghost !p-1.5" onClick={() => setFormState({ open: true, shipment: s })} aria-label={`Edit ${s.trackingNumber}`}><Pencil className="h-4 w-4" /></button>}
          {isAdmin && <button type="button" className="btn btn-ghost !p-1.5 text-rose-600" onClick={() => setToDelete(s)} aria-label={`Delete ${s.trackingNumber}`}><Trash2 className="h-4 w-4" /></button>}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title={isAdmin ? 'Shipments' : 'My shipments'}
        subtitle="Search, filter and manage shipments."
        actions={isAdmin && <button type="button" className="btn btn-primary" onClick={() => setFormState({ open: true, shipment: null })}><Plus className="h-4 w-4" /> New shipment</button>}
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search tracking number, names, origin, destination…" className="input pl-9" aria-label="Search shipments" />
        </div>
        <select className="input sm:w-48" value={params.status || ''} onChange={(e) => update({ status: e.target.value })} aria-label="Filter by status">
          <option value="">All statuses</option>
          {SHIPMENT_STATUSES.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
        </select>
        <select className="input sm:w-48" value={`${params.sortBy}:${params.direction}`} onChange={(e) => { const [sortBy, direction] = e.target.value.split(':'); update({ sortBy, direction }); }} aria-label="Sort shipments">
          <option value="id:desc">Newest first</option>
          <option value="id:asc">Oldest first</option>
          <option value="trackingNumber:asc">Tracking # A–Z</option>
          <option value="estimatedDelivery:asc">ETA soonest</option>
          <option value="status:asc">Status</option>
        </select>
      </div>
      {customerId && (
        <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-sm text-indigo-700">
          Filtered by customer #{customerId}
          <button type="button" onClick={() => setSearchParams({})} aria-label="Clear customer filter"><X className="h-3.5 w-3.5" /></button>
        </p>
      )}

      <DataTable
        columns={columns} page={data} loading={loading} error={error} onPage={setPage} onRetry={reload}
        emptyTitle={params.q || params.status || customerId ? 'No shipments match your filters' : 'No shipments yet'}
        emptyHint={isAdmin ? 'Create a shipment to get started.' : 'Shipments linked to your account will appear here.'}
        emptyAction={isAdmin && !params.q && !params.status ? <button type="button" className="btn btn-primary" onClick={() => setFormState({ open: true, shipment: null })}><Plus className="h-4 w-4" /> New shipment</button> : null}
      />

      {isAdmin && (
        <ShipmentFormModal open={formState.open} shipment={formState.shipment} onClose={() => setFormState({ open: false, shipment: null })} onSaved={() => { setFormState({ open: false, shipment: null }); reload(); }} />
      )}
      <ConfirmDialog open={Boolean(toDelete)} danger busy={deleting} title="Delete shipment?" confirmLabel="Delete"
        message={toDelete ? `${toDelete.trackingNumber} and its tracking history will be permanently removed.` : ''}
        onConfirm={confirmDelete} onCancel={() => setToDelete(null)} />
    </>
  );
}
