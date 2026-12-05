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
import { useAsyncQuery } from '../../hooks/useAsyncQuery';
import {
  adjustVariantStock,
  listInventoryBalances,
  listInventoryMovements,
  updateLowStockThreshold,
} from '../../services/inventoryService';
import { formatDateTime, getErrorMessage, zodErrorsToMap } from '../../utils/formatters';
import { stockAdjustmentSchema } from '../../utils/validation';

export function InventoryPage() {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  const {
    data: balances,
    loading,
    error,
    reload,
  } = useAsyncQuery(() => listInventoryBalances({ search, filter }), [search, filter]);
  const { data: movements, reload: reloadMovements } = useAsyncQuery(
    () => listInventoryMovements({ limit: 40 }),
    [],
  );

  const [adjustTarget, setAdjustTarget] = useState(null);
  const [adjustForm, setAdjustForm] = useState({
    delta_qty: '',
    movement_type: 'restock',
    reason: '',
    reference_note: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ tone: 'success', message: '' });

  const openAdjustModal = (row) => {
    setAdjustTarget(row);
    setAdjustForm({
      delta_qty: '',
      movement_type: 'restock',
      reason: '',
      reference_note: '',
    });
    setErrors({});
  };

  const handleAdjustSubmit = async (event) => {
    event.preventDefault();
    setErrors({});
    const parsed = stockAdjustmentSchema.safeParse({
      variant_id: adjustTarget?.variant_id,
      ...adjustForm,
    });
    if (!parsed.success) {
      setErrors(zodErrorsToMap(parsed.error));
      return;
    }

    setSubmitting(true);
    try {
      await adjustVariantStock({
        variantId: parsed.data.variant_id,
        deltaQty: parsed.data.delta_qty,
        movementType: parsed.data.movement_type,
        reason: parsed.data.reason,
        referenceNote: parsed.data.reference_note,
      });
      setAdjustTarget(null);
      setFeedback({
        tone: 'success',
        message: 'Stock updated atomically and logged to movement history.',
      });
      reload();
      reloadMovements();
    } catch (err) {
      setErrors({ _form: getErrorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  };

  const handleThresholdBlur = async (row, nextVal) => {
    const threshold = Number.parseInt(nextVal, 10);
    if (!Number.isInteger(threshold) || threshold < 0 || threshold === row.low_stock_threshold) {
      return;
    }
    try {
      await updateLowStockThreshold(row.variant_id, threshold);
      setFeedback({ tone: 'success', message: 'Low-stock threshold updated.' });
      reload();
    } catch (err) {
      setFeedback({ tone: 'error', message: getErrorMessage(err) });
    }
  };

  if (loading) return <LoadingState label="Loading variant stock balances..." />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const list = balances ?? [];
  const movementList = movements ?? [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl text-burgundy">Inventory &amp; Stock Movements</h1>
        <p className="text-sm text-muted-text">
          Stock is tracked per sellable variant via atomic RPC adjustments. Cart reservations are
          deferred until the customer checkout phase.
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
            label="Search stock"
            placeholder="Product name or SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="w-full sm:w-48">
          <SelectInput label="Filter" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">All variants</option>
            <option value="low_stock">Low stock</option>
            <option value="out_of_stock">Out of stock</option>
          </SelectInput>
        </div>
      </div>

      {list.length === 0 && !search && filter === 'all' ? (
        <EmptyState
          title="No variant stock records yet"
          description="Create a product and add its 30 ml, 50 ml, or 100 ml variants first. Opening stock starts at 0 until you record an adjustment."
        />
      ) : list.length === 0 ? (
        <NoResultsState
          onReset={() => {
            setSearch('');
            setFilter('all');
          }}
        />
      ) : (
        <div className="bg-soft-cream border border-hairline-border overflow-x-auto rounded-[4px]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-hairline-border bg-white text-xs uppercase tracking-wider text-muted-text">
              <tr>
                <th className="py-3 px-4">Product</th>
                <th className="py-3 px-4">Size / SKU</th>
                <th className="py-3 px-4">On Hand</th>
                <th className="py-3 px-4">Low-Stock Threshold</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline-border">
              {list.map((row) => {
                const isOut = row.stock_on_hand === 0;
                const isLow = !isOut && row.stock_on_hand <= row.low_stock_threshold;
                return (
                  <tr key={row.variant_id} className="hover:bg-white/60">
                    <td className="py-3 px-4 font-medium">{row.variant?.product?.name || '—'}</td>
                    <td className="py-3 px-4 text-xs">
                      <span className="font-semibold">{row.variant?.volume_ml} ml</span> ·{' '}
                      <code className="text-muted-text">{row.variant?.sku}</code>
                    </td>
                    <td className="py-3 px-4 font-semibold">{row.stock_on_hand}</td>
                    <td className="py-3 px-4">
                      <input
                        type="number"
                        min={0}
                        aria-label={`Low stock threshold for ${row.variant?.sku}`}
                        defaultValue={row.low_stock_threshold}
                        onBlur={(e) => handleThresholdBlur(row, e.target.value)}
                        className="w-20 px-2 py-1 border border-hairline-border bg-white text-xs"
                      />
                    </td>
                    <td className="py-3 px-4">
                      {isOut ? (
                        <Badge tone="error">Out of stock</Badge>
                      ) : isLow ? (
                        <Badge tone="warning">Low stock</Badge>
                      ) : (
                        <Badge tone="success">In stock</Badge>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Button variant="secondary" onClick={() => openAdjustModal(row)}>
                        Adjust stock
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <section className="space-y-3">
        <h2 className="font-display text-2xl text-dark-brown">Immutable Stock Movement History</h2>
        {movementList.length === 0 ? (
          <p className="text-sm text-muted-text">No stock movements logged yet.</p>
        ) : (
          <div className="bg-soft-cream border border-hairline-border overflow-x-auto rounded-[4px]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-hairline-border bg-white uppercase tracking-wider text-muted-text">
                <tr>
                  <th className="py-2.5 px-4">When</th>
                  <th className="py-2.5 px-4">Variant</th>
                  <th className="py-2.5 px-4">Type</th>
                  <th className="py-2.5 px-4">Delta</th>
                  <th className="py-2.5 px-4">Balance After</th>
                  <th className="py-2.5 px-4">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline-border">
                {movementList.map((m) => (
                  <tr key={m.id}>
                    <td className="py-2.5 px-4 text-muted-text">{formatDateTime(m.created_at)}</td>
                    <td className="py-2.5 px-4">
                      {m.variant?.product?.name} ({m.variant?.volume_ml} ml · {m.variant?.sku})
                    </td>
                    <td className="py-2.5 px-4">{m.movement_type}</td>
                    <td className="py-2.5 px-4 font-semibold">
                      {m.delta_qty > 0 ? `+${m.delta_qty}` : m.delta_qty}
                    </td>
                    <td className="py-2.5 px-4">{m.balance_after}</td>
                    <td className="py-2.5 px-4">{m.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal
        open={Boolean(adjustTarget)}
        title={`Adjust Stock — ${adjustTarget?.variant?.product?.name} (${adjustTarget?.variant?.volume_ml} ml)`}
        onClose={() => setAdjustTarget(null)}
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleAdjustSubmit} noValidate className="space-y-4">
          <FeedbackBanner tone="error" message={errors._form} />

          <p className="text-xs text-muted-text">
            Current balance: <strong>{adjustTarget?.stock_on_hand ?? 0}</strong> units (SKU:{' '}
            <code>{adjustTarget?.variant?.sku}</code>)
          </p>

          <SelectInput
            label="Movement type"
            value={adjustForm.movement_type}
            onChange={(e) => setAdjustForm({ ...adjustForm, movement_type: e.target.value })}
            error={errors.movement_type}
          >
            <option value="opening_stock">Opening stock</option>
            <option value="restock">Restock / production batch</option>
            <option value="adjustment">Manual count adjustment</option>
            <option value="damage_loss">Damage / loss</option>
            <option value="sample_allocation">Sample allocation</option>
            <option value="return_restock">Return restock</option>
          </SelectInput>

          <TextInput
            label="Quantity change (positive to add, negative to deduct)"
            type="number"
            required
            placeholder="e.g. 25 or -3"
            value={adjustForm.delta_qty}
            onChange={(e) => setAdjustForm({ ...adjustForm, delta_qty: e.target.value })}
            error={errors.delta_qty}
          />

          <TextArea
            label="Reason (required for audit trail)"
            required
            rows={2}
            value={adjustForm.reason}
            onChange={(e) => setAdjustForm({ ...adjustForm, reason: e.target.value })}
            error={errors.reason}
          />

          <TextInput
            label="Reference note (optional)"
            value={adjustForm.reference_note}
            onChange={(e) => setAdjustForm({ ...adjustForm, reference_note: e.target.value })}
          />

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setAdjustTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              Apply adjustment
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
