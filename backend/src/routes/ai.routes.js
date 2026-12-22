import { Router } from 'express';
import * as aiCtrl from '../controllers/ai.controller.js';
import { authenticate } from '../middleware/auth.js';
import { tenantScope } from '../middleware/tenant.js';
import { requireRole } from '../middleware/rbac.js';
import { requireActiveSubscription } from '../middleware/subscription.js';
import { aiLimiter } from '../middleware/rateLimit.js';
import { imageUpload } from '../middleware/upload.js';

const router = Router();

router.use(authenticate, tenantScope);

router.post(
  '/identify',
  requireRole('ADMIN', 'STAFF'),
  requireActiveSubscription,
  aiLimiter,
  imageUpload.single('image'),
  aiCtrl.identify
);

router.post(
  '/match-sell',
  requireRole('ADMIN', 'STAFF'),
  requireActiveSubscription,
  aiLimiter,
  imageUpload.single('image'),
  aiCtrl.matchForSell
);

router.get('/history', requireRole('ADMIN'), aiCtrl.listHistory);

export default router;
