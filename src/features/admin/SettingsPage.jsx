import { Badge } from '../../components/Badge';
import { ErrorState, LoadingState } from '../../components/DataState';
import { useAsyncQuery } from '../../hooks/useAsyncQuery';
import { getStoreSettings } from '../../services/catalogueService';
import { listShippingSettings, listTaxConfigurations } from '../../services/settingsService';

function DisabledSectionCard({ title, statusText, description, details }) {
  return (
    <section className="bg-soft-cream border border-hairline-border p-6 space-y-3 rounded-[4px] opacity-90">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-2xl text-dark-brown">{title}</h2>
        <Badge tone="warning">{statusText}</Badge>
      </div>
      <p className="text-sm text-muted-text">{description}</p>
      {details}
    </section>
  );
}

export function SettingsPage() {
  const storeQuery = useAsyncQuery(getStoreSettings, []);
  const taxQuery = useAsyncQuery(listTaxConfigurations, []);
  const shippingQuery = useAsyncQuery(listShippingSettings, []);

  if (storeQuery.loading || taxQuery.loading || shippingQuery.loading) {
    return <LoadingState label="Loading business settings..." />;
  }
  const firstError = storeQuery.error || taxQuery.error || shippingQuery.error;
  if (firstError) {
    return (
      <ErrorState
        message={firstError}
        onRetry={() => {
          storeQuery.reload();
          taxQuery.reload();
          shippingQuery.reload();
        }}
      />
    );
  }

  const store = storeQuery.data;

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-3xl text-burgundy">Business &amp; Operational Settings</h1>
        <p className="text-sm text-muted-text">
          Pending business, tax, payment, and shipping rules remain intentionally disabled until
          confirmed by the owner.
        </p>
      </div>

      <DisabledSectionCard
        title="Currency & Store Configuration"
        statusText={store?.currency_confirmed ? 'Confirmed' : 'Pending confirmation'}
        description="INR (paise minor units) is proposed in PROJECT_OVERVIEW.md and used in development schemas, subject to final confirmation before production activation."
        details={
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm pt-2">
            <div>
              <dt className="text-xs text-muted-text uppercase">Proposed Currency</dt>
              <dd className="font-semibold">{store?.currency_code || 'INR'}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-text uppercase">Initial Operating Region</dt>
              <dd className="font-semibold">{store?.operating_region || 'Karnataka, India'}</dd>
            </div>
          </dl>
        }
      />

      <DisabledSectionCard
        title="GST & Tax Configuration"
        statusText="Disabled — Pending GST Confirmation"
        description="GST registration status, tax rates, HSN/SAC codes, legal entity details, and invoice format are unconfirmed. No GST calculation or GST invoice issuance is active in Phase 1."
        details={
          <p className="text-xs text-muted-text">
            Configured draft records in database: {(taxQuery.data ?? []).length} (enforced{' '}
            <code>is_enabled = false</code> in SQL).
          </p>
        }
      />

      <DisabledSectionCard
        title="Shipping & Fulfilment Settings"
        statusText="Unconfigured — Pending Carrier & Policy"
        description="Shipping partner, perfume transport rules, serviceable zones beyond Karnataka, shipping charges, and COD rules are pending owner confirmation."
        details={
          <p className="text-xs text-muted-text">
            Configured draft records in database: {(shippingQuery.data ?? []).length} (enforced{' '}
            <code>is_enabled = false</code> in SQL).
          </p>
        }
      />

      <DisabledSectionCard
        title="Payment Gateway & Staff Access"
        statusText="Not Active in Phase 1"
        description="Payment gateway selection (UPI, cards, net banking, wallets, COD) and staff access (Phase 4) are outside Phase 1 scope and remain disabled."
      />
    </div>
  );
}
