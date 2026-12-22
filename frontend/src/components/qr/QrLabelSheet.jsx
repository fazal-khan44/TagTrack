import { QRCodeSVG } from 'qrcode.react';
import { Printer } from 'lucide-react';
import { Button } from '../ui/Button.jsx';
import { formatCurrency } from '../../lib/utils.js';

const sizePx = {
  small: 84,
  medium: 112,
  large: 148,
};

export function QrLabelSheet({ items = [], shopName = 'TagTrack', currency = 'INR', labelSize = 'medium' }) {
  if (!items.length) return null;
  const qrSize = sizePx[labelSize] || sizePx.medium;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 print:hidden">
        <p className="text-xs text-[var(--text-secondary)]">
          {items.length} printable QR label{items.length === 1 ? '' : 's'} ready
        </p>
        <Button size="sm" onClick={() => window.print()}>
          <Printer className="w-4 h-4" />
          Print Labels
        </Button>
      </div>

      <div className="qr-print-area grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {items.map((item) => {
          const product = item.productId || {};
          return (
            <div
              key={item._id || item.uniqueCode}
              className="qr-label-card flex flex-col items-center justify-between text-center p-3 bg-white text-[#111111] border border-black/15 rounded-lg break-inside-avoid"
            >
              <p className="text-[10px] font-semibold uppercase tracking-wider text-black/60 truncate w-full">
                {shopName}
              </p>
              <div className="my-2">
                <QRCodeSVG value={item.qrPayload || `tagtrack://item/${item.uniqueCode}`} size={qrSize} level="M" />
              </div>
              <p className="text-[11px] font-bold font-mono tracking-tight">{item.uniqueCode}</p>
              <p className="text-[10px] text-black/75 truncate w-full mt-0.5">
                {product.name || 'Item'}
              </p>
              {(item.sellingPrice ?? product.sellingPrice) > 0 && (
                <p className="text-[11px] font-semibold mt-0.5">
                  {formatCurrency(item.sellingPrice ?? product.sellingPrice, currency)}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
