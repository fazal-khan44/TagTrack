import { Router } from 'express';
import * as shopCtrl from '../controllers/shop.controller.js';
import { authenticate } from '../middleware/auth.js';
import { tenantScope } from '../middleware/tenant.js';
import { requireRole } from '../middleware/rbac.js';
import { validate } from '../middleware/validate.js';
import { updateShopSchema } from '../validators/auth.validator.js';

const router = Router();

router.use(authenticate, tenantScope);
router.get('/', shopCtrl.getShop);
router.patch('/', requireRole('ADMIN'), validate(updateShopSchema), shopCtrl.updateShop);

export default router;
