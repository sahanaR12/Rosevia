import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { EmptyState, ErrorState, FeedbackBanner, LoadingState } from '../../components/DataState';
import { CheckboxInput, SelectInput, TextArea, TextInput } from '../../components/FormFields';
import { Modal } from '../../components/Modal';
import { useAsyncQuery } from '../../hooks/useAsyncQuery';
import { listCategories, saveCategory } from '../../services/catalogueService';
import { getErrorMessage, zodErrorsToMap } from '../../utils/formatters';
import { categorySchema, slugify } from '../../utils/validation';

const EMPTY_CATEGORY = {
  name: '',
  slug: '',
  parent_id: '',
  description: '',
  sort_order: 0,
  is_active: false,
  is_visible: false,
};

export function CategoriesPage() {
  const { data: categories, loading, error, reload } = useAsyncQuery(listCategories, []);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_CATEGORY);
  const [errors, setErrors] = useState({});
  const [feedback, setFeedback] = useState({ tone: 'success', message: '' });
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_CATEGORY);
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (cat) => {
    setEditingId(cat.id);
    setForm({
      name: cat.name,
      slug: cat.slug,
      parent_id: cat.parent_id || '',
      description: cat.description || '',
      sort_order: cat.sort_order ?? 0,
      is_active: Boolean(cat.is_active),
      is_visible: Boolean(cat.is_visible),
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrors({});
    const parsed = categorySchema.safeParse({
      ...form,
      parent_id: form.parent_id || null,
    });
    if (!parsed.success) {
      setErrors(zodErrorsToMap(parsed.error));
      return;
    }

    setSaving(true);
    try {
      await saveCategory(editingId, parsed.data);
      setModalOpen(false);
      setFeedback({
        tone: 'success',
        message: editingId ? 'Category updated.' : 'Category created.',
      });
      reload();
    } catch (err) {
      setErrors({ _form: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState label="Loading categories..." />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const list = categories ?? [];
  const byId = Object.fromEntries(list.map((c) => [c.id, c]));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-burgundy">Categories &amp; Subcategories</h1>
          <p className="text-sm text-muted-text">
            Manage perfume categories and parent-child hierarchies. No proposed categories are
            auto-published.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          New category
        </Button>
      </div>

      <FeedbackBanner
        tone={feedback.tone}
        message={feedback.message}
        onDismiss={() => setFeedback({ tone: 'success', message: '' })}
      />

      {list.length === 0 ? (
        <EmptyState
          title="No categories yet"
          description="Create your first confirmed perfume category when your taxonomy is ready."
          action={<Button onClick={openCreate}>Create category</Button>}
        />
      ) : (
        <div className="bg-soft-cream border border-hairline-border overflow-x-auto rounded-[4px]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-hairline-border bg-white text-xs uppercase tracking-wider text-muted-text">
              <tr>
                <th className="py-3 px-4">Name</th>
                <th className="py-3 px-4">Slug</th>
                <th className="py-3 px-4">Parent</th>
                <th className="py-3 px-4">Order</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline-border">
              {list.map((cat) => (
                <tr key={cat.id} className="hover:bg-white/60">
                  <td className="py-3 px-4 font-medium">{cat.name}</td>
                  <td className="py-3 px-4 text-xs text-muted-text">{cat.slug}</td>
                  <td className="py-3 px-4 text-xs">
                    {cat.parent_id ? byId[cat.parent_id]?.name || 'Parent' : 'Top-level'}
                  </td>
                  <td className="py-3 px-4">{cat.sort_order}</td>
                  <td className="py-3 px-4 space-x-1.5">
                    <Badge tone={cat.is_active ? 'success' : 'neutral'}>
                      {cat.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                    <Badge tone={cat.is_visible ? 'burgundy' : 'neutral'}>
                      {cat.is_visible ? 'Visible' : 'Hidden'}
                    </Badge>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <Button variant="secondary" onClick={() => openEdit(cat)}>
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
        title={editingId ? 'Edit Category' : 'New Category'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <FeedbackBanner tone="error" message={errors._form} />

          <TextInput
            label="Category name"
            required
            value={form.name}
            onChange={(e) => {
              const name = e.target.value;
              setForm((prev) => ({
                ...prev,
                name,
                slug: editingId ? prev.slug : slugify(name),
              }));
            }}
            error={errors.name}
          />

          <TextInput
            label="Slug"
            required
            value={form.slug}
            onChange={(e) => setForm({ ...form, slug: slugify(e.target.value) })}
            error={errors.slug}
          />

          <SelectInput
            label="Parent category"
            value={form.parent_id}
            onChange={(e) => setForm({ ...form, parent_id: e.target.value })}
            error={errors.parent_id}
          >
            <option value="">None (top-level category)</option>
            {list
              .filter((c) => c.id !== editingId)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
          </SelectInput>

          <TextArea
            label="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            error={errors.description}
          />

          <TextInput
            label="Sort order"
            type="number"
            min={0}
            value={form.sort_order}
            onChange={(e) => setForm({ ...form, sort_order: e.target.value })}
            error={errors.sort_order}
          />

          <div className="space-y-1">
            <CheckboxInput
              label="Active"
              checked={form.is_active}
              onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
            />
            <CheckboxInput
              label="Visible in storefront navigation"
              checked={form.is_visible}
              onChange={(e) => setForm({ ...form, is_visible: e.target.checked })}
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save category
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
