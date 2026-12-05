import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { EmptyState, ErrorState, FeedbackBanner, LoadingState } from '../../components/DataState';
import { CheckboxInput, SelectInput, TextInput } from '../../components/FormFields';
import { Modal } from '../../components/Modal';
import { useAsyncQuery } from '../../hooks/useAsyncQuery';
import { formatMoney, minorUnitsToMajorInput, parseMajorToMinorUnits } from '../../lib/money';
import { listCoupons, saveCoupon } from '../../services/salesService';
import { getErrorMessage, zodErrorsToMap } from '../../utils/formatters';
import { couponSchema } from '../../utils/validation';

const EMPTY_COUPON = {
  code: '',
  description: '',
  discount_type: 'percentage',
  discount_input: '',
  min_order_major: '0',
  usage_limit: '',
  starts_at: '',
  ends_at: '',
  is_active: false,
};

export function CouponsPage() {
  const { data: coupons, loading, error, reload } = useAsyncQuery(listCoupons, []);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_COUPON);
  const [errors, setErrors] = useState({});
  const [feedback, setFeedback] = useState({ tone: 'success', message: '' });
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_COUPON);
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (c) => {
    setEditingId(c.id);
    setForm({
      code: c.code,
      description: c.description || '',
      discount_type: c.discount_type,
      discount_input:
        c.discount_type === 'percentage'
          ? String(c.discount_value)
          : minorUnitsToMajorInput(c.discount_value),
      min_order_major: minorUnitsToMajorInput(c.min_order_minor || 0),
      usage_limit: c.usage_limit ? String(c.usage_limit) : '',
      starts_at: c.starts_at ? c.starts_at.slice(0, 16) : '',
      ends_at: c.ends_at ? c.ends_at.slice(0, 16) : '',
      is_active: Boolean(c.is_active),
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrors({});
    const parsed = couponSchema.safeParse(form);
    if (!parsed.success) {
      setErrors(zodErrorsToMap(parsed.error));
      return;
    }

    const discountValue =
      parsed.data.discount_type === 'percentage'
        ? Number.parseInt(parsed.data.discount_input, 10)
        : parseMajorToMinorUnits(parsed.data.discount_input);

    const minOrderMinor = parseMajorToMinorUnits(parsed.data.min_order_major || '0');
    const usageLimit = parsed.data.usage_limit
      ? Number.parseInt(parsed.data.usage_limit, 10)
      : null;

    setSaving(true);
    try {
      await saveCoupon(editingId, {
        code: parsed.data.code,
        description: parsed.data.description,
        discount_type: parsed.data.discount_type,
        discount_value: discountValue,
        min_order_minor: minOrderMinor,
        usage_limit: usageLimit,
        starts_at: parsed.data.starts_at ? new Date(parsed.data.starts_at).toISOString() : null,
        ends_at: parsed.data.ends_at ? new Date(parsed.data.ends_at).toISOString() : null,
        is_active: parsed.data.is_active,
      });
      setModalOpen(false);
      setFeedback({
        tone: 'success',
        message: editingId ? 'Coupon updated.' : 'Coupon definition saved.',
      });
      reload();
    } catch (err) {
      setErrors({ _form: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState label="Loading coupons..." />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const list = coupons ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-burgundy">Coupons &amp; Promotions</h1>
          <p className="text-sm text-muted-text">
            Define discount codes and constraints. Public checkout redemption is out of scope in
            Phase 1.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          New coupon
        </Button>
      </div>

      <FeedbackBanner
        tone={feedback.tone}
        message={feedback.message}
        onDismiss={() => setFeedback({ tone: 'success', message: '' })}
      />

      {list.length === 0 ? (
        <EmptyState
          title="No coupons configured"
          description="No promotional codes are pre-seeded. Create one only when an approved campaign exists."
          action={<Button onClick={openCreate}>Create coupon</Button>}
        />
      ) : (
        <div className="bg-soft-cream border border-hairline-border overflow-x-auto rounded-[4px]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-hairline-border bg-white text-xs uppercase tracking-wider text-muted-text">
              <tr>
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">Discount</th>
                <th className="py-3 px-4">Min Order</th>
                <th className="py-3 px-4">Uses</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline-border">
              {list.map((c) => (
                <tr key={c.id} className="hover:bg-white/60">
                  <td className="py-3 px-4 font-mono font-semibold">{c.code}</td>
                  <td className="py-3 px-4">
                    {c.discount_type === 'percentage'
                      ? `${c.discount_value}%`
                      : formatMoney(c.discount_value)}
                  </td>
                  <td className="py-3 px-4">{formatMoney(c.min_order_minor || 0)}</td>
                  <td className="py-3 px-4 text-xs">
                    {c.used_count} / {c.usage_limit ?? '∞'}
                  </td>
                  <td className="py-3 px-4">
                    <Badge tone={c.is_active ? 'success' : 'neutral'}>
                      {c.is_active ? 'Enabled' : 'Disabled'}
                    </Badge>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <Button variant="secondary" onClick={() => openEdit(c)}>
                      Edit
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editingId ? 'Edit Coupon' : 'New Coupon'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <FeedbackBanner tone="error" message={errors._form} />

          <TextInput
            label="Coupon code"
            required
            placeholder="e.g. SIGNATURE10"
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
            error={errors.code}
          />

          <TextInput
            label="Internal description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <SelectInput
              label="Discount type"
              value={form.discount_type}
              onChange={(e) => setForm({ ...form, discount_type: e.target.value })}
            >
              <option value="percentage">Percentage (%)</option>
              <option value="fixed_minor">Fixed amount (proposed INR)</option>
            </SelectInput>
            <TextInput
              label={form.discount_type === 'percentage' ? 'Percentage (1-100)' : 'Amount'}
              required
              value={form.discount_input}
              onChange={(e) => setForm({ ...form, discount_input: e.target.value })}
              error={errors.discount_input}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <TextInput
              label="Minimum order amount"
              value={form.min_order_major}
              onChange={(e) => setForm({ ...form, min_order_major: e.target.value })}
              error={errors.min_order_major}
            />
            <TextInput
              label="Total usage limit (optional)"
              type="number"
              min={1}
              value={form.usage_limit}
              onChange={(e) => setForm({ ...form, usage_limit: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <TextInput
              label="Starts at (optional)"
              type="datetime-local"
              value={form.starts_at}
              onChange={(e) => setForm({ ...form, starts_at: e.target.value })}
            />
            <TextInput
              label="Ends at (optional)"
              type="datetime-local"
              value={form.ends_at}
              onChange={(e) => setForm({ ...form, ends_at: e.target.value })}
              error={errors.ends_at}
            />
          </div>

          <CheckboxInput
            label="Enable coupon definition"
            checked={form.is_active}
            onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
          />

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save coupon
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
