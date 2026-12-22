import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils.js';

const variants = {
  primary:
    'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)] hover:bg-[var(--btn-primary-hover)] shadow-[var(--shadow-accent)] border border-transparent',
  secondary:
    'bg-[var(--btn-secondary-bg)] text-[var(--text-primary)] border border-[var(--btn-secondary-border)] hover:border-[var(--border-strong)]',
  accent:
    'bg-[var(--accent)] text-[var(--text-on-accent)] hover:bg-[var(--accent-hover)] border border-transparent',
  ghost:
    'bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-pill-track)] border border-transparent',
  danger:
    'bg-[var(--status-danger-bg)] text-[var(--status-danger)] border border-[var(--status-danger)]/20 hover:opacity-90',
};

const sizes = {
  sm: 'min-h-[38px] px-4 text-sm',
  md: 'min-h-[44px] px-5 text-sm',
  lg: 'min-h-[48px] px-6 text-base',
  icon: 'min-h-[44px] min-w-[44px] p-0',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-[var(--radius-pill)] font-medium transition-all cursor-pointer select-none',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-canvas)]',
        'disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" />}
      {children}
    </button>
  );
}
