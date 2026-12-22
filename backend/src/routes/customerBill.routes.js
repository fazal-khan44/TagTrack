import { Router } from 'express';
import * as ctrl from '../controllers/customerBill.controller.js';
import { authenticate } from '../middleware/auth.js';
import { tenantScope } from '../middleware/tenant.js';
import { requireRole } from '../middleware/rbac.js';
import { requireActiveSubscription } from '../middleware/subscription.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(authenticate, tenantScope, requireRole('ADMIN', 'STAFF'));

router.get('/', ctrl.listCustomerBills);
router.get('/:id', ctrl.getCustomerBillById);
router.get('/:id/pdf', ctrl.downloadCustomerBillPdf);
router.post('/', requireActiveSubscription, validate(ctrl.createCustomerBillSchema), ctrl.createCustomerBill);
router.post('/:id/email', validate(ctrl.emailCustomerBillSchema), ctrl.emailCustomerBillPdf);

export default router;
