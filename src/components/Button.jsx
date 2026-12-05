const VARIANT_CLASSES = {
  primary: 'bg-burgundy text-soft-cream hover:bg-deep-burgundy border border-burgundy',
  secondary: 'bg-soft-cream text-burgundy border border-burgundy hover:bg-pale-rose',
  ghost: 'bg-transparent text-dark-brown border border-hairline-border hover:bg-pale-rose',
  danger: 'bg-error text-white border border-error hover:opacity-90',
  inverse: 'bg-soft-cream text-burgundy border border-soft-cream hover:bg-warm-ivory',
};

export function Button({
  variant = 'primary',
  type = 'button',
  loading = false,
  disabled = false,
  className = '',
  children,
  ...props
}) {
  const isDisabled = disabled || loading;
  return (
    <button
      type={type}
      disabled={isDisabled}
      className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 text-sm font-semibold rounded-[3px] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary} ${className}`}
      {...props}
    >
      {loading ? 'Working...' : children}
    </button>
  );
}
