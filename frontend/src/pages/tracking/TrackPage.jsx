import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { MapPin, Search, Truck } from 'lucide-react';
import StatusBadge from '../../components/common/StatusBadge';
import { Spinner } from '../../components/common/Spinner';
import Timeline, { ProgressSteps } from '../../components/tracking/Timeline';
import { useAuth } from '../../context/AuthContext';
import { useAsync } from '../../hooks/useAsync';
import { shipmentService } from '../../services/shipmentService';
import { formatDate } from '../../utils/format';

/** Tracking by number using the public endpoint. `embedded` renders inside the signed-in layout. */
export default function TrackPage({ embedded = false }) {
  const { trackingNumber } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [input, setInput] = useState(trackingNumber || '');
  useEffect(() => { setInput(trackingNumber || ''); }, [trackingNumber]);

  const { data, loading, error, status } = useAsync(
    () => (trackingNumber ? shipmentService.publicTrack(trackingNumber) : Promise.resolve(null)),
    [trackingNumber],
  );

  const submit = (e) => {
    e.preventDefault();
    const value = input.trim();
    if (value) navigate(`${embedded ? '/tracking' : '/track'}/${encodeURIComponent(value)}`);
  };

  const events = (data?.events || []).map((ev, i) => ({ key: i, status: ev.status, at: ev.timestamp }));

  const content = (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Track your shipment</h1>
        <p className="mt-1 text-sm text-slate-500">Enter your tracking number to see where it is.</p>
      </div>
      <form onSubmit={submit} className="card flex gap-2 p-2" role="search">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="e.g. LT-7KQ2M9XB4D" aria-label="Tracking number" className="input border-0 pl-9 shadow-none focus:ring-0" />
        </div>
        <button type="submit" className="btn btn-primary" disabled={!input.trim()}>Track</button>
      </form>

      {trackingNumber && loading && <Spinner label="Looking up shipment…" />}
      {trackingNumber && !loading && error && (
        <div className="card mt-6 px-4 py-10 text-center" role="alert">
          <MapPin className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-2 text-sm font-medium text-slate-900">{status === 404 ? 'No shipment found' : 'Couldn’t look up this shipment'}</p>
          <p className="mt-1 text-sm text-slate-500">{status === 404 ? `We couldn’t find “${trackingNumber}”. Check the number and try again.` : error}</p>
        </div>
      )}
      {data && (
        <div className="mt-6 space-y-6">
          <section className="card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">Tracking number</p>
                <p className="text-lg font-semibold text-slate-900">{data.trackingNumber}</p>
              </div>
              <StatusBadge status={data.status} />
            </div>
            <dl className="mt-4 grid gap-4 sm:grid-cols-3">
              <div><dt className="text-xs uppercase tracking-wide text-slate-500">Origin</dt><dd className="text-sm text-slate-900">{data.origin}</dd></div>
              <div><dt className="text-xs uppercase tracking-wide text-slate-500">Destination</dt><dd className="text-sm text-slate-900">{data.destination}</dd></div>
              <div><dt className="text-xs uppercase tracking-wide text-slate-500">Estimated delivery</dt><dd className="text-sm text-slate-900">{data.estimatedDelivery ? formatDate(data.estimatedDelivery) : 'Not available'}</dd></div>
            </dl>
            <div className="mt-6"><ProgressSteps status={data.status} /></div>
          </section>
          <section className="card p-5">
            <h2 className="mb-4 text-sm font-semibold text-slate-900">Shipment history</h2>
            <Timeline events={events} />
          </section>
        </div>
      )}
    </div>
  );

  if (embedded) return content;
  return (
    <div className="min-h-full bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2 font-semibold text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white"><Truck className="h-4 w-4" /></span> LogiTrack
          </Link>
          <Link to={user ? '/' : '/login'} className="text-sm font-medium text-indigo-600 hover:underline">{user ? 'Go to app' : 'Sign in'}</Link>
        </div>
      </header>
      <main className="px-4 py-10">{content}</main>
    </div>
  );
}
