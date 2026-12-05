import { useState } from 'react';
import { EmptyState, ErrorState, LoadingState, NoResultsState } from '../../components/DataState';
import { TextInput } from '../../components/FormFields';
import { useAsyncQuery } from '../../hooks/useAsyncQuery';
import { formatMoney } from '../../lib/money';
import { listCustomers } from '../../services/salesService';
import { formatDateTime } from '../../utils/formatters';

export function CustomersPage() {
  const [search, setSearch] = useState('');
  const {
    data: customers,
    loading,
    error,
    reload,
  } = useAsyncQuery(() => listCustomers({ search }), [search]);

  if (loading) return <LoadingState label="Loading customer records..." />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const list = customers ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-burgundy">Customers</h1>
        <p className="text-sm text-muted-text">
          Privacy-conscious customer profile and order summary. Authentication credentials cannot be
          edited here.
        </p>
      </div>

      <div className="max-w-sm">
        <TextInput
          label="Search customers"
          placeholder="Search name or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {list.length === 0 && !search ? (
        <EmptyState
          title="No customer accounts yet"
          description="Registered customer profiles and order summaries will appear here once customers sign up."
        />
      ) : list.length === 0 ? (
        <NoResultsState onReset={() => setSearch('')} />
      ) : (
        <div className="bg-soft-cream border border-hairline-border overflow-x-auto rounded-[4px]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-hairline-border bg-white text-xs uppercase tracking-wider text-muted-text">
              <tr>
                <th className="py-3 px-4">Name</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Orders</th>
                <th className="py-3 px-4">Total Spend</th>
                <th className="py-3 px-4">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline-border">
              {list.map((c) => (
                <tr key={c.id} className="hover:bg-white/60">
                  <td className="py-3 px-4 font-medium">{c.full_name || '—'}</td>
                  <td className="py-3 px-4 text-xs">{c.email}</td>
                  <td className="py-3 px-4">{c.orderCount}</td>
                  <td className="py-3 px-4 font-semibold">{formatMoney(c.totalSpendMinor)}</td>
                  <td className="py-3 px-4 text-xs text-muted-text">
                    {formatDateTime(c.created_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
