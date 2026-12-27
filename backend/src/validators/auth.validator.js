import { z } from 'zod';

export const strongPasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128)
  .regex(/[A-Z]/, 'Password must include at least one uppercase letter (A-Z)')
  .regex(/[a-z]/, 'Password must include at least one lowercase letter (a-z)')
  .regex(/[0-9]/, 'Password must include at least one number (0-9)')
  .regex(/[^A-Za-z0-9]/, 'Password must include at least one special character (e.g. @, #, !, $)');

export const sendOtpSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  purpose: z.enum(['SIGNUP', 'STAFF_CREATE', 'PASSWORD_RESET']).default('SIGNUP'),
});

export const resetPasswordSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  otp: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit OTP sent to your email'),
  newPassword: strongPasswordSchema,
  expectedRole: z.enum(['ADMIN', 'STAFF']).optional(),
});

export const signupSchema = z.object({
  shopName: z.string().trim().min(2, 'Shop name must be at least 2 characters').max(120),
  businessType: z.string().trim().max(80).optional().default(''),
  gstNumber: z.string().trim().max(32).optional().default(''),
  shopAddress: z.string().trim().max(300).optional().default(''),
  city: z.string().trim().max(80).optional().default(''),
  taxPercent: z.coerce.number().min(0).max(100).optional().default(0),
  name: z.string().trim().min(2, 'Your name is required').max(100),
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  otp: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit OTP sent to your email'),
  phone: z
    .string()
    .trim()
    .regex(/^[+0-9\s-]{8,18}$/, 'Enter a valid phone number')
    .optional()
    .or(z.literal('')),
  password: strongPasswordSchema,
  currency: z.string().trim().length(3).toUpperCase().optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
  expectedRole: z.enum(['ADMIN', 'STAFF']).optional(),
});

export const updatePreferencesSchema = z.object({
  themePreference: z.enum(['light', 'dark']),
});

export const updateShopSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  businessType: z.string().trim().max(80).optional(),
  gstNumber: z.string().trim().max(32).optional(),
  city: z.string().trim().max(80).optional(),
  phone: z.string().trim().max(30).optional(),
  address: z.string().trim().max(300).optional(),
  currency: z.string().trim().length(3).toUpperCase().optional(),
  timezone: z.string().trim().max(60).optional(),
  lowStockDefault: z.coerce.number().int().min(0).max(10000).optional(),
  settings: z
    .object({
      qrLabelSize: z.enum(['small', 'medium', 'large']).optional(),
      defaultTheme: z.enum(['light', 'dark']).optional(),
      taxPercent: z.coerce.number().min(0).max(100).optional(),
    })
    .optional(),
});
