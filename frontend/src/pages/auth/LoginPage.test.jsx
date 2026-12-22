import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import LoginPage from './LoginPage';

const login = vi.hoisted(() => vi.fn());
vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({ login }),
  homePathFor: (role) => (role === 'ROLE_DELIVERY_AGENT' ? '/deliveries' : '/dashboard'),
}));

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/dashboard" element={<p>Dashboard screen</p>} />
        <Route path="/deliveries" element={<p>Deliveries screen</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('LoginPage', () => {
  beforeEach(() => { login.mockReset(); });

  it('validates required fields before calling the API', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
  });

  it('rejects a malformed email', async () => {
    renderPage();
    await userEvent.type(screen.getByLabelText('Email'), 'not-an-email');
    await userEvent.type(screen.getByLabelText('Password'), 'secret123');
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByText('Enter a valid email address')).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
  });

  it('signs in and goes to the role’s home page', async () => {
    login.mockResolvedValue({ role: 'ROLE_ADMIN' });
    renderPage();
    await userEvent.type(screen.getByLabelText('Email'), 'admin@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'secret123');
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByText('Dashboard screen')).toBeInTheDocument();
    expect(login).toHaveBeenCalledWith('admin@example.com', 'secret123');
  });

  it('sends delivery agents to their deliveries', async () => {
    login.mockResolvedValue({ role: 'ROLE_DELIVERY_AGENT' });
    renderPage();
    await userEvent.type(screen.getByLabelText('Email'), 'driver@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'secret123');
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByText('Deliveries screen')).toBeInTheDocument();
  });

  it('shows the backend message when credentials are wrong', async () => {
    login.mockImplementation(() => Promise.reject(Object.assign(new Error('Request failed'), { response: { status: 401, data: { message: 'Invalid email or password' } } })));
    renderPage();
    await userEvent.type(screen.getByLabelText('Email'), 'admin@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'wrong-pass');
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    await waitFor(() => expect(screen.queryByText('Dashboard screen')).not.toBeInTheDocument());
  });
});
