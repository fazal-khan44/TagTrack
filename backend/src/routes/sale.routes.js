import { Router } from 'express';
import * as saleCtrl from '../controllers/sale.controller.js';
import { authenticate } from '../middleware/auth.js';
import { tenantScope } from '../middleware/tenant.js';
import { requireRole } from '../middleware/rbac.js';
import { requireActiveSubscription } from '../middleware/subscription.js';
import { validate } from '../middleware/validate.js';
import { exchangeSaleSchema, returnSaleSchema, sellItemSchema } from '../validators/sale.validator.js';

const router = Router();

router.use(authenticate, tenantScope);

router.get('/', requireRole('ADMIN', 'STAFF'), saleCtrl.listSales);
router.post('/sell', requireRole('ADMIN'), requireActiveSubscription, validate(sellItemSchema), saleCtrl.sellItem);
router.post('/:id/undo', requireRole('ADMIN'), requireActiveSubscription, saleCtrl.undoSale);
router.post('/:id/return', requireRole('ADMIN'), requireActiveSubscription, validate(returnSaleSchema), saleCtrl.returnSale);
router.post('/:id/exchange', requireRole('ADMIN', 'STAFF'), requireActiveSubscription, validate(exchangeSaleSchema), saleCtrl.exchangeSale);

export default router;
