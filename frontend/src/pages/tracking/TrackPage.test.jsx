import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import TrackPage from './TrackPage';
import { shipmentService } from '../../services/shipmentService';

vi.mock('../../context/AuthContext', () => ({ useAuth: () => ({ user: null }) }));
vi.mock('../../services/shipmentService', () => ({ shipmentService: { publicTrack: vi.fn() } }));

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes><Route path="/track/:trackingNumber?" element={<TrackPage />} /></Routes>
    </MemoryRouter>,
  );
}

describe('TrackPage', () => {
  beforeEach(() => { shipmentService.publicTrack.mockReset(); });

  it('shows the real shipment status and history', async () => {
    shipmentService.publicTrack.mockResolvedValue({
      trackingNumber: 'LT-ABC123', status: 'IN_WAREHOUSE', origin: 'Karachi', destination: 'Lahore', estimatedDelivery: null,
      events: [{ status: 'CREATED', timestamp: '2026-11-01T09:00:00' }, { status: 'PICKED_UP', timestamp: '2026-11-02T09:00:00' }, { status: 'IN_WAREHOUSE', timestamp: '2026-11-03T09:00:00' }],
    });
    renderAt('/track/LT-ABC123');
    expect(await screen.findByText('LT-ABC123')).toBeInTheDocument();
    expect(screen.getByText('Karachi')).toBeInTheDocument();
    expect(screen.getByText('Not available')).toBeInTheDocument(); // no invented ETA
    expect(shipmentService.publicTrack).toHaveBeenCalledWith('LT-ABC123');
  });

  it('tells the user when nothing was found', async () => {
    shipmentService.publicTrack.mockImplementation(() => Promise.reject(Object.assign(new Error('Request failed'), { response: { status: 404, data: { message: 'Shipment not found' } } })));
    renderAt('/track/UNKNOWN');
    expect(await screen.findByText('No shipment found')).toBeInTheDocument();
  });

  it('looks up the number typed into the search box', async () => {
    shipmentService.publicTrack.mockResolvedValue({ trackingNumber: 'LT-XYZ', status: 'CREATED', origin: 'A', destination: 'B', events: [] });
    renderAt('/track');
    expect(shipmentService.publicTrack).not.toHaveBeenCalled();
    await userEvent.type(screen.getByLabelText('Tracking number'), 'LT-XYZ');
    await userEvent.click(screen.getByRole('button', { name: 'Track' }));
    expect(await screen.findByText('Shipment history')).toBeInTheDocument();
    expect(shipmentService.publicTrack).toHaveBeenCalledWith('LT-XYZ');
  });
});
