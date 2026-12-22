import { z } from 'zod';

export const sellItemSchema = z
  .object({
    itemId: z.string().trim().optional(),
    uniqueCode: z.string().trim().optional(),
    productId: z.string().trim().optional(),
    quantity: z.coerce.number().int().min(1).max(100).optional().default(1),
    soldPrice: z.coerce.number().min(0).optional(),
    soldMethod: z.enum(['QR', 'BARCODE', 'AI', 'SEARCH']).optional().default('SEARCH'),
  })
  .refine((d) => Boolean(d.itemId || d.uniqueCode || d.productId), {
    message: 'Provide itemId, uniqueCode, or productId',
  });

export const returnSaleSchema = z.object({
  reason: z.string().trim().min(2, 'Please provide a return reason').max(500),
  restock: z.boolean().optional().default(true),
});

export const exchangeSaleSchema = z
  .object({
    replacementProductId: z.string().trim().optional(),
    replacementItemId: z.string().trim().optional(),
    newPrice: z.coerce.number().min(0).optional(),
    reason: z.string().trim().max(500).optional().default('Customer exchange'),
    restock: z.boolean().optional().default(true),
    soldMethod: z.enum(['QR', 'BARCODE', 'AI', 'SEARCH']).optional().default('SEARCH'),
  })
  .refine((d) => Boolean(d.replacementProductId || d.replacementItemId), {
    message: 'Select a replacement product or item',
  });
