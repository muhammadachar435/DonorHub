import { Router } from 'express';
import { adminController } from '../controllers/AdminController.js';
import {
  requireAuth,
  requireRole,
  blockedUserCheck
} from '../middleware/auth.middleware.js';
import { verifyCsrf } from '../middleware/csrf.js';

const router = Router();

// Strictly enforce admin authentication & active account status on all routes
router.use(requireAuth, blockedUserCheck, requireRole('admin'));

// Analytics Dashboard
router.get('/dashboard', adminController.getDashboard);

// Hospital Verification Workflow
router.get('/hospitals', adminController.listHospitals);
router.get('/hospitals/:id/licence', adminController.getHospitalLicence);
router.patch('/hospitals/:id/verify', verifyCsrf, adminController.verifyHospital);

// User Administration & Moderation
router.get('/users', adminController.listUsers);
router.patch('/users/:id/block', verifyCsrf, adminController.blockUser);
router.patch('/users/:id/unblock', verifyCsrf, adminController.unblockUser);

// Cities CRUD
router.get('/cities', adminController.listCities);
router.post('/cities', verifyCsrf, adminController.createCity);
router.put('/cities/:id', verifyCsrf, adminController.updateCity);
router.delete('/cities/:id', verifyCsrf, adminController.deleteCity);

// Platform Settings Configuration
router.get('/settings', adminController.getSettings);
router.put('/settings', verifyCsrf, adminController.updateSettings);

// Audit Log Explorer
router.get('/audit-logs', adminController.listAuditLogs);

// Streaming CSV Exports (Formula-injection escaped)
router.get('/export/:type', adminController.exportCsv);

export default router;
