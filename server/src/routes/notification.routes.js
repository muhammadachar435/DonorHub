import { Router } from 'express';
import { notificationController } from '../controllers/NotificationController.js';
import { requireAuth, blockedUserCheck } from '../middleware/auth.middleware.js';
import { verifyCsrf } from '../middleware/csrf.js';

const router = Router();

// Requires authentication and active account status
router.use(requireAuth, blockedUserCheck);

// Poll unread count (must appear before parameterized routes)
router.get('/unread-count', notificationController.getUnreadCount);

// Fetch in-app notifications
router.get('/', notificationController.getNotifications);

// Mark all as read
router.patch('/read-all', verifyCsrf, notificationController.markAllAsRead);

// Mark single notification as read
router.patch('/:id/read', verifyCsrf, notificationController.markAsRead);

// Generic PATCH /api/notifications (marks single by body.id or all if body.all)
router.patch('/', verifyCsrf, async (req, res, next) => {
  if (req.body?.id) {
    req.params.id = req.body.id;
    return notificationController.markAsRead(req, res, next);
  }
  return notificationController.markAllAsRead(req, res, next);
});

export default router;
