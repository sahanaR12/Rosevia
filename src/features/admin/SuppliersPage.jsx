import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import {
  EmptyState,
  ErrorState,
  FeedbackBanner,
  LoadingState,
  NoResultsState,
} from '../../components/DataState';
import { CheckboxInput, SelectInput, TextArea, TextInput } from '../../components/FormFields';
import { Modal } from '../../components/Modal';
import { useAsyncQuery } from '../../hooks/useAsyncQuery';
import { listSuppliers, saveSupplier } from '../../services/inventoryService';
import { getErrorMessage, zodErrorsToMap } from '../../utils/formatters';
import { supplierSchema } from '../../utils/validation';

const EMPTY_SUPPLIER = {
  business_name: '',
  supplier_type: 'bottle_packaging',
  contact_name: '',
  email: '',
  phone: '',
  city: '',
  state: '',
  notes: '',
  is_active: true,
};

export function SuppliersPage() {
  const [search, setSearch] = useState('');
  const {
    data: suppliers,
    loading,
    error,
    reload,
  } = useAsyncQuery(() => listSuppliers({ search }), [search]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_SUPPLIER);
  const [errors, setErrors] = useState({});
  const [feedback, setFeedback] = useState({ tone: 'success', message: '' });
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_SUPPLIER);
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditingId(row.id);
    setForm({
      business_name: row.business_name,
      supplier_type: row.supplier_type,
      contact_name: row.contact_name || '',
      email: row.email || '',
      phone: row.phone || '',
      city: row.city || '',
      state: row.state || '',
      notes: row.notes || '',
      is_active: Boolean(row.is_active),
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrors({});
    const parsed = supplierSchema.safeParse(form);
    if (!parsed.success) {
      setErrors(zodErrorsToMap(parsed.error));
      return;
    }

    setSaving(true);
    try {
      await saveSupplier(editingId, parsed.data);
      setModalOpen(false);
      setFeedback({
        tone: 'success',
        message: editingId ? 'Supplier record updated.' : 'Supplier added to directory.',
      });
      reload();
    } catch (err) {
      setErrors({ _form: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState label="Loading suppliers directory..." />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const list = suppliers ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-burgundy">Suppliers Directory</h1>
          <p className="text-sm text-muted-text">
            Owner-only directory for raw materials, bottles, packaging, and service providers.
            Purchase orders and reseller/dealer portals are excluded.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          Add supplier
        </Button>
      </div>

      <FeedbackBanner
        tone={feedback.tone}
        message={feedback.message}
        onDismiss={() => setFeedback({ tone: 'success', message: '' })}
      />

      <div className="max-w-sm">
        <TextInput
          label="Search suppliers"
          placeholder="Search business, contact, or city..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {list.length === 0 && !search ? (
        <EmptyState
          title="No suppliers recorded"
          description="Add raw material, fragrance oil, bottle, or packaging vendors as needed."
          action={<Button onClick={openCreate}>Add supplier</Button>}
        />
      ) : list.length === 0 ? (
        <NoResultsState onReset={() => setSearch('')} />
      ) : (
        <div className="bg-soft-cream border border-hairline-border overflow-x-auto rounded-[4px]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-hairline-border bg-white text-xs uppercase tracking-wider text-muted-text">
              <tr>
                <th className="py-3 px-4">Business</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Contact</th>
                <th className="py-3 px-4">Location</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline-border">
              {list.map((s) => (
                <tr key={s.id} className="hover:bg-white/60">
                  <td className="py-3 px-4 font-medium">{s.business_name}</td>
                  <td className="py-3 px-4 text-xs">{s.supplier_type}</td>
                  <td className="py-3 px-4 text-xs">
                    <div>{s.contact_name || '—'}</div>
                    <div className="text-muted-text">{s.phone || s.email || ''}</div>
                  </td>
                  <td className="py-3 px-4 text-xs">
                    {[s.city, s.state].filter(Boolean).join(', ') || '—'}
                  </td>
                  <td className="py-3 px-4">
                    <Badge tone={s.is_active ? 'success' : 'neutral'}>
                      {s.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <Button variant="secondary" onClick={() => openEdit(s)}>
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
        title={editingId ? 'Edit Supplier' : 'Add Supplier'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <FeedbackBanner tone="error" message={errors._form} />

          <TextInput
            label="Business name"
            required
            value={form.business_name}
            onChange={(e) => setForm({ ...form, business_name: e.target.value })}
            error={errors.business_name}
          />

          <SelectInput
            label="Supplier type"
            value={form.supplier_type}
            onChange={(e) => setForm({ ...form, supplier_type: e.target.value })}
            error={errors.supplier_type}
          >
            <option value="bottle_packaging">Bottle &amp; Packaging</option>
            <option value="fragrance_oil">Fragrance Oil</option>
            <option value="raw_material">Raw Material</option>
            <option value="service_provider">Service Provider</option>
            <option value="other">Other</option>
          </SelectInput>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <TextInput
              label="Contact person"
              value={form.contact_name}
              onChange={(e) => setForm({ ...form, contact_name: e.target.value })}
            />
            <TextInput
              label="Phone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>

          <TextInput
            label="Email"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            error={errors.email}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <TextInput
              label="City"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
            />
            <TextInput
              label="State"
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
            />
          </div>

          <TextArea
            label="Notes"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />

          <CheckboxInput
            label="Active supplier"
            checked={form.is_active}
            onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
          />

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save supplier
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
