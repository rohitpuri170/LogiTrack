import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AlertTriangle, CheckCircle2, Package, Truck } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import StatusBadge from '../../components/common/StatusBadge';
import { ErrorState, Spinner } from '../../components/common/Spinner';
import { useAsync } from '../../hooks/useAsync';
import { useAuth } from '../../context/AuthContext';
import { dashboardService } from '../../services/resources';
import { formatDate, formatMonth } from '../../utils/format';
import { STATUS_COLORS, statusLabel } from '../../utils/status';

function StatCard({ icon: Icon, label, value, tone }) {
  return (
    <div className="card flex items-center gap-4 p-4">
      <span className={`flex h-11 w-11 items-center justify-center rounded-lg ${tone}`}><Icon className="h-5 w-5" /></span>
      <div>
        <p className="text-sm text-slate-500">{label}</p>
        <p className="text-2xl font-semibold text-slate-900">{value}</p>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsync(() => dashboardService.stats());
  const isAdmin = user.role === 'ROLE_ADMIN';

  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const by = data.byStatus;
  const active = data.totalShipments - (by.DELIVERED || 0) - (by.CANCELLED || 0);
  const pie = Object.entries(by).filter(([, n]) => n > 0).map(([name, value]) => ({ name, label: statusLabel(name), value }));
  const monthly = data.monthlyActivity.map((m) => ({ ...m, label: formatMonth(m.month) }));

  return (
    <>
      <PageHeader title={`Welcome back, ${(user.fullName || '').split(' ')[0] || 'there'}`} subtitle={isAdmin ? 'Operations overview across all shipments.' : 'An overview of your shipments.'} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Package} label="Total shipments" value={data.totalShipments} tone="bg-indigo-50 text-indigo-600" />
        <StatCard icon={Truck} label="Active (not delivered)" value={active} tone="bg-sky-50 text-sky-600" />
        <StatCard icon={CheckCircle2} label="Delivered" value={by.DELIVERED || 0} tone="bg-emerald-50 text-emerald-600" />
        <StatCard icon={AlertTriangle} label="Failed delivery" value={by.FAILED_DELIVERY || 0} tone="bg-rose-50 text-rose-600" />
      </div>

      {isAdmin && (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[['Customers', data.totalCustomers, '/customers'], ['Delivery agents', data.totalAgents, '/agents'], ['Warehouses', data.totalWarehouses, '/warehouses'], ['Open deliveries', data.activeDeliveries, '/deliveries']].map(([label, value, to]) => (
            <Link key={label} to={to} className="card flex items-center justify-between px-4 py-3 transition hover:border-indigo-300">
              <span className="text-sm text-slate-500">{label}</span>
              <span className="text-lg font-semibold text-slate-900">{value}</span>
            </Link>
          ))}
        </div>
      )}

      <div className="mt-6 grid gap-4 lg:grid-cols-5">
        <section className="card p-4 lg:col-span-2">
          <h2 className="mb-2 text-sm font-semibold text-slate-900">Status distribution</h2>
          {pie.length === 0 ? <p className="py-16 text-center text-sm text-slate-500">No shipments yet.</p> : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pie} dataKey="value" nameKey="label" innerRadius={55} outerRadius={85} paddingAngle={2}>
                    {pie.map((s) => <Cell key={s.name} fill={STATUS_COLORS[s.name]} />)}
                  </Pie>
                  <Tooltip />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
        <section className="card p-4 lg:col-span-3">
          <h2 className="mb-2 text-sm font-semibold text-slate-900">Monthly activity (last 6 months)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthly} margin={{ left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="created" name="Created" fill="#6366f1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="delivered" name="Delivered" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-1 text-xs text-slate-400">Shipments created before creation dates were recorded are not counted in “Created”.</p>
        </section>
      </div>

      <section className="card mt-6 overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <h2 className="text-sm font-semibold text-slate-900">Recent shipments</h2>
          <Link to="/shipments" className="text-sm font-medium text-indigo-600 hover:underline">View all</Link>
        </div>
        {data.recentShipments.length === 0 ? <p className="px-4 py-10 text-center text-sm text-slate-500">No shipments yet.</p> : (
          <ul className="divide-y divide-slate-100">
            {data.recentShipments.map((s) => (
              <li key={s.id}>
                <Link to={`/shipments/${s.id}`} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 hover:bg-slate-50">
                  <span>
                    <span className="block text-sm font-medium text-slate-900">{s.trackingNumber}</span>
                    <span className="block text-xs text-slate-500">{s.origin} → {s.destination} · {formatDate(s.createdAt)}</span>
                  </span>
                  <StatusBadge status={s.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
