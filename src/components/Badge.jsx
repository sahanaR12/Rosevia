const TONE_CLASSES = {
  neutral: 'bg-warm-ivory text-dark-brown border-hairline-border',
  burgundy: 'bg-burgundy text-soft-cream border-burgundy',
  success: 'bg-[#eef6f0] text-success border-[#b9d9c4]',
  warning: 'bg-[#fdf5ea] text-warning border-[#e7cba3]',
  error: 'bg-[#fbeeee] text-error border-[#e5b9bd]',
};

export function Badge({ tone = 'neutral', children, className = '' }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 text-xs font-semibold rounded-[3px] border ${TONE_CLASSES[tone] || TONE_CLASSES.neutral} ${className}`}
    >
      {children}
    </span>
  );
}
