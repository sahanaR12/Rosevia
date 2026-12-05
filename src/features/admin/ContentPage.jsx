import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { EmptyState, ErrorState, FeedbackBanner, LoadingState } from '../../components/DataState';
import { CheckboxInput, SelectInput, TextArea, TextInput } from '../../components/FormFields';
import { Modal } from '../../components/Modal';
import { useAsyncQuery } from '../../hooks/useAsyncQuery';
import { listContentBlocks, saveContentBlock } from '../../services/settingsService';
import { getPublicMediaUrl, uploadMediaFile } from '../../services/storageService';
import { getErrorMessage, zodErrorsToMap } from '../../utils/formatters';
import { contentBlockSchema } from '../../utils/validation';

const EMPTY_BLOCK = {
  section_key: '',
  internal_title: '',
  content_type: 'banner',
  heading: '',
  body_text: '',
  cta_label: '',
  cta_url: '',
  image_storage_path: '',
  alt_text: '',
  sort_order: 0,
  is_active: false,
};

export function ContentPage() {
  const { data: blocks, loading, error, reload } = useAsyncQuery(listContentBlocks, []);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_BLOCK);
  const [errors, setErrors] = useState({});
  const [feedback, setFeedback] = useState({ tone: 'success', message: '' });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_BLOCK);
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (b) => {
    setEditingId(b.id);
    setForm({
      section_key: b.section_key,
      internal_title: b.internal_title,
      content_type: b.content_type,
      heading: b.heading || '',
      body_text: b.body_text || '',
      cta_label: b.cta_label || '',
      cta_url: b.cta_url || '',
      image_storage_path: b.image_storage_path || '',
      alt_text: b.alt_text || '',
      sort_order: b.sort_order ?? 0,
      is_active: Boolean(b.is_active),
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleImageUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const path = await uploadMediaFile({ bucket: 'brand-media', folder: 'content', file });
      setForm((prev) => ({ ...prev, image_storage_path: path }));
    } catch (err) {
      setErrors({ _form: getErrorMessage(err) });
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrors({});
    const parsed = contentBlockSchema.safeParse(form);
    if (!parsed.success) {
      setErrors(zodErrorsToMap(parsed.error));
      return;
    }

    setSaving(true);
    try {
      await saveContentBlock(editingId, parsed.data);
      setModalOpen(false);
      setFeedback({
        tone: 'success',
        message: editingId ? 'Content block updated.' : 'Content block created.',
      });
      reload();
    } catch (err) {
      setErrors({ _form: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState label="Loading homepage content & banners..." />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const list = blocks ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-burgundy">Homepage Content &amp; Banners</h1>
          <p className="text-sm text-muted-text">
            Manage approved ROSÉVIA editorial content and banners. Customer-facing storefront
            rendering is out of scope in Phase 1.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          New content block
        </Button>
      </div>

      <FeedbackBanner
        tone={feedback.tone}
        message={feedback.message}
        onDismiss={() => setFeedback({ tone: 'success', message: '' })}
      />

      {list.length === 0 ? (
        <EmptyState
          title="No content blocks created"
          description="Create original ROSÉVIA announcement, hero, story, or banner records once copy and photography are ready."
          action={<Button onClick={openCreate}>Create content block</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {list.map((b) => {
            const imgUrl = b.image_storage_path
              ? getPublicMediaUrl('brand-media', b.image_storage_path)
              : null;
            return (
              <article
                key={b.id}
                className="bg-soft-cream border border-hairline-border p-5 space-y-3 rounded-[4px]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-muted-text">
                      {b.content_type} · <code>{b.section_key}</code>
                    </p>
                    <h2 className="font-display text-2xl text-dark-brown">{b.internal_title}</h2>
                  </div>
                  <Badge tone={b.is_active ? 'success' : 'neutral'}>
                    {b.is_active ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                {imgUrl ? (
                  <img
                    src={imgUrl}
                    alt={b.alt_text || b.internal_title}
                    className="w-full h-36 object-cover border border-hairline-border"
                  />
                ) : null}
                {b.heading ? <p className="text-sm font-semibold">{b.heading}</p> : null}
                {b.body_text ? <p className="text-xs text-muted-text">{b.body_text}</p> : null}
                <div className="flex justify-end pt-2">
                  <Button variant="secondary" onClick={() => openEdit(b)}>
                    Edit
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editingId ? 'Edit Content Block' : 'New Content Block'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <FeedbackBanner tone="error" message={errors._form} />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <TextInput
              label="Section key"
              required
              placeholder="e.g. homepage_hero"
              value={form.section_key}
              onChange={(e) => setForm({ ...form, section_key: e.target.value.toLowerCase() })}
              error={errors.section_key}
            />
            <SelectInput
              label="Content type"
              value={form.content_type}
              onChange={(e) => setForm({ ...form, content_type: e.target.value })}
            >
              <option value="announcement">Announcement</option>
              <option value="hero">Hero</option>
              <option value="story">Brand story</option>
              <option value="banner">Banner</option>
              <option value="editorial">Editorial</option>
              <option value="policy">Policy</option>
            </SelectInput>
          </div>

          <TextInput
            label="Internal title"
            required
            value={form.internal_title}
            onChange={(e) => setForm({ ...form, internal_title: e.target.value })}
            error={errors.internal_title}
          />

          <TextInput
            label="Public heading"
            value={form.heading}
            onChange={(e) => setForm({ ...form, heading: e.target.value })}
          />

          <TextArea
            label="Body text"
            rows={3}
            value={form.body_text}
            onChange={(e) => setForm({ ...form, body_text: e.target.value })}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <TextInput
              label="CTA label"
              value={form.cta_label}
              onChange={(e) => setForm({ ...form, cta_label: e.target.value })}
            />
            <TextInput
              label="CTA URL (/path or https://...)"
              value={form.cta_url}
              onChange={(e) => setForm({ ...form, cta_url: e.target.value })}
              error={errors.cta_url}
            />
          </div>

          <div className="space-y-2 border-t border-hairline-border pt-3">
            <label htmlFor="content-image-upload" className="block text-sm font-medium">
              Content image (Bucket: <code>brand-media</code>)
            </label>
            <input
              id="content-image-upload"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={handleImageUpload}
              disabled={uploading}
              className="text-sm"
            />
            <TextInput
              label="Image alt text"
              value={form.alt_text}
              onChange={(e) => setForm({ ...form, alt_text: e.target.value })}
            />
          </div>

          <TextInput
            label="Sort order"
            type="number"
            min={0}
            value={form.sort_order}
            onChange={(e) => setForm({ ...form, sort_order: e.target.value })}
          />

          <CheckboxInput
            label="Active"
            checked={form.is_active}
            onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
          />

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving || uploading}>
              Save block
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
