import { useState } from 'react';
import { Button } from '../../components/Button';
import { ErrorState, FeedbackBanner, LoadingState } from '../../components/DataState';
import { TextArea, TextInput } from '../../components/FormFields';
import { useAsyncQuery } from '../../hooks/useAsyncQuery';
import { getStoreSettings, updateStoreSettings } from '../../services/catalogueService';
import { getPublicMediaUrl, uploadMediaFile } from '../../services/storageService';
import { getErrorMessage, zodErrorsToMap } from '../../utils/formatters';
import { brandSettingsSchema } from '../../utils/validation';

function BrandProfileForm({ initialData, onSaved }) {
  const [form, setForm] = useState(() => ({
    brand_name: initialData?.brand_name || 'ROSÉVIA',
    website_name: initialData?.website_name || 'ROSÉVIA Perfumes',
    tagline: initialData?.tagline || 'Wear Your Signature.',
    public_brand_bio: initialData?.public_brand_bio || '',
    support_email: initialData?.support_email || '',
    support_phone: initialData?.support_phone || '',
    operating_region: initialData?.operating_region || 'Karnataka, India',
    logo_storage_path: initialData?.logo_storage_path || '',
  }));
  const [errors, setErrors] = useState({});
  const [feedback, setFeedback] = useState({ tone: 'success', message: '' });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleLogoUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setFeedback({ tone: 'success', message: '' });
    try {
      const path = await uploadMediaFile({ bucket: 'brand-media', folder: 'logos', file });
      setForm((prev) => ({ ...prev, logo_storage_path: path }));
      setFeedback({ tone: 'success', message: 'Logo uploaded. Save brand profile to persist.' });
    } catch (err) {
      setFeedback({ tone: 'error', message: getErrorMessage(err) });
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrors({});
    setFeedback({ tone: 'success', message: '' });

    const parsed = brandSettingsSchema.safeParse(form);
    if (!parsed.success) {
      setErrors(zodErrorsToMap(parsed.error));
      return;
    }

    setSaving(true);
    try {
      await updateStoreSettings({
        ...parsed.data,
        logo_storage_path: form.logo_storage_path || null,
      });
      setFeedback({ tone: 'success', message: 'Brand profile updated.' });
      onSaved();
    } catch (err) {
      setFeedback({ tone: 'error', message: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const logoUrl = form.logo_storage_path
    ? getPublicMediaUrl('brand-media', form.logo_storage_path)
    : null;

  return (
    <div className="space-y-4">
      <FeedbackBanner
        tone={feedback.tone}
        message={feedback.message}
        onDismiss={() => setFeedback({ tone: 'success', message: '' })}
      />

      <form
        onSubmit={handleSubmit}
        noValidate
        className="bg-soft-cream border border-hairline-border p-6 space-y-5 rounded-[4px]"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TextInput
            label="Brand name"
            required
            value={form.brand_name}
            onChange={(e) => setForm({ ...form, brand_name: e.target.value })}
            error={errors.brand_name}
          />
          <TextInput
            label="Website name"
            required
            value={form.website_name}
            onChange={(e) => setForm({ ...form, website_name: e.target.value })}
            error={errors.website_name}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TextInput
            label="Tagline"
            required
            value={form.tagline}
            onChange={(e) => setForm({ ...form, tagline: e.target.value })}
            error={errors.tagline}
          />
          <TextInput
            label="Initial operating region"
            required
            value={form.operating_region}
            onChange={(e) => setForm({ ...form, operating_region: e.target.value })}
            error={errors.operating_region}
          />
        </div>

        <TextArea
          label="Public brand story / bio"
          rows={4}
          value={form.public_brand_bio}
          onChange={(e) => setForm({ ...form, public_brand_bio: e.target.value })}
          error={errors.public_brand_bio}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TextInput
            label="Support email (leave blank if unconfirmed)"
            type="email"
            value={form.support_email}
            onChange={(e) => setForm({ ...form, support_email: e.target.value })}
            error={errors.support_email}
          />
          <TextInput
            label="Support phone (leave blank if unconfirmed)"
            value={form.support_phone}
            onChange={(e) => setForm({ ...form, support_phone: e.target.value })}
            error={errors.support_phone}
          />
        </div>

        <div className="space-y-2 border-t border-hairline-border pt-4">
          <label htmlFor="brand-logo-upload" className="block text-sm font-medium text-dark-brown">
            Brand logo (Storage bucket: <code>brand-media</code>, max 5 MB)
          </label>
          <input
            id="brand-logo-upload"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif,image/svg+xml"
            onChange={handleLogoUpload}
            disabled={uploading}
            className="block text-sm text-dark-brown"
          />
          {logoUrl ? (
            <div className="pt-2 flex items-center gap-4">
              <img
                src={logoUrl}
                alt="ROSÉVIA brand logo"
                className="h-14 w-auto border border-hairline-border bg-white p-1.5"
              />
              <span className="text-xs text-muted-text break-all">{form.logo_storage_path}</span>
            </div>
          ) : null}
        </div>

        <div className="flex justify-end">
          <Button type="submit" loading={saving || uploading}>
            Save brand profile
          </Button>
        </div>
      </form>
    </div>
  );
}

export function BrandPage() {
  const { data, loading, error, reload } = useAsyncQuery(getStoreSettings, []);

  if (loading) return <LoadingState label="Loading ROSÉVIA brand profile..." />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-3xl text-burgundy">Brand Profile</h1>
        <p className="text-sm text-muted-text">
          Single-brand identity settings for ROSÉVIA. Do not enter unverified legal entity or GST
          claims here.
        </p>
      </div>

      <BrandProfileForm
        key={data?.updated_at || 'brand-init'}
        initialData={data}
        onSaved={reload}
      />
    </div>
  );
}
