import { useId } from 'react';

export function FieldWrapper({ label, htmlFor, error, hint, required = false, children }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-medium text-dark-brown">
        {label}
        {required ? (
          <span className="text-error ml-1" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      {children}
      {hint && !error ? (
        <p id={`${htmlFor}-hint`} className="text-xs text-muted-text">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${htmlFor}-error`} role="alert" className="text-xs font-medium text-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}

const CONTROL_BASE =
  'w-full min-h-[44px] px-3 py-2 bg-white text-sm text-dark-brown border rounded-[3px] transition-colors disabled:bg-warm-ivory disabled:text-muted-text disabled:cursor-not-allowed';

export function TextInput({
  id: providedId,
  label,
  error,
  hint,
  required,
  className = '',
  ...props
}) {
  const autoId = useId();
  const id = providedId || autoId;
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <FieldWrapper label={label} htmlFor={id} error={error} hint={hint} required={required}>
      <input
        id={id}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={`${CONTROL_BASE} ${error ? 'border-error' : 'border-hairline-border'} ${className}`}
        {...props}
      />
    </FieldWrapper>
  );
}

export function TextArea({
  id: providedId,
  label,
  error,
  hint,
  required,
  rows = 3,
  className = '',
  ...props
}) {
  const autoId = useId();
  const id = providedId || autoId;
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <FieldWrapper label={label} htmlFor={id} error={error} hint={hint} required={required}>
      <textarea
        id={id}
        rows={rows}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={`${CONTROL_BASE} min-h-[88px] ${error ? 'border-error' : 'border-hairline-border'} ${className}`}
        {...props}
      />
    </FieldWrapper>
  );
}

export function SelectInput({
  id: providedId,
  label,
  error,
  hint,
  required,
  children,
  className = '',
  ...props
}) {
  const autoId = useId();
  const id = providedId || autoId;
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <FieldWrapper label={label} htmlFor={id} error={error} hint={hint} required={required}>
      <select
        id={id}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={`${CONTROL_BASE} ${error ? 'border-error' : 'border-hairline-border'} ${className}`}
        {...props}
      >
        {children}
      </select>
    </FieldWrapper>
  );
}

export function CheckboxInput({ id: providedId, label, hint, className = '', ...props }) {
  const autoId = useId();
  const id = providedId || autoId;

  return (
    <div className="flex items-start gap-2.5 py-1">
      <input
        id={id}
        type="checkbox"
        className={`mt-0.5 h-5 w-5 accent-burgundy border border-hairline-border rounded-[3px] cursor-pointer ${className}`}
        {...props}
      />
      <div>
        <label htmlFor={id} className="text-sm font-medium text-dark-brown cursor-pointer">
          {label}
        </label>
        {hint ? <p className="text-xs text-muted-text">{hint}</p> : null}
      </div>
    </div>
  );
}
