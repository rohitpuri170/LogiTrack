import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Pencil, Route, Trash2, Truck } from 'lucide-react';
import { toast } from 'sonner';
import PageHeader from '../../components/common/PageHeader';
import StatusBadge from '../../components/common/StatusBadge';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import FormModal from '../../components/common/FormModal';
import { ErrorState, Spinner } from '../../components/common/Spinner';
import ShipmentFormModal from '../../components/shipments/ShipmentFormModal';
import Timeline, { ProgressSteps } from '../../components/tracking/Timeline';
import { useAuth } from '../../context/AuthContext';
import { useAsync } from '../../hooks/useAsync';
import { agentService, deliveryService, warehouseService } from '../../services/resources';
import { shipmentService } from '../../services/shipmentService';
import { getErrorMessage } from '../../utils/errors';
import { formatDate, formatDateTime } from '../../utils/format';
import { SHIPMENT_TRANSITIONS, statusLabel } from '../../utils/status';

function Detail({ label, children }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-0.5 text-sm text-slate-900">{children || '—'}</dd>
    </div>
  );
}

export default function ShipmentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user.role === 'ROLE_ADMIN';
  const { data, loading, error, status, reload } = useAsync(async () => {
    const [shipment, history] = await Promise.all([shipmentService.get(id), shipmentService.history(id)]);
    return { shipment, history };
  }, [id]);

  const [modal, setModal] = useState(null); // 'edit' | 'status' | 'assign' | 'delete'
  const [busy, setBusy] = useState(false);
  const { data: warehouses } = useAsync(() => (isAdmin ? warehouseService.list({ size: 100, active: true }) : Promise.resolve(null)));
  const { data: agents } = useAsync(() => (isAdmin ? agentService.list({ size: 100, active: true }) : Promise.resolve(null)));

  if (loading) return <Spinner />;
  if (error) {
    return status === 404
      ? <ErrorState message="This shipment does not exist or you do not have access to it." />
      : <ErrorState message={error} onRetry={reload} />;
  }

  const { shipment: s, history } = data;
  const nextStatuses = SHIPMENT_TRANSITIONS[s.status] || [];
  const events = history.map((h) => ({ key: h.id, status: h.status, at: h.updatedAt, note: h.note, by: isAdmin ? h.updatedBy : null }));

  const changeStatus = async (values) => {
    await shipmentService.updateStatus(s.id, { status: values.status, note: values.note, warehouseId: values.warehouseId });
    toast.success(`Status changed to ${statusLabel(values.status)}`);
    setModal(null);
    reload();
  };
  const assign = async (values) => {
    await deliveryService.assign({ shipmentId: s.id, agentId: values.agentId, notes: values.notes });
    toast.success('Delivery assigned');
    setModal(null);
  };
  const remove = async () => {
    setBusy(true);
    try {
      await shipmentService.remove(s.id);
      toast.success(`Deleted ${s.trackingNumber}`);
      navigate('/shipments', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
      setBusy(false);
    }
  };

  return (
    <>
      <Link to="/shipments" className="mb-3 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800"><ArrowLeft className="h-4 w-4" /> Back to shipments</Link>
      <PageHeader
        title={s.trackingNumber}
        subtitle={`${s.origin} → ${s.destination}`}
        actions={(
          <>
            <StatusBadge status={s.status} />
            <Link to={`/tracking/${s.trackingNumber}`} className="btn btn-secondary"><ExternalLink className="h-4 w-4" /> Tracking view</Link>
            {isAdmin && nextStatuses.length > 0 && <button type="button" className="btn btn-primary" onClick={() => setModal('status')}><Route className="h-4 w-4" /> Update status</button>}
            {isAdmin && <button type="button" className="btn btn-secondary" onClick={() => setModal('assign')}><Truck className="h-4 w-4" /> Assign delivery</button>}
            {isAdmin && <button type="button" className="btn btn-secondary" onClick={() => setModal('edit')}><Pencil className="h-4 w-4" /> Edit</button>}
            {isAdmin && <button type="button" className="btn btn-secondary text-rose-600" onClick={() => setModal('delete')}><Trash2 className="h-4 w-4" /> Delete</button>}
          </>
        )}
      />

      <div className="card mb-6 p-5"><ProgressSteps status={s.status} /></div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card p-5 lg:col-span-2">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">Shipment details</h2>
          <dl className="grid gap-4 sm:grid-cols-2">
            <Detail label="Sender">{s.senderName}</Detail>
            <Detail label="Receiver">{s.receiverName}</Detail>
            <Detail label="Origin">{s.origin}</Detail>
            <Detail label="Destination">{s.destination}</Detail>
            <Detail label="Estimated delivery">{s.estimatedDelivery ? formatDate(s.estimatedDelivery) : null}</Detail>
            <Detail label="Created">{s.createdAt ? formatDateTime(s.createdAt) : null}</Detail>
            <Detail label="Customer">{s.customerName}</Detail>
            <Detail label="Current warehouse">{s.warehouseName}</Detail>
            <Detail label="Weight">{s.weightKg ? `${s.weightKg} kg` : null}</Detail>
            <Detail label="Description">{s.description}</Detail>
          </dl>
        </section>
        <section className="card p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">Tracking history</h2>
          <Timeline events={events} />
        </section>
      </div>

      {isAdmin && (
        <>
          <ShipmentFormModal open={modal === 'edit'} shipment={s} onClose={() => setModal(null)} onSaved={() => { setModal(null); reload(); }} />
          <FormModal
            open={modal === 'status'} title="Update shipment status" submitLabel="Update status" onClose={() => setModal(null)} onSubmit={changeStatus} size="sm"
            defaults={{ status: nextStatuses[0] || '', note: '', warehouseId: '' }}
            fields={[
              { name: 'status', label: 'New status', type: 'select', required: true, options: nextStatuses.map((n) => ({ value: n, label: statusLabel(n) })), span: 2 },
              { name: 'warehouseId', label: 'Warehouse (optional)', type: 'select', numeric: true, options: (warehouses?.content || []).map((w) => ({ value: w.id, label: `${w.name} (${w.city})` })), span: 2, hint: 'Used when the shipment arrives at a warehouse.' },
              { name: 'note', label: 'Note (optional)', type: 'textarea', maxLength: 500 },
            ]}
          />
          <FormModal
            open={modal === 'assign'} title="Assign delivery agent" submitLabel="Assign" onClose={() => setModal(null)} onSubmit={assign} size="sm"
            defaults={{ agentId: '', notes: '' }}
            fields={[
              { name: 'agentId', label: 'Delivery agent', type: 'select', numeric: true, required: true, options: (agents?.content || []).map((a) => ({ value: a.id, label: `${a.name}${a.vehicle ? ` · ${a.vehicle}` : ''}` })), span: 2 },
              { name: 'notes', label: 'Instructions (optional)', type: 'textarea', maxLength: 1000 },
            ]}
          />
          <ConfirmDialog open={modal === 'delete'} danger busy={busy} title="Delete shipment?" confirmLabel="Delete"
            message={`${s.trackingNumber} and its tracking history will be permanently removed.`} onConfirm={remove} onCancel={() => setModal(null)} />
        </>
      )}
    </>
  );
}
