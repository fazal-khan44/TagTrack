import { cn } from '../../lib/utils.js';

export function Card({ children, className = '', hover = false, ...props }) {
  return (
    <div
      className={cn(
        'sl-card p-5 transition-colors',
        hover && 'hover:border-[var(--border-strong)]',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function Eyebrow({ children, className = '' }) {
  return (
    <span className={cn('sl-eyebrow', className)}>
      <span className="sl-eyebrow-dot" />
      <span>{children}</span>
    </span>
  );
}
