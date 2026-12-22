import { useQuery } from '@tanstack/react-query';
import { Download, FileText } from 'lucide-react';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatCurrency } from '../lib/utils.js';
import { AppShell } from '../components/layout/AppShell.jsx';
import { Card, Eyebrow } from '../components/ui/Card.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { ErrorState, LoadingState } from '../components/ui/States.jsx';
import { downloadExportFile } from './DashboardPage.jsx';

export function ReportsPage() {
  const { shop } = useAuth();
  const currency = shop?.currency || 'INR';

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['reports-sales'],
    queryFn: () => api.get('/dashboard/reports/sales'),
  });

  const summary = data?.summary || {};

  return (
    <AppShell title="Reports & Exports" subtitle="Financial summary & downloadable records (available even on expiry)">
      <div className="space-y-6">
        <div className="flex flex-wrap gap-2.5">
          <Button
            variant="secondary"
            onClick={() => downloadExportFile('/dashboard/exports/inventory.csv', 'tagtrack-inventory.csv')}
          >
            <Download className="w-4 h-4" />
            Export Inventory CSV
          </Button>
          <Button
            variant="secondary"
            onClick={() => downloadExportFile('/dashboard/exports/sales.csv', 'tagtrack-sales.csv')}
          >
            <Download className="w-4 h-4" />
            Export Sales CSV
          </Button>
          <Button
            onClick={() => downloadExportFile('/dashboard/exports/report.pdf', 'tagtrack-report.pdf')}
          >
            <FileText className="w-4 h-4" />
            Download PDF Report
          </Button>
        </div>

        {isLoading && <LoadingState label="Generating report..." />}
        {error && <ErrorState message={error.message} onRetry={refetch} />}

        {!isLoading && !error && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <Eyebrow>Completed Sales</Eyebrow>
                <p className="font-display text-3xl font-bold mt-2">{summary.completedSales ?? 0}</p>
              </Card>
              <Card>
                <Eyebrow>Total Revenue</Eyebrow>
                <p className="font-display text-3xl font-bold mt-2">
                  {formatCurrency(summary.totalRevenue ?? 0, currency)}
                </p>
              </Card>
              <Card>
                <Eyebrow>Total Cost</Eyebrow>
                <p className="font-display text-3xl font-bold mt-2">
                  {formatCurrency(summary.totalCost ?? 0, currency)}
                </p>
              </Card>
              <Card className="border-[var(--accent)]/40 bg-[var(--accent-soft)]">
                <Eyebrow>Gross Profit</Eyebrow>
                <p className="font-display text-3xl font-bold mt-2">
                  {formatCurrency(summary.grossProfit ?? 0, currency)}
                </p>
              </Card>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="space-y-3">
                <Eyebrow>Sales by Checkout Method</Eyebrow>
                {(data?.byMethod || []).length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)]">No completed sales yet.</p>
                ) : (
                  <div className="space-y-2">
                    {data.byMethod.map((m) => (
                      <div key={m._id} className="flex items-center justify-between p-3 rounded-[var(--radius-input)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                        <div className="flex items-center gap-2">
                          <Badge tone="accent">{m._id}</Badge>
                          <span className="text-xs text-[var(--text-secondary)]">{m.count} sales</span>
                        </div>
                        <span className="font-semibold text-sm">{formatCurrency(m.revenue, currency)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card className="space-y-3">
                <Eyebrow>Sales by Status</Eyebrow>
                {(data?.byStatus || []).length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)]">No sales recorded yet.</p>
                ) : (
                  <div className="space-y-2">
                    {data.byStatus.map((s) => (
                      <div key={s._id} className="flex items-center justify-between p-3 rounded-[var(--radius-input)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                        <Badge tone={s._id === 'COMPLETED' ? 'success' : s._id === 'RETURNED' ? 'danger' : 'warning'}>
                          {s._id}
                        </Badge>
                        <span className="font-bold text-sm">{s.count}</span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
