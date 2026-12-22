import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, ArrowLeftRight, CornerUpLeft, Receipt, RotateCcw, Search } from 'lucide-react';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatCurrency, formatDate } from '../lib/utils.js';
import { AppShell } from '../components/layout/AppShell.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Input, Select } from '../components/ui/Input.jsx';
import { BottomSheet } from '../components/ui/BottomSheet.jsx';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/States.jsx';

const statusTone = {
  COMPLETED: 'success',
  UNDONE: 'warning',
  RETURNED: 'danger',
  EXCHANGED: 'accent',
};

export function SalesHistoryPage() {
  const { user, shop } = useAuth();
  const queryClient = useQueryClient();
  const currency = shop?.currency || 'INR';
  const isAdmin = user?.role === 'ADMIN';

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  // Confirm Undo state
  const [undoTarget, setUndoTarget] = useState(null);

  // Confirm Return state
  const [returnTarget, setReturnTarget] = useState(null);
  const [reason, setReason] = useState('');
  const [restock, setRestock] = useState(true);

  // Confirm Exchange state
  const [exchangeTarget, setExchangeTarget] = useState(null);
  const [repSearch, setRepSearch] = useState('');
  const [repProduct, setRepProduct] = useState(null);
  const [repNewPrice, setRepNewPrice] = useState('');
  const [exchangeReason, setExchangeReason] = useState('');
  const [exchangeRestock, setExchangeRestock] = useState(true);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['sales', statusFilter],
    queryFn: () => api.get(`/sales?status=${statusFilter}`),
  });

  const { data: repProductsData, isLoading: repLoading } = useQuery({
    queryKey: ['products-exchange', repSearch],
    queryFn: () =>
      api.get(`/products?${repSearch.trim() ? `search=${encodeURIComponent(repSearch.trim())}&` : ''}limit=100`),
    enabled: Boolean(exchangeTarget),
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['sales'] });
    queryClient.invalidateQueries({ queryKey: ['products'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
  };

  const undoMutation = useMutation({
    mutationFn: (saleId) => api.post(`/sales/${saleId}/undo`),
    onSuccess: () => {
      invalidateAll();
      setUndoTarget(null);
      setActionError('');
      setActionSuccess('Sale undone and unit restored to stock.');
    },
    onError: (err) => setActionError(err.message),
  });

  const returnMutation = useMutation({
    mutationFn: ({ id, payload }) => api.post(`/sales/${id}/return`, payload),
    onSuccess: () => {
      invalidateAll();
      setReturnTarget(null);
      setReason('');
      setActionError('');
      setActionSuccess('Return processed successfully.');
    },
    onError: (err) => setActionError(err.message),
  });

  const exchangeMutation = useMutation({
    mutationFn: ({ id, payload }) => api.post(`/sales/${id}/exchange`, payload),
    onSuccess: (res) => {
      invalidateAll();
      const diff = Number(res.priceDifference || 0);
      const diffText =
        diff > 0
          ? `Customer pays extra ${formatCurrency(diff, currency)}.`
          : diff < 0
          ? `Refund ${formatCurrency(Math.abs(diff), currency)} to customer.`
          : 'Even exchange (no price difference).';
      setActionSuccess(
        `Exchanged for ${res.replacementSale?.productNameSnapshot}. ${diffText}`
      );
      setExchangeTarget(null);
      setRepProduct(null);
      setRepSearch('');
      setExchangeReason('');
      setActionError('');
    },
    onError: (err) => setActionError(err.message),
  });

  const openExchange = (sale) => {
    setActionError('');
    setActionSuccess('');
    setExchangeTarget(sale);
    setRepProduct(null);
    setRepNewPrice('');
    setRepSearch('');
    setExchangeReason('');
    setExchangeRestock(true);
  };

  const sales = data?.sales || [];
  const repOptions = repProductsData?.products || [];
  const priceDiff =
    exchangeTarget && repProduct ? (Number(repNewPrice) || 0) - (exchangeTarget.soldPrice || 0) : 0;

  return (
    <AppShell
      title="Sales History"
      subtitle={`${data?.pagination?.total ?? 0} total recorded transactions`}
      actions={
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          options={[
            { value: 'ALL', label: 'All statuses' },
            { value: 'COMPLETED', label: 'Completed' },
            { value: 'EXCHANGED', label: 'Exchanged' },
            { value: 'UNDONE', label: 'Undone' },
            { value: 'RETURNED', label: 'Returned' },
          ]}
          className="rounded-full min-w-[140px]"
        />
      }
    >
      <div className="space-y-4">
        {actionSuccess && (
          <div className="p-3 rounded-[var(--radius-input)] bg-[var(--status-success-bg)] text-[var(--status-success)] text-xs font-medium">
            {actionSuccess}
          </div>
        )}
        {actionError && (
          <div className="p-3 rounded-[var(--radius-input)] bg-[var(--status-danger-bg)] text-[var(--status-danger)] text-xs font-medium">
            {actionError}
          </div>
        )}

        {isLoading && <LoadingState label="Loading sales..." />}
        {error && <ErrorState message={error.message} onRetry={refetch} />}
        {!isLoading && !error && sales.length === 0 && (
          <EmptyState
            icon={Receipt}
            title="No sales yet"
            description="Completed sales appear here with full exchange, undo, and return support."
          />
        )}

        {!isLoading && !error && sales.length > 0 && (
          <>
            <div className="hidden md:block sl-card overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
                    <th className="py-3 px-4 font-medium">Date</th>
                    <th className="py-3 px-4 font-medium">Product</th>
                    <th className="py-3 px-4 font-medium">Unit Code</th>
                    <th className="py-3 px-4 font-medium">Method</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium text-right">Price</th>
                    <th className="py-3 px-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {sales.map((s) => (
                    <tr key={s._id} className="border-b border-[var(--border-subtle)] last:border-b-0">
                      <td className="py-3 px-4 text-xs text-[var(--text-secondary)]">
                        {formatDate(s.soldAt)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium">{s.productNameSnapshot}</div>
                        {s.status === 'EXCHANGED' && s.exchangeInfo?.replacementProductName && (
                          <div className="text-[11px] text-[var(--accent)] mt-0.5">
                            → {s.exchangeInfo.replacementProductName} (
                            {s.exchangeInfo.priceDifference > 0 ? '+' : ''}
                            {formatCurrency(s.exchangeInfo.priceDifference, currency)})
                          </div>
                        )}
                        {s.exchangeInfo?.exchangedFromSaleId && (
                          <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                            Exchange replacement
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs">{s.uniqueCodeSnapshot}</td>
                      <td className="py-3 px-4">
                        <Badge tone="neutral">{s.soldMethod}</Badge>
                      </td>
                      <td className="py-3 px-4">
                        <Badge tone={statusTone[s.status] || 'neutral'}>{s.status}</Badge>
                      </td>
                      <td className="py-3 px-4 text-right font-semibold">
                        {formatCurrency(s.soldPrice, currency)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {s.status === 'COMPLETED' && (
                          <div className="inline-flex gap-1">
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => openExchange(s)}
                            >
                              <ArrowLeftRight className="w-3.5 h-3.5" />
                              Exchange
                            </Button>
                            {isAdmin && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setActionError('');
                                  setActionSuccess('');
                                  setUndoTarget(s);
                                }}
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                Undo
                              </Button>
                            )}
                            {isAdmin && (
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => {
                                  setActionError('');
                                  setActionSuccess('');
                                  setReason('');
                                  setRestock(true);
                                  setReturnTarget(s);
                                }}
                              >
                                <CornerUpLeft className="w-3.5 h-3.5" />
                                Return
                              </Button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid grid-cols-1 gap-3 md:hidden">
              {sales.map((s) => (
                <Card key={s._id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-sm truncate">{s.productNameSnapshot}</p>
                      <p className="font-mono text-[11px] text-[var(--text-muted)]">{s.uniqueCodeSnapshot}</p>
                      {s.status === 'EXCHANGED' && s.exchangeInfo?.replacementProductName && (
                        <p className="text-[11px] text-[var(--accent)] mt-0.5">
                          → {s.exchangeInfo.replacementProductName} (
                          {s.exchangeInfo.priceDifference > 0 ? '+' : ''}
                          {formatCurrency(s.exchangeInfo.priceDifference, currency)})
                        </p>
                      )}
                    </div>
                    <Badge tone={statusTone[s.status] || 'neutral'}>{s.status}</Badge>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--text-secondary)]">
                      {formatDate(s.soldAt)} · {s.soldMethod}
                    </span>
                    <span className="font-bold text-sm">{formatCurrency(s.soldPrice, currency)}</span>
                  </div>
                  {s.status === 'COMPLETED' && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <Button
                        variant="secondary"
                        size="sm"
                        className="flex-1"
                        onClick={() => openExchange(s)}
                      >
                        <ArrowLeftRight className="w-3.5 h-3.5" />
                        Exchange
                      </Button>
                      {isAdmin && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="flex-1"
                          onClick={() => {
                            setActionError('');
                            setActionSuccess('');
                            setUndoTarget(s);
                          }}
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Undo
                        </Button>
                      )}
                      {isAdmin && (
                        <Button
                          variant="secondary"
                          size="sm"
                          className="flex-1"
                          onClick={() => {
                            setActionError('');
                            setActionSuccess('');
                            setReason('');
                            setRestock(true);
                            setReturnTarget(s);
                          }}
                        >
                          <CornerUpLeft className="w-3.5 h-3.5" />
                          Return
                        </Button>
                      )}
                    </div>
                  )}
                </Card>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Confirm Undo Sheet */}
      <BottomSheet
        open={Boolean(undoTarget)}
        onClose={() => setUndoTarget(null)}
        title="Confirm Undo Sale"
      >
        {undoTarget && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-[var(--radius-input)] bg-[var(--status-warning-bg)] text-[var(--status-warning)] flex items-start gap-2.5 text-xs leading-relaxed">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Are you sure you want to undo the sale of <strong>{undoTarget.productNameSnapshot}</strong> (
                <span className="font-mono">{undoTarget.uniqueCodeSnapshot}</span>) for{' '}
                <strong>{formatCurrency(undoTarget.soldPrice, currency)}</strong>? The unit will return to{' '}
                <strong>IN_STOCK</strong>.
              </span>
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" className="flex-1" onClick={() => setUndoTarget(null)}>
                Cancel
              </Button>
              <Button
                loading={undoMutation.isPending}
                className="flex-1"
                onClick={() => undoMutation.mutate(undoTarget._id)}
              >
                Confirm Undo
              </Button>
            </div>
          </div>
        )}
      </BottomSheet>

      {/* Confirm Return Sheet */}
      <BottomSheet
        open={Boolean(returnTarget)}
        onClose={() => setReturnTarget(null)}
        title="Confirm Customer Return"
      >
        {returnTarget && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              returnMutation.mutate({
                id: returnTarget._id,
                payload: { reason, restock },
              });
            }}
            className="space-y-4"
          >
            <div className="p-3.5 rounded-[var(--radius-input)] bg-[var(--status-danger-bg)] text-[var(--status-danger)] flex items-start gap-2.5 text-xs leading-relaxed">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Confirm returning <strong>{returnTarget.productNameSnapshot}</strong> (
                <span className="font-mono">{returnTarget.uniqueCodeSnapshot}</span>) — refund amount{' '}
                <strong>{formatCurrency(returnTarget.soldPrice, currency)}</strong>.
              </span>
            </div>
            <Input
              label="Return reason"
              placeholder="e.g. Size exchange, defective seal"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
            />
            <label className="flex items-center justify-between min-h-[44px] px-3 rounded-[var(--radius-input)] border border-[var(--border-subtle)]">
              <span className="text-sm font-medium">Restock unit back to IN_STOCK</span>
              <input
                type="checkbox"
                checked={restock}
                onChange={(e) => setRestock(e.target.checked)}
                className="w-5 h-5 accent-[var(--accent)]"
              />
            </label>
            <div className="flex gap-2">
              <Button variant="secondary" className="flex-1" onClick={() => setReturnTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="danger" loading={returnMutation.isPending} className="flex-1">
                Confirm Return
              </Button>
            </div>
          </form>
        )}
      </BottomSheet>

      {/* Confirm Exchange Sheet */}
      <BottomSheet
        open={Boolean(exchangeTarget)}
        onClose={() => setExchangeTarget(null)}
        title="Exchange Item"
      >
        {exchangeTarget && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!repProduct) return;
              exchangeMutation.mutate({
                id: exchangeTarget._id,
                payload: {
                  replacementProductId: repProduct._id,
                  newPrice: Number(repNewPrice || 0),
                  reason: exchangeReason.trim() || 'Customer exchange',
                  restock: exchangeRestock,
                  soldMethod: 'SEARCH',
                },
              });
            }}
            className="space-y-4"
          >
            <div className="p-3 rounded-[var(--radius-input)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs space-y-0.5">
              <p className="text-[var(--text-muted)]">Returning Original Sale</p>
              <p className="font-semibold text-sm">{exchangeTarget.productNameSnapshot}</p>
              <p className="font-mono text-[11px] text-[var(--text-secondary)]">
                {exchangeTarget.uniqueCodeSnapshot} · Paid {formatCurrency(exchangeTarget.soldPrice, currency)}
              </p>
            </div>

            {!repProduct ? (
              <div className="space-y-2.5">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      placeholder="Search replacement product..."
                      value={repSearch}
                      onChange={(e) => setRepSearch(e.target.value)}
                      className="min-h-[44px] w-full pl-9 pr-3 rounded-[var(--radius-input)] text-sm bg-[var(--bg-elevated)] border border-[var(--border-subtle)] focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => queryClient.invalidateQueries({ queryKey: ['products-exchange'] })}
                  >
                    <Search className="w-4 h-4" />
                    Search
                  </Button>
                </div>
                <div className="max-h-56 overflow-y-auto space-y-1.5 pr-0.5">
                  {repLoading ? (
                    <p className="text-xs text-[var(--text-muted)] py-4 text-center">
                      Loading inventory...
                    </p>
                  ) : repOptions.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)] py-4 text-center">
                      No products found in inventory.
                    </p>
                  ) : (
                    repOptions.map((p) => {
                      const outOfStock = (p.inStockCount || 0) <= 0;
                      return (
                        <button
                          key={p._id}
                          type="button"
                          disabled={outOfStock}
                          onClick={() => {
                            setRepProduct(p);
                            setRepNewPrice(String(p.sellingPrice || 0));
                          }}
                          className="w-full text-left p-2.5 rounded-[var(--radius-input)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--accent)] flex items-center justify-between gap-2.5 cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {p.images?.[0]?.url && (
                              <img
                                src={p.images[0].url}
                                alt={p.name}
                                className="w-9 h-9 rounded object-cover border border-[var(--border-subtle)] shrink-0"
                              />
                            )}
                            <div className="min-w-0">
                              <p className="text-sm font-medium truncate">{p.name}</p>
                              <p className="text-[11px] text-[var(--text-muted)] truncate">
                                {[p.brand, outOfStock ? 'Out of stock' : `${p.inStockCount} in stock`].filter(Boolean).join(' · ')}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {outOfStock && <Badge tone="danger">0 left</Badge>}
                            <span className="text-xs font-semibold">
                              {formatCurrency(p.sellingPrice, currency)}
                            </span>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="p-3 rounded-[var(--radius-input)] border border-[var(--accent)]/40 bg-[var(--accent-soft)] flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] text-[var(--accent)] font-medium">Replacement Item</p>
                    <p className="text-sm font-semibold truncate">{repProduct.name}</p>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => setRepProduct(null)}>
                    Change
                  </Button>
                </div>

                <Input
                  label={`Replacement price (${currency})`}
                  type="number"
                  min="0"
                  step="0.01"
                  value={repNewPrice}
                  onChange={(e) => setRepNewPrice(e.target.value)}
                  required
                />

                {/* Live Price Adjustment Summary */}
                <div className="p-3 rounded-[var(--radius-input)] bg-[var(--bg-pill-track)] text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-[var(--text-secondary)]">Original sale amount</span>
                    <span>{formatCurrency(exchangeTarget.soldPrice, currency)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--text-secondary)]">New item price</span>
                    <span>{formatCurrency(Number(repNewPrice) || 0, currency)}</span>
                  </div>
                  <div className="flex justify-between pt-1.5 border-t border-[var(--border-subtle)] font-bold text-sm">
                    <span>
                      {priceDiff > 0
                        ? 'Customer pays extra'
                        : priceDiff < 0
                        ? 'Refund to customer'
                        : 'Price difference'}
                    </span>
                    <span className={priceDiff > 0 ? 'text-[var(--status-success)]' : priceDiff < 0 ? 'text-[var(--status-danger)]' : ''}>
                      {priceDiff === 0 ? '₹0 (Even)' : formatCurrency(Math.abs(priceDiff), currency)}
                    </span>
                  </div>
                </div>

                <Input
                  label="Reason (optional)"
                  placeholder="e.g. Size/color swap"
                  value={exchangeReason}
                  onChange={(e) => setExchangeReason(e.target.value)}
                />

                <label className="flex items-center justify-between min-h-[44px] px-3 rounded-[var(--radius-input)] border border-[var(--border-subtle)]">
                  <span className="text-sm font-medium">Restock original unit</span>
                  <input
                    type="checkbox"
                    checked={exchangeRestock}
                    onChange={(e) => setExchangeRestock(e.target.checked)}
                    className="w-5 h-5 accent-[var(--accent)]"
                  />
                </label>

                <div className="flex gap-2">
                  <Button variant="secondary" className="flex-1" onClick={() => setExchangeTarget(null)}>
                    Cancel
                  </Button>
                  <Button type="submit" loading={exchangeMutation.isPending} className="flex-1">
                    Confirm Exchange
                  </Button>
                </div>
              </div>
            )}
          </form>
        )}
      </BottomSheet>
    </AppShell>
  );
}
