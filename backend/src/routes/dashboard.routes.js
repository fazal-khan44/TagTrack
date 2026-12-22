import { Router } from 'express';
import * as dashCtrl from '../controllers/dashboard.controller.js';
import { authenticate } from '../middleware/auth.js';
import { tenantScope } from '../middleware/tenant.js';
import { requireRole } from '../middleware/rbac.js';

const router = Router();

router.use(authenticate, tenantScope);

router.get('/summary', requireRole('ADMIN', 'STAFF'), dashCtrl.getDashboardSummary);
router.get('/reports/sales', requireRole('ADMIN'), dashCtrl.getSalesReport);

// Exports are intentionally allowed even when subscription is EXPIRED (read-only + export)
router.get('/exports/inventory.csv', requireRole('ADMIN'), dashCtrl.exportInventoryCsv);
router.get('/exports/sales.csv', requireRole('ADMIN'), dashCtrl.exportSalesCsv);
router.get('/exports/report.pdf', requireRole('ADMIN'), dashCtrl.exportReportPdf);

export default router;
