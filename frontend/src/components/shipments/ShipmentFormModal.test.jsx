import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ShipmentFormModal from './ShipmentFormModal';
import { shipmentService } from '../../services/shipmentService';

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('../../services/shipmentService', () => ({ shipmentService: { create: vi.fn(), update: vi.fn() } }));
vi.mock('../../services/resources', () => ({
  customerService: { list: vi.fn().mockResolvedValue({ content: [{ id: 7, name: 'Acme Ltd' }] }) },
  warehouseService: { list: vi.fn().mockResolvedValue({ content: [] }) },
}));

async function fill(label, value) {
  await userEvent.type(screen.getByLabelText(label), value);
}

describe('ShipmentFormModal', () => {
  beforeEach(() => { shipmentService.create.mockReset(); shipmentService.update.mockReset(); });

  it('requires the mandatory fields', async () => {
    const onSaved = vi.fn();
    render(<ShipmentFormModal open onClose={() => {}} onSaved={onSaved} />);
    await userEvent.click(screen.getByRole('button', { name: /create shipment/i }));
    expect(await screen.findByText('Sender is required')).toBeInTheDocument();
    expect(screen.getByText('Receiver is required')).toBeInTheDocument();
    expect(screen.getByText('Origin is required')).toBeInTheDocument();
    expect(screen.getByText('Destination is required')).toBeInTheDocument();
    expect(shipmentService.create).not.toHaveBeenCalled();
  });

  it('creates a shipment and omits the blank tracking number so the server generates it', async () => {
    shipmentService.create.mockResolvedValue({ id: 1, trackingNumber: 'LT-ABC' });
    const onSaved = vi.fn();
    render(<ShipmentFormModal open onClose={() => {}} onSaved={onSaved} />);
    await fill('Sender', 'Rohit');
    await fill('Receiver', 'Ali');
    await fill('Origin', 'Karachi');
    await fill('Destination', 'Lahore');
    await userEvent.click(screen.getByRole('button', { name: /create shipment/i }));
    await waitFor(() => expect(shipmentService.create).toHaveBeenCalledTimes(1));
    const payload = shipmentService.create.mock.calls[0][0];
    expect(payload).toMatchObject({ senderName: 'Rohit', receiverName: 'Ali', origin: 'Karachi', destination: 'Lahore' });
    expect(payload.trackingNumber).toBeUndefined();
    expect(onSaved).toHaveBeenCalled();
  });

  it('shows server-side field errors next to the input', async () => {
    shipmentService.create.mockImplementation(() => Promise.reject({ response: { status: 400, data: { message: 'Validation failed', errors: { trackingNumber: 'Tracking number already exists' } } } }));
    render(<ShipmentFormModal open onClose={() => {}} onSaved={() => {}} />);
    await fill('Tracking number', 'TRK1');
    await fill('Sender', 'A');
    await fill('Receiver', 'B');
    await fill('Origin', 'X');
    await fill('Destination', 'Y');
    await userEvent.click(screen.getByRole('button', { name: /create shipment/i }));
    expect(await screen.findByText('Tracking number already exists')).toBeInTheDocument();
  });

  it('rejects tracking numbers with invalid characters', async () => {
    render(<ShipmentFormModal open onClose={() => {}} onSaved={() => {}} />);
    await fill('Tracking number', 'bad number!');
    await userEvent.click(screen.getByRole('button', { name: /create shipment/i }));
    expect(await screen.findByText('Letters, digits and hyphens only')).toBeInTheDocument();
  });

  it('updates an existing shipment without sending its status', async () => {
    shipmentService.update.mockResolvedValue({ id: 5, trackingNumber: 'TRK5' });
    const shipment = { id: 5, trackingNumber: 'TRK5', senderName: 'A', receiverName: 'B', origin: 'X', destination: 'Y', status: 'PICKED_UP' };
    render(<ShipmentFormModal open shipment={shipment} onClose={() => {}} onSaved={() => {}} />);
    await userEvent.click(screen.getByRole('button', { name: /save changes/i }));
    await waitFor(() => expect(shipmentService.update).toHaveBeenCalled());
    const [id, payload] = shipmentService.update.mock.calls[0];
    expect(id).toBe(5);
    expect(payload.status).toBeUndefined();
    expect(payload.trackingNumber).toBe('TRK5');
  });
});
