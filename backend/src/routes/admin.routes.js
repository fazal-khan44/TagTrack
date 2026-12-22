import { Router } from 'express';
import * as adminCtrl from '../controllers/admin.controller.js';
import { authenticate } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(authenticate, requireRole('SUPER_ADMIN'));

router.get('/overview', adminCtrl.getAdminOverview);
router.get('/shops', adminCtrl.listAllShops);
router.patch('/shops/:id/status', validate(adminCtrl.updateShopStatusSchema), adminCtrl.updateShopStatus);
router.get('/plans', adminCtrl.listAllPlans);
router.post('/plans', validate(adminCtrl.createPlanSchema), adminCtrl.createPlan);
router.patch('/plans/:id', validate(adminCtrl.updatePlanSchema), adminCtrl.updatePlan);
router.get('/audit-logs', adminCtrl.listGlobalAuditLogs);

export default router;
