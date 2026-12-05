import { Badge } from '../../components/Badge';
import { EmptyState, ErrorState, LoadingState } from '../../components/DataState';
import { useAsyncQuery } from '../../hooks/useAsyncQuery';
import { formatMoney } from '../../lib/money';
import { listInvoices } from '../../services/salesService';
import { formatDateTime } from '../../utils/formatters';

export function InvoicesPage() {
  const { data: invoices, loading, error, reload } = useAsyncQuery(listInvoices, []);

  if (loading) return <LoadingState label="Loading invoice records..." />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const list = invoices ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-burgundy">Invoices (Disabled Pending GST)</h1>
        <p className="text-sm text-muted-text">
          Invoice issuance and GST tax calculation remain disabled in Phase 1 until GST registration
          status, HSN/SAC codes, legal entity details, and format are confirmed.
        </p>
      </div>

      <div className="bg-[#fdf5ea] border border-[#e7cba3] p-4 text-sm text-dark-brown rounded-[4px]">
        <strong>Compliance Notice:</strong> No GSTIN or tax invoice can be issued in Phase 1. All
        database invoice rows enforce <code>is_gst_compliant = false</code> until Phase 5 legal/tax
        approval.
      </div>

      {list.length === 0 ? (
        <EmptyState
          title="No invoice records"
          description="Historical invoice snapshots will appear here once legal/GST configuration and order checkout are approved."
        />
      ) : (
        <div className="bg-soft-cream border border-hairline-border overflow-x-auto rounded-[4px]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-hairline-border bg-white text-xs uppercase tracking-wider text-muted-text">
              <tr>
                <th className="py-3 px-4">Invoice #</th>
                <th className="py-3 px-4">Order</th>
                <th className="py-3 px-4">Total</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline-border">
              {list.map((inv) => (
                <tr key={inv.id}>
                  <td className="py-3 px-4 font-mono">{inv.invoice_number}</td>
                  <td className="py-3 px-4">{inv.order?.order_number || '—'}</td>
                  <td className="py-3 px-4 font-semibold">{formatMoney(inv.total_minor)}</td>
                  <td className="py-3 px-4">
                    <Badge tone="neutral">{inv.status}</Badge>
                  </td>
                  <td className="py-3 px-4 text-xs text-muted-text">
                    {formatDateTime(inv.created_at)}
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
