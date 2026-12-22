import { z } from 'zod';

export const createProductSchema = z.object({
  name: z.string().trim().min(1, 'Product name is required').max(180),
  brand: z.string().trim().max(100).optional().default(''),
  category: z.string().trim().max(80).optional().default('General'),
  sku: z.string().trim().max(64).optional().default(''),
  barcode: z.string().trim().max(64).optional().default(''),
  description: z.string().trim().max(1000).optional().default(''),
  attributes: z.record(z.any()).optional().default({}),
  costPrice: z.coerce.number().min(0).default(0),
  sellingPrice: z.coerce.number().min(0).default(0),
  lowStockThreshold: z.coerce.number().int().min(0).max(10000).optional(),
  images: z
    .array(
      z.object({
        url: z.string().refine((v) => v.startsWith('http://') || v.startsWith('https://') || v.startsWith('data:image/'), {
          message: 'Invalid image URL',
        }),
        publicId: z.string().optional().default(''),
      })
    )
    .max(5)
    .optional()
    .default([]),
  source: z.enum(['AI', 'BARCODE', 'MANUAL', 'CSV']).optional().default('MANUAL'),
  quantity: z.coerce.number().int().min(0).max(500).optional().default(1),
  serialNumber: z.string().trim().max(100).optional().default(''),
});

export const updateProductSchema = z.object({
  name: z.string().trim().min(1).max(180).optional(),
  brand: z.string().trim().max(100).optional(),
  category: z.string().trim().max(80).optional(),
  sku: z.string().trim().max(64).optional(),
  barcode: z.string().trim().max(64).optional(),
  description: z.string().trim().max(1000).optional(),
  attributes: z.record(z.any()).optional(),
  costPrice: z.coerce.number().min(0).optional(),
  sellingPrice: z.coerce.number().min(0).optional(),
  lowStockThreshold: z.coerce.number().int().min(0).max(10000).optional(),
});

export const mintItemsSchema = z.object({
  quantity: z.coerce.number().int().min(1).max(500),
  serialNumber: z.string().trim().max(100).optional().default(''),
  notes: z.string().trim().max(500).optional().default(''),
});

export const updateItemSchema = z.object({
  status: z.enum(['IN_STOCK', 'DAMAGED']).optional(),
  costPrice: z.coerce.number().min(0).optional(),
  sellingPrice: z.coerce.number().min(0).optional(),
  serialNumber: z.string().trim().max(100).optional(),
  notes: z.string().trim().max(500).optional(),
});

export const csvImportSchema = z.object({
  rows: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(180),
        brand: z.string().trim().max(100).optional().default(''),
        category: z.string().trim().max(80).optional().default('General'),
        sku: z.string().trim().max(64).optional().default(''),
        barcode: z.string().trim().max(64).optional().default(''),
        costPrice: z.coerce.number().min(0).optional().default(0),
        sellingPrice: z.coerce.number().min(0).optional().default(0),
        lowStockThreshold: z.coerce.number().int().min(0).optional().default(5),
        quantity: z.coerce.number().int().min(0).max(1000).optional().default(1),
      })
    )
    .min(1, 'Provide at least one row to import')
    .max(500, 'Import up to 500 rows at a time'),
});
