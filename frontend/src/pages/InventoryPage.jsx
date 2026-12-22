import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Filter, Image as ImageIcon, Package, Plus, QrCode, Search } from 'lucide-react';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatCurrency } from '../lib/utils.js';
import { AppShell } from '../components/layout/AppShell.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Input, Select } from '../components/ui/Input.jsx';
import { BottomSheet } from '../components/ui/BottomSheet.jsx';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/States.jsx';

export function InventoryPage() {
  const { user, shop } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const navigate = useNavigate();
  const currency = shop?.currency || 'INR';

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [showImages, setShowImages] = useState(true);
  const [filterOpen, setFilterOpen] = useState(false);

  const queryParams = new URLSearchParams();
  if (search.trim()) queryParams.set('search', search.trim());
  if (category !== 'ALL') queryParams.set('category', category);
  if (lowStockOnly) queryParams.set('lowStock', 'true');

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['products', search, category, lowStockOnly],
    queryFn: () => api.get(`/products?${queryParams.toString()}`),
  });

  const products = data?.products || [];
  const categories = ['ALL', ...(data?.categories || [])];

  return (
    <AppShell
      title="Inventory"
      subtitle={`${data?.pagination?.total ?? 0} catalog products`}
      actions={
        isAdmin ? (
          <Link to="/add-product">
            <Button size="sm">
              <Plus className="w-4 h-4" />
              Add Product
            </Button>
          </Link>
        ) : undefined
      }
    >
      <div className="space-y-4">
        {/* Search & Filters Bar */}
        <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              placeholder="Search name, brand, barcode or SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="min-h-[44px] w-full pl-10 pr-4 rounded-full text-sm bg-[var(--bg-elevated)] border border-[var(--border-subtle)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div className="hidden sm:flex items-center gap-2">
            <Select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              options={categories.map((c) => ({ value: c, label: c === 'ALL' ? 'All categories' : c }))}
              className="rounded-full min-w-[160px]"
            />
            <Button
              variant={showImages ? 'secondary' : 'ghost'}
              size="md"
              onClick={() => setShowImages((v) => !v)}
              title="Toggle product images"
            >
              <ImageIcon className="w-4 h-4" />
              {showImages ? 'Hide images' : 'Show images'}
            </Button>
            <Button
              variant={lowStockOnly ? 'accent' : 'secondary'}
              size="md"
              onClick={() => setLowStockOnly((v) => !v)}
            >
              <AlertTriangle className="w-4 h-4" />
              Low stock
            </Button>
          </div>

          {/* Mobile filter button opening BottomSheet */}
          <Button
            variant={lowStockOnly || category !== 'ALL' ? 'accent' : 'secondary'}
            className="sm:hidden"
            onClick={() => setFilterOpen(true)}
          >
            <Filter className="w-4 h-4" />
            Filters
          </Button>
        </div>

        {/* States */}
        {isLoading && <LoadingState label="Loading inventory..." />}
        {error && <ErrorState message={error.message} onRetry={refetch} />}
        {!isLoading && !error && products.length === 0 && (
          <EmptyState
            icon={Package}
            title="No products found"
            description={
              isAdmin
                ? 'Add your first product by barcode scan, manual form, or CSV import.'
                : 'No products are currently listed in your shop catalog.'
            }
            actionLabel={isAdmin ? 'Add Product' : undefined}
            onAction={isAdmin ? () => navigate('/add-product') : undefined}
          />
        )}

        {/* Desktop Table */}
        {!isLoading && !error && products.length > 0 && (
          <>
            <div className="hidden md:block sl-card overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
                    <th className="py-3.5 px-4 font-medium">Product</th>
                    <th className="py-3.5 px-4 font-medium">Category</th>
                    <th className="py-3.5 px-4 font-medium">Barcode / SKU</th>
                    <th className="py-3.5 px-4 font-medium text-right">Price</th>
                    <th className="py-3.5 px-4 font-medium text-right">In Stock</th>
                    <th className="py-3.5 px-4 font-medium text-right">Sold</th>
                    <th className="py-3.5 px-4 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => {
                    const isLow = p.inStockCount <= p.lowStockThreshold;
                    return (
                      <tr
                        key={p._id}
                        className="border-b border-[var(--border-subtle)] last:border-b-0 hover:bg-[var(--bg-pill-track)]/50 transition-colors cursor-pointer"
                        onClick={() => navigate(`/inventory/${p._id}`)}
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            {showImages && (
                              p.images?.[0]?.url ? (
                                <img
                                  src={p.images[0].url}
                                  alt={p.name}
                                  className="w-9 h-9 rounded-md object-cover border border-[var(--border-subtle)] shrink-0"
                                />
                              ) : (
                                <div className="w-9 h-9 rounded-md bg-[var(--bg-pill-track)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-muted)] shrink-0">
                                  <Package className="w-4 h-4" />
                                </div>
                              )
                            )}
                            <div className="min-w-0">
                              <div className="font-medium text-[var(--text-primary)] truncate">{p.name}</div>
                              {p.brand && <div className="text-xs text-[var(--text-muted)] truncate">{p.brand}</div>}
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-[var(--text-secondary)]">{p.category}</td>
                        <td className="py-3.5 px-4 font-mono text-xs text-[var(--text-secondary)]">
                          {p.barcode || p.sku || '—'}
                        </td>
                        <td className="py-3.5 px-4 text-right font-medium">
                          {formatCurrency(p.sellingPrice, currency)}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <Badge tone={p.inStockCount === 0 ? 'danger' : isLow ? 'warning' : 'success'}>
                            {p.inStockCount}
                          </Badge>
                        </td>
                        <td className="py-3.5 px-4 text-right text-[var(--text-secondary)]">{p.soldCount}</td>
                        <td className="py-3.5 px-4 text-right">
                          <Link
                            to={`/inventory/${p._id}`}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                            Units
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Phone Cards */}
            <div className="grid grid-cols-1 gap-3 md:hidden">
              {products.map((p) => {
                const isLow = p.inStockCount <= p.lowStockThreshold;
                return (
                  <Card
                    key={p._id}
                    hover
                    className="p-4 flex items-center justify-between gap-3 cursor-pointer"
                    onClick={() => navigate(`/inventory/${p._id}`)}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {showImages && (
                        p.images?.[0]?.url ? (
                          <img
                            src={p.images[0].url}
                            alt={p.name}
                            className="w-10 h-10 rounded-md object-cover border border-[var(--border-subtle)] shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-md bg-[var(--bg-pill-track)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-muted)] shrink-0">
                            <Package className="w-4 h-4" />
                          </div>
                        )
                      )}
                      <div className="min-w-0 space-y-1">
                        <p className="font-medium text-sm truncate">{p.name}</p>
                        <p className="text-xs text-[var(--text-muted)] truncate">
                          {[p.brand, p.category].filter(Boolean).join(' · ')}
                        </p>
                        <p className="text-xs font-semibold">{formatCurrency(p.sellingPrice, currency)}</p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <Badge tone={p.inStockCount === 0 ? 'danger' : isLow ? 'warning' : 'success'}>
                        {p.inStockCount} in stock
                      </Badge>
                      <span className="text-[11px] text-[var(--text-muted)]">{p.soldCount} sold</span>
                    </div>
                  </Card>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Mobile Filter Bottom Sheet */}
      <BottomSheet open={filterOpen} onClose={() => setFilterOpen(false)} title="Filter Inventory">
        <div className="space-y-4">
          <Select
            label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            options={categories.map((c) => ({ value: c, label: c === 'ALL' ? 'All categories' : c }))}
          />
          <label className="flex items-center justify-between min-h-[44px] px-3 rounded-[var(--radius-input)] border border-[var(--border-subtle)]">
            <span className="text-sm font-medium">Show product images</span>
            <input
              type="checkbox"
              checked={showImages}
              onChange={(e) => setShowImages(e.target.checked)}
              className="w-5 h-5 accent-[var(--accent)]"
            />
          </label>
          <label className="flex items-center justify-between min-h-[44px] px-3 rounded-[var(--radius-input)] border border-[var(--border-subtle)]">
            <span className="text-sm font-medium">Low-stock items only</span>
            <input
              type="checkbox"
              checked={lowStockOnly}
              onChange={(e) => setLowStockOnly(e.target.checked)}
              className="w-5 h-5 accent-[var(--accent)]"
            />
          </label>
          <div className="flex gap-2 pt-2">
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => {
                setCategory('ALL');
                setLowStockOnly(false);
                setFilterOpen(false);
              }}
            >
              Reset
            </Button>
            <Button className="flex-1" onClick={() => setFilterOpen(false)}>
              Apply
            </Button>
          </div>
        </div>
      </BottomSheet>
    </AppShell>
  );
}
