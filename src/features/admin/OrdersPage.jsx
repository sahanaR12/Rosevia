import { useState } from 'react';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import {
  EmptyState,
  ErrorState,
  FeedbackBanner,
  LoadingState,
  NoResultsState,
} from '../../components/DataState';
import { SelectInput, TextArea, TextInput } from '../../components/FormFields';
import { Modal } from '../../components/Modal';
import { Pagination } from '../../components/Pagination';
import { useAsyncQuery } from '../../hooks/useAsyncQuery';
import { formatMoney, parseMajorToMinorUnits } from '../../lib/money';
import { initiateRazorpayRefund, reconcileRazorpayPayment } from '../../services/paymentService';
import {
  getOrderDetail,
  listOrders,
  transitionOrderStatus,
  upsertOrderShipment,
} from '../../services/salesService';
import { formatDateTime, getErrorMessage } from '../../utils/formatters';

const ALLOWED_TRANSITIONS = {
  pending_payment: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered', 'return_requested'],
  delivered: ['return_requested'],
  return_requested: ['returned', 'delivered'],
  returned: ['refunded'],
  cancelled: [],
  refunded: [],
};

export function OrdersPage() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const { data, loading, error, reload } = useAsyncQuery(
    () => listOrders({ search, status: statusFilter, page, pageSize }),
    [search, statusFilter, page],
  );

  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [nextStatus, setNextStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [savingStatus, setSavingStatus] = useState(false);
  const [refundAmountMajor, setRefundAmountMajor] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [refunding, setRefunding] = useState(false);
  const [reconciling, setReconciling] = useState(false);
  const [shipmentForm, setShipmentForm] = useState({
    carrierName: '',
    trackingNumber: '',
    status: 'packed',
    notes: '',
  });
  const [savingShipment, setSavingShipment] = useState(false);
  const [feedback, setFeedback] = useState({ tone: 'success', message: '' });

  const openDetail = async (orderId) => {
    setDetailLoading(true);
    setDetail(null);
    setStatusNote('');
    try {
      const res = await getOrderDetail(orderId);
      setDetail(res);
      const options = ALLOWED_TRANSITIONS[res.order.status] ?? [];
      setNextStatus(options[0] ?? '');
    } catch (err) {
      setFeedback({ tone: 'error', message: getErrorMessage(err) });
    } finally {
      setDetailLoading(false);
    }
  };

  const handleTransition = async (event) => {
    event.preventDefault();
    if (!detail?.order || !nextStatus) return;
    setSavingStatus(true);
    try {
      await transitionOrderStatus({
        orderId: detail.order.id,
        toStatus: nextStatus,
        note: statusNote,
      });
      setFeedback({ tone: 'success', message: `Order moved to ${nextStatus}.` });
      await openDetail(detail.order.id);
      reload();
    } catch (err) {
      setFeedback({ tone: 'error', message: getErrorMessage(err) });
    } finally {
      setSavingStatus(false);
    }
  };

  const handleReconcile = async () => {
    if (!detail?.order) return;
    setReconciling(true);
    try {
      const res = await reconcileRazorpayPayment(detail.order.id);
      setFeedback({
        tone: res?.reconciled ? 'success' : 'warning',
        message: res?.reconciled
          ? 'Payment reconciled and marked paid from Razorpay.'
          : `Razorpay status: ${res?.paymentStatus || 'pending'}.`,
      });
      await openDetail(detail.order.id);
      reload();
    } catch (err) {
      setFeedback({ tone: 'error', message: getErrorMessage(err) });
    } finally {
      setReconciling(false);
    }
  };

  const handleRefund = async (event) => {
    event.preventDefault();
    if (!detail?.order) return;
    const amountMinor = parseMajorToMinorUnits(refundAmountMajor);
    if (!amountMinor || amountMinor <= 0) {
      setFeedback({ tone: 'error', message: 'Enter a valid positive refund amount.' });
      return;
    }
    setRefunding(true);
    try {
      await initiateRazorpayRefund({
        orderId: detail.order.id,
        amountMinor,
        reason: refundReason,
      });
      setRefundAmountMajor('');
      setRefundReason('');
      setFeedback({ tone: 'success', message: 'Refund initiated with Razorpay.' });
      await openDetail(detail.order.id);
      reload();
    } catch (err) {
      setFeedback({ tone: 'error', message: getErrorMessage(err) });
    } finally {
      setRefunding(false);
    }
  };

  const handleSaveShipment = async (event) => {
    event.preventDefault();
    if (!detail?.order) return;
    setSavingShipment(true);
    try {
      await upsertOrderShipment({
        orderId: detail.order.id,
        ...shipmentForm,
      });
      setShipmentForm({ carrierName: '', trackingNumber: '', status: 'packed', notes: '' });
      setFeedback({ tone: 'success', message: 'Shipment update recorded.' });
      await openDetail(detail.order.id);
    } catch (err) {
      setFeedback({ tone: 'error', message: getErrorMessage(err) });
    } finally {
      setSavingShipment(false);
    }
  };

  if (loading) return <LoadingState label="Loading orders..." />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const items = data?.items ?? [];
  const totalCount = data?.totalCount ?? 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-burgundy">Orders</h1>
        <p className="text-sm text-muted-text">
          Inspect real orders, immutable item/address snapshots, and validated status transitions.
          Customer checkout is out of scope in Phase 1.
        </p>
      </div>

      <FeedbackBanner
        tone={feedback.tone}
        message={feedback.message}
        onDismiss={() => setFeedback({ tone: 'success', message: '' })}
      />

      <div className="flex flex-wrap gap-4 items-end">
        <div className="w-full sm:w-72">
          <TextInput
            label="Search orders"
            placeholder="Order #, customer name, or email..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="w-full sm:w-52">
          <SelectInput
            label="Order status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All statuses</option>
            <option value="pending_payment">pending_payment</option>
            <option value="confirmed">confirmed</option>
            <option value="processing">processing</option>
            <option value="shipped">shipped</option>
            <option value="delivered">delivered</option>
            <option value="cancelled">cancelled</option>
            <option value="return_requested">return_requested</option>
            <option value="returned">returned</option>
            <option value="refunded">refunded</option>
          </SelectInput>
        </div>
      </div>

      {items.length === 0 && !search && statusFilter === 'all' ? (
        <EmptyState
          title="No orders yet"
          description="Real orders will appear here after the customer storefront and checkout phase are launched."
        />
      ) : items.length === 0 ? (
        <NoResultsState
          onReset={() => {
            setSearch('');
            setStatusFilter('all');
            setPage(1);
          }}
        />
      ) : (
        <div className="bg-soft-cream border border-hairline-border overflow-x-auto rounded-[4px]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-hairline-border bg-white text-xs uppercase tracking-wider text-muted-text">
              <tr>
                <th className="py-3 px-4">Order #</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Placed</th>
                <th className="py-3 px-4">Order Status</th>
                <th className="py-3 px-4">Payment</th>
                <th className="py-3 px-4">Total</th>
                <th className="py-3 px-4 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline-border">
              {items.map((o) => (
                <tr key={o.id} className="hover:bg-white/60">
                  <td className="py-3 px-4 font-semibold">{o.order_number}</td>
                  <td className="py-3 px-4 text-xs">
                    <div>{o.customer_name}</div>
                    <div className="text-muted-text">{o.customer_email}</div>
                  </td>
                  <td className="py-3 px-4 text-xs text-muted-text">
                    {formatDateTime(o.placed_at)}
                  </td>
                  <td className="py-3 px-4">
                    <Badge tone="neutral">{o.status}</Badge>
                  </td>
                  <td className="py-3 px-4">
                    <Badge tone={o.payment_status === 'paid' ? 'success' : 'warning'}>
                      {o.payment_status}
                    </Badge>
                  </td>
                  <td className="py-3 px-4 font-semibold">{formatMoney(o.total_minor)}</td>
                  <td className="py-3 px-4 text-right">
                    <Button variant="secondary" onClick={() => openDetail(o.id)}>
                      View
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination page={page} pageSize={pageSize} totalCount={totalCount} onPageChange={setPage} />

      <Modal
        open={detailLoading || Boolean(detail)}
        title={detail?.order ? `Order ${detail.order.order_number}` : 'Loading order...'}
        onClose={() => setDetail(null)}
      >
        {detailLoading ? (
          <LoadingState label="Loading immutable order snapshot..." />
        ) : detail ? (
          <div className="space-y-5 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white border border-hairline-border p-4 rounded-[4px]">
              <div>
                <p className="text-xs uppercase text-muted-text">Customer</p>
                <p className="font-semibold">{detail.order.customer_name}</p>
                <p className="text-xs text-muted-text">{detail.order.customer_email}</p>
              </div>
              <div>
                <p className="text-xs uppercase text-muted-text">Totals Snapshot</p>
                <p>Subtotal: {formatMoney(detail.order.subtotal_minor)}</p>
                <p>Discount: {formatMoney(detail.order.discount_minor)}</p>
                <p className="font-semibold">Total: {formatMoney(detail.order.total_minor)}</p>
              </div>
            </div>

            <div>
              <h3 className="font-semibold mb-2">Line Items (Immutable Snapshot)</h3>
              <ul className="divide-y divide-hairline-border border border-hairline-border bg-white rounded-[4px]">
                {detail.items.map((item) => (
                  <li key={item.id} className="p-3 flex justify-between gap-4 text-xs">
                    <div>
                      <p className="font-semibold">{item.product_name_snapshot}</p>
                      <p className="text-muted-text">
                        {item.variant_label_snapshot} · SKU {item.sku_snapshot} · Qty{' '}
                        {item.quantity}
                      </p>
                    </div>
                    <p className="font-semibold">{formatMoney(item.line_total_minor)}</p>
                  </li>
                ))}
              </ul>
            </div>

            {(ALLOWED_TRANSITIONS[detail.order.status] ?? []).length > 0 ? (
              <form
                onSubmit={handleTransition}
                className="border border-hairline-border bg-white p-4 space-y-3 rounded-[4px]"
              >
                <h3 className="font-semibold">Update Order Status</h3>
                <SelectInput
                  label="Next valid status"
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value)}
                >
                  {(ALLOWED_TRANSITIONS[detail.order.status] ?? []).map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </SelectInput>
                <TextArea
                  label="Status note (optional)"
                  rows={2}
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                />
                <Button type="submit" loading={savingStatus}>
                  Apply status transition
                </Button>
              </form>
            ) : null}

            <div className="border border-hairline-border bg-white p-4 space-y-3 rounded-[4px]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold">Payments &amp; Refunds</h3>
                {detail.order.payment_status !== 'paid' ? (
                  <Button variant="secondary" loading={reconciling} onClick={handleReconcile}>
                    Reconcile with Razorpay
                  </Button>
                ) : null}
              </div>
              {(detail.payments ?? []).length === 0 ? (
                <p className="text-xs text-muted-text">No payment attempts recorded.</p>
              ) : (
                <ul className="space-y-1 text-xs">
                  {detail.payments.map((p) => (
                    <li key={p.id} className="border-b border-hairline-border pb-1.5">
                      <strong>{p.provider}</strong> ({p.method}) · {formatMoney(p.amount_minor)} ·{' '}
                      <Badge tone={p.status === 'paid' ? 'success' : 'neutral'}>{p.status}</Badge>
                      {p.razorpay_order_id ? ` · Order: ${p.razorpay_order_id}` : ''}
                      {p.razorpay_payment_id ? ` · Payment: ${p.razorpay_payment_id}` : ''}
                    </li>
                  ))}
                </ul>
              )}
              {(detail.refunds ?? []).length > 0 ? (
                <ul className="space-y-1 text-xs pt-2">
                  {detail.refunds.map((r) => (
                    <li key={r.id} className="text-muted-text">
                      Refund {r.razorpay_refund_id || r.id}: {formatMoney(r.amount_minor)} (
                      {r.status})
                    </li>
                  ))}
                </ul>
              ) : null}
              {['paid', 'partially_refunded'].includes(detail.order.payment_status) ? (
                <form
                  onSubmit={handleRefund}
                  className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2"
                >
                  <TextInput
                    label="Refund amount"
                    placeholder="e.g. 500.00"
                    value={refundAmountMajor}
                    onChange={(e) => setRefundAmountMajor(e.target.value)}
                  />
                  <TextInput
                    label="Reason"
                    placeholder="Optional reason"
                    value={refundReason}
                    onChange={(e) => setRefundReason(e.target.value)}
                  />
                  <div className="flex items-end">
                    <Button type="submit" variant="secondary" loading={refunding}>
                      Initiate Refund
                    </Button>
                  </div>
                </form>
              ) : null}
            </div>

            <form
              onSubmit={handleSaveShipment}
              className="border border-hairline-border bg-white p-4 space-y-3 rounded-[4px]"
            >
              <h3 className="font-semibold">Manual Shipment &amp; Tracking</h3>
              {(detail.shipments ?? []).length > 0 ? (
                <ul className="space-y-1 text-xs">
                  {detail.shipments.map((s) => (
                    <li key={s.id} className="border-b border-hairline-border pb-1">
                      <strong>{s.status}</strong>
                      {s.carrier_name ? ` · ${s.carrier_name}` : ''}
                      {s.tracking_number ? ` · ${s.tracking_number}` : ''}
                    </li>
                  ))}
                </ul>
              ) : null}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <TextInput
                  label="Carrier"
                  value={shipmentForm.carrierName}
                  onChange={(e) =>
                    setShipmentForm({ ...shipmentForm, carrierName: e.target.value })
                  }
                />
                <TextInput
                  label="Tracking #"
                  value={shipmentForm.trackingNumber}
                  onChange={(e) =>
                    setShipmentForm({ ...shipmentForm, trackingNumber: e.target.value })
                  }
                />
                <SelectInput
                  label="Shipment status"
                  value={shipmentForm.status}
                  onChange={(e) => setShipmentForm({ ...shipmentForm, status: e.target.value })}
                >
                  <option value="pending">pending</option>
                  <option value="packed">packed</option>
                  <option value="dispatched">dispatched</option>
                  <option value="in_transit">in_transit</option>
                  <option value="delivered">delivered</option>
                </SelectInput>
              </div>
              <Button type="submit" variant="secondary" loading={savingShipment}>
                Save Shipment Update
              </Button>
            </form>

            <div>
              <h3 className="font-semibold mb-2">Status History</h3>
              {detail.history.length === 0 ? (
                <p className="text-xs text-muted-text">No status transitions logged yet.</p>
              ) : (
                <ul className="space-y-1 text-xs">
                  {detail.history.map((h) => (
                    <li key={h.id} className="border-b border-hairline-border pb-1.5">
                      <strong>{h.from_status || 'start'}</strong> → <strong>{h.to_status}</strong>{' '}
                      <span className="text-muted-text">({formatDateTime(h.created_at)})</span>
                      {h.note ? <p className="text-muted-text">{h.note}</p> : null}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
