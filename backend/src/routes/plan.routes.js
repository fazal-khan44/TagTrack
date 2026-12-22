import { Router } from 'express';
import { listPublicPlans } from '../controllers/shop.controller.js';

const router = Router();

router.get('/', listPublicPlans);

export default router;
