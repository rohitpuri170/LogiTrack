
import { Link } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { toast } from 'sonner';
import PageHeader from '../../components/common/PageHeader';
import Pagination from '../../components/common/Pagination';
import { ErrorState, Spinner } from '../../components/common/Spinner';
import { usePaged } from '../../hooks/usePaged';
import { notificationService } from '../../services/resources';
import { getErrorMessage } from '../../utils/errors';
import { formatDateTime } from '../../utils/format';

export default function NotificationsPage() {
  const { data, loading, error, setPage, reload } = usePaged(notificationService.list, { size: 20 });

  const markRead = async (n) => {
    if (n.seen) return;
    try { await notificationService.markRead(n.id); reload(); } catch (err) { toast.error(getErrorMessage(err)); }
  };

  const markAll = async () => {
    try { await notificationService.markAllRead(); reload(); } catch (err) { toast.error(getErrorMessage(err)); }
  };

  if (loading && !data) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const items = data?.content ?? [];

  return (
    <>
      <PageHeader
        title="Notifications"
        subtitle="Updates about your shipments and deliveries."
        actions={items.some((n) => !n.seen) && (
          <button type="button" className="btn btn-secondary" onClick={markAll}>
            <CheckCheck className="h-4 w-4" /> Mark all as read
          </button>
        )}
      />

      <div className="card overflow-hidden">
        {items.length === 0 ? (
          <div className="flex flex-col items-center gap-1 px-4 py-14 text-center">
            <Bell className="h-8 w-8 text-slate-300" />
            <p className="text-sm font-medium text-slate-800">You’re all caught up</p>
            <p className="text-sm text-slate-500">
              New shipment and delivery updates will show up here.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {items.map((n) => (
              <li
                key={n.id}
                className={`flex items-start justify-between gap-3 px-4 py-3 ${n.seen ? '' : 'bg-indigo-50/50'}`}
              >
                <div className="min-w-0">
                  <p className={`text-sm ${n.seen ? 'text-slate-600' : 'font-medium text-slate-900'}`}>
                    {n.message}
                  </p>

                  <p className="mt-0.5 text-xs text-slate-500">
                    {formatDateTime(n.createdAt)}

                    {n.trackingNumber && (
                      <>
                        {' · '}
                        {n.shipmentAvailable ? (
                          <Link
                            className="text-indigo-600 hover:underline"
                            to={`/tracking/${n.trackingNumber}`}
                            onClick={() => markRead(n)}
                          >
                            Track {n.trackingNumber}
                          </Link>
                        ) : (
                          <span className="text-slate-400">
                            Shipment no longer available
                          </span>
                        )}
                      </>
                    )}
                  </p>
                </div>

                {!n.seen && (
                  <button
                    type="button"
                    className="shrink-0 text-xs font-medium text-indigo-600 hover:underline"
                    onClick={() => markRead(n)}
                  >
                    Mark read
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}

        <Pagination data={data} onPage={setPage} />
      </div>
    </>
  );
}
