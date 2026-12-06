import { Router } from 'express';
import { publicController } from '../controllers/PublicController.js';

const router = Router();

// Public open endpoints
router.get('/stats', publicController.getStats);
router.get('/emergencies', publicController.getEmergencies);

export default router;
