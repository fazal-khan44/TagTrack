import { AlertTriangle, Inbox, Loader2 } from 'lucide-react';
import { Button } from './Button.jsx';

export function LoadingState({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-[var(--text-secondary)]">
      <Loader2 className="w-6 h-6 animate-spin text-[var(--accent)]" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="sl-card p-5 animate-pulse space-y-3">
      <div className="h-3 w-24 rounded bg-[var(--bg-pill-track)]" />
      <div className="h-7 w-32 rounded bg-[var(--bg-pill-track)]" />
      <div className="h-3 w-full rounded bg-[var(--bg-pill-track)]" />
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, description, actionLabel, onAction }) {
  return (
    <div className="sl-card flex flex-col items-center justify-center text-center py-14 px-6 gap-3">
      <div className="w-12 h-12 rounded-full bg-[var(--bg-pill-track)] flex items-center justify-center text-[var(--text-secondary)]">
        <Icon className="w-5 h-5" />
      </div>
      <h3 className="text-base font-semibold text-[var(--text-primary)]">{title}</h3>
      {description && <p className="text-sm text-[var(--text-secondary)] max-w-md">{description}</p>}
      {actionLabel && onAction && (
        <Button onClick={onAction} className="mt-2">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

export function ErrorState({ title = 'Something went wrong', message, onRetry }) {
  return (
    <div className="sl-card flex flex-col items-center justify-center text-center py-12 px-6 gap-3 border-[var(--status-danger)]/30">
      <div className="w-12 h-12 rounded-full bg-[var(--status-danger-bg)] flex items-center justify-center text-[var(--status-danger)]">
        <AlertTriangle className="w-5 h-5" />
      </div>
      <h3 className="text-base font-semibold text-[var(--text-primary)]">{title}</h3>
      {message && <p className="text-sm text-[var(--text-secondary)] max-w-md">{message}</p>}
      {onRetry && (
        <Button variant="secondary" onClick={onRetry} className="mt-1">
          Try again
        </Button>
      )}
    </div>
  );
}
