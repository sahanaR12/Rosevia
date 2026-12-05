import { useState } from 'react';
import { Link, NavLink, Outlet, useParams } from 'react-router-dom';
import { z } from 'zod';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { EmptyState, ErrorState, FeedbackBanner, LoadingState } from '../../components/DataState';
import { CheckboxInput, TextInput } from '../../components/FormFields';
import { Modal } from '../../components/Modal';
import { useAsyncQuery } from '../../hooks/useAsyncQuery';
import { formatMoney } from '../../lib/money';
import {
  deleteOwnAddress,
  getOwnOrderDetail,
  listOwnAddresses,
  listOwnOrders,
  saveOwnAddress,
  updateOwnProfile,
} from '../../services/storefrontService';
import { formatDateTime, getErrorMessage, zodErrorsToMap } from '../../utils/formatters';
import { useAuth } from '../auth/useAuth';

const addressSchema = z.object({
  label: z.string().trim().max(40).optional().default(''),
  recipient_name: z.string().trim().min(2, 'Recipient name is required').max(100),
  phone: z.string().trim().min(7, 'Valid phone number is required').max(20),
  line1: z.string().trim().min(4, 'Address line 1 is required').max(200),
  line2: z.string().trim().max(200).optional().default(''),
  city: z.string().trim().min(2, 'City is required').max(80),
  state: z.string().trim().min(2, 'State is required').max(80),
  postal_code: z.string().trim().min(4, 'PIN / Postal code is required').max(15),
  is_default: z.boolean().default(false),
});

