import { pool } from '../../config/db.js';

export class AuditLogRepository {
  constructor(dbPool = pool) {
    this.pool = dbPool;
  }

  /**
   * Insert immutable security/audit log entry
   */
  async createLog(
    { userId = null, action, entity, entityId = null, oldValue = null, newValue = null, ipAddress = null },
    client = this.pool
  ) {
    const query = `
      INSERT INTO audit_logs (user_id, action, entity, entity_id, old_value, new_value, ip_address)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING id, user_id, action, entity, entity_id, ip_address, created_at;
    `;
    const result = await client.query(query, [
      userId,
      action,
      entity,
      entityId,
      oldValue ? JSON.stringify(oldValue) : null,
      newValue ? JSON.stringify(newValue) : null,
      ipAddress
    ]);
    return result.rows[0];
  }
}

export const auditLogRepository = new AuditLogRepository();
