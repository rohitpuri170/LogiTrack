import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DataTable from './DataTable';

const columns = [{ key: 'name', header: 'Name' }];
const page = (content, extra = {}) => ({ content, totalElements: content.length, totalPages: 1, number: 0, size: 10, first: true, last: true, numberOfElements: content.length, ...extra });

describe('DataTable', () => {
  it('renders rows and pagination info', () => {
    render(<DataTable columns={columns} page={page([{ id: 1, name: 'Karachi Hub' }])} />);
    expect(screen.getByText('Karachi Hub')).toBeInTheDocument();
    expect(screen.getByText(/Showing 1–1 of 1/)).toBeInTheDocument();
  });

  it('shows an empty state', () => {
    render(<DataTable columns={columns} page={page([])} emptyTitle="No warehouses yet" />);
    expect(screen.getByText('No warehouses yet')).toBeInTheDocument();
  });

  it('shows the error with a retry button', async () => {
    const onRetry = vi.fn();
    render(<DataTable columns={columns} page={null} error="Cannot reach the server" onRetry={onRetry} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Cannot reach the server');
    await userEvent.click(screen.getByRole('button', { name: /try again/i }));
    expect(onRetry).toHaveBeenCalled();
  });

  it('requests the next page', async () => {
    const onPage = vi.fn();
    render(<DataTable columns={columns} page={page([{ id: 1, name: 'A' }], { totalPages: 3, last: false })} onPage={onPage} />);
    await userEvent.click(screen.getByRole('button', { name: /next page/i }));
    expect(onPage).toHaveBeenCalledWith(1);
  });
});
