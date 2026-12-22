import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Check, CreditCard, Receipt } from 'lucide-react';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { cn, formatDate, formatPaise } from '../lib/utils.js';
import { AppShell } from '../components/layout/AppShell.jsx';
import { Card, Eyebrow } from '../components/ui/Card.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { BottomSheet } from '../components/ui/BottomSheet.jsx';
import { ErrorState, LoadingState } from '../components/ui/States.jsx';

export function BillingPage() {
  const { refreshMe } = useAuth();
  const queryClient = useQueryClient();

  const [interval, setInterval] = useState('MONTHLY');
  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);

  const { data: subData, isLoading: subLoading, error: subError, refetch } = useQuery({
    queryKey: ['billing-subscription'],
    queryFn: () => api.get('/billing/subscription'),
  });

  const { data: plansData } = useQuery({
    queryKey: ['public-plans'],
    queryFn: () => api.get('/plans'),
  });

  const { data: invoicesData } = useQuery({
    queryKey: ['billing-invoices'],
    queryFn: () => api.get('/billing/invoices'),
  });

  const cancelMutation = useMutation({
    mutationFn: () => api.post('/billing/cancel'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['billing-subscription'] });
      refreshMe().catch(() => {});
      setCancelOpen(false);
      setMessage('Subscription cancelled. You retain access until the end of your current period.');
    },
    onError: (err) => setErrorMsg(err.message),
  });

  const handleUpgrade = async (plan) => {
    setErrorMsg('');
    setMessage('');
    try {
      const res = await api.post('/billing/checkout', { planCode: plan.code, interval });
      const checkout = res.checkout;

      if (checkout.mode === 'razorpay' && window.Razorpay) {
        const rzp = new window.Razorpay({
          key: checkout.keyId,
          subscription_id: checkout.razorpaySubscriptionId,
          name: 'TagTrack',
          description: `${plan.name} (${interval})`,
          handler: async (rzpRes) => {
            await api.post('/billing/verify', {
              planCode: plan.code,
              interval,
              razorpayPaymentId: rzpRes.razorpay_payment_id,
              razorpaySubscriptionId: rzpRes.razorpay_subscription_id || checkout.razorpaySubscriptionId,
              razorpaySignature: rzpRes.razorpay_signature,
            });
            queryClient.invalidateQueries({ queryKey: ['billing-subscription'] });
            queryClient.invalidateQueries({ queryKey: ['billing-invoices'] });
            refreshMe().catch(() => {});
            setMessage(`Upgraded to ${plan.name}!`);
          },
        });
        rzp.open();
        return;
      }

      // Sandbox / Test checkout verification when Razorpay script/keys are in test mode
      const testPayId = `pay_test_${Date.now()}`;
      await api.post('/billing/verify', {
        planCode: plan.code,
        interval,
        razorpayPaymentId: testPayId,
        razorpaySubscriptionId: checkout.razorpaySubscriptionId,
        razorpaySignature: 'test_sig',
      });
      queryClient.invalidateQueries({ queryKey: ['billing-subscription'] });
      queryClient.invalidateQueries({ queryKey: ['billing-invoices'] });
      refreshMe().catch(() => {});
      setMessage(`Upgraded to ${plan.name} (${interval}) in test mode and generated invoice!`);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const sub = subData?.subscription;
  const activeUsers = subData?.activeUsers ?? 1;
  const plans = (plansData?.plans || []).filter((p) => p.code !== 'TRIAL');
  const invoices = invoicesData?.invoices || [];

  return (
    <AppShell title="Billing & Subscription" subtitle="Manage your plan, usage quotas, and invoices">
      {subLoading && <LoadingState label="Loading subscription..." />}
      {subError && <ErrorState message={subError.message} onRetry={refetch} />}

      {!subLoading && !subError && sub && (
        <div className="space-y-6">
          {message && (
            <div className="p-3.5 rounded-[var(--radius-input)] bg-[var(--status-success-bg)] text-[var(--status-success)] text-xs font-medium">
              {message}
            </div>
          )}
          {errorMsg && (
            <div className="p-3.5 rounded-[var(--radius-input)] bg-[var(--status-danger-bg)] text-[var(--status-danger)] text-xs font-medium">
              {errorMsg}
            </div>
          )}

          {/* Current Subscription Card */}
          <Card className="p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <Eyebrow>Current Plan</Eyebrow>
                <div className="flex items-center gap-2.5">
                  <h2 className="font-display text-2xl font-bold">{sub.plan?.name || 'Trial'}</h2>
                  <Badge tone={sub.isReadOnly ? 'danger' : sub.status === 'ACTIVE' ? 'success' : 'accent'}>
                    {sub.status}
                  </Badge>
                </div>
                <p className="text-xs text-[var(--text-muted)]">
                  {sub.isReadOnly
                    ? 'Expired — workspace is in read-only mode (exports remain available).'
                    : `Valid until ${formatDate(sub.currentPeriodEnd)}`}
                </p>
              </div>
              {sub.status === 'ACTIVE' && !sub.cancelAtPeriodEnd && (
                <Button variant="danger" size="sm" onClick={() => setCancelOpen(true)}>
                  Cancel Subscription
                </Button>
              )}
            </div>

            {/* Quota Bars */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              {[
                { label: 'Physical Items', used: sub.usage?.itemsCount || 0, max: sub.plan?.limits?.maxItems || 50 },
                { label: 'AI Scans (this month)', used: sub.usage?.aiScansUsed || 0, max: sub.plan?.limits?.maxAiScansPerMonth || 50 },
                { label: 'Team Users', used: activeUsers, max: sub.plan?.limits?.maxUsers || 1 },
              ].map((q) => {
                const pct = Math.min(100, Math.round((q.used / Math.max(1, q.max)) * 100));
                return (
                  <div key={q.label} className="p-3.5 rounded-[var(--radius-input)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-[var(--text-secondary)]">{q.label}</span>
                      <span className="font-semibold">{q.used} / {q.max}</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-[var(--bg-pill-track)] overflow-hidden">
                      <div className="h-full bg-[var(--accent)] rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Upgrade Plans */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Eyebrow>Upgrade or Switch Plan</Eyebrow>
              <div className="inline-flex items-center p-1 rounded-full bg-[var(--bg-pill-track)] border border-[var(--border-subtle)]">
                {['MONTHLY', 'ANNUAL'].map((iv) => (
                  <button
                    key={iv}
                    type="button"
                    onClick={() => setInterval(iv)}
                    className={cn(
                      'min-h-[36px] px-4 rounded-full text-xs font-medium cursor-pointer transition-colors',
                      interval === iv ? 'bg-[var(--bg-pill-active)] text-white' : 'text-[var(--text-secondary)]'
                    )}
                  >
                    {iv === 'MONTHLY' ? 'Monthly' : 'Annual (-20%)'}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {plans.map((p) => {
                const price = interval === 'ANNUAL' ? p.annualPricePaise : p.monthlyPricePaise;
                const isCurrent = sub.plan?.code === p.code && sub.interval === interval && sub.status === 'ACTIVE';
                return (
                  <Card key={p._id} className={cn('flex flex-col gap-4', p.isHighlighted && 'border-[var(--accent)]')}>
                    <div className="flex items-center justify-between">
                      <h3 className="font-display font-bold text-lg">{p.name}</h3>
                      {p.isHighlighted && <Badge tone="accent">Popular</Badge>}
                    </div>
                    <div>
                      <p className="font-display text-2xl font-bold">{formatPaise(price, p.currency)}</p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {interval === 'ANNUAL' ? 'per year' : 'per month'}
                      </p>
                    </div>
                    <ul className="space-y-2 flex-1">
                      {(p.features || []).map((f) => (
                        <li key={f} className="flex items-start gap-2 text-xs text-[var(--text-secondary)]">
                          <Check className="w-3.5 h-3.5 text-[var(--accent)] shrink-0 mt-0.5" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                    <Button
                      variant={p.isHighlighted ? 'accent' : 'primary'}
                      disabled={isCurrent}
                      onClick={() => handleUpgrade(p)}
                    >
                      <CreditCard className="w-4 h-4" />
                      {isCurrent ? 'Current Plan' : `Upgrade to ${p.name}`}
                    </Button>
                  </Card>
                );
              })}
            </div>
          </div>

          {/* Invoices */}
          <div className="space-y-3">
            <Eyebrow>Invoices ({invoices.length})</Eyebrow>
            {invoices.length === 0 ? (
              <Card className="p-5 text-xs text-[var(--text-muted)] flex items-center gap-2">
                <Receipt className="w-4 h-4" />
                <span>No paid invoices yet.</span>
              </Card>
            ) : (
              <div className="sl-card overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
                      <th className="py-3 px-4 font-medium">Invoice #</th>
                      <th className="py-3 px-4 font-medium">Plan</th>
                      <th className="py-3 px-4 font-medium">Date</th>
                      <th className="py-3 px-4 font-medium">Status</th>
                      <th className="py-3 px-4 font-medium text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoices.map((inv) => (
                      <tr key={inv._id} className="border-b border-[var(--border-subtle)] last:border-b-0">
                        <td className="py-3 px-4 font-mono text-xs font-semibold">{inv.invoiceNumber}</td>
                        <td className="py-3 px-4 text-xs">{inv.planName} ({inv.interval})</td>
                        <td className="py-3 px-4 text-xs text-[var(--text-secondary)]">{formatDate(inv.paidAt)}</td>
                        <td className="py-3 px-4"><Badge tone="success">{inv.status}</Badge></td>
                        <td className="py-3 px-4 text-right font-semibold">{formatPaise(inv.amountPaise, inv.currency)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      <BottomSheet open={cancelOpen} onClose={() => setCancelOpen(false)} title="Cancel Subscription">
        <div className="space-y-4">
          <div className="p-3.5 rounded-[var(--radius-input)] bg-[var(--status-warning-bg)] text-[var(--status-warning)] flex items-start gap-2.5 text-xs">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Your subscription will not renew after <strong>{formatDate(sub?.currentPeriodEnd)}</strong>. After expiry, your shop enters read-only mode with full CSV/PDF export access.
            </span>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => setCancelOpen(false)}>
              Keep Plan
            </Button>
            <Button
              variant="danger"
              loading={cancelMutation.isPending}
              className="flex-1"
              onClick={() => cancelMutation.mutate()}
            >
              Confirm Cancel
            </Button>
          </div>
        </div>
      </BottomSheet>
    </AppShell>
  );
}
