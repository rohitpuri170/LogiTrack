import { Suspense, lazy, useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { toast } from 'sonner';
import { homePathFor, useAuth } from './context/AuthContext';
import ProtectedRoute from './routes/ProtectedRoute';
import AppLayout from './components/layout/AppLayout';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ShipmentsPage from './pages/shipments/ShipmentsPage';
import ShipmentDetailPage from './pages/shipments/ShipmentDetailPage';
import TrackPage from './pages/tracking/TrackPage';
import CustomersPage from './pages/customers/CustomersPage';
import DeliveriesPage from './pages/deliveries/DeliveriesPage';
import AgentsPage from './pages/agents/AgentsPage';
import WarehousesPage from './pages/warehouses/WarehousesPage';
import UsersPage from './pages/users/UsersPage';
import NotificationsPage from './pages/notifications/NotificationsPage';
import ProfilePage from './pages/settings/ProfilePage';
import { Spinner } from './components/common/Spinner';

// Chart-heavy pages are loaded on demand to keep the first bundle small.
const DashboardPage = lazy(() => import('./pages/dashboard/DashboardPage'));
const ReportsPage = lazy(() => import('./pages/reports/ReportsPage'));

const ADMIN = 'ROLE_ADMIN';
const CUSTOMER = 'ROLE_CUSTOMER';
const AGENT = 'ROLE_DELIVERY_AGENT';

function GuestOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  return user ? <Navigate to={homePathFor(user.role)} replace /> : children;
}

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  return <Navigate to={user ? homePathFor(user.role) : '/login'} replace />;
}

function NotFound() {
  return (
    <div className="mx-auto mt-24 max-w-md text-center">
      <p className="text-5xl font-semibold text-slate-300">404</p>
      <h1 className="mt-4 text-lg font-semibold text-slate-900">Page not found</h1>
      <a href="/" className="btn btn-primary mt-6">Back to home</a>
    </div>
  );
}

export default function App() {
  const { sessionExpired } = useAuth();

  useEffect(() => {
    if (sessionExpired) toast.error('Your session has expired. Please sign in again.');
  }, [sessionExpired]);

  return (
    <Suspense fallback={<Spinner />}>
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<GuestOnly><LoginPage /></GuestOnly>} />
      <Route path="/register" element={<GuestOnly><RegisterPage /></GuestOnly>} />
      <Route path="/track/:trackingNumber?" element={<TrackPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/tracking/:trackingNumber?" element={<TrackPage embedded />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/profile" element={<ProfilePage />} />

          <Route element={<ProtectedRoute roles={[ADMIN, CUSTOMER]} />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/shipments" element={<ShipmentsPage />} />
            <Route path="/shipments/:id" element={<ShipmentDetailPage />} />
          </Route>

          <Route element={<ProtectedRoute roles={[ADMIN, AGENT]} />}>
            <Route path="/deliveries" element={<DeliveriesPage />} />
          </Route>

          <Route element={<ProtectedRoute roles={[ADMIN]} />}>
            <Route path="/customers" element={<CustomersPage />} />
            <Route path="/agents" element={<AgentsPage />} />
            <Route path="/warehouses" element={<WarehousesPage />} />
            <Route path="/users" element={<UsersPage />} />
            <Route path="/reports" element={<ReportsPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
    </Suspense>
  );
}
