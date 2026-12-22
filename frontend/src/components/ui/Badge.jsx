import { cn } from '../../lib/utils.js';

const tones = {
  neutral: 'bg-[var(--bg-pill-track)] text-[var(--text-secondary)]',
  accent: 'bg-[var(--accent-soft)] text-[var(--accent)]',
  success: 'bg-[var(--status-success-bg)] text-[var(--status-success)]',
  warning: 'bg-[var(--status-warning-bg)] text-[var(--status-warning)]',
  danger: 'bg-[var(--status-danger-bg)] text-[var(--status-danger)]',
};

export function Badge({ children, tone = 'neutral', className = '' }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-[var(--radius-pill)] px-2.5 py-1 text-xs font-medium whitespace-nowrap',
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