export function AccountLayout() {
  const { user, profile, signOut } = useAuth();

  return (
    <div className="rosevia-container py-10 md:py-14 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-hairline-border pb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-muted-text">Customer Account</p>
          <h1 className="font-display text-4xl text-burgundy">
            {profile?.full_name || user?.email || 'My Account'}
          </h1>
        </div>
        <Button variant="secondary" onClick={signOut}>
          Sign out
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <nav
          aria-label="Account navigation"
          className="lg:col-span-3 bg-soft-cream border border-hairline-border rounded-[4px] p-3 flex lg:flex-col gap-1 overflow-x-auto"
        >
          {[
            { to: '/account', label: 'Overview', end: true },
            { to: '/account/profile', label: 'Profile' },
            { to: '/account/addresses', label: 'Addresses' },
            { to: '/account/orders', label: 'Orders' },
            { to: '/account/wishlist', label: 'Wishlist' },
            { to: '/account/settings', label: 'Account Settings' },
          ].map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `px-3 py-2.5 text-sm rounded-[3px] whitespace-nowrap no-underline ${
                  isActive
                    ? 'bg-burgundy text-soft-cream font-semibold'
                    : 'text-dark-brown hover:bg-pale-rose'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="lg:col-span-9">
          <Outlet />
        </div>
      </div>
    </div>
  );
}

export function AccountOverviewPage() {
  const { user, profile } = useAuth();
  return (
    <div className="bg-soft-cream border border-hairline-border p-6 rounded-[4px] space-y-4">
      <h2 className="font-display text-2xl text-dark-brown">Welcome back</h2>
      <p className="text-sm text-muted-text">
        Signed in as <strong>{profile?.email || user?.email}</strong>. Manage your saved delivery
        addresses, wishlist, shopping bag, and order history from this portal.
      </p>
      <div className="flex flex-wrap gap-3 pt-2">
        <Link
          to="/shop"
          className="inline-flex items-center min-h-[44px] px-5 bg-burgundy text-soft-cream text-xs font-semibold uppercase tracking-wider rounded-[3px] no-underline"
        >
          Continue shopping
        </Link>
        <Link
          to="/account/orders"
          className="inline-flex items-center min-h-[44px] px-5 border border-burgundy text-burgundy text-xs font-semibold uppercase tracking-wider rounded-[3px] no-underline"
        >
          View orders
        </Link>
      </div>
    </div>
  );
}

export function AccountProfilePage() {
  const { user, profile, refreshAuth } = useAuth();
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [feedback, setFeedback] = useState({ tone: 'success', message: '' });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setFeedback({ tone: 'success', message: '' });
    try {
      await updateOwnProfile(user.id, { full_name: fullName.trim(), phone: phone.trim() });
      await refreshAuth();
      setFeedback({ tone: 'success', message: 'Profile updated.' });
    } catch (err) {
      setFeedback({ tone: 'error', message: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-soft-cream border border-hairline-border p-6 rounded-[4px] space-y-4 max-w-xl"
    >
      <h2 className="font-display text-2xl text-dark-brown">Profile Details</h2>
      <FeedbackBanner
        tone={feedback.tone}
        message={feedback.message}
        onDismiss={() => setFeedback({ tone: 'success', message: '' })}
      />
      <TextInput label="Email" value={user?.email || ''} disabled />
      <TextInput label="Full name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
      <TextInput label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
      <Button type="submit" loading={saving}>
        Save profile
      </Button>
    </form>
  );
}

const EMPTY_ADDR = {
  label: '',
  recipient_name: '',
  phone: '',
  line1: '',
  line2: '',
  city: '',
  state: 'Karnataka',
  postal_code: '',
  is_default: false,
};

export function AccountAddressesPage() {
  const { user } = useAuth();
  const {
    data: addresses,
    loading,
    error,
    reload,
  } = useAsyncQuery(() => listOwnAddresses(user.id), [user.id]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_ADDR);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState({ tone: 'success', message: '' });

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_ADDR);
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (addr) => {
    setEditingId(addr.id);
    setForm({
      label: addr.label || '',
      recipient_name: addr.recipient_name,
      phone: addr.phone,
      line1: addr.line1,
      line2: addr.line2 || '',
      city: addr.city,
      state: addr.state,
      postal_code: addr.postal_code,
      is_default: Boolean(addr.is_default),
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrors({});
    const parsed = addressSchema.safeParse(form);
    if (!parsed.success) {
      setErrors(zodErrorsToMap(parsed.error));
      return;
    }
    setSaving(true);
    try {
      await saveOwnAddress(user.id, editingId, parsed.data);
      setModalOpen(false);
      setFeedback({ tone: 'success', message: editingId ? 'Address updated.' : 'Address added.' });
      reload();
    } catch (err) {
      setErrors({ _form: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteOwnAddress(user.id, deleteTarget.id);
      setDeleteTarget(null);
      setFeedback({ tone: 'success', message: 'Address removed.' });
      reload();
    } catch (err) {
      setFeedback({ tone: 'error', message: getErrorMessage(err) });
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <LoadingState label="Loading saved addresses..." />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const list = addresses ?? [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-display text-2xl text-dark-brown">Saved Addresses</h2>
        <Button onClick={openCreate}>Add address</Button>
      </div>

      <FeedbackBanner
        tone={feedback.tone}
        message={feedback.message}
        onDismiss={() => setFeedback({ tone: 'success', message: '' })}
      />

      {list.length === 0 ? (
        <EmptyState
          title="No saved addresses"
          description="Save your delivery address for faster checkout preparation."
          action={<Button onClick={openCreate}>Add your first address</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {list.map((addr) => (
            <article
              key={addr.id}
              className="bg-soft-cream border border-hairline-border p-5 space-y-2 rounded-[4px]"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold text-sm">{addr.label || addr.recipient_name}</p>
                {addr.is_default ? <Badge tone="burgundy">Default</Badge> : null}
              </div>
              <p className="text-xs text-dark-brown">{addr.recipient_name}</p>
              <p className="text-xs text-muted-text">
                {addr.line1}
                {addr.line2 ? `, ${addr.line2}` : ''}
                <br />
                {addr.city}, {addr.state} {addr.postal_code}
                <br />
                {addr.phone}
              </p>
              <div className="flex gap-2 pt-2">
                <Button variant="secondary" onClick={() => openEdit(addr)}>
                  Edit
                </Button>
                <Button variant="ghost" onClick={() => setDeleteTarget(addr)}>
                  Delete
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editingId ? 'Edit Address' : 'Add Address'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <FeedbackBanner tone="error" message={errors._form} />
          <TextInput
            label="Address label (e.g. Home, Office)"
            value={form.label}
            onChange={(e) => setForm({ ...form, label: e.target.value })}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <TextInput
              label="Recipient name"
              required
              value={form.recipient_name}
              onChange={(e) => setForm({ ...form, recipient_name: e.target.value })}
              error={errors.recipient_name}
            />
            <TextInput
              label="Phone"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              error={errors.phone}
            />
          </div>
          <TextInput
            label="Address line 1"
            required
            value={form.line1}
            onChange={(e) => setForm({ ...form, line1: e.target.value })}
            error={errors.line1}
          />
          <TextInput
            label="Address line 2 (optional)"
            value={form.line2}
            onChange={(e) => setForm({ ...form, line2: e.target.value })}
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <TextInput
              label="City"
              required
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              error={errors.city}
            />
            <TextInput
              label="State"
              required
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              error={errors.state}
            />
            <TextInput
              label="PIN / Postal code"
              required
              value={form.postal_code}
              onChange={(e) => setForm({ ...form, postal_code: e.target.value })}
              error={errors.postal_code}
            />
          </div>
          <CheckboxInput
            label="Set as default address"
            checked={form.is_default}
            onChange={(e) => setForm({ ...form, is_default: e.target.checked })}
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save address
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Address"
        message="Remove this saved address from your account?"
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

export function AccountOrdersPage() {
  const { user } = useAuth();
  const {
    data: orders,
    loading,
    error,
    reload,
  } = useAsyncQuery(() => listOwnOrders(user.id), [user.id]);

  if (loading) return <LoadingState label="Loading your order history..." />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const list = orders ?? [];

  return (
    <div className="space-y-4">
      <h2 className="font-display text-2xl text-dark-brown">Order History</h2>
      {list.length === 0 ? (
        <EmptyState
          title="No orders yet"
          description="Once orders are placed and confirmed, your historical order snapshots and status timeline will appear here."
        />
      ) : (
        <div className="space-y-3">
          {list.map((o) => (
            <Link
              key={o.id}
              to={`/account/orders/${o.id}`}
              className="block bg-soft-cream border border-hairline-border p-5 rounded-[4px] hover:border-burgundy no-underline"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-dark-brown">{o.order_number}</p>
                  <p className="text-xs text-muted-text">{formatDateTime(o.placed_at)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge tone="neutral">{o.status}</Badge>
                  <span className="font-semibold text-dark-brown">
                    {formatMoney(o.total_minor)}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function AccountOrderDetailPage() {
  const { orderId } = useParams();
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsyncQuery(
    () => getOwnOrderDetail(user.id, orderId),
    [user.id, orderId],
  );

  if (loading) return <LoadingState label="Loading order details..." />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) {
    return (
      <EmptyState
        title="Order not found"
        description="This order does not exist or belongs to another account."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link to="/account/orders" className="text-xs text-burgundy underline">
            ← Back to orders
          </Link>
          <h2 className="font-display text-3xl text-burgundy mt-1">
            Order {data.order.order_number}
          </h2>
          <p className="text-xs text-muted-text">{formatDateTime(data.order.placed_at)}</p>
        </div>
        <Badge tone="burgundy">{data.order.status}</Badge>
      </div>

      <div className="bg-soft-cream border border-hairline-border p-5 rounded-[4px] space-y-3">
        <h3 className="font-semibold text-sm">Items (Historical Snapshot)</h3>
        <ul className="divide-y divide-hairline-border text-sm">
          {data.items.map((item) => (
            <li key={item.id} className="py-2.5 flex justify-between gap-4">
              <div>
                <p className="font-medium">{item.product_name_snapshot}</p>
                <p className="text-xs text-muted-text">
                  {item.variant_label_snapshot} · Qty {item.quantity}
                </p>
              </div>
              <p className="font-semibold">{formatMoney(item.line_total_minor)}</p>
            </li>
          ))}
        </ul>
        <div className="border-t border-hairline-border pt-3 text-sm space-y-1 text-right">
          <p>Subtotal: {formatMoney(data.order.subtotal_minor)}</p>
          <p>Discount: {formatMoney(data.order.discount_minor)}</p>
          <p className="font-semibold text-base">Total: {formatMoney(data.order.total_minor)}</p>
        </div>
      </div>

      <div className="bg-soft-cream border border-hairline-border p-5 rounded-[4px] space-y-2">
        <h3 className="font-semibold text-sm">Status Timeline</h3>
        {data.history.length === 0 ? (
          <p className="text-xs text-muted-text">Order placed ({data.order.status}).</p>
        ) : (
          <ul className="space-y-1.5 text-xs">
            {data.history.map((h) => (
              <li key={h.id}>
                <strong>{h.to_status}</strong> · {formatDateTime(h.created_at)}
                {h.note ? ` — ${h.note}` : ''}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="bg-[#fdf5ea] border border-[#e7cba3] p-4 text-xs text-dark-brown rounded-[4px]">
        Self-service cancellation and return requests will be enabled once ROSÉVIA finalizes its
        cancellation and return policy rules.
      </div>
    </div>
  );
}

export function AccountSettingsPage() {
  const { updatePassword } = useAuth();
  const [newPassword, setNewPassword] = useState('');
  const [feedback, setFeedback] = useState({ tone: 'success', message: '' });
  const [saving, setSaving] = useState(false);

  const handlePasswordChange = async (event) => {
    event.preventDefault();
    setFeedback({ tone: 'success', message: '' });
    if (newPassword.length < 8) {
      setFeedback({ tone: 'error', message: 'Password must be at least 8 characters.' });
      return;
    }
    setSaving(true);
    try {
      await updatePassword(newPassword);
      setNewPassword('');
      setFeedback({ tone: 'success', message: 'Password updated successfully.' });
    } catch (err) {
      setFeedback({ tone: 'error', message: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-xl">
      <form
        onSubmit={handlePasswordChange}
        className="bg-soft-cream border border-hairline-border p-6 rounded-[4px] space-y-4"
      >
        <h2 className="font-display text-2xl text-dark-brown">Account Security</h2>
        <FeedbackBanner
          tone={feedback.tone}
          message={feedback.message}
          onDismiss={() => setFeedback({ tone: 'success', message: '' })}
        />
        <TextInput
          label="Change password (minimum 8 characters)"
          type="password"
          autoComplete="new-password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
        />
        <Button type="submit" loading={saving}>
          Update password
        </Button>
      </form>
    </div>
  );
}
