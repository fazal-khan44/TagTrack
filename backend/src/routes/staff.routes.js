import { Router } from 'express';
import * as staffCtrl from '../controllers/staff.controller.js';
import { authenticate } from '../middleware/auth.js';
import { tenantScope } from '../middleware/tenant.js';
import { requireRole } from '../middleware/rbac.js';
import { requireActiveSubscription } from '../middleware/subscription.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(authenticate, tenantScope, requireRole('ADMIN'));

router.get('/', staffCtrl.listStaff);
router.post('/', requireActiveSubscription, validate(staffCtrl.createStaffSchema), staffCtrl.createStaff);
router.patch('/:id', requireActiveSubscription, validate(staffCtrl.updateStaffSchema), staffCtrl.updateStaff);
router.delete('/:id', requireActiveSubscription, staffCtrl.deactivateStaff);

export default router;
