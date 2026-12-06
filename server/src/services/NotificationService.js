import { z } from 'zod';
import { notificationRepository } from '../repositories/NotificationRepository.js';
import { PG_UUID_REGEX } from '../utils/sanitize.js';
import { NotFoundError, ValidationError } from '../exceptions/index.js';

const uuidSchema = z.string().regex(PG_UUID_REGEX, 'Invalid UUID format');
const listLimitSchema = z.coerce.number().int().min(1).max(100).default(50);

export class NotificationService {
  constructor(repo = notificationRepository) {
    this.notificationRepo = repo;
  }

  /**
   * Create a new notification for a user
   */
  async create(userId, message, client = undefined) {
    if (!uuidSchema.safeParse(userId).success) {
      throw new ValidationError('Valid recipient user_id UUID is required');
    }
    if (!message || !String(message).trim()) {
      throw new ValidationError('Notification message cannot be empty');
    }

    return this.notificationRepo.createNotification(
      userId,
      String(message).trim(),
      client
    );
  }

  /**
   * List notifications for a user along with unread count
   */
  async list(userId, limit = 50) {
    const parsedLimit = listLimitSchema.safeParse(limit === undefined || limit === '' ? 50 : limit);
    if (!parsedLimit.success) {
      throw new ValidationError('Invalid notification limit parameter', { field: 'limit' });
    }
    const safeLimit = parsedLimit.data;
    const [notifications, unreadCount] = await Promise.all([
      this.notificationRepo.getByUserId(userId, safeLimit),
      this.notificationRepo.getUnreadCount(userId)
    ]);

    return {
      unread_count: unreadCount,
      notifications
    };
  }

  /**
   * Backward-compatible alias for listing user notifications
   */
  async getUserNotifications(userId, limit = 50) {
    return this.list(userId, limit);
  }

  /**
   * Get unread notification count for lightweight bell polling
   */
  async getUnreadCount(userId) {
    const unreadCount = await this.notificationRepo.getUnreadCount(userId);
    return { unread_count: unreadCount };
  }

  /**
   * Mark a single notification as read
   */
  async markRead(id, userId) {
    if (!uuidSchema.safeParse(id).success) {
      throw new NotFoundError('Notification not found.');
    }
    const updated = await this.notificationRepo.markAsRead(id, userId);
    if (!updated) {
      throw new NotFoundError('Notification not found.');
    }
    return updated;
  }

  /**
   * Backward-compatible alias for marking single notification read
   */
  async markAsRead(id, userId) {
    return this.markRead(id, userId);
  }

  /**
   * Mark all notifications as read for a user
   */
  async markAllAsRead(userId) {
    const modifiedCount = await this.notificationRepo.markAllAsRead(userId);
    return { modifiedCount };
  }
}

export const notificationService = new NotificationService();
