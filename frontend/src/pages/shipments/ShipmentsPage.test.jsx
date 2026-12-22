import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import ShipmentsPage from './ShipmentsPage';
import { shipmentService } from '../../services/shipmentService';

const auth = vi.hoisted(() => ({ role: 'ROLE_ADMIN' }));
vi.mock('../../context/AuthContext', () => ({ useAuth: () => ({ user: { role: auth.role, email: 'a@b.c', fullName: 'A B' } }) }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('../../services/resources', () => ({
  customerService: { list: vi.fn().mockResolvedValue({ content: [] }) },
  warehouseService: { list: vi.fn().mockResolvedValue({ content: [] }) },
}));
vi.mock('../../services/shipmentService', () => ({ shipmentService: { list: vi.fn(), remove: vi.fn(), create: vi.fn(), update: vi.fn() } }));

const row = { id: 1, trackingNumber: 'LT-AAA111', senderName: 'Sam', receiverName: 'Rae', origin: 'Karachi', destination: 'Lahore', status: 'CREATED', createdAt: '2026-11-01T10:00:00' };
const page = { content: [row], totalElements: 1, totalPages: 1, number: 0, size: 10, first: true, last: true, numberOfElements: 1 };

const renderPage = () => render(<MemoryRouter><ShipmentsPage /></MemoryRouter>);

describe('ShipmentsPage', () => {
  beforeEach(() => {
    auth.role = 'ROLE_ADMIN';
    shipmentService.list.mockReset().mockResolvedValue(page);
    shipmentService.remove.mockReset().mockResolvedValue({});
  });

  it('lists shipments from the API and sends the chosen status filter', async () => {
    renderPage();
    expect(await screen.findByText('LT-AAA111')).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText('Filter by status'), 'DELIVERED');
    await waitFor(() => expect(shipmentService.list).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'DELIVERED', page: 0 })));
  });

  it('lets admins create, edit and delete', async () => {
    renderPage();
    await screen.findByText('LT-AAA111');
    expect(screen.getAllByRole('button', { name: /new shipment/i }).length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'Edit LT-AAA111' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Delete LT-AAA111' }));
    const dialog = await screen.findByRole('dialog', { name: /delete shipment/i });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(shipmentService.remove).toHaveBeenCalledWith(1));
  });

  it('is read-only for customers', async () => {
    auth.role = 'ROLE_CUSTOMER';
    renderPage();
    await screen.findByText('LT-AAA111');
    expect(screen.queryByRole('button', { name: /new shipment/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /delete lt-aaa111/i })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'View LT-AAA111' })).toBeInTheDocument();
  });

  it('shows an error state with retry when the API fails', async () => {
    shipmentService.list.mockImplementation(() => Promise.reject({ request: {} }));
    renderPage();
    expect(await screen.findByText(/Cannot reach the server/)).toBeInTheDocument();
    shipmentService.list.mockReset().mockResolvedValue(page);
    await userEvent.click(screen.getByRole('button', { name: /try again/i }));
    expect(await screen.findByText('LT-AAA111')).toBeInTheDocument();
  });
});
