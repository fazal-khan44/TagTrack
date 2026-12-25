import { Router } from 'express';
import * as authCtrl from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import {
  loginSchema,
  resetPasswordSchema,
  sendOtpSchema,
  signupSchema,
  updatePreferencesSchema,
} from '../validators/auth.validator.js';

const router = Router();

router.post('/send-otp', authLimiter, validate(sendOtpSchema), authCtrl.sendOtp);
router.post('/reset-password', authLimiter, validate(resetPasswordSchema), authCtrl.resetPassword);
router.post('/signup', authLimiter, validate(signupSchema), authCtrl.signup);
router.post('/login', authLimiter, validate(loginSchema), authCtrl.login);
router.post('/refresh', authLimiter, authCtrl.refresh);
router.post('/logout', authCtrl.logout);
router.get('/me', authenticate, authCtrl.me);
router.patch('/preferences', authenticate, validate(updatePreferencesSchema), authCtrl.updatePreferences);

export default router;
