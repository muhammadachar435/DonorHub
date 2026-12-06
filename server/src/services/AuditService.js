import { auditLogRepository } from '../repositories/AuditLogRepository.js';

/**
 * AuditService provides the centralized, append-only security and compliance
 * audit logging abstraction across all DonorNexa domain services.
 */
export class AuditService {
  constructor(repo = auditLogRepository) {
    this.auditRepo = repo;
  }

  /**
   * Normalize IPv4-mapped IPv6 addresses (::ffff:127.0.0.1 -> 127.0.0.1)
   */
  normalizeIp(rawIp) {
    if (!rawIp) return null;
    const str = String(rawIp).trim();
    if (!str) return null;
    return str.startsWith('::ffff:') ? str.slice(7) : str;
  }

  /**
   * Record an immutable audit_logs entry.
   * Accepts an optional pg PoolClient so logs join the caller's ACID transaction.
   */
  async log(
    {
      userId = null,
      action,
      entity,
      entityId = null,
      oldValue = null,
      newValue = null,
      ip = null
    },
    client = undefined
  ) {
    return this.auditRepo.createLog(
      {
        userId,
        action,
        entity,
        entityId:
          entityId !== null && entityId !== undefined ? String(entityId) : null,
        oldValue,
        newValue,
        ipAddress: this.normalizeIp(ip)
      },
      client
    );
  }
}

export const auditService = new AuditService();

/**
 * Normalizes either an AuditService instance or a raw auditLogRepository mock
 * (used in unit tests) into an object exposing `.log(...)`.
 */
export function resolveAuditService(auditDep) {
  if (!auditDep) return auditService;
  if (typeof auditDep.log === 'function') return auditDep;
  return new AuditService(auditDep);
}
