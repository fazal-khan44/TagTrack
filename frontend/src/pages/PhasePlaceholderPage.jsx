import { Layers } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell.jsx';
import { EmptyState } from '../components/ui/States.jsx';

export function PhasePlaceholderPage({ title, phase, description }) {
  return (
    <AppShell title={title} subtitle={`Scheduled for Phase ${phase}`}>
      <EmptyState
        icon={Layers}
        title={`${title} — Coming in Phase ${phase}`}
        description={description}
      />
    </AppShell>
  );
}
