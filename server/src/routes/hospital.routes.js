import { Router } from 'express';
import { hospitalController } from '../controllers/HospitalController.js';
import {
  requireAuth,
  requireRole,
  requireVerifiedHospital,
  blockedUserCheck
} from '../middleware/auth.middleware.js';
import { verifyCsrf } from '../middleware/csrf.js';

const router = Router();

// Base authentication, active status, and hospital role guard for all hospital routes
router.use(requireAuth, blockedUserCheck, requireRole('hospital'));

// Profile and own licence document views are accessible even when verification is pending/rejected
router.get('/profile', hospitalController.getProfile);
router.get('/licence', hospitalController.getOwnLicence);

// All clinical request and inventory operations strictly require verified hospital status
router.use(requireVerifiedHospital);

// Blood requests lifecycle
router.post('/requests', verifyCsrf, hospitalController.createRequest);
router.get('/requests', hospitalController.listRequests);
router.get('/requests/:id', hospitalController.getRequestById);
router.get('/requests/:id/matches', hospitalController.getRequestMatches);
router.post(
  '/requests/:id/matches/:matchId/reveal',
  verifyCsrf,
  hospitalController.revealMatchContact
);
router.post('/requests/:id/donations', verifyCsrf, hospitalController.recordDonation);
router.post('/requests/:id/notify-next', verifyCsrf, hospitalController.notifyNextBatch);
router.patch('/requests/:id/close', verifyCsrf, hospitalController.closeRequest);
router.patch('/requests/:id/cancel', verifyCsrf, hospitalController.cancelRequest);

// Blood inventory management
router.get('/inventory', hospitalController.getInventory);
router.put('/inventory', verifyCsrf, hospitalController.updateInventory);

export default router;
