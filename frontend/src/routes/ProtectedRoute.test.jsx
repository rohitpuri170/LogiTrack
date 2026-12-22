import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';

const auth = vi.hoisted(() => ({ state: { user: null, loading: false } }));
vi.mock('../context/AuthContext', () => ({
  useAuth: () => auth.state,
  homePathFor: (role) => (role === 'ROLE_DELIVERY_AGENT' ? '/deliveries' : '/dashboard'),
}));

function renderAt(path, roles) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/login" element={<p>Login screen</p>} />
        <Route element={<ProtectedRoute roles={roles} />}>
          <Route path="/customers" element={<p>Customers screen</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('ProtectedRoute', () => {
  it('redirects anonymous visitors to the login page', () => {
    auth.state = { user: null, loading: false };
    renderAt('/customers');
    expect(screen.getByText('Login screen')).toBeInTheDocument();
  });

  it('shows a loading state while the session is restored', () => {
    auth.state = { user: null, loading: true };
    renderAt('/customers');
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('blocks users whose role is not allowed', () => {
    auth.state = { user: { role: 'ROLE_CUSTOMER' }, loading: false };
    renderAt('/customers', ['ROLE_ADMIN']);
    expect(screen.getByText(/don’t have access/i)).toBeInTheDocument();
    expect(screen.queryByText('Customers screen')).not.toBeInTheDocument();
  });

  it('lets allowed roles through', () => {
    auth.state = { user: { role: 'ROLE_ADMIN' }, loading: false };
    renderAt('/customers', ['ROLE_ADMIN']);
    expect(screen.getByText('Customers screen')).toBeInTheDocument();
  });
});
