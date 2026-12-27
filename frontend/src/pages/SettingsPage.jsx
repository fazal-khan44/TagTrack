import { useState } from 'react';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { AppShell } from '../components/layout/AppShell.jsx';
import { Card, Eyebrow } from '../components/ui/Card.jsx';
import { Input, Select } from '../components/ui/Input.jsx';
import { Button } from '../components/ui/Button.jsx';

export function SettingsPage() {
  const { user, shop, setShop } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [form, setForm] = useState({
    name: shop?.name || '',
    phone: shop?.phone || '',
    address: shop?.address || '',
    currency: shop?.currency || 'INR',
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
        phone: form.phone,
        address: form.address,
        currency: form.currency,
        lowStockDefault: Number(form.lowStockDefault),
        settings: { qrLabelSize: form.qrLabelSize },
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
    <AppShell title="Settings" subtitle="Shop profile & QR label preferences">
      <div className="max-w-2xl space-y-6">
        <Card className="space-y-4">
          <div className="space-y-1">
            <Eyebrow>Shop Profile</Eyebrow>
            <h2 className="font-display font-semibold text-base">Workspace Details</h2>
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
                  label="Phone"
                  value={form.phone}
                  onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                />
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
              </div>
            )}
            <Input
              label="Address"
              value={form.address}
              onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
              disabled={!isAdmin}
            />
            {isAdmin && (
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
            )}

            {isAdmin ? (
              <Button type="submit" loading={saving}>
                Save Changes
              </Button>
            ) : (
              <p className="text-xs text-[var(--text-muted)]">
                Only shop Admins can view or modify full workspace settings.
              </p>
            )}
          </form>
        </Card>
      </div>
    </AppShell>
  );
}
