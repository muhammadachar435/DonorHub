import { Router } from 'express';
import { healthController } from '../controllers/HealthController.js';

const router = Router();

// GET /api/health
router.get('/', healthController.checkHealth);

export default router;
