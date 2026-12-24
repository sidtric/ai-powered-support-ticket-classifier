export function FormField({ id, label, value, onChange, error, type = 'text', placeholder, multiline = false, rows = 5, autoComplete, className = '', disabled = false }) {
  const Control = multiline ? 'textarea' : 'input';

  return (
    <div className={`form-field ${className} ${error ? 'has-error' : ''}`}>
      <label htmlFor={id}>{label}<span aria-hidden="true"> *</span></label>
      <Control
        id={id}
        name={id}
        type={multiline ? undefined : type}
        required
        disabled={disabled}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        rows={multiline ? rows : undefined}
        autoComplete={autoComplete}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
      />
      {error && <span className="field-error" id={`${id}-error`} role="alert">{error}</span>}
    </div>
  );
}
