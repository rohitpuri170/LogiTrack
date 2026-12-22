import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import FormModal from '../../components/common/FormModal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { useAuth } from '../../context/AuthContext';
import { useAsync } from '../../hooks/useAsync';
import { useDebounce } from '../../hooks/useDebounce';
import { usePaged } from '../../hooks/usePaged';
import { agentService, deliveryService } from '../../services/resources';
import { shipmentService } from '../../services/shipmentService';
import { getErrorMessage } from '../../utils/errors';
import { formatDateTime } from '../../utils/format';
import { DELIVERY_STATUSES, DELIVERY_TRANSITIONS, statusLabel } from '../../utils/status';

const ACTION_LABEL = { IN_PROGRESS: 'Start delivery', COMPLETED: 'Mark delivered', FAILED: 'Mark failed' };
const ACTION_STYLE = { IN_PROGRESS: 'btn-primary', COMPLETED: 'btn-secondary text-emerald-700', FAILED: 'btn-secondary text-rose-600' };

export default function DeliveriesPage() {
  const { user } = useAuth();
  const isAdmin = user.role === 'ROLE_ADMIN';
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search);
  const { data, loading, error, params, update, setPage, reload } = usePaged(deliveryService.list, { sortBy: 'id', direction: 'desc' });
  const [assignOpen, setAssignOpen] = useState(false);
  const [statusTarget, setStatusTarget] = useState(null); // { delivery, status }
  const [toUnassign, setToUnassign] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { update({ q: debounced.trim() }); }, [debounced, update]);

  const { data: agents } = useAsync(() => (isAdmin ? agentService.list({ size: 100, active: true }) : Promise.resolve(null)));
  const { data: shipments } = useAsync(() => (isAdmin && assignOpen ? shipmentService.list({ size: 100, sortBy: 'id', direction: 'desc' }) : Promise.resolve(null)), [assignOpen]);

  const assignable = (shipments?.content || []).filter((s) => s.status !== 'DELIVERED' && s.status !== 'CANCELLED');

  const assign = async (values) => {
    await deliveryService.assign(values);
    toast.success('Delivery assigned');
    setAssignOpen(false);
    reload();
  };

  const changeStatus = async (values) => {
    await deliveryService.updateStatus(statusTarget.delivery.id, statusTarget.status, values.notes);
    toast.success(`Delivery marked ${statusLabel(statusTarget.status).toLowerCase()}`);
    setStatusTarget(null);
    reload();
  };

  const unassign = async () => {
    setBusy(true);
    try {
      await deliveryService.unassign(toUnassign.id);
      toast.success('Delivery unassigned');
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
      setToUnassign(null);
    }
  };

  const columns = [
    { key: 'trackingNumber', header: 'Tracking #', render: (d) => (isAdmin
      ? <Link to={`/shipments/${d.shipmentId}`} className="font-medium text-indigo-600 hover:underline">{d.trackingNumber}</Link>
      : <Link to={`/tracking/${d.trackingNumber}`} className="font-medium text-indigo-600 hover:underline">{d.trackingNumber}</Link>) },
    { key: 'receiverName', header: 'Receiver' },
    { key: 'route', header: 'Route', render: (d) => `${d.origin} → ${d.destination}` },
    ...(isAdmin ? [{ key: 'agentName', header: 'Agent' }] : []),
    { key: 'status', header: 'Delivery', render: (d) => <StatusBadge status={d.status} /> },
    { key: 'shipmentStatus', header: 'Shipment', render: (d) => <StatusBadge status={d.shipmentStatus} /> },
    { key: 'assignedAt', header: 'Assigned', render: (d) => formatDateTime(d.assignedAt) },
    { key: 'notes', header: 'Notes', className: 'max-w-xs truncate' },
    {
      key: 'actions', header: '', className: 'text-right', render: (d) => (
        <div className="flex justify-end gap-1.5">
          {(DELIVERY_TRANSITIONS[d.status] || []).map((next) => (
            <button key={next} type="button" className={`btn ${ACTION_STYLE[next]} !px-2.5 !py-1 text-xs`} onClick={() => setStatusTarget({ delivery: d, status: next })}>{ACTION_LABEL[next]}</button>
          ))}
          {isAdmin && d.status === 'ASSIGNED' && (
            <button type="button" className="btn btn-ghost !p-1.5 text-rose-600" aria-label={`Unassign ${d.trackingNumber}`} onClick={() => setToUnassign(d)}><Trash2 className="h-4 w-4" /></button>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title={isAdmin ? 'Deliveries' : 'My deliveries'}
        subtitle={isAdmin ? 'Assign agents and follow each delivery.' : 'Deliveries assigned to you.'}
        actions={isAdmin && <button type="button" className="btn btn-primary" onClick={() => setAssignOpen(true)}><Plus className="h-4 w-4" /> Assign delivery</button>}
      />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input type="search" className="input pl-9" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search tracking number or receiver…" aria-label="Search deliveries" />
        </div>
        <select className="input sm:w-48" value={params.status || ''} onChange={(e) => update({ status: e.target.value })} aria-label="Filter by delivery status">
          <option value="">All statuses</option>
          {DELIVERY_STATUSES.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
        </select>
        {isAdmin && (
          <select className="input sm:w-48" value={params.agentId || ''} onChange={(e) => update({ agentId: e.target.value })} aria-label="Filter by agent">
            <option value="">All agents</option>
            {(agents?.content || []).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        )}
      </div>

      <DataTable columns={columns} page={data} loading={loading} error={error} onPage={setPage} onRetry={reload}
        emptyTitle="No deliveries found" emptyHint={isAdmin ? 'Assign a shipment to an agent to create a delivery.' : 'Nothing has been assigned to you yet.'} />

      {isAdmin && (
        <FormModal
          open={assignOpen} title="Assign delivery" submitLabel="Assign" size="sm" onClose={() => setAssignOpen(false)} onSubmit={assign}
          defaults={{ shipmentId: '', agentId: '', notes: '' }}
          fields={[
            { name: 'shipmentId', label: 'Shipment', type: 'select', numeric: true, required: true, span: 2, options: assignable.map((s) => ({ value: s.id, label: `${s.trackingNumber} · ${s.origin} → ${s.destination}` })), hint: 'Shipments must have been picked up before they can be dispatched.' },
            { name: 'agentId', label: 'Delivery agent', type: 'select', numeric: true, required: true, span: 2, options: (agents?.content || []).map((a) => ({ value: a.id, label: a.name })) },
            { name: 'notes', label: 'Instructions (optional)', type: 'textarea', maxLength: 1000 },
          ]}
        />
      )}
      <FormModal
        open={Boolean(statusTarget)} size="sm" submitLabel="Confirm" onClose={() => setStatusTarget(null)} onSubmit={changeStatus}
        title={statusTarget ? `${ACTION_LABEL[statusTarget.status]}: ${statusTarget.delivery.trackingNumber}` : ''}
        defaults={{ notes: '' }}
        fields={[{ name: 'notes', label: statusTarget?.status === 'FAILED' ? 'Reason' : 'Notes (optional)', type: 'textarea', maxLength: 1000, required: statusTarget?.status === 'FAILED' }]}
      />
      <ConfirmDialog open={Boolean(toUnassign)} busy={busy} title="Unassign delivery?" confirmLabel="Unassign" danger
        message={toUnassign ? `${toUnassign.trackingNumber} will no longer be assigned to ${toUnassign.agentName}.` : ''}
        onConfirm={unassign} onCancel={() => setToUnassign(null)} />
    </>
  );
}
