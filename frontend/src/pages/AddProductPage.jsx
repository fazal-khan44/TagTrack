import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Barcode, FileSpreadsheet, ImagePlus, PenLine, X } from 'lucide-react';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { cn } from '../lib/utils.js';
import { AppShell } from '../components/layout/AppShell.jsx';
import { Card, Eyebrow } from '../components/ui/Card.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Input } from '../components/ui/Input.jsx';
import { Button } from '../components/ui/Button.jsx';
import { CameraScanner } from '../components/scanner/CameraScanner.jsx';
import { ImageCapture } from '../components/scanner/ImageCapture.jsx';

const tabs = [
  { id: 'barcode', label: 'Barcode', icon: Barcode },
  { id: 'manual', label: 'Manual', icon: PenLine },
  { id: 'csv', label: 'CSV Import', icon: FileSpreadsheet },
  { id: 'ai', label: 'AI Photo', icon: null, isLogo: true },
];

const emptyForm = {
  name: '',
  brand: '',
  category: 'General',
  sku: '',
  barcode: '',
  description: '',
  costPrice: '',
  sellingPrice: '',
  lowStockThreshold: '5',
  quantity: '1',
  source: 'MANUAL',
};

const PLAN_CSV_ROW_UNIT_LIMIT = {
  TRIAL: 50,
  STARTER: 50,
  GROWTH: 500,
  PRO: 1000,
};

function parseCsvText(text, maxQtyPerRow = 50) {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
  return lines.slice(1).map((line, index) => {
    const vals = line.split(',').map((v) => v.trim());
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = vals[idx] ?? '';
    });
    const row = {
      _rowNumber: index + 2,
      name: obj.name || '',
      brand: obj.brand || '',
      category: obj.category || 'General',
      sku: obj.sku || '',
      barcode: obj.barcode || '',
      costPrice: Number(obj.costprice || obj.cost_price || obj.cost || 0),
      sellingPrice: Number(obj.sellingprice || obj.selling_price || obj.price || 0),
      lowStockThreshold: Number(obj.lowstockthreshold || obj.low_stock || 5),
      quantity: Number(obj.quantity || obj.qty || 1),
    };
    const errors = [];
    if (!row.name) errors.push('Missing product name');
    if (Number.isNaN(row.quantity) || !Number.isInteger(row.quantity)) {
      errors.push(`Invalid qty (${obj.quantity || obj.qty}): must be a whole number`);
    } else if (row.quantity < 0 || row.quantity > maxQtyPerRow) {
      errors.push(`Qty ${row.quantity} exceeds your plan limit (0–${maxQtyPerRow} per row)`);
    }
    if (Number.isNaN(row.costPrice) || row.costPrice < 0) errors.push('Invalid costPrice');
    if (Number.isNaN(row.sellingPrice) || row.sellingPrice < 0) errors.push('Invalid sellingPrice');
    if (Number.isNaN(row.lowStockThreshold) || !Number.isInteger(row.lowStockThreshold) || row.lowStockThreshold < 0) {
      errors.push('Invalid lowStockThreshold');
    }
    row._errors = errors;
    return row;
  });
}

