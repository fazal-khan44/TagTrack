import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  CornerUpLeft,
  QrCode,
  Receipt,
  Search,
  ShoppingBag,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { cn, formatCurrency, formatDate } from '../lib/utils.js';
import { AppShell } from '../components/layout/AppShell.jsx';
import { Card, Eyebrow } from '../components/ui/Card.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Input, Select } from '../components/ui/Input.jsx';
import { BottomSheet } from '../components/ui/BottomSheet.jsx';
import { CameraScanner } from '../components/scanner/CameraScanner.jsx';
import { ImageCapture } from '../components/scanner/ImageCapture.jsx';
import { BillReceiptSheet } from '../components/billing/BillReceiptSheet.jsx';

const scanModes = [
  { id: 'QR', label: 'QR / Barcode', icon: QrCode },
  { id: 'AI', label: 'AI Match', icon: null, isLogo: true },
  { id: 'SEARCH', label: 'Search', icon: Search },
  { id: 'BILLS', label: 'Bills', icon: Receipt },
];

export function SellScanPage() {
  const { user, shop } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const queryClient = useQueryClient();
  const currency = shop?.currency || 'INR';

  const [mode, setMode] = useState('QR');
  const [searchText, setSearchText] = useState('');
  const [results, setResults] = useState([]);
  const [aiMatches, setAiMatches] = useState([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Unified Action Sheet state (Sell / Exchange / Return)
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);
  const [activeSale, setActiveSale] = useState(null); // for Return / Exchange of a sold unit
  const [availableCount, setAvailableCount] = useState(0);
  const [actionType, setActionType] = useState('SELL'); // SELL | EXCHANGE | RETURN
  const [saleMethod, setSaleMethod] = useState('QR');

  // Form fields inside sheet
  const [qty, setQty] = useState('1');
  const [salePrice, setSalePrice] = useState('');
  const [reason, setReason] = useState('');
  const [restock, setRestock] = useState(true);
  const [repSearch, setRepSearch] = useState('');
  const [repProduct, setRepProduct] = useState(null);
  const [repPrice, setRepPrice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sheetError, setSheetError] = useState('');

  // Multi-item Customer Bill Cart state
  const [billCart, setBillCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [billDiscount, setBillDiscount] = useState('0');
  const [billTaxPercent, setBillTaxPercent] = useState(String(shop?.settings?.taxPercent || 0));
  const [creatingBill, setCreatingBill] = useState(false);
  const [cartError, setCartError] = useState('');
  const [receiptBill, setReceiptBill] = useState(null);

  const { data: billsData } = useQuery({
    queryKey: ['customer-bills'],
    queryFn: () => api.get('/customer-bills'),
    enabled: mode === 'BILLS',
  });

  const { data: repProductsData, isLoading: repLoading } = useQuery({
    queryKey: ['products-exchange-scan', repSearch],
    queryFn: () =>
      api.get(`/products?${repSearch.trim() ? `search=${encodeURIComponent(repSearch.trim())}&` : ''}limit=100`),
    enabled: Boolean(selectedProduct && actionType === 'EXCHANGE'),
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['products'] });
    queryClient.invalidateQueries({ queryKey: ['sales'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
    queryClient.invalidateQueries({ queryKey: ['customer-bills'] });
  };

  const addToBillCart = () => {
    if (!selectedProduct || availableCount <= 0) return;
    const countReq = Math.max(1, Math.min(availableCount, Number(qty) || 1));
    const unitPrice = Math.max(0, Number(salePrice) || 0);

    setBillCart((prev) => {
      const idx = prev.findIndex((i) => i.productId === selectedProduct._id);
      if (idx >= 0) {
        const next = [...prev];
        const combined = Math.min(availableCount, next[idx].quantity + countReq);
        next[idx] = { ...next[idx], quantity: combined, unitPrice };
        return next;
      }
      return [
        ...prev,
        {
          productId: selectedProduct._id,
          productName: selectedProduct.name,
          quantity: countReq,
          maxStock: availableCount,
          unitPrice,
          preferredItemId: selectedItem?._id,
          soldMethod: saleMethod,
        },
      ];
    });
    setSuccessMsg(`Added ${countReq} × ${selectedProduct.name} to current bill.`);
    closeSheet();
  };

  const handleGenerateBill = async (e) => {
    e.preventDefault();
    if (!billCart.length) return;
    setCreatingBill(true);
    setCartError('');
    try {
      const res = await api.post('/customer-bills', {
        customerName: customerName.trim() || 'Walk-in Customer',
        customerPhone: customerPhone.trim(),
        customerEmail: customerEmail.trim(),
        paymentMethod,
        discount: Number(billDiscount) || 0,
        taxPercent: Number(billTaxPercent) || 0,
        items: billCart.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
          preferredItemId: i.preferredItemId,
          soldMethod: i.soldMethod,
        })),
      });
      invalidateAll();
      setBillCart([]);
      setCustomerName('');
      setCustomerPhone('');
      setCustomerEmail('');
      setBillDiscount('0');
      setCartOpen(false);
      setReceiptBill(res.bill);
      setSuccessMsg(`Bill ${res.bill.billNumber} created!`);
    } catch (err) {
      setCartError(err.message);
    } finally {
      setCreatingBill(false);
    }
  };

  const cartSubtotal = billCart.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
  const cartDiscount = Math.min(cartSubtotal, Math.max(0, Number(billDiscount) || 0));
  const cartTax = Math.round((cartSubtotal - cartDiscount) * (Number(billTaxPercent) || 0)) / 100;
  const cartTotal = Math.max(0, cartSubtotal - cartDiscount) + cartTax;
  const cartUnitCount = billCart.reduce((s, i) => s + i.quantity, 0);

  const openActionSheet = ({ product, item = null, sale = null, inStockCount = 1, method = 'QR', defaultAction = 'SELL' }) => {
    setSelectedProduct(product);
    setSelectedItem(item);
    setActiveSale(sale);
    setAvailableCount(Math.max(0, inStockCount));
    setSaleMethod(method);
    setActionType(defaultAction);
    setQty('1');
    setSalePrice(String(item?.sellingPrice ?? product?.sellingPrice ?? sale?.soldPrice ?? 0));
    setReason('');
    setRestock(true);
    setRepSearch('');
    setRepProduct(null);
    setRepPrice('');
    setSheetError('');
    setError('');
  };

  const closeSheet = () => {
    setSelectedProduct(null);
    setSelectedItem(null);
    setActiveSale(null);
    setSheetError('');
  };

  const fetchCompletedSaleForItemOrProduct = async ({ itemId, productId }) => {
    const param = itemId ? `itemId=${itemId}` : `productId=${productId}`;
    const res = await api.get(`/sales?status=COMPLETED&${param}&limit=1`);
    return res.sales?.[0] || null;
  };

  const handleScanCode = async (rawCode) => {
    setBusy(true);
    setError('');
    setSuccessMsg('');
    try {
      const cleaned = String(rawCode || '').trim();
      const isQrCode = cleaned.toUpperCase().startsWith('TT-') || cleaned.toLowerCase().startsWith('tagtrack://');

      if (isQrCode) {
        const res = await api.get(`/items/code/${encodeURIComponent(cleaned)}`);
        const item = res.item;
        const prod = item.productId || {};
        const completedSale =
          item.status === 'SOLD' ? await fetchCompletedSaleForItemOrProduct({ itemId: item._id }) : null;
        openActionSheet({
          product: prod,
          item,
          sale: completedSale,
          inStockCount: item.status === 'IN_STOCK' ? 1 : 0,
          method: 'QR',
          defaultAction: item.status === 'IN_STOCK' ? 'SELL' : 'RETURN',
        });
        return;
      }

      // Product barcode lookup
      const bcRes = await api.get(`/products/barcode/${encodeURIComponent(cleaned)}`);
      if (bcRes.source === 'CATALOG' && bcRes.product) {
        const p = bcRes.product;
        const completedSale = await fetchCompletedSaleForItemOrProduct({ productId: p._id });
        openActionSheet({
          product: p,
          sale: completedSale,
          inStockCount: p.inStockCount || 0,
          method: 'BARCODE',
          defaultAction: p.inStockCount > 0 ? 'SELL' : 'RETURN',
        });
        return;
      }

      // Fallback: try as item code anyway
      const itemRes = await api.get(`/items/code/${encodeURIComponent(cleaned)}`);
      const item = itemRes.item;
      const completedSale =
        item.status === 'SOLD' ? await fetchCompletedSaleForItemOrProduct({ itemId: item._id }) : null;
      openActionSheet({
        product: item.productId || {},
        item,
        sale: completedSale,
        inStockCount: item.status === 'IN_STOCK' ? 1 : 0,
        method: 'QR',
        defaultAction: item.status === 'IN_STOCK' ? 'SELL' : 'RETURN',
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchText.trim()) return;
    setBusy(true);
    setError('');
    try {
      const res = await api.get(`/products?search=${encodeURIComponent(searchText.trim())}&limit=12`);
      setResults(res.products || []);
      if (!(res.products || []).length) setError('No matching products found.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const pickProduct = async (product, methodUsed = 'SEARCH') => {
    setBusy(true);
    setError('');
    try {
      const completedSale = await fetchCompletedSaleForItemOrProduct({ productId: product._id });
      openActionSheet({
        product,
        sale: completedSale,
        inStockCount: product.inStockCount || 0,
        method: methodUsed,
        defaultAction: product.inStockCount > 0 ? 'SELL' : 'RETURN',
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleAiMatch = async (file) => {
    setAiLoading(true);
    setError('');
    setAiMatches([]);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await api.post('/ai/match-sell', fd);
      setAiMatches(res.matches || []);
      if (!(res.matches || []).length) {
        setError('No matching IN_STOCK items found for that image.');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setAiLoading(false);
    }
  };

  const handleConfirmAction = async (e) => {
    e.preventDefault();
    if (!selectedProduct) return;
    setSubmitting(true);
    setSheetError('');

    try {
      if (actionType === 'SELL') {
        const countReq = Math.max(1, Math.min(availableCount || 1, Number(qty) || 1));
        const res = await api.post('/sales/sell', {
          itemId: selectedItem && countReq === 1 ? selectedItem._id : undefined,
          productId: selectedProduct._id,
          quantity: countReq,
          soldPrice: Number(salePrice || 0),
          soldMethod: saleMethod,
        });
        const count = res.soldCount || 1;
        const total = res.totalAmount ?? res.sale.soldPrice;
        setSuccessMsg(
          count > 1
            ? `Sold ${count} units of ${res.sale.productNameSnapshot} for ${formatCurrency(total, currency)}.`
            : `Sold ${res.sale.productNameSnapshot} (${res.sale.uniqueCodeSnapshot}) for ${formatCurrency(total, currency)}.`
        );
      } else if (actionType === 'RETURN') {
        if (!activeSale) {
          setSheetError('No completed sale found for this item to return.');
          setSubmitting(false);
          return;
        }
        await api.post(`/sales/${activeSale._id}/return`, {
          reason: reason.trim() || 'Returned via scan',
          restock,
        });
        setSuccessMsg(
          `Returned ${activeSale.productNameSnapshot} (${activeSale.uniqueCodeSnapshot}).`
        );
      } else if (actionType === 'EXCHANGE') {
        if (!activeSale) {
          setSheetError('No completed sale found for this item to exchange.');
          setSubmitting(false);
          return;
        }
        if (!repProduct) {
          setSheetError('Please choose a replacement product.');
          setSubmitting(false);
          return;
        }
        const res = await api.post(`/sales/${activeSale._id}/exchange`, {
          replacementProductId: repProduct._id,
          newPrice: Number(repPrice || 0),
          reason: reason.trim() || 'Exchanged via scan',
          restock,
          soldMethod: saleMethod,
        });
        const diff = Number(res.priceDifference || 0);
        const diffText =
          diff > 0
            ? `Customer pays extra ${formatCurrency(diff, currency)}.`
            : diff < 0
            ? `Refund ${formatCurrency(Math.abs(diff), currency)}.`
            : 'Even exchange.';
        setSuccessMsg(
          `Exchanged for ${res.replacementSale?.productNameSnapshot}. ${diffText}`
        );
      }

      invalidateAll();
      closeSheet();
      setResults([]);
      setAiMatches([]);
    } catch (err) {
      setSheetError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const repOptions = repProductsData?.products || [];
  const priceDiff =
    activeSale && repProduct ? (Number(repPrice) || 0) - (activeSale.soldPrice || 0) : 0;

  return (
    <AppShell title="Sell / Scan" subtitle="Scan to Sell, Exchange, or Return">
      <div className="max-w-3xl space-y-5">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {scanModes.map(({ id, label, icon: Icon, isLogo }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setMode(id);
                setError('');
              }}
              className={cn(
                'min-h-[44px] px-4 rounded-full text-sm font-medium inline-flex items-center gap-2 shrink-0 cursor-pointer border transition-all',
                mode === id
                  ? 'bg-[var(--bg-pill-active)] text-white border-transparent'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
              )}
            >
              {isLogo ? (
                <img src="/logo.png" alt="" className="w-5 h-5 object-contain shrink-0" />
              ) : (
                <Icon className="w-4 h-4" />
              )}
              {label}
            </button>
          ))}
        </div>

        {successMsg && (
          <div className="p-3.5 rounded-[var(--radius-input)] bg-[var(--status-success-bg)] text-[var(--status-success)] text-sm font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {error && (
          <div className="p-3.5 rounded-[var(--radius-input)] bg-[var(--status-danger-bg)] text-[var(--status-danger)] text-xs font-medium">
            {error}
          </div>
        )}

        {mode === 'QR' && (
          <Card className="space-y-4">
            <div className="space-y-1">
              <Eyebrow>Instant Counter</Eyebrow>
              <h2 className="font-display text-lg font-bold">Scan unit QR or product barcode</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                After scanning, choose <strong>Sell</strong>, <strong>Exchange</strong>, or <strong>Return</strong> with quantity.
              </p>
            </div>
            <CameraScanner
              onDetected={handleScanCode}
              label="Point camera at a TagTrack QR label or product barcode."
              placeholder="Scan with USB reader or type TT-XXXX-XXXXXX / barcode"
            />
            {busy && <p className="text-xs text-[var(--text-muted)]">Looking up product...</p>}
          </Card>
        )}

        {mode === 'AI' && (
          <Card className="space-y-4">
            <div className="space-y-1">
              <Eyebrow>AI Photo Match</Eyebrow>
              <h2 className="font-display text-lg font-bold">Snap product to find stock matches</h2>
            </div>
            <ImageCapture onCapture={handleAiMatch} loading={aiLoading} actionLabel="Find Matches in Stock" />
            {aiMatches.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {aiMatches.map((p) => (
                  <Card key={p._id} hover className="p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{p.name}</p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {formatCurrency(p.sellingPrice, currency)} · {p.inStockCount} in stock
                      </p>
                    </div>
                    <Button size="sm" onClick={() => pickProduct(p, 'AI')}>
                      Select
                    </Button>
                  </Card>
                ))}
              </div>
            )}
          </Card>
        )}

        {mode === 'SEARCH' && (
          <Card className="space-y-4">
            <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2">
              <div className="flex-1">
                <Input
                  placeholder="Search product name, brand, or barcode..."
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                />
              </div>
              <Button type="submit" loading={busy}>
                <Search className="w-4 h-4" />
                Search
              </Button>
            </form>

            {results.length > 0 && (
              <div className="space-y-2.5">
                {results.map((p) => (
                  <div
                    key={p._id}
                    className="p-3.5 rounded-[var(--radius-input)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{p.name}</p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {formatCurrency(p.sellingPrice, currency)} · {p.inStockCount} available
                      </p>
                    </div>
                    <Button size="sm" onClick={() => pickProduct(p, 'SEARCH')}>
                      Select
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}

        {mode === 'BILLS' && (
          <Card className="space-y-4">
            <div className="flex items-center justify-between">
              <Eyebrow>Recent Customer Bills</Eyebrow>
            </div>
            {(billsData?.bills || []).length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-6 text-center">
                No customer bills generated yet. Scan or search products and tap <strong>Add to Bill</strong>.
              </p>
            ) : (
              <div className="space-y-2.5">
                {billsData.bills.map((b) => (
                  <div
                    key={b._id}
                    className="p-3.5 rounded-[var(--radius-input)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-bold">{b.billNumber}</p>
                      <p className="text-xs text-[var(--text-secondary)] truncate">
                        {b.customerName} · {b.items?.length || 0} item(s) · {formatDate(b.createdAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-bold text-sm">{formatCurrency(b.totalAmount, b.currency || currency)}</span>
                      <Button size="sm" variant="secondary" onClick={() => setReceiptBill(b)}>
                        <Receipt className="w-3.5 h-3.5" />
                        View / Print
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}

        {/* Active Bill Cart Bar */}
        {billCart.length > 0 && (
          <Card className="p-4 border-[var(--accent)] bg-[var(--accent-soft)] flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[var(--accent)]">Current Bill Cart</p>
              <p className="font-display font-bold text-base">
                {cartUnitCount} unit(s) · {formatCurrency(cartTotal, currency)}
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" onClick={() => setBillCart([])}>
                Clear
              </Button>
              <Button size="sm" onClick={() => { setCartError(''); setCartOpen(true); }}>
                <ShoppingCart className="w-4 h-4" />
                Review &amp; Generate Bill
              </Button>
            </div>
          </Card>
        )}
      </div>

      {/* Unified Sell / Exchange / Return Sheet */}
      <BottomSheet
        open={Boolean(selectedProduct)}
        onClose={closeSheet}
        title="Choose Action"
      >
        {selectedProduct && (
          <form onSubmit={handleConfirmAction} className="space-y-4">
            <div className="p-3.5 rounded-[var(--radius-input)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] space-y-1">
              <div className="flex items-center justify-between gap-2">
                <Badge tone="accent">{saleMethod}</Badge>
                <span className="font-mono text-xs font-semibold">
                  {selectedItem ? selectedItem.uniqueCode : `${availableCount} in stock`}
                </span>
              </div>
              <p className="text-base font-bold pt-1">{selectedProduct.name || 'Product'}</p>
            </div>

            {/* Action Switcher */}
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'SELL', label: 'Sell', icon: ShoppingBag, disabled: availableCount <= 0 },
                { id: 'EXCHANGE', label: 'Exchange', icon: ArrowLeftRight, disabled: !activeSale },
                { id: 'RETURN', label: 'Return', icon: CornerUpLeft, disabled: !activeSale || !isAdmin },
              ].map(({ id, label, icon: Icon, disabled }) => (
                <button
                  key={id}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    setActionType(id);
                    setSheetError('');
                  }}
                  className={cn(
                    'min-h-[44px] rounded-[var(--radius-input)] border text-xs font-semibold flex flex-col items-center justify-center gap-1 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed',
                    actionType === id
                      ? 'bg-[var(--bg-pill-active)] text-white border-transparent'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </button>
              ))}
            </div>

            {sheetError && (
              <div className="p-3 rounded-[var(--radius-input)] bg-[var(--status-danger-bg)] text-[var(--status-danger)] text-xs">
                {sheetError}
              </div>
            )}

            {/* SELL fields */}
            {actionType === 'SELL' && (
              <div className="space-y-3">
                <div className={availableCount > 1 ? 'grid grid-cols-1 sm:grid-cols-2 gap-3' : ''}>
                  {availableCount > 1 && (
                    <Input
                      label={`Number of units (max ${availableCount})`}
                      type="number"
                      min="1"
                      max={availableCount}
                      value={qty}
                      onChange={(e) => setQty(e.target.value)}
                      required
                    />
                  )}
                  <Input
                    label={`Price per unit (${currency})`}
                    type="number"
                    min="0"
                    step="0.01"
                    value={salePrice}
                    onChange={(e) => setSalePrice(e.target.value)}
                    required
                  />
                </div>
                <div className="flex items-center justify-between px-3 py-2.5 rounded-[var(--radius-input)] bg-[var(--bg-pill-track)] text-xs">
                  <span className="text-[var(--text-secondary)]">Total Sale Amount</span>
                  <span className="font-display font-bold text-sm">
                    {formatCurrency((Number(qty) || 1) * (Number(salePrice) || 0), currency)}
                  </span>
                </div>
              </div>
            )}

            {/* RETURN fields */}
            {actionType === 'RETURN' && activeSale && (
              <div className="space-y-3">
                <div className="p-3 rounded-[var(--radius-input)] bg-[var(--status-danger-bg)] text-[var(--status-danger)] flex items-start gap-2 text-xs">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Returning sale <strong className="font-mono">{activeSale.uniqueCodeSnapshot}</strong> (
                    {formatCurrency(activeSale.soldPrice, currency)}).
                  </span>
                </div>
                <Input
                  label="Return reason"
                  placeholder="e.g. Damaged, wrong size"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  required
                />
                <label className="flex items-center justify-between min-h-[44px] px-3 rounded-[var(--radius-input)] border border-[var(--border-subtle)]">
                  <span className="text-sm font-medium">Restock unit to IN_STOCK</span>
                  <input
                    type="checkbox"
                    checked={restock}
                    onChange={(e) => setRestock(e.target.checked)}
                    className="w-5 h-5 accent-[var(--accent)]"
                  />
                </label>
              </div>
            )}

            {/* EXCHANGE fields */}
            {actionType === 'EXCHANGE' && activeSale && (
              <div className="space-y-3">
                <p className="text-xs text-[var(--text-secondary)]">
                  Exchanging <strong className="font-mono">{activeSale.uniqueCodeSnapshot}</strong> (paid{' '}
                  <strong>{formatCurrency(activeSale.soldPrice, currency)}</strong>).
                </p>
                {!repProduct ? (
                  <div className="space-y-2.5">
                    <div className="flex gap-2 items-end">
                      <div className="flex-1">
                        <Input
                          label="Select replacement product from inventory"
                          placeholder="Filter by name, brand, or barcode..."
                          value={repSearch}
                          onChange={(e) => setRepSearch(e.target.value)}
                        />
                      </div>
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() =>
                          queryClient.invalidateQueries({ queryKey: ['products-exchange-scan'] })
                        }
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
                                setRepPrice(String(p.sellingPrice || 0));
                                setSheetError('');
                              }}
                              className="w-full text-left p-2.5 rounded-[var(--radius-input)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--accent)] flex justify-between items-center gap-2.5 text-xs cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                {p.images?.[0]?.url && (
                                  <img
                                    src={p.images[0].url}
                                    alt={p.name}
                                    className="w-8 h-8 rounded object-cover border border-[var(--border-subtle)] shrink-0"
                                  />
                                )}
                                <div className="min-w-0">
                                  <p className="font-semibold text-[var(--text-primary)] truncate">{p.name}</p>
                                  <p className="text-[11px] text-[var(--text-muted)] truncate">
                                    {[p.brand, outOfStock ? 'Out of stock' : `${p.inStockCount} in stock`].filter(Boolean).join(' · ')}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                {outOfStock && <Badge tone="danger">0 left</Badge>}
                                <span className="font-semibold">{formatCurrency(p.sellingPrice, currency)}</span>
                              </div>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="p-2.5 rounded-[var(--radius-input)] border border-[var(--accent)]/40 bg-[var(--accent-soft)] flex justify-between items-center text-xs">
                      <span className="font-semibold truncate">{repProduct.name}</span>
                      <Button variant="ghost" size="sm" onClick={() => setRepProduct(null)}>Change</Button>
                    </div>
                    <Input
                      label={`Replacement price (${currency})`}
                      type="number"
                      min="0"
                      step="0.01"
                      value={repPrice}
                      onChange={(e) => setRepPrice(e.target.value)}
                      required
                    />
                    <div className="flex justify-between px-3 py-2 rounded-[var(--radius-input)] bg-[var(--bg-pill-track)] text-xs font-bold">
                      <span>
                        {priceDiff > 0
                          ? 'Customer pays extra'
                          : priceDiff < 0
                          ? 'Refund to customer'
                          : 'Price difference'}
                      </span>
                      <span>
                        {priceDiff === 0 ? '₹0 (Even)' : formatCurrency(Math.abs(priceDiff), currency)}
                      </span>
                    </div>
                    <label className="flex items-center justify-between min-h-[44px] px-3 rounded-[var(--radius-input)] border border-[var(--border-subtle)]">
                      <span className="text-sm font-medium">Restock original unit</span>
                      <input
                        type="checkbox"
                        checked={restock}
                        onChange={(e) => setRestock(e.target.checked)}
                        className="w-5 h-5 accent-[var(--accent)]"
                      />
                    </label>
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-1">
              <Button variant="secondary" className="flex-1 min-w-[90px]" onClick={closeSheet}>
                Cancel
              </Button>
              {actionType === 'SELL' && (
                <Button
                  type="button"
                  variant={isAdmin ? 'accent' : 'primary'}
                  className="flex-1 min-w-[130px]"
                  onClick={addToBillCart}
                >
                  <ShoppingCart className="w-4 h-4" />
                  Add to Bill
                </Button>
              )}
              {(isAdmin || actionType !== 'SELL') && (
                <Button
                  type="submit"
                  variant={actionType === 'RETURN' ? 'danger' : 'primary'}
                  loading={submitting}
                  disabled={actionType === 'EXCHANGE' && !repProduct}
                  className="flex-1 min-w-[130px]"
                >
                  {actionType === 'SELL'
                    ? `Confirm Sell${Number(qty) > 1 ? ` (${qty})` : ''}`
                    : actionType === 'EXCHANGE'
                    ? 'Confirm Exchange'
                    : 'Confirm Return'}
                </Button>
              )}
            </div>
          </form>
        )}
      </BottomSheet>

      {/* Multi-Item Bill Checkout Sheet */}
      <BottomSheet open={cartOpen} onClose={() => setCartOpen(false)} title="Generate Customer Bill">
        <form onSubmit={handleGenerateBill} className="space-y-4">
          {cartError && (
            <div className="p-3 rounded-[var(--radius-input)] bg-[var(--status-danger-bg)] text-[var(--status-danger)] text-xs">
              {cartError}
            </div>
          )}

          <div className="space-y-2 max-h-48 overflow-y-auto">
            {billCart.map((line, idx) => (
              <div
                key={line.productId}
                className="p-2.5 rounded-[var(--radius-input)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-semibold truncate">{line.productName}</p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {formatCurrency(line.unitPrice, currency)} each (max {line.maxStock})
                  </p>
                </div>
                <input
                  type="number"
                  min="1"
                  max={line.maxStock}
                  value={line.quantity}
                  onChange={(e) => {
                    const val = Math.max(1, Math.min(line.maxStock, Number(e.target.value) || 1));
                    setBillCart((prev) => prev.map((it, i) => (i === idx ? { ...it, quantity: val } : it)));
                  }}
                  className="w-16 min-h-[36px] px-2 text-center rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
                />
                <span className="font-semibold w-20 text-right shrink-0">
                  {formatCurrency(line.quantity * line.unitPrice, currency)}
                </span>
                <button
                  type="button"
                  onClick={() => setBillCart((prev) => prev.filter((_, i) => i !== idx))}
                  className="p-1.5 text-[var(--status-danger)] hover:bg-[var(--status-danger-bg)] rounded cursor-pointer"
                  aria-label="Remove item"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Customer name"
              placeholder="Walk-in Customer"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
            />
            <Input
              label="Customer phone"
              placeholder="Optional"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Customer email (for PDF bill)"
              type="email"
              placeholder="Optional"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
            />
            <Select
              label="Payment method"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              options={[
                { value: 'CASH', label: 'Cash' },
                { value: 'UPI', label: 'UPI' },
                { value: 'CARD', label: 'Card' },
                { value: 'OTHER', label: 'Other' },
              ]}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label={`Discount (${currency})`}
              type="number"
              min="0"
              step="0.01"
              value={billDiscount}
              onChange={(e) => setBillDiscount(e.target.value)}
            />
            <Input
              label="Tax (%)"
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={billTaxPercent}
              onChange={(e) => setBillTaxPercent(e.target.value)}
            />
          </div>

          <div className="p-3 rounded-[var(--radius-input)] bg-[var(--bg-pill-track)] text-xs space-y-1">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatCurrency(cartSubtotal, currency)}</span>
            </div>
            {cartDiscount > 0 && (
              <div className="flex justify-between">
                <span>Discount</span>
                <span>-{formatCurrency(cartDiscount, currency)}</span>
              </div>
            )}
            {cartTax > 0 && (
              <div className="flex justify-between">
                <span>Tax ({billTaxPercent}%)</span>
                <span>{formatCurrency(cartTax, currency)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-sm pt-1 border-t border-[var(--border-subtle)]">
              <span>Grand Total</span>
              <span>{formatCurrency(cartTotal, currency)}</span>
            </div>
          </div>

          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => setCartOpen(false)}>
              Add More
            </Button>
            <Button type="submit" loading={creatingBill} className="flex-1">
              Generate Final Bill
            </Button>
          </div>
        </form>
      </BottomSheet>

      {/* Printable / PDF / Email Receipt Sheet */}
      <BillReceiptSheet
        bill={receiptBill}
        shop={shop}
        open={Boolean(receiptBill)}
        onClose={() => setReceiptBill(null)}
      />
    </AppShell>
  );
}
