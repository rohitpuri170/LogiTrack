import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { homePathFor, useAuth } from '../context/AuthContext';

/**
 * Requires a signed-in user and, optionally, one of the allowed roles.
 * This only shapes the UI: the backend enforces permissions on every request.
 */
export default function ProtectedRoute({ roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-slate-500" role="status">
        Loading…
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (roles && !roles.includes(user.role)) return <Forbidden role={user.role} />;
  return <Outlet />;
}

function Forbidden({ role }) {
  return (
    <div className="mx-auto mt-24 max-w-md text-center">
      <ShieldAlert className="mx-auto h-10 w-10 text-amber-500" />
      <h1 className="mt-4 text-lg font-semibold text-slate-900">You don’t have access to this page</h1>
      <p className="mt-1 text-sm text-slate-500">Your role does not include this area.</p>
      <a href={homePathFor(role)} className="btn btn-primary mt-6">Go to my home page</a>
    </div>
  );
}
