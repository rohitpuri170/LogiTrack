import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import PageHeader from '../../components/common/PageHeader';
import { ErrorState, Spinner } from '../../components/common/Spinner';
import { useAsync } from '../../hooks/useAsync';
import { reportService } from '../../services/resources';
import { getErrorMessage } from '../../utils/errors';
import { STATUS_COLORS, statusLabel } from '../../utils/status';

function TopChart({ title, rows, color }) {
  return (
    <section className="card p-4">
      <h2 className="mb-2 text-sm font-semibold text-slate-900">{title}</h2>
      {rows.length === 0 ? <p className="py-10 text-center text-sm text-slate-500">No data yet.</p> : (
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} layout="vertical" margin={{ left: 10 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
              <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
              <YAxis type="category" dataKey="label" width={90} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="count" name="Shipments" fill={color} radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}

export default function ReportsPage() {
  const { data, loading, error, reload } = useAsync(() => reportService.summary());
  const [exporting, setExporting] = useState(false);

  const exportCsv = async () => {
    setExporting(true);
    try { await reportService.downloadShipmentsCsv(); } catch (err) { toast.error(getErrorMessage(err)); } finally { setExporting(false); }
  };

  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const statusRows = Object.entries(data.byStatus);
  return (
    <>
      <PageHeader title="Reports & analytics" subtitle="Delivery performance and shipment volume."
        actions={<button type="button" className="btn btn-secondary" onClick={exportCsv} disabled={exporting}><Download className="h-4 w-4" /> {exporting ? 'Exporting…' : 'Export shipments (CSV)'}</button>} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card p-4"><p className="text-sm text-slate-500">Total shipments</p><p className="text-2xl font-semibold text-slate-900">{data.totalShipments}</p></div>
        <div className="card p-4"><p className="text-sm text-slate-500">Delivery success rate</p><p className="text-2xl font-semibold text-slate-900">{data.deliverySuccessRate == null ? '—' : `${data.deliverySuccessRate}%`}</p><p className="text-xs text-slate-400">Completed ÷ (completed + failed) deliveries</p></div>
        <div className="card p-4 sm:col-span-2"><p className="mb-2 text-sm text-slate-500">Shipments by status</p>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {statusRows.map(([s, n]) => (
              <span key={s} className="inline-flex items-center gap-1.5 text-sm text-slate-700"><span className="h-2.5 w-2.5 rounded-full" style={{ background: STATUS_COLORS[s] }} />{statusLabel(s)}: <strong>{n}</strong></span>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <TopChart title="Top origins" rows={data.topOrigins} color="#6366f1" />
        <TopChart title="Top destinations" rows={data.topDestinations} color="#10b981" />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <section className="card overflow-hidden">
          <h2 className="border-b border-slate-200 px-4 py-3 text-sm font-semibold text-slate-900">Agent performance</h2>
          {data.agentPerformance.length === 0 ? <p className="px-4 py-10 text-center text-sm text-slate-500">No deliveries assigned yet.</p> : (
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-2">Agent</th><th className="px-4 py-2">Completed</th><th className="px-4 py-2">Failed</th><th className="px-4 py-2">Open</th></tr></thead>
              <tbody className="divide-y divide-slate-100">{data.agentPerformance.map((a) => (
                <tr key={a.agentId}><td className="px-4 py-2 font-medium text-slate-900">{a.name}</td><td className="px-4 py-2">{a.completed}</td><td className="px-4 py-2">{a.failed}</td><td className="px-4 py-2">{a.inProgress}</td></tr>
              ))}</tbody>
            </table>
          )}
        </section>
        <section className="card overflow-hidden">
          <h2 className="border-b border-slate-200 px-4 py-3 text-sm font-semibold text-slate-900">Warehouse load</h2>
          {data.warehouseLoad.length === 0 ? <p className="px-4 py-10 text-center text-sm text-slate-500">No warehouses yet.</p> : (
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-2">Warehouse</th><th className="px-4 py-2">City</th><th className="px-4 py-2">Shipments</th><th className="px-4 py-2">Capacity</th></tr></thead>
              <tbody className="divide-y divide-slate-100">{data.warehouseLoad.map((w) => (
                <tr key={w.id}><td className="px-4 py-2 font-medium text-slate-900">{w.name}</td><td className="px-4 py-2">{w.city}</td><td className="px-4 py-2">{w.shipments}</td><td className="px-4 py-2">{w.capacity ?? '—'}</td></tr>
              ))}</tbody>
            </table>
          )}
        </section>
      </div>
    </>
  );
}
