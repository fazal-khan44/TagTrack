import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, ArrowLeft, CheckCircle2, Plus, QrCode, RotateCcw, ShoppingBag, Trash2 } from 'lucide-react';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatCurrency, formatDate } from '../lib/utils.js';
import { AppShell } from '../components/layout/AppShell.jsx';
import { Card, Eyebrow } from '../components/ui/Card.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Input } from '../components/ui/Input.jsx';
import { BottomSheet } from '../components/ui/BottomSheet.jsx';
import { ErrorState, LoadingState } from '../components/ui/States.jsx';
import { QrLabelSheet } from '../components/qr/QrLabelSheet.jsx';

const statusTone = {
  IN_STOCK: 'success',
  SOLD: 'neutral',
  RETURNED: 'warning',
  DAMAGED: 'danger',
};

export function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, shop } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const queryClient = useQueryClient();
  const currency = shop?.currency || 'INR';

  const [mintOpen, setMintOpen] = useState(false);
  const [mintQty, setMintQty] = useState('1');
  const [mintError, setMintError] = useState('');
  const [showQr, setShowQr] = useState(false);

  // Manual remove warning confirmations
  const [removeProductOpen, setRemoveProductOpen] = useState(false);
  const [removeProductError, setRemoveProductError] = useState('');
  const [unitToRemove, setUnitToRemove] = useState(null);
  const [unitRemoveReason, setUnitRemoveReason] = useState('');
  const [unitRemoveError, setUnitRemoveError] = useState('');

  // Quick sell unit/product confirmation
  const [unitToSell, setUnitToSell] = useState(null);
  const [sellMode, setSellMode] = useState('unit'); // 'unit' | 'product'
  const [sellQty, setSellQty] = useState('1');
  const [sellPrice, setSellPrice] = useState('');
  const [sellError, setSellError] = useState('');
  const [sellSuccess, setSellSuccess] = useState('');

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['product', id],
    queryFn: () => api.get(`/products/${id}`),
  });

  const mintMutation = useMutation({
    mutationFn: (quantity) => api.post(`/products/${id}/items`, { quantity }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['product', id] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      setMintOpen(false);
      setMintQty('1');
      setMintError('');
      setShowQr(true);
    },
    onError: (err) => setMintError(err.message),
  });

  const archiveProductMutation = useMutation({
    mutationFn: () => api.post(`/products/${id}/archive`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      navigate('/inventory', { replace: true });
    },
    onError: (err) => setRemoveProductError(err.message),
  });

  const updateUnitStatusMutation = useMutation({
    mutationFn: ({ itemId, status, notes }) => api.patch(`/items/${itemId}`, { status, notes }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['product', id] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      setUnitToRemove(null);
      setUnitRemoveReason('');
      setUnitRemoveError('');
    },
    onError: (err) => setUnitRemoveError(err.message),
  });

  const sellUnitMutation = useMutation({
    mutationFn: ({ itemId, productId, quantity, soldPrice }) =>
      api.post('/sales/sell', {
        ...(itemId ? { itemId } : {}),
        ...(productId ? { productId } : {}),
        quantity,
        soldPrice,
        soldMethod: 'SEARCH',
      }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['product', id] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      const count = res.soldCount || 1;
      const total = res.totalAmount ?? res.sale.soldPrice;
      setSellSuccess(
        count > 1
          ? `Sold ${count} units of ${product.name} for ${formatCurrency(total, currency)}.`
          : `Sold unit ${res.sale.uniqueCodeSnapshot} for ${formatCurrency(total, currency)}.`
      );
      setUnitToSell(null);
      setSellQty('1');
      setSellError('');
    },
    onError: (err) => setSellError(err.message),
  });

  if (isLoading) {
    return (
      <AppShell title="Product Detail">
        <LoadingState label="Loading product..." />
      </AppShell>
    );
  }

  if (error || !data?.product) {
    return (
      <AppShell title="Product Detail">
        <ErrorState message={error?.message || 'Product not found'} onRetry={refetch} />
      </AppShell>
    );
  }

  const { product, items = [], statusCounts = {} } = data;
  const inStockItems = items
    .filter((i) => i.status === 'IN_STOCK')
    .map((i) => ({ ...i, productId: product }));

  return (
    <AppShell
      title={product.name}
      subtitle={[product.brand, product.category, product.barcode].filter(Boolean).join(' · ')}
      actions={
        <>
          <Link to="/inventory">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="w-4 h-4" />
              Back
            </Button>
          </Link>
          <Button variant="secondary" size="sm" onClick={() => setShowQr((v) => !v)}>
            <QrCode className="w-4 h-4" />
            {showQr ? 'Hide QR Labels' : 'Print QR Labels'}
          </Button>
          {isAdmin && (
            <>
              <Button size="sm" onClick={() => setMintOpen(true)}>
                <Plus className="w-4 h-4" />
                Add Units
              </Button>
              <Button
                variant="accent"
                size="sm"
                disabled={inStockItems.length === 0}
                onClick={() => {
                  const nextUnit = inStockItems[0];
                  if (!nextUnit) return;
                  setSellSuccess('');
                  setSellError('');
                  setSellMode('product');
                  setSellQty('1');
                  setSellPrice(String(nextUnit.sellingPrice ?? product.sellingPrice ?? 0));
                  setUnitToSell(nextUnit);
                }}
              >
                <ShoppingBag className="w-4 h-4" />
                Sell Product
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  setRemoveProductError('');
                  setRemoveProductOpen(true);
                }}
              >
                <Trash2 className="w-4 h-4" />
                Remove Product
              </Button>
            </>
          )}
        </>
      }
    >
      <div className="space-y-6">
        {sellSuccess && (
          <div className="p-3.5 rounded-[var(--radius-input)] bg-[var(--status-success-bg)] text-[var(--status-success)] text-sm font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{sellSuccess}</span>
          </div>
        )}

        {/* Product Image & Overview */}
        {(product.images?.[0]?.url || product.description || Object.keys(product.attributes || {}).length > 0) && (
          <Card className="p-4 sm:p-5 flex flex-col sm:flex-row gap-4 items-start">
            {product.images?.[0]?.url && (
              <img
                src={product.images[0].url}
                alt={product.name}
                className="w-full sm:w-32 sm:h-32 max-h-56 rounded-lg object-cover border border-[var(--border-subtle)] shrink-0 bg-[var(--bg-elevated)]"
              />
            )}
            <div className="space-y-2 min-w-0 flex-1">
              <Eyebrow>Product Details</Eyebrow>
              {product.description && (
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{product.description}</p>
              )}
              {Object.keys(product.attributes || {}).length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {Object.entries(product.attributes).map(([k, v]) => (
                    <span
                      key={k}
                      className="text-xs px-2.5 py-0.5 rounded-full bg-[var(--bg-pill-track)] text-[var(--text-secondary)]"
                    >
                      {k}: {String(v)}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </Card>
        )}

        {/* KPI Summary */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <Card>
            <Eyebrow>Selling Price</Eyebrow>
            <p className="font-display text-2xl font-bold mt-2">
              {formatCurrency(product.sellingPrice, currency)}
            </p>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              Cost: {formatCurrency(product.costPrice, currency)}
            </p>
          </Card>
          <Card>
            <Eyebrow>In Stock</Eyebrow>
            <p className="font-display text-2xl font-bold mt-2 text-[var(--status-success)]">
              {statusCounts.IN_STOCK ?? product.inStockCount}
            </p>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              Alert at ≤ {product.lowStockThreshold}
            </p>
          </Card>
          <Card>
            <Eyebrow>Sold</Eyebrow>
            <p className="font-display text-2xl font-bold mt-2">{statusCounts.SOLD ?? product.soldCount}</p>
            <p className="text-xs text-[var(--text-muted)] mt-1">Never hard deleted</p>
          </Card>
          <Card>
            <Eyebrow>Source</Eyebrow>
            <p className="font-display text-xl font-bold mt-2">{product.source}</p>
            <p className="text-xs text-[var(--text-muted)] mt-1">SKU: {product.sku || '—'}</p>
          </Card>
        </div>

        {/* Printable QR Label Sheet */}
        {showQr && (
          <Card className="p-5">
            {inStockItems.length > 0 ? (
              <QrLabelSheet
                items={inStockItems}
                shopName={shop?.name || 'TagTrack'}
                currency={currency}
                labelSize={shop?.settings?.qrLabelSize || 'medium'}
              />
            ) : (
              <p className="text-sm text-[var(--text-secondary)]">
                No IN_STOCK units available to print labels for. Add units first.
              </p>
            )}
          </Card>
        )}

        {/* Physical Units List */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Eyebrow>Physical Units ({items.length})</Eyebrow>
          </div>

          <div className="sl-card overflow-x-auto hidden md:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
                  <th className="py-3 px-4 font-medium">Unique Code</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium">Price</th>
                  <th className="py-3 px-4 font-medium">Added</th>
                  <th className="py-3 px-4 font-medium">Sold</th>
                  {isAdmin && <th className="py-3 px-4 font-medium text-right">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item._id} className="border-b border-[var(--border-subtle)] last:border-b-0">
                    <td className="py-3 px-4 font-mono text-xs font-semibold">{item.uniqueCode}</td>
                    <td className="py-3 px-4">
                      <Badge tone={statusTone[item.status] || 'neutral'}>{item.status}</Badge>
                      {item.notes && item.status === 'DAMAGED' && (
                        <p className="text-[11px] text-[var(--text-muted)] mt-1">{item.notes}</p>
                      )}
                    </td>
                    <td className="py-3 px-4">{formatCurrency(item.sellingPrice, currency)}</td>
                    <td className="py-3 px-4 text-xs text-[var(--text-secondary)]">
                      {formatDate(item.createdAt)}
                    </td>
                    <td className="py-3 px-4 text-xs text-[var(--text-secondary)]">
                      {item.soldAt ? formatDate(item.soldAt) : '—'}
                    </td>
                    {isAdmin && (
                      <td className="py-3 px-4 text-right">
                        {item.status === 'IN_STOCK' && (
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              size="sm"
                              onClick={() => {
                                setSellSuccess('');
                                setSellError('');
                                setSellMode('unit');
                                setSellQty('1');
                                setSellPrice(String(item.sellingPrice ?? product.sellingPrice ?? 0));
                                setUnitToSell(item);
                              }}
                            >
                              <ShoppingBag className="w-3.5 h-3.5" />
                              Sell
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => {
                                setUnitRemoveError('');
                                setUnitRemoveReason('');
                                setUnitToRemove(item);
                              }}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Remove
                            </Button>
                          </div>
                        )}
                        {item.status === 'DAMAGED' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              updateUnitStatusMutation.mutate({
                                itemId: item._id,
                                status: 'IN_STOCK',
                                notes: '',
                              })
                            }
                            loading={updateUnitStatusMutation.isPending}
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Restore
                          </Button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 gap-2.5 md:hidden">
            {items.map((item) => (
              <Card key={item._id} className="p-3.5 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs font-semibold">{item.uniqueCode}</p>
                    <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                      Added {formatDate(item.createdAt)}
                    </p>
                    {item.notes && item.status === 'DAMAGED' && (
                      <p className="text-[11px] text-[var(--text-muted)] mt-0.5">{item.notes}</p>
                    )}
                  </div>
                  <Badge tone={statusTone[item.status] || 'neutral'}>{item.status}</Badge>
                </div>
                {isAdmin && item.status === 'IN_STOCK' && (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      className="flex-1"
                      onClick={() => {
                        setSellSuccess('');
                        setSellError('');
                        setSellMode('unit');
                        setSellQty('1');
                        setSellPrice(String(item.sellingPrice ?? product.sellingPrice ?? 0));
                        setUnitToSell(item);
                      }}
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      Sell
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      className="flex-1"
                      onClick={() => {
                        setUnitRemoveError('');
                        setUnitRemoveReason('');
                        setUnitToRemove(item);
                      }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </Button>
                  </div>
                )}
                {isAdmin && item.status === 'DAMAGED' && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full"
                    onClick={() =>
                      updateUnitStatusMutation.mutate({
                        itemId: item._id,
                        status: 'IN_STOCK',
                        notes: '',
                      })
                    }
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Restore to Stock
                  </Button>
                )}
              </Card>
            ))}
          </div>
        </div>
      </div>

      {/* Add Physical Units Sheet */}
      <BottomSheet open={mintOpen} onClose={() => setMintOpen(false)} title="Add Physical Units">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            mintMutation.mutate(Math.max(1, Number(mintQty) || 1));
          }}
          className="space-y-4"
        >
          <p className="text-xs text-[var(--text-secondary)]">
            Each physical unit receives a unique TagTrack ID and printable QR code.
          </p>
          {mintError && (
            <div className="p-3 rounded-[var(--radius-input)] bg-[var(--status-danger-bg)] text-[var(--status-danger)] text-xs">
              {mintError}
            </div>
          )}
          <Input
            label="Quantity to add"
            type="number"
            min="1"
            max="500"
            value={mintQty}
            onChange={(e) => setMintQty(e.target.value)}
            required
          />
          <Button type="submit" loading={mintMutation.isPending} className="w-full">
            Mint Units &amp; Generate QR Labels
          </Button>
        </form>
      </BottomSheet>
      {/* Confirm Sell Unit / Product Sheet */}
      <BottomSheet
        open={Boolean(unitToSell)}
        onClose={() => setUnitToSell(null)}
        title={sellMode === 'product' ? 'Sell Product Units' : 'Confirm Sale'}
      >
        {unitToSell && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const qty = sellMode === 'product' ? Math.max(1, Math.min(inStockItems.length, Number(sellQty) || 1)) : 1;
              sellUnitMutation.mutate({
                itemId: sellMode === 'unit' ? unitToSell._id : undefined,
                productId: product._id,
                quantity: qty,
                soldPrice: Number(sellPrice || 0),
              });
            }}
            className="space-y-4"
          >
            <div className="p-4 rounded-[var(--radius-input)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Badge tone="accent">{product.name}</Badge>
                <span className="font-mono text-xs font-semibold">
                  {sellMode === 'product' ? `${inStockItems.length} in stock` : unitToSell.uniqueCode}
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                {sellMode === 'product'
                  ? 'Select how many physical units to atomically mark as SOLD.'
                  : 'This will atomically mark the unit as SOLD and add it to Sales History.'}
              </p>
            </div>
            {sellError && (
              <div className="p-3 rounded-[var(--radius-input)] bg-[var(--status-danger-bg)] text-[var(--status-danger)] text-xs">
                {sellError}
              </div>
            )}
            <div className={sellMode === 'product' ? 'grid grid-cols-1 sm:grid-cols-2 gap-4' : ''}>
              {sellMode === 'product' && (
                <Input
                  label={`Number of units (max ${inStockItems.length})`}
                  type="number"
                  min="1"
                  max={inStockItems.length}
                  value={sellQty}
                  onChange={(e) => setSellQty(e.target.value)}
                  required
                />
              )}
              <Input
                label={`Price per unit (${currency})`}
                type="number"
                min="0"
                step="0.01"
                value={sellPrice}
                onChange={(e) => setSellPrice(e.target.value)}
                required
              />
            </div>
            {sellMode === 'product' && (
              <div className="flex items-center justify-between px-3 py-2.5 rounded-[var(--radius-input)] bg-[var(--bg-pill-track)] text-xs">
                <span className="text-[var(--text-secondary)]">Total Sale Amount</span>
                <span className="font-display font-bold text-sm">
                  {formatCurrency((Number(sellQty) || 1) * (Number(sellPrice) || 0), currency)}
                </span>
              </div>
            )}
            <div className="flex gap-2">
              <Button variant="secondary" className="flex-1" onClick={() => setUnitToSell(null)}>
                Cancel
              </Button>
              <Button type="submit" loading={sellUnitMutation.isPending} className="flex-1">
                Confirm &amp; Sell{sellMode === 'product' && Number(sellQty) > 1 ? ` (${sellQty})` : ''}
              </Button>
            </div>
          </form>
        )}
      </BottomSheet>

      {/* Remove Unit Confirmation Warning */}
      <BottomSheet
        open={Boolean(unitToRemove)}
        onClose={() => setUnitToRemove(null)}
        title="Warning: Remove Physical Unit"
      >
        {unitToRemove && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateUnitStatusMutation.mutate({
                itemId: unitToRemove._id,
                status: 'DAMAGED',
                notes: unitRemoveReason.trim() || 'Manually removed from stock',
              });
            }}
            className="space-y-4"
          >
            <div className="p-3.5 rounded-[var(--radius-input)] bg-[var(--status-danger-bg)] text-[var(--status-danger)] flex items-start gap-2.5 text-xs leading-relaxed">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                You are about to manually remove unit <strong className="font-mono">{unitToRemove.uniqueCode}</strong> from active stock. It will be marked as <strong>DAMAGED</strong> and your in-stock count will decrease by 1. You can restore it later if needed.
              </span>
            </div>
            {unitRemoveError && (
              <div className="p-3 rounded-[var(--radius-input)] bg-[var(--status-danger-bg)] text-[var(--status-danger)] text-xs">
                {unitRemoveError}
              </div>
            )}
            <Input
              label="Reason for removal (optional)"
              placeholder="e.g. Damaged box, lost unit, display piece"
              value={unitRemoveReason}
              onChange={(e) => setUnitRemoveReason(e.target.value)}
            />
            <div className="flex gap-2">
              <Button variant="secondary" className="flex-1" onClick={() => setUnitToRemove(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="danger" loading={updateUnitStatusMutation.isPending} className="flex-1">
                Confirm Remove
              </Button>
            </div>
          </form>
        )}
      </BottomSheet>

      {/* Remove Product Confirmation Warning */}
      <BottomSheet
        open={removeProductOpen}
        onClose={() => setRemoveProductOpen(false)}
        title="Warning: Remove Product"
      >
        <div className="space-y-4">
          <div className="p-3.5 rounded-[var(--radius-input)] bg-[var(--status-danger-bg)] text-[var(--status-danger)] flex items-start gap-2.5 text-xs leading-relaxed">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Are you sure you want to remove <strong>{product.name}</strong> from your active inventory? Past sales records and audit logs will be safely preserved (never hard-deleted).
            </span>
          </div>
          {removeProductError && (
            <div className="p-3 rounded-[var(--radius-input)] bg-[var(--status-danger-bg)] text-[var(--status-danger)] text-xs">
              {removeProductError}
            </div>
          )}
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => setRemoveProductOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={archiveProductMutation.isPending}
              className="flex-1"
              onClick={() => archiveProductMutation.mutate()}
            >
              Yes, Remove Product
            </Button>
          </div>
        </div>
      </BottomSheet>
    </AppShell>
  );
}
