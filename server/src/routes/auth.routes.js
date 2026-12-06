import { Router } from 'express';
import { authController } from '../controllers/AuthController.js';
import { requireAuth, blockedUserCheck } from '../middleware/auth.middleware.js';
import { verifyCsrf } from '../middleware/csrf.js';
import { loginRateLimiter, authRateLimiter } from '../middleware/rateLimiter.js';
import { uploadLicence } from '../middleware/upload.middleware.js';

const router = Router();

// 1. CSRF Token Endpoint
router.get('/csrf', authController.getCsrf);

// 2. Authentication & Registration Endpoints
router.post('/register/donor', authRateLimiter, verifyCsrf, authController.registerDonor);

router.post(
  '/register/hospital',
  authRateLimiter,
  verifyCsrf,
  uploadLicence.single('licence_file'),
  authController.registerHospital
);

router.post(
  '/login',
  loginRateLimiter,
  verifyCsrf,
  authController.login
);

router.post(
  '/logout',
  verifyCsrf,
  authController.logout
);

// 3. Current User Profile
router.get(
  '/me',
  requireAuth,
  blockedUserCheck,
  authController.getMe
);

export default router;
