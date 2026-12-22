import { cn } from '../../lib/utils.js';

export function Input({ label, error, hint, className = '', id, ...props }) {
  const inputId = id || props.name;
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-xs font-medium text-[var(--text-secondary)]">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={cn(
          'min-h-[44px] w-full rounded-[var(--radius-input)] px-3.5 text-sm',
          'bg-[var(--bg-elevated)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]',
          'border border-[var(--border-subtle)] focus:border-[var(--accent)] focus:outline-none transition-colors',
          error && 'border-[var(--status-danger)]',
          className
        )}
        {...props}
      />
      {error && <span className="text-xs text-[var(--status-danger)]">{error}</span>}
      {hint && !error && <span className="text-xs text-[var(--text-muted)]">{hint}</span>}
    </div>
  );
}

export function Select({ label, error, options = [], className = '', id, children, ...props }) {
  const selectId = id || props.name;
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={selectId} className="text-xs font-medium text-[var(--text-secondary)]">
          {label}
        </label>
      )}
      <select
        id={selectId}
        className={cn(
          'min-h-[44px] w-full rounded-[var(--radius-input)] px-3.5 text-sm',
          'bg-[var(--bg-elevated)] text-[var(--text-primary)]',
          'border border-[var(--border-subtle)] focus:border-[var(--accent)] focus:outline-none transition-colors',
          error && 'border-[var(--status-danger)]',
          className
        )}
        {...props}
      >
        {children ||
          options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
      </select>
      {error && <span className="text-xs text-[var(--status-danger)]">{error}</span>}
    </div>
  );
}
