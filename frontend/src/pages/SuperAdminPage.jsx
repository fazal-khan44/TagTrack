import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Activity, Edit3, ShieldCheck, Store } from 'lucide-react';
import { api } from '../lib/api.js';
import { formatDate, formatPaise } from '../lib/utils.js';
import { AppShell } from '../components/layout/AppShell.jsx';
import { Card, Eyebrow } from '../components/ui/Card.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Input } from '../components/ui/Input.jsx';
import { BottomSheet } from '../components/ui/BottomSheet.jsx';
import { ErrorState, LoadingState } from '../components/ui/States.jsx';

export function SuperAdminPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState('shops');
  const [editingPlan, setEditingPlan] = useState(null);
  const [planForm, setPlanForm] = useState({});
  const [planError, setPlanError] = useState('');

  const { data: overviewData, isLoading: overviewLoading, error: overviewError, refetch } = useQuery({
    queryKey: ['admin-overview'],
    queryFn: () => api.get('/admin/overview'),
  });

  const { data: shopsData } = useQuery({
    queryKey: ['admin-shops'],
    queryFn: () => api.get('/admin/shops'),
  });

  const { data: plansData } = useQuery({
    queryKey: ['admin-plans'],
    queryFn: () => api.get('/admin/plans'),
  });

  const { data: logsData } = useQuery({
    queryKey: ['admin-audit-logs'],
    queryFn: () => api.get('/admin/audit-logs'),
    enabled: tab === 'logs',
  });

  const shopStatusMutation = useMutation({
    mutationFn: ({ id, status }) => api.patch(`/admin/shops/${id}/status`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-shops'] });
      queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
    },
  });

  const updatePlanMutation = useMutation({
    mutationFn: ({ id, payload }) => api.patch(`/admin/plans/${id}`, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-plans'] });
      queryClient.invalidateQueries({ queryKey: ['public-plans'] });
      setEditingPlan(null);
      setPlanError('');
    },
    onError: (err) => setPlanError(err.message),
  });

  const openEditPlan = (plan) => {
    setEditingPlan(plan);
    setPlanError('');
    setPlanForm({
      name: plan.name,
      monthlyPrice: String((plan.monthlyPricePaise || 0) / 100),
      annualPrice: String((plan.annualPricePaise || 0) / 100),
      maxItems: String(plan.limits?.maxItems || 50),
      maxAiScansPerMonth: String(plan.limits?.maxAiScansPerMonth || 50),
      maxUsers: String(plan.limits?.maxUsers || 1),
    });
  };

  const ov = overviewData?.overview || {};
  const shops = shopsData?.shops || [];
  const plans = plansData?.plans || [];
  const logs = logsData?.logs || [];

  return (
    <AppShell title="Super Admin Console" subtitle="Platform-wide shops, plans, revenue & audit trail">
      {overviewLoading && <LoadingState label="Loading platform metrics..." />}
      {overviewError && <ErrorState message={overviewError.message} onRetry={refetch} />}

      {!overviewLoading && !overviewError && (
        <div className="space-y-6">
          {/* Revenue & Tenant KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <Eyebrow>Total Shops</Eyebrow>
              <p className="font-display text-3xl font-bold mt-2">{ov.totalShops ?? 0}</p>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                {ov.activePaid ?? 0} paid · {ov.activeTrials ?? 0} trialing
              </p>
            </Card>
            <Card className="border-[var(--accent)]/40 bg-[var(--accent-soft)]">
              <Eyebrow>Est. MRR</Eyebrow>
              <p className="font-display text-3xl font-bold mt-2">{formatPaise(ov.mrrPaise ?? 0)}</p>
              <p className="text-xs text-[var(--accent)] mt-1">ARR {formatPaise(ov.arrPaise ?? 0)}</p>
            </Card>
            <Card>
              <Eyebrow>Collected Revenue</Eyebrow>
              <p className="font-display text-3xl font-bold mt-2">
                {formatPaise(ov.totalCollectedPaise ?? 0)}
              </p>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                {ov.paidInvoicesCount ?? 0} paid invoice(s)
              </p>
            </Card>
            <Card>
              <Eyebrow>Total AI Scans</Eyebrow>
              <p className="font-display text-3xl font-bold mt-2">{ov.totalAiScans ?? 0}</p>
              <p className="text-xs text-[var(--text-muted)] mt-1">{ov.expired ?? 0} expired shop(s)</p>
            </Card>
          </div>

          {/* Section Tabs */}
          <div className="flex gap-2 overflow-x-auto pb-1">
            {[
              { id: 'shops', label: `Shops (${shops.length})`, icon: Store },
              { id: 'plans', label: `Plans (${plans.length})`, icon: ShieldCheck },
              { id: 'logs', label: 'Audit Logs', icon: Activity },
            ].map(({ id, label, icon: Icon }) => (
              <Button
                key={id}
                variant={tab === id ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => setTab(id)}
              >
                <Icon className="w-4 h-4" />
                {label}
              </Button>
            ))}
          </div>

          {/* Shops Table */}
          {tab === 'shops' && (
            <div className="sl-card overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
                    <th className="py-3 px-4 font-medium">Shop</th>
                    <th className="py-3 px-4 font-medium">Owner</th>
                    <th className="py-3 px-4 font-medium">Plan / Sub</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {shops.map((s) => (
                    <tr key={s._id} className="border-b border-[var(--border-subtle)] last:border-b-0">
                      <td className="py-3 px-4">
                        <div className="font-medium">{s.name}</div>
                        <div className="text-[11px] text-[var(--text-muted)]">/{s.slug}</div>
                      </td>
                      <td className="py-3 px-4 text-xs text-[var(--text-secondary)]">
                        {s.ownerId?.name || '—'} ({s.ownerId?.email || ''})
                      </td>
                      <td className="py-3 px-4 text-xs">
                        {s.subscription?.planName || 'None'} ·{' '}
                        <Badge tone={s.subscription?.status === 'ACTIVE' ? 'success' : s.subscription?.status === 'EXPIRED' ? 'danger' : 'accent'}>
                          {s.subscription?.status || 'NONE'}
                        </Badge>
                      </td>
                      <td className="py-3 px-4">
                        <Badge tone={s.status === 'ACTIVE' ? 'success' : 'danger'}>{s.status}</Badge>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Button
                          variant={s.status === 'ACTIVE' ? 'danger' : 'secondary'}
                          size="sm"
                          onClick={() =>
                            shopStatusMutation.mutate({
                              id: s._id,
                              status: s.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE',
                            })
                          }
                        >
                          {s.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Configurable Plans */}
          {tab === 'plans' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {plans.map((p) => (
                <Card key={p._id} className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display font-bold text-base">{p.name}</h3>
                    <Badge tone={p.isActive ? 'success' : 'neutral'}>{p.code}</Badge>
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] space-y-1">
                    <p>Monthly: <strong>{formatPaise(p.monthlyPricePaise, p.currency)}</strong></p>
                    <p>Annual: <strong>{formatPaise(p.annualPricePaise, p.currency)}</strong></p>
                    <p>Items: {p.limits?.maxItems} · AI: {p.limits?.maxAiScansPerMonth}/mo · Users: {p.limits?.maxUsers}</p>
                  </div>
                  <Button variant="secondary" size="sm" onClick={() => openEditPlan(p)}>
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit Plan
                  </Button>
                </Card>
              ))}
            </div>
          )}

          {/* Global Audit Logs */}
          {tab === 'logs' && (
            <div className="sl-card overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                    <th className="py-3 px-4 font-medium">Time</th>
                    <th className="py-3 px-4 font-medium">Action</th>
                    <th className="py-3 px-4 font-medium">Shop</th>
                    <th className="py-3 px-4 font-medium">Actor</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((l) => (
                    <tr key={l._id} className="border-b border-[var(--border-subtle)] last:border-b-0">
                      <td className="py-2.5 px-4 text-[var(--text-muted)]">{formatDate(l.createdAt)}</td>
                      <td className="py-2.5 px-4 font-mono font-semibold">{l.action}</td>
                      <td className="py-2.5 px-4">{l.shopId?.name || 'Platform'}</td>
                      <td className="py-2.5 px-4">{l.actorId?.email || l.actorRole}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Edit Plan Sheet */}
      <BottomSheet
        open={Boolean(editingPlan)}
        onClose={() => setEditingPlan(null)}
        title={`Edit Plan — ${editingPlan?.code || ''}`}
      >
        {editingPlan && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updatePlanMutation.mutate({
                id: editingPlan._id,
                payload: {
                  name: planForm.name,
                  monthlyPricePaise: Math.round(Number(planForm.monthlyPrice || 0) * 100),
                  annualPricePaise: Math.round(Number(planForm.annualPrice || 0) * 100),
                  limits: {
                    maxItems: Number(planForm.maxItems || 1),
                    maxAiScansPerMonth: Number(planForm.maxAiScansPerMonth || 0),
                    maxUsers: Number(planForm.maxUsers || 1),
                  },
                },
              });
            }}
            className="space-y-4"
          >
            {planError && (
              <div className="p-3 rounded-[var(--radius-input)] bg-[var(--status-danger-bg)] text-[var(--status-danger)] text-xs">
                {planError}
              </div>
            )}
            <Input
              label="Plan name"
              value={planForm.name}
              onChange={(e) => setPlanForm((p) => ({ ...p, name: e.target.value }))}
              required
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Monthly price (₹)"
                type="number"
                min="0"
                value={planForm.monthlyPrice}
                onChange={(e) => setPlanForm((p) => ({ ...p, monthlyPrice: e.target.value }))}
                required
              />
              <Input
                label="Annual price (₹)"
                type="number"
                min="0"
                value={planForm.annualPrice}
                onChange={(e) => setPlanForm((p) => ({ ...p, annualPrice: e.target.value }))}
                required
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <Input
                label="Max items"
                type="number"
                min="1"
                value={planForm.maxItems}
                onChange={(e) => setPlanForm((p) => ({ ...p, maxItems: e.target.value }))}
                required
              />
              <Input
                label="AI scans/mo"
                type="number"
                min="0"
                value={planForm.maxAiScansPerMonth}
                onChange={(e) => setPlanForm((p) => ({ ...p, maxAiScansPerMonth: e.target.value }))}
                required
              />
              <Input
                label="Max users"
                type="number"
                min="1"
                value={planForm.maxUsers}
                onChange={(e) => setPlanForm((p) => ({ ...p, maxUsers: e.target.value }))}
                required
              />
            </div>
            <Button type="submit" loading={updatePlanMutation.isPending} className="w-full">
              Save Plan Changes
            </Button>
          </form>
        )}
      </BottomSheet>
    </AppShell>
  );
}
