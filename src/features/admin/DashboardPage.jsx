import { RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { EmptyState, ErrorState, LoadingState } from '../../components/DataState';
import { useAsyncQuery } from '../../hooks/useAsyncQuery';
import { formatMoney } from '../../lib/money';
import { getDashboardMetrics } from '../../services/salesService';
import { formatDateTime } from '../../utils/formatters';

function MetricCard({ label, value, hint }) {
  return (
    <div className="bg-soft-cream border border-hairline-border p-5 space-y-1 rounded-[4px]">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-text">{label}</p>
      <p className="text-2xl font-semibold text-dark-brown">{value}</p>
      {hint ? <p className="text-xs text-muted-text">{hint}</p> : null}
    </div>
  );
}

export function DashboardPage() {
  const { data, loading, refreshing, error, reload } = useAsyncQuery(getDashboardMetrics, []);

  if (loading) return <LoadingState label="Loading dashboard metrics from Supabase..." />;
  if (error) return <ErrorState title="Dashboard unavailable" message={error} onRetry={reload} />;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-burgundy">Overview</h1>
          <p className="text-sm text-muted-text">
            Live database summary. Qualifying sales reflect paid orders excluding cancelled or
            refunded orders.
          </p>
        </div>
        <Button variant="secondary" onClick={reload} loading={refreshing}>
          <RefreshCw className="w-4 h-4" aria-hidden="true" />
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Qualifying Sales"
          value={formatMoney(data.totalSalesMinor)}
          hint="INR proposed (pending production confirmation)"
        />
        <MetricCard
          label="Products"
          value={`${data.activeProducts} / ${data.totalProducts}`}
          hint="Active / total catalogue records"
        />
        <MetricCard
          label="Stock Alerts"
          value={`${data.lowStockCount} low · ${data.outOfStockCount} out`}
          hint="Across configured product variants"
        />
        <MetricCard
          label="Orders & Reviews"
          value={`${data.totalOrders} orders`}
          hint={`${data.pendingReviewsCount} reviews awaiting moderation`}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-soft-cream border border-hairline-border p-6 space-y-4 rounded-[4px]">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl text-dark-brown">Recent Orders</h2>
            <Link to="/admin/orders" className="text-xs font-semibold text-burgundy underline">
              View all
            </Link>
          </div>

          {data.recentOrders.length === 0 ? (
            <EmptyState
              title="No orders yet"
              description="Orders will appear here once real customer purchases exist."
            />
          ) : (
            <ul className="divide-y divide-hairline-border text-sm">
              {data.recentOrders.map((order) => (
                <li key={order.id} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-semibold text-dark-brown">{order.order_number}</p>
                    <p className="text-xs text-muted-text">
                      {order.customer_name} · {formatDateTime(order.placed_at)}
                    </p>
                  </div>
                  <div className="text-right space-y-1">
                    <p className="font-semibold">{formatMoney(order.total_minor)}</p>
                    <Badge tone="neutral">{order.status}</Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="bg-soft-cream border border-hairline-border p-6 space-y-4 rounded-[4px]">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl text-dark-brown">Recent Admin Activity</h2>
            <Link to="/admin/activity" className="text-xs font-semibold text-burgundy underline">
              Activity log
            </Link>
          </div>

          {data.recentActivity.length === 0 ? (
            <EmptyState
              title="No activity recorded"
              description="Catalogue, stock, coupon, and settings changes are logged automatically."
            />
          ) : (
            <ul className="divide-y divide-hairline-border text-sm">
              {data.recentActivity.map((entry) => (
                <li key={entry.id} className="py-3 space-y-0.5">
                  <p className="text-dark-brown font-medium">{entry.summary}</p>
                  <p className="text-xs text-muted-text">
                    {entry.actor_email || 'System'} · {formatDateTime(entry.created_at)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
