import { Router } from 'express';
import * as itemCtrl from '../controllers/item.controller.js';
import { authenticate } from '../middleware/auth.js';
import { tenantScope } from '../middleware/tenant.js';
import { requireRole } from '../middleware/rbac.js';
import { requireActiveSubscription } from '../middleware/subscription.js';
import { validate } from '../middleware/validate.js';
import { updateItemSchema } from '../validators/inventory.validator.js';

const router = Router();

router.use(authenticate, tenantScope);

router.get('/', requireRole('ADMIN', 'STAFF'), itemCtrl.listItems);
router.get('/qr-batch', requireRole('ADMIN', 'STAFF'), itemCtrl.getQrBatch);
router.get('/code/:uniqueCode', requireRole('ADMIN', 'STAFF'), itemCtrl.getItemByCode);
router.patch(
  '/:id',
  requireRole('ADMIN'),
  requireActiveSubscription,
  validate(updateItemSchema),
  itemCtrl.updateItem
);

export default router;
