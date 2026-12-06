import { Router } from 'express';
import { donorController } from '../controllers/DonorController.js';
import { requireAuth, requireRole, blockedUserCheck } from '../middleware/auth.middleware.js';
import { verifyCsrf } from '../middleware/csrf.js';
import { uploadPhoto } from '../middleware/upload.middleware.js';

const router = Router();

// Enforce authentication, active user status, and 'donor' role on all donor endpoints
router.use(requireAuth, blockedUserCheck, requireRole('donor'));

// Profile management
router.get('/profile', donorController.getProfile);
router.put('/profile', verifyCsrf, donorController.updateProfile);

// Photo upload (Multipart: JPG/PNG, 2MB max, magic bytes checked; CSRF checked before disk write)
router.post(
  '/photo',
  verifyCsrf,
  uploadPhoto.single('photo'),
  donorController.uploadPhoto
);

// Emergency status & eligibility
router.patch('/availability', verifyCsrf, donorController.updateAvailability);
router.patch('/last-donation', verifyCsrf, donorController.updateLastDonation);
router.get('/eligibility', donorController.getEligibility);

// Emergency match coordination
router.get('/matches', donorController.getMatches);
router.post('/matches/:id/decline', verifyCsrf, donorController.declineMatch);
router.post('/matches/:id/accept', verifyCsrf, donorController.acceptMatch);

// Historical impact & gamification badges
router.get('/history', donorController.getHistory);
router.get('/badges', donorController.getBadges);

export default router;
