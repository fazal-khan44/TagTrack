import { Router } from 'express';
import * as productCtrl from '../controllers/product.controller.js';
import * as itemCtrl from '../controllers/item.controller.js';
import { authenticate } from '../middleware/auth.js';
import { tenantScope } from '../middleware/tenant.js';
import { requireRole } from '../middleware/rbac.js';
import { requireActiveSubscription } from '../middleware/subscription.js';
import { validate } from '../middleware/validate.js';
import { imageUpload } from '../middleware/upload.js';
import {
  createProductSchema,
  csvImportSchema,
  mintItemsSchema,
  updateProductSchema,
} from '../validators/inventory.validator.js';

const router = Router();

router.use(authenticate, tenantScope);

router.get('/', requireRole('ADMIN', 'STAFF'), productCtrl.listProducts);
router.post(
  '/upload-image',
  requireRole('ADMIN'),
  requireActiveSubscription,
  imageUpload.single('image'),
  productCtrl.uploadImage
);
router.get('/barcode/:code', requireRole('ADMIN', 'STAFF'), productCtrl.barcodeLookup);
router.post(
  '/import-csv',
  requireRole('ADMIN'),
  requireActiveSubscription,
  validate(csvImportSchema),
  productCtrl.importCsvProducts
);
router.get('/:id', requireRole('ADMIN', 'STAFF'), productCtrl.getProductDetail);
router.post(
  '/',
  requireRole('ADMIN'),
  requireActiveSubscription,
  validate(createProductSchema),
  productCtrl.createProduct
);
router.patch(
  '/:id',
  requireRole('ADMIN'),
  requireActiveSubscription,
  validate(updateProductSchema),
  productCtrl.updateProduct
);
router.post(
  '/:id/archive',
  requireRole('ADMIN'),
  requireActiveSubscription,
  productCtrl.archiveProduct
);
router.post(
  '/:id/items',
  requireRole('ADMIN'),
  requireActiveSubscription,
  validate(mintItemsSchema),
  itemCtrl.mintItemsForProduct
);

export default router;
