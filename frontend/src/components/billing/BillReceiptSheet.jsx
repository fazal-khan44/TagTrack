import { useState } from 'react';
import { Download, Mail, Printer } from 'lucide-react';
import { api, getAccessToken } from '../../lib/api.js';
import { formatCurrency } from '../../lib/utils.js';
import { BottomSheet } from '../ui/BottomSheet.jsx';
import { Button } from '../ui/Button.jsx';
import { Input } from '../ui/Input.jsx';

async function downloadBillPdf(billId, billNumber) {
  const token = getAccessToken();
  const base = import.meta.env.VITE_API_BASE_URL || '/api/v1';
  const res = await fetch(`${base}/customer-bills/${billId}/pdf`, {
    credentials: 'include',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error('Failed to download PDF bill');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${billNumber || 'bill'}.pdf`;
  a.click();
  URL.revokeObjectURL(url);
}

export function BillReceiptSheet({ bill, shop, open, onClose }) {
  const [email, setEmail] = useState(bill?.customerEmail || '');
  const [sending, setSending] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  if (!bill) return null;
  const currency = bill.currency || shop?.currency || 'INR';

  const handleDownload = async () => {
    setDownloading(true);
    setErr('');
    try {
      await downloadBillPdf(bill._id, bill.billNumber);
    } catch (e) {
      setErr(e.message);
    } finally {
      setDownloading(false);
    }
  };

  const handleEmail = async (e) => {
    e.preventDefault();
    const targetEmail = (email || bill.customerEmail || '').trim();
    if (!targetEmail) {
      setErr('Enter a customer email address.');
      return;
    }
    setSending(true);
    setErr('');
    setMsg('');
    try {
      const res = await api.post(`/customer-bills/${bill._id}/email`, { email: targetEmail });
      setMsg(res.message || `PDF bill sent to ${targetEmail}`);
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <BottomSheet open={open} onClose={onClose} title={`Bill ${bill.billNumber}`}>
      <div className="space-y-4">
        {/* Printable Receipt Area */}
        <div className="bill-print-area p-4 rounded-[var(--radius-input)] bg-white text-[#111111] border border-black/15 space-y-3 text-xs">
          <div className="border-b border-black/15 pb-2.5">
            <p className="font-display font-bold text-base">{shop?.name || 'TagTrack Store'}</p>
            {shop?.address && <p className="text-[11px] text-black/60">{shop.address}</p>}
            {shop?.phone && <p className="text-[11px] text-black/60">Phone: {shop.phone}</p>}
            <div className="flex justify-between mt-2 text-[11px] text-black/70">
              <span><strong>Bill:</strong> {bill.billNumber}</span>
              <span>{new Date(bill.createdAt || Date.now()).toLocaleString('en-IN')}</span>
            </div>
            <p className="text-[11px] text-black/70">
              <strong>Customer:</strong> {bill.customerName || 'Walk-in Customer'}
              {bill.customerPhone ? ` · ${bill.customerPhone}` : ''}
            </p>
            <p className="text-[11px] text-black/70">
              <strong>Payment:</strong> {bill.paymentMethod || 'CASH'}
            </p>
          </div>

          <div className="space-y-2">
            {(bill.items || []).map((line, i) => (
              <div key={`${line.productId}-${i}`} className="flex justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-medium truncate">{line.productName}</p>
                  <p className="text-[10px] text-black/55">
                    {line.quantity} × {formatCurrency(line.unitPrice, currency)}
                  </p>
                </div>
                <span className="font-semibold shrink-0">{formatCurrency(line.lineTotal, currency)}</span>
              </div>
            ))}
          </div>

          <div className="border-t border-black/15 pt-2.5 space-y-1">
            <div className="flex justify-between text-[11px]">
              <span>Subtotal</span>
              <span>{formatCurrency(bill.subtotal, currency)}</span>
            </div>
            {bill.discount > 0 && (
              <div className="flex justify-between text-[11px]">
                <span>Discount</span>
                <span>-{formatCurrency(bill.discount, currency)}</span>
              </div>
            )}
            {bill.taxPercent > 0 && (
              <div className="flex justify-between text-[11px]">
                <span>Tax ({bill.taxPercent}%)</span>
                <span>{formatCurrency(bill.taxAmount, currency)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-sm pt-1 border-t border-black/10">
              <span>Total</span>
              <span>{formatCurrency(bill.totalAmount, currency)}</span>
            </div>
          </div>

          <p className="text-center text-[10px] text-black/50 pt-1">
            Thank you for shopping with us!
          </p>
        </div>

        {/* Actions: Print & Download PDF */}
        <div className="grid grid-cols-2 gap-2 print:hidden">
          <Button variant="secondary" onClick={() => window.print()}>
            <Printer className="w-4 h-4" />
            Print Bill
          </Button>
          <Button loading={downloading} onClick={handleDownload}>
            <Download className="w-4 h-4" />
            Download PDF
          </Button>
        </div>

        {/* Email PDF to customer */}
        <form onSubmit={handleEmail} className="space-y-2.5 pt-2 border-t border-[var(--border-subtle)] print:hidden">
          <Input
            label="Email PDF bill to customer"
            type="email"
            placeholder="customer@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            defaultValue={bill.customerEmail || ''}
          />
          {msg && (
            <div className="p-2.5 rounded-[var(--radius-input)] bg-[var(--status-success-bg)] text-[var(--status-success)] text-xs">
              {msg}
            </div>
          )}
          {err && (
            <div className="p-2.5 rounded-[var(--radius-input)] bg-[var(--status-danger-bg)] text-[var(--status-danger)] text-xs">
              {err}
            </div>
          )}
          <Button type="submit" variant="accent" loading={sending} className="w-full">
            <Mail className="w-4 h-4" />
            Send Bill PDF via Email
          </Button>
        </form>
      </div>
    </BottomSheet>
  );
}
