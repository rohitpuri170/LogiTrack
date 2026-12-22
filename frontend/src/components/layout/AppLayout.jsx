import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3, Bell, LayoutDashboard, LogOut, MapPin, Menu, Package, Settings, Truck, UserCog, Users, Warehouse, X, Contact,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { notificationService } from '../../services/resources';
import { statusLabel } from '../../utils/status';

const NAV = {
  ROLE_ADMIN: [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/shipments', label: 'Shipments', icon: Package },
    { to: '/tracking', label: 'Tracking', icon: MapPin },
    { to: '/deliveries', label: 'Deliveries', icon: Truck },
    { to: '/customers', label: 'Customers', icon: Contact },
    { to: '/agents', label: 'Delivery agents', icon: Users },
    { to: '/warehouses', label: 'Warehouses', icon: Warehouse },
    { to: '/reports', label: 'Reports', icon: BarChart3 },
    { to: '/users', label: 'Users & roles', icon: UserCog },
  ],
  ROLE_CUSTOMER: [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/shipments', label: 'My shipments', icon: Package },
    { to: '/tracking', label: 'Track a shipment', icon: MapPin },
  ],
  ROLE_DELIVERY_AGENT: [
    { to: '/deliveries', label: 'My deliveries', icon: Truck },
    { to: '/tracking', label: 'Track a shipment', icon: MapPin },
  ],
};

const SECONDARY = [
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/profile', label: 'Profile & settings', icon: Settings },
];

function NavItem({ item, onClick }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      onClick={onClick}
      className={({ isActive }) =>
        `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${isActive ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-slate-800 hover:text-white'}`}
    >
      <Icon className="h-4 w-4 shrink-0" />
      {item.label}
    </NavLink>
  );
}

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  useEffect(() => { setOpen(false); }, [location.pathname]);

  // Poll the unread badge; failures are silent because the bell is not critical.
  useEffect(() => {
    let cancelled = false;
    const load = () => notificationService.unreadCount().then((n) => { if (!cancelled) setUnread(n); }).catch(() => {});
    load();
    const id = setInterval(load, 60000);
    return () => { cancelled = true; clearInterval(id); };
  }, [location.pathname]);

  const items = NAV[user.role] || [];
  const handleLogout = () => { logout(); navigate('/login', { replace: true }); };

  return (
    <div className="flex h-full">
      {open && <div className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden" onClick={() => setOpen(false)} aria-hidden="true" />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-slate-900 px-3 py-4 transition-transform lg:static lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="mb-6 flex items-center justify-between px-2">
          <Link to="/" className="flex items-center gap-2 text-lg font-semibold text-white">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600"><Truck className="h-4 w-4" /></span>
            LogiTrack
          </Link>
          <button type="button" className="rounded p-1 text-slate-400 hover:text-white lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu">
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto" aria-label="Main">
          {items.map((item) => <NavItem key={item.to} item={item} onClick={() => setOpen(false)} />)}
          <div className="my-3 border-t border-slate-800" />
          {SECONDARY.map((item) => <NavItem key={item.to} item={item} onClick={() => setOpen(false)} />)}
        </nav>
        <button type="button" onClick={handleLogout} className="mt-2 flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white">
          <LogOut className="h-4 w-4" /> Sign out
        </button>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4">
          <button type="button" className="rounded-md p-2 text-slate-600 hover:bg-slate-100 lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
          <div className="hidden lg:block" />
          <div className="flex items-center gap-3">
            <Link to="/notifications" className="relative rounded-full p-2 text-slate-500 hover:bg-slate-100" aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}>
              <Bell className="h-5 w-5" />
              {unread > 0 && (
                <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-semibold text-white">
                  {unread > 99 ? '99+' : unread}
                </span>
              )}
            </Link>
            <Link to="/profile" className="flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-slate-100">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-700">
                {(user.fullName || user.email).charAt(0).toUpperCase()}
              </span>
              <span className="hidden text-left leading-tight sm:block">
                <span className="block text-sm font-medium text-slate-800">{user.fullName || user.email}</span>
                <span className="block text-xs text-slate-500">{statusLabel(user.role)}</span>
              </span>
            </Link>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-7xl p-4 sm:p-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
