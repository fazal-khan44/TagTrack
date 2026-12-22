import { Router } from 'express';
import * as billingCtrl from '../controllers/billing.controller.js';
import { authenticate } from '../middleware/auth.js';
import { tenantScope } from '../middleware/tenant.js';
import { requireRole } from '../middleware/rbac.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(authenticate, tenantScope, requireRole('ADMIN'));

router.get('/subscription', billingCtrl.getBillingSubscription);
router.post('/checkout', validate(billingCtrl.checkoutSchema), billingCtrl.startCheckout);
router.post('/verify', validate(billingCtrl.verifyPaymentSchema), billingCtrl.verifyPayment);
router.post('/cancel', billingCtrl.cancelSubscription);
router.get('/invoices', billingCtrl.listInvoices);

export default router;
