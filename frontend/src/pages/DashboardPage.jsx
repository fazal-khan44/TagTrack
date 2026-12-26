import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, Download, PlusSquare, ScanLine } from 'lucide-react';
import { api, getAccessToken } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatCurrency, cn } from '../lib/utils.js';
import { AppShell } from '../components/layout/AppShell.jsx';
import { Card, Eyebrow } from '../components/ui/Card.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { ErrorState, LoadingState } from '../components/ui/States.jsx';

export async function downloadExportFile(endpoint, filename) {
  const token = getAccessToken();
  const base = import.meta.env.VITE_API_BASE_URL || '/api/v1';
  const res = await fetch(`${base}${endpoint}`, {
    credentials: 'include',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error('Export failed');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function formatCompactAxis(val) {
  const n = Number(val || 0);
  if (n >= 10_000_000) return `${(n / 10_000_000).toFixed(1).replace(/\.0$/, '')}Cr`;
  if (n >= 100_000) return `${(n / 100_000).toFixed(1).replace(/\.0$/, '')}L`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(n);
}

export function DashboardPage() {
  const { user, shop } = useAuth();
  const currency = shop?.currency || 'INR';
  const isAdmin = user?.role === 'ADMIN';
  const [days, setDays] = useState(7);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['dashboard-summary', days],
    queryFn: () => api.get(`/dashboard/summary?days=${days}`),
  });

  const kpis = data?.kpis || {};
  const salesChart = data?.salesChart || [];
  const topSellers = data?.topSellers || [];
  const lowStock = data?.lowStockProducts || [];
  const categories = data?.categoryBreakdown || [];
  const recentActivity = data?.recentActivity || [];

  return (
    <AppShell
      title={`Welcome, ${user?.name?.split(' ')[0] || 'there'}`}
      subtitle={`${shop?.name || 'Your Shop'} · Live overview`}
      actions={
        <>
          {isAdmin && (
            <Link to="/add-product">
              <Button variant="secondary" size="sm">
                <PlusSquare className="w-4 h-4" />
                Add Product
              </Button>
            </Link>
          )}
          <Link to="/sell">
            <Button size="sm">
              <ScanLine className="w-4 h-4" />
              Sell / Scan
            </Button>
          </Link>
        </>
      }
    >
      {isLoading && <LoadingState label="Loading live dashboard..." />}
      {error && <ErrorState message={error.message} onRetry={refetch} />}

      {!isLoading && !error && (
        <div className="space-y-6">
          {/* KPI Strip — financial KPIs (Stock Value & Today's Sales) hidden from sellers/STAFF */}
          <div className={cn('grid grid-cols-1 gap-4', isAdmin ? 'sm:grid-cols-2 xl:grid-cols-4' : 'sm:grid-cols-2')}>
            <Card className="min-w-0 overflow-hidden">
              <Eyebrow>Units In Stock</Eyebrow>
              <p className="font-display text-2xl sm:text-3xl font-bold mt-2 tabular-nums break-words">
                {Number(kpis.totalStockUnits ?? 0).toLocaleString('en-IN')}
              </p>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                {kpis.totalProducts ?? 0} catalog products
              </p>
            </Card>

            {isAdmin && (
              <Card className="min-w-0 overflow-hidden">
                <Eyebrow>Stock Value</Eyebrow>
                <p className="font-display text-xl sm:text-2xl font-bold mt-2 tabular-nums break-words leading-tight">
                  {formatCurrency(kpis.totalStockRetailValue ?? 0, currency)}
                </p>
                <p className="text-xs text-[var(--text-muted)] mt-1 break-words tabular-nums">
                  Cost: {formatCurrency(kpis.totalStockCostValue ?? 0, currency)}
                </p>
              </Card>
            )}

            {isAdmin && (
              <Card className="min-w-0 overflow-hidden border-[var(--accent)]/40 bg-[var(--accent-soft)]">
                <Eyebrow>Today&apos;s Sales</Eyebrow>
                <p className="font-display text-xl sm:text-2xl font-bold mt-2 tabular-nums break-words leading-tight">
                  {formatCurrency(kpis.todayRevenue ?? 0, currency)}
                </p>
                <p className="text-xs text-[var(--accent)] mt-1 break-words tabular-nums">
                  {kpis.todaySalesCount ?? 0} unit(s) sold · Profit {formatCurrency(kpis.todayProfit ?? 0, currency)}
                </p>
              </Card>
            )}

            <Card className="min-w-0 overflow-hidden">
              <Eyebrow>Low-Stock Alerts</Eyebrow>
              <p className="font-display text-2xl sm:text-3xl font-bold mt-2 text-[var(--status-warning)] tabular-nums">
                {kpis.lowStockCount ?? 0}
              </p>
              <p className="text-xs text-[var(--text-muted)] mt-1">At or below threshold</p>
            </Card>
          </div>

          {/* Filter & Quick Export Bar (Admin only) */}
          {isAdmin && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center p-1 rounded-full bg-[var(--bg-pill-track)] border border-[var(--border-subtle)]">
                {[7, 14, 30].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDays(d)}
                    className={cn(
                      'min-h-[36px] px-4 rounded-full text-xs font-medium cursor-pointer transition-colors',
                      days === d ? 'bg-[var(--bg-pill-active)] text-white' : 'text-[var(--text-secondary)]'
                    )}
                  >
                    {d}d
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => downloadExportFile('/dashboard/exports/inventory.csv', 'tagtrack-inventory.csv')}
                >
                  <Download className="w-3.5 h-3.5" />
                  CSV
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => downloadExportFile('/dashboard/exports/report.pdf', 'tagtrack-report.pdf')}
                >
                  <Download className="w-3.5 h-3.5" />
                  PDF
                </Button>
              </div>
            </div>
          )}

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {isAdmin && (
              <Card className="lg:col-span-8 space-y-4">
                <div className="flex items-center justify-between">
                  <Eyebrow>Revenue Trend ({days} days)</Eyebrow>
                </div>
                <div className="h-[240px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={salesChart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.18)" />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} width={52} tickFormatter={formatCompactAxis} />
                      <Tooltip formatter={(val) => formatCurrency(val, currency)} />
                      <Area
                        type="monotone"
                        dataKey="revenue"
                        stroke="var(--accent)"
                        fill="var(--accent)"
                        fillOpacity={0.2}
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            )}

            <Card className={cn('space-y-4', isAdmin ? 'lg:col-span-4' : 'lg:col-span-12')}>
              <Eyebrow>{isAdmin ? 'Stock Value by Category' : 'Stock Units by Category'}</Eyebrow>
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categories}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.18)" />
                    <XAxis dataKey="category" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} width={52} tickFormatter={formatCompactAxis} />
                    <Tooltip formatter={(val) => (isAdmin ? formatCurrency(val, currency) : val)} />
                    <Bar dataKey={isAdmin ? 'value' : 'units'} fill="var(--accent)" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* Bottom Grid: Low Stock, Top Sellers (Admin), Recent Activity */}
          <div className={cn('grid grid-cols-1 md:grid-cols-2 gap-4', isAdmin ? 'lg:grid-cols-3' : 'lg:grid-cols-2')}>
            <Card className="space-y-3">
              <div className="flex items-center justify-between">
                <Eyebrow>Low-Stock Alerts</Eyebrow>
                <AlertTriangle className="w-4 h-4 text-[var(--status-warning)]" />
              </div>
              {lowStock.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] py-4">All products are comfortably stocked.</p>
              ) : (
                <div className="space-y-2">
                  {lowStock.map((p) => (
                    <Link
                      key={p._id}
                      to={`/inventory/${p._id}`}
                      className="flex items-center justify-between p-2.5 rounded-[var(--radius-input)] hover:bg-[var(--bg-pill-track)] transition-colors"
                    >
                      <span className="text-sm font-medium truncate pr-2">{p.name}</span>
                      <Badge tone={p.inStockCount === 0 ? 'danger' : 'warning'}>{p.inStockCount} left</Badge>
                    </Link>
                  ))}
                </div>
              )}
            </Card>

            {isAdmin && (
              <Card className="space-y-3">
                <Eyebrow>Top Sellers ({days}d)</Eyebrow>
                {topSellers.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)] py-4">No completed sales in this period yet.</p>
                ) : (
                  <div className="space-y-2">
                    {topSellers.map((t) => (
                      <div key={t._id} className="flex items-center justify-between p-2.5 rounded-[var(--radius-input)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                        <div className="min-w-0 pr-2">
                          <p className="text-sm font-medium truncate">{t.name}</p>
                          <p className="text-[11px] text-[var(--text-muted)]">{t.unitsSold} sold</p>
                        </div>
                        <span className="text-xs font-bold shrink-0">{formatCurrency(t.revenue, currency)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            )}

            <Card className="space-y-3">
              <Eyebrow>Recent Activity</Eyebrow>
              {recentActivity.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] py-4">No recent activity logged yet.</p>
              ) : (
                <div className="space-y-2 max-h-[260px] overflow-y-auto">
                  {recentActivity.map((log) => (
                    <div key={log._id} className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-[var(--border-subtle)] last:border-b-0">
                      <div className="min-w-0">
                        <p className="font-medium truncate">{log.action.replaceAll('_', ' ')}</p>
                        <p className="text-[11px] text-[var(--text-muted)] truncate">
                          {log.actorId?.name || 'System'} · {log.entityType}
                        </p>
                      </div>
                      <span className="text-[10px] text-[var(--text-muted)] shrink-0">
                        {new Date(log.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}
    </AppShell>
  );
}
