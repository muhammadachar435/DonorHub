import { BaseController } from './BaseController.js';
import { notificationService } from '../services/NotificationService.js';

export class NotificationController extends BaseController {
  constructor(service = notificationService) {
    super();
    this.notificationService = service;
  }

  /**
   * GET /api/notifications
   */
  getNotifications = async (req, res, next) => {
    try {
      const result = await this.notificationService.list(
        req.user.id,
        req.query.limit
      );
      return this.sendSuccess(res, result, 'Notifications retrieved successfully');
    } catch (err) {
      next(err);
    }
  };

  /**
   * GET /api/notifications/unread-count
   */
  getUnreadCount = async (req, res, next) => {
    try {
      const result = await this.notificationService.getUnreadCount(req.user.id);
      return this.sendSuccess(res, result, 'Unread notification count retrieved');
    } catch (err) {
      next(err);
    }
  };

  /**
   * PATCH /api/notifications/:id/read
   */
  markAsRead = async (req, res, next) => {
    try {
      const updated = await this.notificationService.markRead(
        req.params.id,
        req.user.id
      );
      return this.sendSuccess(res, updated, 'Notification marked as read');
    } catch (err) {
      next(err);
    }
  };

  /**
   * PATCH /api/notifications/read-all
   */
  markAllAsRead = async (req, res, next) => {
    try {
      const result = await this.notificationService.markAllAsRead(req.user.id);
      return this.sendSuccess(res, result, 'All notifications marked as read');
    } catch (err) {
      next(err);
    }
  };
}

export const notificationController = new NotificationController();
