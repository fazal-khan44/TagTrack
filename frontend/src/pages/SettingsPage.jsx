import { useState } from 'react';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { AppShell } from '../components/layout/AppShell.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Card, Eyebrow } from '../components/ui/Card.jsx';
import { Input, Select } from '../components/ui/Input.jsx';
import { Button } from '../components/ui/Button.jsx';

export function SettingsPage() {
  const { user, shop, setShop } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [form, setForm] = useState({
    name: shop?.name || '',
    businessType: shop?.businessType || '',
    city: shop?.city || '',
    phone: shop?.phone || '',
    address: shop?.address || '',
    gstNumber: shop?.gstNumber || '',
    currency: shop?.currency || 'INR',
    taxPercent: shop?.settings?.taxPercent ?? 0,
    lowStockDefault: shop?.lowStockDefault ?? 5,
    qrLabelSize: shop?.settings?.qrLabelSize || 'medium',
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');
    try {
      const data = await api.patch('/shop', {
        name: form.name,
        businessType: form.businessType,
        city: form.city,
        phone: form.phone,
        address: form.address,
        gstNumber: form.gstNumber,
        currency: form.currency,
        lowStockDefault: Number(form.lowStockDefault),
        settings: {
          qrLabelSize: form.qrLabelSize,
          taxPercent: Number(form.taxPercent) || 0,
        },
      });
      setShop(data.shop);
      setMessage('Shop settings saved.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      title="Settings"
      subtitle={isAdmin ? 'Manage all shop details & preferences' : 'Your staff profile & shop name'}
    >
      <div className="max-w-2xl space-y-6">
        {!isAdmin && (
          <Card className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="space-y-1">
                <Eyebrow>Staff Profile</Eyebrow>
                <h2 className="font-display font-semibold text-base">My Details</h2>
              </div>
              <Badge tone="accent">{user?.role || 'STAFF'}</Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="p-3 rounded-[var(--radius-input)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                <p className="text-[11px] uppercase tracking-wide text-[var(--text-muted)]">Full Name</p>
                <p className="font-semibold text-[var(--text-primary)] mt-0.5">{user?.name || '—'}</p>
              </div>
              <div className="p-3 rounded-[var(--radius-input)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                <p className="text-[11px] uppercase tracking-wide text-[var(--text-muted)]">Designation</p>
                <p className="font-medium text-[var(--text-primary)] mt-0.5">{user?.designation || '—'}</p>
              </div>
              <div className="p-3 rounded-[var(--radius-input)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                <p className="text-[11px] uppercase tracking-wide text-[var(--text-muted)]">Email Address</p>
                <p className="font-medium text-[var(--text-primary)] mt-0.5 break-all">{user?.email || '—'}</p>
              </div>
              <div className="p-3 rounded-[var(--radius-input)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                <p className="text-[11px] uppercase tracking-wide text-[var(--text-muted)]">Phone Number</p>
                <p className="font-medium text-[var(--text-primary)] mt-0.5">{user?.phone || '—'}</p>
              </div>
              <div className="sm:col-span-2 p-3 rounded-[var(--radius-input)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                <p className="text-[11px] uppercase tracking-wide text-[var(--text-muted)]">Address</p>
                <p className="font-medium text-[var(--text-primary)] mt-0.5">{user?.address || '—'}</p>
              </div>
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              Contact your shop Admin if any of your personal details need to be updated.
            </p>
          </Card>
        )}

        <Card className="space-y-4">
          <div className="space-y-1">
            <Eyebrow>{isAdmin ? 'Shop Profile' : 'Shop Info'}</Eyebrow>
            <h2 className="font-display font-semibold text-base">
              {isAdmin ? 'All Shop Details' : 'Workplace Details'}
            </h2>
          </div>

          {message && (
            <div className="p-3 rounded-[var(--radius-input)] bg-[var(--status-success-bg)] text-[var(--status-success)] text-xs font-medium">
              {message}
            </div>
          )}
          {error && (
            <div className="p-3 rounded-[var(--radius-input)] bg-[var(--status-danger-bg)] text-[var(--status-danger)] text-xs font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-4">
            <Input
              label="Shop name"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              disabled={!isAdmin}
              required
            />

            {isAdmin && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Business type"
                  placeholder="e.g. Auto Parts, Grocery"
                  value={form.businessType}
                  onChange={(e) => setForm((p) => ({ ...p, businessType: e.target.value }))}
                />
                <Input
                  label="City"
                  placeholder="e.g. Mumbai"
                  value={form.city}
                  onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
                />
              </div>
            )}

            <Input
              label="Address"
              value={form.address}
              onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
              disabled={!isAdmin}
            />

            {isAdmin && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Phone"
                    value={form.phone}
                    onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                  />
                  <Input
                    label="GST / Tax number"
                    placeholder="e.g. 27ABCDE1234F1Z5"
                    value={form.gstNumber}
                    onChange={(e) => setForm((p) => ({ ...p, gstNumber: e.target.value }))}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Select
                    label="Currency"
                    value={form.currency}
                    onChange={(e) => setForm((p) => ({ ...p, currency: e.target.value }))}
                    options={[
                      { value: 'INR', label: 'INR (₹)' },
                      { value: 'USD', label: 'USD ($)' },
                      { value: 'EUR', label: 'EUR (€)' },
                      { value: 'GBP', label: 'GBP (£)' },
                    ]}
                  />
                  <Input
                    label="Default Tax / GST (%)"
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={form.taxPercent}
                    onChange={(e) => setForm((p) => ({ ...p, taxPercent: e.target.value }))}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Default low-stock alert threshold"
                    type="number"
                    min="0"
                    value={form.lowStockDefault}
                    onChange={(e) => setForm((p) => ({ ...p, lowStockDefault: e.target.value }))}
                  />
                  <Select
                    label="QR Label print size"
                    value={form.qrLabelSize}
                    onChange={(e) => setForm((p) => ({ ...p, qrLabelSize: e.target.value }))}
                    options={[
                      { value: 'small', label: 'Small (30mm)' },
                      { value: 'medium', label: 'Medium (50mm)' },
                      { value: 'large', label: 'Large (70mm)' },
                    ]}
                  />
                </div>
              </>
            )}

            {isAdmin ? (
              <Button type="submit" loading={saving}>
                Save Changes
              </Button>
            ) : (
              <p className="text-xs text-[var(--text-muted)]">
                Only shop Admins can view or modify full shop details.
              </p>
            )}
          </form>
        </Card>
      </div>
    </AppShell>
  );
}
