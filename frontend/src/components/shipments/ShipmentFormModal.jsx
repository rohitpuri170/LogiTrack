import { useMemo } from 'react';
import { toast } from 'sonner';
import FormModal from '../common/FormModal';
import { useAsync } from '../../hooks/useAsync';
import { customerService, warehouseService } from '../../services/resources';
import { shipmentService } from '../../services/shipmentService';

/** Create (shipment == null) or edit a shipment. Status changes happen through the status action, not here. */
export default function ShipmentFormModal({ open, shipment, onClose, onSaved }) {
  const editing = Boolean(shipment);
  const { data: customers } = useAsync(() => (open ? customerService.list({ size: 100, sortBy: 'name', direction: 'asc' }) : Promise.resolve(null)), [open]);
  const { data: warehouses } = useAsync(() => (open ? warehouseService.list({ size: 100, active: true }) : Promise.resolve(null)), [open]);

  const fields = useMemo(() => [
    { name: 'trackingNumber', label: 'Tracking number', required: editing, maxLength: 40, pattern: /^[A-Za-z0-9-]+$/, patternMessage: 'Letters, digits and hyphens only', hint: editing ? undefined : 'Leave blank to generate one automatically' },
    { name: 'estimatedDelivery', label: 'Estimated delivery', type: 'date' },
    { name: 'senderName', label: 'Sender', required: true, maxLength: 120 },
    { name: 'receiverName', label: 'Receiver', required: true, maxLength: 120 },
    { name: 'origin', label: 'Origin', required: true, maxLength: 120 },
    { name: 'destination', label: 'Destination', required: true, maxLength: 120 },
    { name: 'customerId', label: 'Customer account', type: 'select', numeric: true, options: (customers?.content || []).map((c) => ({ value: c.id, label: c.name })) },
    { name: 'warehouseId', label: 'Current warehouse', type: 'select', numeric: true, options: (warehouses?.content || []).map((w) => ({ value: w.id, label: `${w.name} (${w.city})` })) },
    { name: 'weightKg', label: 'Weight (kg)', type: 'number', positive: true },
    { name: 'description', label: 'Description', type: 'textarea', maxLength: 1000 },
  ], [editing, customers, warehouses]);

  const defaults = shipment
    ? {
      trackingNumber: shipment.trackingNumber,
      senderName: shipment.senderName,
      receiverName: shipment.receiverName,
      origin: shipment.origin,
      destination: shipment.destination,
      customerId: shipment.customerId ?? '',
      warehouseId: shipment.warehouseId ?? '',
      estimatedDelivery: shipment.estimatedDelivery ?? '',
      weightKg: shipment.weightKg ?? '',
      description: shipment.description ?? '',
    }
    : {};

  const submit = async (values) => {
    const saved = editing ? await shipmentService.update(shipment.id, values) : await shipmentService.create(values);
    toast.success(editing ? 'Shipment updated' : `Shipment created: ${saved.trackingNumber}`);
    onSaved(saved);
  };

  return (
    <FormModal
      key={shipment?.id ?? 'new'}
      open={open}
      title={editing ? `Edit ${shipment.trackingNumber}` : 'New shipment'}
      fields={fields}
      defaults={defaults}
      submitLabel={editing ? 'Save changes' : 'Create shipment'}
      onSubmit={submit}
      onClose={onClose}
      size="lg"
    />
  );
}
