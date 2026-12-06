import { pool } from '../../config/db.js';

export class NotificationRepository {
  constructor(dbPool = pool) {
    this.pool = dbPool;
  }

  /**
   * Get notifications for a user ordered newest first
   */
  async getByUserId(userId, limit = 50, client = this.pool) {
    const query = `
      SELECT id, user_id, message, is_read, created_at
      FROM notifications
      WHERE user_id = $1
      ORDER BY created_at DESC
      LIMIT $2;
    `;
    const result = await client.query(query, [userId, limit]);
    return result.rows;
  }

  /**
   * Count unread notifications
   */
  async getUnreadCount(userId, client = this.pool) {
    const query = `
      SELECT COUNT(id)::INT AS unread_count
      FROM notifications
      WHERE user_id = $1 AND is_read = false;
    `;
    const result = await client.query(query, [userId]);
    return Number(result.rows[0]?.unread_count) || 0;
  }

  /**
   * Mark a single notification as read
   */
  async markAsRead(id, userId, client = this.pool) {
    const query = `
      UPDATE notifications
      SET is_read = true
      WHERE id = $1 AND user_id = $2
      RETURNING id, user_id, message, is_read, created_at;
    `;
    const result = await client.query(query, [id, userId]);
    return result.rows[0] || null;
  }

  /**
   * Mark all notifications as read for a user
   */
  async markAllAsRead(userId, client = this.pool) {
    const query = `
      UPDATE notifications
      SET is_read = true
      WHERE user_id = $1 AND is_read = false
      RETURNING id;
    `;
    const result = await client.query(query, [userId]);
    return result.rowCount;
  }

  /**
   * Create a new notification
   */
  async createNotification(userId, message, client = this.pool) {
    const query = `
      INSERT INTO notifications (user_id, message)
      VALUES ($1, $2)
      RETURNING id, user_id, message, is_read, created_at;
    `;
    const result = await client.query(query, [userId, message]);
    return result.rows[0];
  }
}

export const notificationRepository = new NotificationRepository();