export function AddProductPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { refreshMe, subscription } = useAuth();
  const planCode = subscription?.plan?.code || 'TRIAL';
  const maxQtyPerRow = PLAN_CSV_ROW_UNIT_LIMIT[planCode] ?? 50;

  const [activeTab, setActiveTab] = useState('ai');
  const [form, setForm] = useState(emptyForm);
  const [attributes, setAttributes] = useState({});
  const [images, setImages] = useState([]);
  const [imageUploading, setImageUploading] = useState(false);
  const [aiScannedImage, setAiScannedImage] = useState(null);
  const [useAiImage, setUseAiImage] = useState(true);
  const [lookupMsg, setLookupMsg] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // AI state
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState(null);

  // CSV state
  const [csvRows, setCsvRows] = useState([]);
  const [csvResult, setCsvResult] = useState(null);
  const [csvLoading, setCsvLoading] = useState(false);

  const handleBarcodeDetected = async (code) => {
    setLookupLoading(true);
    setLookupMsg('');
    setError('');
    try {
      const res = await api.get(`/products/barcode/${encodeURIComponent(code)}`);
      if (res.source === 'CATALOG' && res.product) {
        setLookupMsg(`Already in your catalog: "${res.product.name}". Opening product detail...`);
        navigate(`/inventory/${res.product._id}`);
        return;
      }
      if (res.source === 'PUBLIC_DB' && res.suggestion) {
        setForm({
          ...emptyForm,
          name: res.suggestion.name || '',
          brand: res.suggestion.brand || '',
          category: res.suggestion.category || 'General',
          barcode: code,
          source: 'BARCODE',
        });
        setImages(res.suggestion.images || []);
        setLookupMsg('Found in public barcode database! Review details and save.');
        setActiveTab('manual');
        return;
      }
      setForm({ ...emptyForm, barcode: code, source: 'BARCODE' });
      setImages([]);
      setLookupMsg(`Barcode ${code} not found online. Prefilled manual form for you.`);
      setActiveTab('manual');
    } catch (err) {
      setError(err.message);
    } finally {
      setLookupLoading(false);
    }
  };

  const applyPredictionToForm = (pred) => {
    setForm((prev) => ({
      ...prev,
      name: pred.name || '',
      brand: pred.brand || '',
      category: pred.category || 'General',
      barcode: pred.barcode || prev.barcode || '',
      description: pred.description || '',
      source: 'AI',
    }));
    setAttributes(pred.attributes || {});
  };

  const handleUploadProductImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageUploading(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await api.post('/products/upload-image', fd);
      if (res.url) {
        setImages([{ url: res.url, publicId: res.publicId || '' }]);
        setUseAiImage(false);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setImageUploading(false);
      e.target.value = '';
    }
  };

  const handleAiIdentify = async (file) => {
    setAiLoading(true);
    setAiResult(null);
    setAiScannedImage(null);
    setError('');
    setLookupMsg('');
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await api.post('/ai/identify', fd);
      refreshMe().catch(() => {});

      const pred = res.prediction || {};
      setForm({
        ...emptyForm,
        name: pred.name || '',
        brand: pred.brand || '',
        category: pred.category || 'General',
        barcode: pred.barcode || '',
        description: pred.description || '',
        source: 'AI',
      });
      setAttributes(pred.attributes || {});
      if (res.imageUrl) {
        const imgObj = { url: res.imageUrl, publicId: '' };
        setAiScannedImage(imgObj);
        setUseAiImage(true);
        setImages([imgObj]);
      } else {
        setImages([]);
      }
      setAiResult(res);

      if (res.fallbackToManual) {
        setLookupMsg(
          `Low AI confidence (${Math.round((pred.confidence || 0) * 100)}%). Filled most probable details — please review carefully or tap a similar suggestion below.`
        );
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setAiLoading(false);
    }
  };

  const handleSaveManual = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const finalImages =
        activeTab === 'ai' && useAiImage && aiScannedImage ? [aiScannedImage] : images;
      const payload = {
        ...form,
        attributes,
        images: finalImages,
        costPrice: Number(form.costPrice || 0),
        sellingPrice: Number(form.sellingPrice || 0),
        lowStockThreshold: Number(form.lowStockThreshold || 5),
        quantity: Number(form.quantity || 1),
      };
      const res = await api.post('/products', payload);
      queryClient.invalidateQueries({ queryKey: ['products'] });
      refreshMe().catch(() => {});
      navigate(`/inventory/${res.product._id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleCsvFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvResult(null);
    setError('');
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseCsvText(String(reader.result || ''), maxQtyPerRow);
      if (!parsed.length) {
        setError('No valid rows found. Ensure headers include "name".');
      }
      setCsvRows(parsed);
    };
    reader.readAsText(file);
  };

  const handleImportCsv = async () => {
    const validRows = csvRows
      .filter((r) => !r._errors?.length)
      .map(({ _rowNumber, _errors, ...rest }) => rest);
    const skippedCount = csvRows.length - validRows.length;

    if (!validRows.length) {
      setError('No valid rows to import. Please fix the highlighted rows first.');
      return;
    }

    setCsvLoading(true);
    setError('');
    try {
      const res = await api.post('/products/import-csv', { rows: validRows });
      setCsvResult({ ...res, skippedInvalid: skippedCount });
      setCsvRows([]);
      queryClient.invalidateQueries({ queryKey: ['products'] });
    } catch (err) {
      setError(err.message);
    } finally {
      setCsvLoading(false);
    }
  };

  return (
    <AppShell title="Add Product" subtitle="Barcode scanner, manual entry, CSV bulk import & AI">
      <div className="max-w-3xl space-y-5">
        {/* Method Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {tabs.map(({ id, label, icon: Icon, isLogo }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setActiveTab(id);
                setError('');
              }}
              className={cn(
                'min-h-[44px] px-4 rounded-full text-xs sm:text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-all cursor-pointer border',
                activeTab === id
                  ? 'bg-[var(--bg-pill-active)] text-white border-transparent'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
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

        {error && (
          <div className="p-3 rounded-[var(--radius-input)] bg-[var(--status-danger-bg)] text-[var(--status-danger)] text-xs font-medium">
            {error}
          </div>
        )}
        {lookupMsg && (
          <div className="p-3 rounded-[var(--radius-input)] bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-medium">
            {lookupMsg}
          </div>
        )}

        {/* Barcode Tab */}
        {activeTab === 'barcode' && (
          <Card className="space-y-4">
            <div className="space-y-1">
              <Eyebrow>Barcode Lookup</Eyebrow>
              <h2 className="font-display text-lg font-bold">Scan product barcode</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Checks your own catalog first, then the free public barcode database, else opens a prefilled manual form.
              </p>
            </div>
            <CameraScanner
              onDetected={handleBarcodeDetected}
              label="Point camera at EAN/UPC/Code128 barcode, or scan with a USB barcode reader below."
              placeholder="Scan barcode or type e.g. 8901063152106"
            />
            {lookupLoading && <p className="text-xs text-[var(--text-muted)]">Looking up barcode...</p>}
          </Card>
        )}

        {/* Manual Tab */}
        {activeTab === 'manual' && (
          <Card>
            <form onSubmit={handleSaveManual} className="space-y-4">
              <div className="space-y-1">
                <Eyebrow>Product Details</Eyebrow>
                <h2 className="font-display text-lg font-bold">Create catalog entry &amp; mint units</h2>
              </div>

              {/* Product Image Upload */}
              <div className="flex flex-wrap items-center gap-3 p-3 rounded-[var(--radius-input)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                {images[0]?.url ? (
                  <div className="relative w-14 h-14 rounded-lg overflow-hidden border border-[var(--border-subtle)] shrink-0">
                    <img src={images[0].url} alt="Product preview" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setImages([])}
                      aria-label="Remove image"
                      className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/70 text-white flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <div className="w-14 h-14 rounded-lg border border-dashed border-[var(--border-strong)] flex items-center justify-center text-[var(--text-muted)] shrink-0">
                    <ImagePlus className="w-5 h-5" />
                  </div>
                )}
                <div className="flex-1 min-w-[160px] space-y-1">
                  <p className="text-xs font-medium text-[var(--text-primary)]">Product image (optional)</p>
                  <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer">
                    <span>{imageUploading ? 'Uploading...' : images[0]?.url ? 'Change image' : 'Upload photo'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleUploadProductImage}
                      disabled={imageUploading}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <Input
                label="Product name"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g. Nike Air Max 90"
                required
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Brand"
                  value={form.brand}
                  onChange={(e) => setForm((p) => ({ ...p, brand: e.target.value }))}
                  placeholder="e.g. Nike"
                />
                <Input
                  label="Category"
                  value={form.category}
                  onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                  placeholder="e.g. Footwear"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Barcode"
                  value={form.barcode}
                  onChange={(e) => setForm((p) => ({ ...p, barcode: e.target.value }))}
                  placeholder="Optional"
                />
                <Input
                  label="Internal SKU"
                  value={form.sku}
                  onChange={(e) => setForm((p) => ({ ...p, sku: e.target.value }))}
                  placeholder="Optional"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Input
                  label="Cost price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.costPrice}
                  onChange={(e) => setForm((p) => ({ ...p, costPrice: e.target.value }))}
                />
                <Input
                  label="Selling price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.sellingPrice}
                  onChange={(e) => setForm((p) => ({ ...p, sellingPrice: e.target.value }))}
                  required
                />
                <Input
                  label="Initial units (QR minted)"
                  type="number"
                  min="0"
                  max="500"
                  value={form.quantity}
                  onChange={(e) => setForm((p) => ({ ...p, quantity: e.target.value }))}
                />
              </div>

              <Button type="submit" loading={saving} size="lg" className="w-full sm:w-auto">
                Save Product &amp; Generate QR IDs
              </Button>
            </form>
          </Card>
        )}

        {/* CSV Import Tab */}
        {activeTab === 'csv' && (
          <Card className="space-y-4">
            <div className="space-y-1">
              <Eyebrow>Bulk Import</Eyebrow>
              <h2 className="font-display text-lg font-bold">Import products from CSV</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Expected headers: <code className="font-mono">name,brand,category,barcode,sku,costPrice,sellingPrice,quantity</code> · Max <strong>{maxQtyPerRow}</strong> units/row on <strong>{planCode}</strong> plan.
              </p>
            </div>

            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleCsvFile}
              className="block w-full text-xs text-[var(--text-secondary)] file:mr-3 file:py-2.5 file:px-4 file:rounded-full file:border-0 file:bg-[var(--bg-pill-track)] file:text-[var(--text-primary)] file:font-medium file:cursor-pointer"
            />

            {csvRows.length > 0 && (() => {
              const validCount = csvRows.filter((r) => !r._errors?.length).length;
              const invalidCount = csvRows.length - validCount;
              return (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-medium">{validCount} valid row{validCount === 1 ? '' : 's'} ready to import</span>
                    {invalidCount > 0 && (
                      <Badge tone="danger">{invalidCount} invalid (will be skipped)</Badge>
                    )}
                  </div>
                  <div className="max-h-64 overflow-y-auto border border-[var(--border-subtle)] rounded-[var(--radius-input)] divide-y divide-[var(--border-subtle)]">
                    {csvRows.map((r, i) => {
                      const hasErr = r._errors?.length > 0;
                      return (
                        <div
                          key={i}
                          className={cn(
                            'px-3 py-2 text-xs flex flex-col gap-0.5',
                            hasErr && 'bg-[var(--status-danger-bg)] text-[var(--status-danger)]'
                          )}
                        >
                          <div className="flex justify-between gap-2">
                            <span className="font-medium truncate">
                              <span className="opacity-60 mr-1.5">#{r._rowNumber}</span>
                              {r.name || '(empty name)'}
                            </span>
                            <span className={cn('shrink-0', !hasErr && 'text-[var(--text-muted)]')}>
                              qty: {String(r.quantity)}
                            </span>
                          </div>
                          {hasErr && (
                            <span className="text-[11px] opacity-90">
                              {r._errors.join(' · ')}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <Button onClick={handleImportCsv} loading={csvLoading} disabled={validCount === 0}>
                    Import {validCount} Valid Product{validCount === 1 ? '' : 's'}
                    {invalidCount > 0 ? ` (Skip ${invalidCount} Bad)` : ''}
                  </Button>
                </div>
              );
            })()}

            {csvResult && (
              <div className="p-3 rounded-[var(--radius-input)] bg-[var(--status-success-bg)] text-[var(--status-success)] text-xs font-medium">
                Imported! Created: {csvResult.created}, Updated: {csvResult.updated}, Units minted: {csvResult.unitsMinted}
                {csvResult.skippedInvalid > 0 ? `, Skipped invalid: ${csvResult.skippedInvalid}` : ''}.
              </div>
            )}
          </Card>
        )}

        {/* AI Photo Tab — Review before saving + low-confidence fallback */}
        {activeTab === 'ai' && (
          <Card className="space-y-5">
            <div className="space-y-1">
              <Eyebrow>AI Product Recognition</Eyebrow>
              <h2 className="font-display text-lg font-bold">Snap or upload a product photo</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                AI runs securely on the server and returns name, brand, category, attributes &amp; confidence. You always review before saving.
              </p>
            </div>

            {!aiResult ? (
              <ImageCapture onCapture={handleAiIdentify} loading={aiLoading} />
            ) : (
              <form onSubmit={handleSaveManual} className="space-y-4">
                <div className="p-4 rounded-[var(--radius-input)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge tone="accent">
                        {Math.round((aiResult.prediction?.confidence || 0) * 100)}% confidence
                      </Badge>
                      <Badge tone="neutral">Provider: {aiResult.provider}</Badge>
                    </div>
                    {aiResult.quota && (
                      <span className="text-[11px] text-[var(--text-muted)]">
                        {aiResult.quota.remaining} AI scans left this month
                      </span>
                    )}
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-[var(--bg-pill-track)] overflow-hidden">
                    <div
                      className="h-full bg-[var(--accent)] rounded-full transition-all"
                      style={{ width: `${Math.round((aiResult.prediction?.confidence || 0) * 100)}%` }}
                    />
                  </div>
                  {Object.keys(attributes).length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {Object.entries(attributes).map(([k, v]) => (
                        <span
                          key={k}
                          className="text-[11px] px-2 py-0.5 rounded-full bg-[var(--bg-pill-track)] text-[var(--text-secondary)]"
                        >
                          {k}: {String(v)}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Product Image Option (reuse AI photo or upload another) */}
                <div className="flex flex-wrap items-center gap-3 p-3 rounded-[var(--radius-input)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                  {(useAiImage && aiScannedImage?.url) || images[0]?.url ? (
                    <div className="relative w-14 h-14 rounded-lg overflow-hidden border border-[var(--border-subtle)] shrink-0">
                      <img
                        src={useAiImage && aiScannedImage?.url ? aiScannedImage.url : images[0].url}
                        alt="Product preview"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="w-14 h-14 rounded-lg border border-dashed border-[var(--border-strong)] flex items-center justify-center text-[var(--text-muted)] shrink-0">
                      <ImagePlus className="w-5 h-5" />
                    </div>
                  )}
                  <div className="flex-1 min-w-[180px] space-y-1.5">
                    {aiScannedImage?.url && (
                      <label className="flex items-center gap-2 text-xs font-medium text-[var(--text-primary)] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={useAiImage}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setUseAiImage(checked);
                            setImages(checked ? [aiScannedImage] : []);
                          }}
                          className="w-4 h-4 accent-[var(--accent)]"
                        />
                        Use captured AI photo as product image
                      </label>
                    )}
                    <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer">
                      <span>{imageUploading ? 'Uploading...' : 'Upload different image'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleUploadProductImage}
                        disabled={imageUploading}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                <Input
                  label="Product name"
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  required
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Brand"
                    value={form.brand}
                    onChange={(e) => setForm((p) => ({ ...p, brand: e.target.value }))}
                  />
                  <Input
                    label="Category"
                    value={form.category}
                    onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Barcode (if detected)"
                    value={form.barcode}
                    onChange={(e) => setForm((p) => ({ ...p, barcode: e.target.value }))}
                    placeholder="Optional"
                  />
                  <Input
                    label="Internal SKU"
                    value={form.sku}
                    onChange={(e) => setForm((p) => ({ ...p, sku: e.target.value }))}
                    placeholder="Optional"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-[var(--text-secondary)]">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    value={form.description}
                    onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                    placeholder="Short product description"
                    className="w-full rounded-[var(--radius-input)] px-3.5 py-2.5 text-sm bg-[var(--bg-elevated)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] border border-[var(--border-subtle)] focus:border-[var(--accent)] focus:outline-none transition-colors"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Input
                    label="Cost price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.costPrice}
                    onChange={(e) => setForm((p) => ({ ...p, costPrice: e.target.value }))}
                  />
                  <Input
                    label="Selling price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.sellingPrice}
                    onChange={(e) => setForm((p) => ({ ...p, sellingPrice: e.target.value }))}
                    required
                  />
                  <Input
                    label="Initial units (QR minted)"
                    type="number"
                    min="1"
                    max="500"
                    value={form.quantity}
                    onChange={(e) => setForm((p) => ({ ...p, quantity: e.target.value }))}
                  />
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <Button type="submit" loading={saving}>
                    Confirm &amp; Save Product
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      setAiResult(null);
                      setAiScannedImage(null);
                      setImages([]);
                      setForm(emptyForm);
                      setAttributes({});
                    }}
                  >
                    Scan Another Photo
                  </Button>
                </div>

                {/* Similar AI Suggestions — tap any to fill all fields */}
                {aiResult.prediction?.alternatives?.length > 0 && (
                  <div className="pt-4 mt-2 border-t border-[var(--border-subtle)] space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <Eyebrow>Other similar matches</Eyebrow>
                      <span className="text-[11px] text-[var(--text-muted)]">Tap any suggestion to fill form</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {aiResult.prediction.alternatives.map((alt, idx) => (
                        <button
                          key={`${alt.name}-${idx}`}
                          type="button"
                          onClick={() => applyPredictionToForm(alt)}
                          className="text-left p-3.5 rounded-[var(--radius-input)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--accent)] transition-colors cursor-pointer space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-medium text-[var(--text-muted)] truncate">
                              {alt.brand || alt.category}
                            </span>
                            <Badge tone="neutral">{Math.round((alt.confidence || 0) * 100)}%</Badge>
                          </div>
                          <p className="text-sm font-semibold text-[var(--text-primary)] leading-snug">
                            {alt.name}
                          </p>
                          {alt.description && (
                            <p className="text-[11px] text-[var(--text-secondary)] line-clamp-2">
                              {alt.description}
                            </p>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </form>
            )}
          </Card>
        )}
      </div>
    </AppShell>
  );
}
