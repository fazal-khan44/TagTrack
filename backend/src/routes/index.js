import { Router } from 'express';
import authRoutes from './auth.routes.js';
import shopRoutes from './shop.routes.js';
import planRoutes from './plan.routes.js';
import productRoutes from './product.routes.js';
import itemRoutes from './item.routes.js';
import aiRoutes from './ai.routes.js';
import saleRoutes from './sale.routes.js';
import dashboardRoutes from './dashboard.routes.js';
import staffRoutes from './staff.routes.js';
import billingRoutes from './billing.routes.js';
import webhookRoutes from './webhook.routes.js';
import adminRoutes from './admin.routes.js';
import customerBillRoutes from './customerBill.routes.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'tagtrack-api', timestamp: new Date().toISOString() });
});

router.use('/auth', authRoutes);
router.use('/shop', shopRoutes);
router.use('/plans', planRoutes);
router.use('/products', productRoutes);
router.use('/items', itemRoutes);
router.use('/ai', aiRoutes);
router.use('/sales', saleRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/staff', staffRoutes);
router.use('/billing', billingRoutes);
router.use('/webhooks', webhookRoutes);
router.use('/admin', adminRoutes);
router.use('/customer-bills', customerBillRoutes);

export default router;
