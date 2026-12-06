import fs from 'fs';
import path from 'path';
import { Readable } from 'stream';
import { z } from 'zod';
import { sanitizePlainText, PG_UUID_REGEX } from '../utils/sanitize.js';
import { withTransaction } from '../../config/db.js';
import { adminRepository } from '../repositories/AdminRepository.js';
import { notificationRepository } from '../repositories/NotificationRepository.js';
import { auditService, resolveAuditService } from './AuditService.js';
import {
  ValidationError,
  NotFoundError,
  ConflictError
} from '../exceptions/index.js';

const uuidSchema = z.string().regex(PG_UUID_REGEX, 'Invalid UUID format');

const listHospitalsSchema = z.object({
  search: z.string().trim().max(100).optional(),
  verification_status: z.enum(['pending', 'verified', 'rejected']).optional(),
  city_id: z.coerce.number().int().positive().optional(),
  sort_by: z
    .enum(['created_at', 'hospital_name', 'verification_status', 'trust_score', 'city_name'])
    .default('created_at'),
  sort_order: z.enum(['ASC', 'DESC', 'asc', 'desc']).default('DESC'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10)
});

const verifyHospitalSchema = z
  .object({
    action: z.enum(['approve', 'reject']).optional(),
    status: z.enum(['verified', 'rejected']).optional(),
    rejection_reason: z
      .string()
      .transform(sanitizePlainText)
      .pipe(z.string().max(1000))
      .optional()
      .nullable()
  })
  .refine((data) => Boolean(data.action || data.status), {
    message: "Either 'action' ('approve'/'reject') or 'status' ('verified'/'rejected') is required"
  });

const listUsersSchema = z.object({
  search: z.string().trim().max(100).optional(),
  role: z.enum(['admin', 'hospital', 'donor']).optional(),
  status: z.enum(['active', 'blocked', 'pending']).optional(),
  sort_by: z.enum(['created_at', 'name', 'email', 'role', 'status']).default('created_at'),
  sort_order: z.enum(['ASC', 'DESC', 'asc', 'desc']).default('DESC'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10)
});

const cityBodySchema = z.object({
  city_name: z
    .string()
    .transform(sanitizePlainText)
    .pipe(z.string().min(2, 'City name must be at least 2 characters').max(100)),
  province: z
    .string()
    .transform(sanitizePlainText)
    .pipe(z.string().min(2, 'Province must be at least 2 characters').max(100))
});

const updateSettingsSchema = z.object({
  cool_down_days: z.coerce.number().int().min(30).max(365).optional(),
  top_n: z.coerce.number().int().min(1).max(50).optional(),
  critical_top_n: z.coerce.number().int().min(1).max(100).optional(),
  max_broadcast_radius_km: z.coerce.number().int().min(5).max(500).optional(),
  urgent_expiry_hours: z.coerce.number().int().min(1).max(72).optional(),
  critical_expiry_hours: z.coerce.number().int().min(1).max(24).optional(),
  match_weight_exact_group: z.coerce.number().min(0).max(100).optional(),
  match_weight_same_city: z.coerce.number().min(0).max(100).optional(),
  match_weight_nearby_city: z.coerce.number().min(0).max(100).optional(),
  match_weight_recency: z.coerce.number().min(0).max(100).optional(),
  match_weight_response_rate: z.coerce.number().min(0).max(100).optional(),
  match_penalty_recent_notification_24h: z.coerce.number().min(0).max(100).optional(),
  match_penalty_recent_decline: z.coerce.number().min(0).max(100).optional(),
  critical_match_response_window_minutes: z.coerce.number().int().min(5).max(240).optional(),
  match_response_window_minutes: z.coerce.number().int().min(15).max(720).optional()
});

const listAuditLogsSchema = z.object({
  user_id: z.string().trim().optional(),
  action: z.string().trim().max(100).optional(),
  entity: z.string().trim().max(100).optional(),
  start_date: z
    .string()
    .refine((v) => !isNaN(Date.parse(v)), 'Invalid start_date format')
    .optional(),
  end_date: z
    .string()
    .refine((v) => !isNaN(Date.parse(v)), 'Invalid end_date format')
    .optional(),
  sort_by: z.enum(['created_at', 'action', 'entity']).default('created_at'),
  sort_order: z.enum(['ASC', 'DESC', 'asc', 'desc']).default('DESC'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});

const EXPORT_COLUMNS = {
  requests: [
    'id',
    'hospital_name',
    'city_name',
    'blood_group',
    'units_needed',
    'units_fulfilled',
    'urgency',
    'status',
    'required_by',
    'ward_notes',
    'created_at'
  ],
  donors: [
    'id',
    'name',
    'email',
    'status',
    'cnic',
    'blood_group',
    'weight_kg',
    'city_name',
    'phone',
    'last_donation_date',
    'is_available',
    'response_rate',
    'created_at'
  ],
  hospitals: [
    'id',
    'hospital_name',
    'email',
    'licence_no',
    'city_name',
    'province',
    'verification_status',
    'trust_score',
    'rejection_reason',
    'user_status',
    'created_at'
  ],
  'audit-logs': [
    'id',
    'actor_email',
    'action',
    'entity',
    'entity_id',
    'ip_address',
    'old_value',
    'new_value',
    'created_at'
  ]
};

/**
 * Build authorized admin route URL for protected hospital license PDF viewing
 * (never exposes raw /uploads/licenses static files publicly).
 */
function normalizeLicenceUrl(rawPath, hospitalId) {
  if (!rawPath || !hospitalId) return null;
  return `/api/admin/hospitals/${hospitalId}/licence`;
}

/**
 * Neutralize spreadsheet CSV injection payloads by prefixing dangerous leading characters
 * (=, +, -, @, \t, \r) with a single quote, then RFC-4180 quoting.
 */
export function escapeCsvCell(value) {
  if (value === null || value === undefined) return '""';
  let str;
  if (value instanceof Date) {
    str = value.toISOString();
  } else if (typeof value === 'object') {
    str = JSON.stringify(value);
  } else {
    str = String(value);
  }

  const trimmed = str.trimStart();
  const safe = /^[=+\-@\t\r]/.test(str) || /^[=+\-@\t\r]/.test(trimmed) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export class AdminService {
  constructor(
    repo = adminRepository,
    notifRepo = notificationRepository,
    auditSvc = auditService
  ) {
    this.adminRepo = repo;
    this.notificationRepo = notifRepo;
    this.auditService = resolveAuditService(auditSvc);
  }

  _cleanQuery(raw) {
    return Object.fromEntries(
      Object.entries(raw || {}).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
  }

  /**
   * GET /api/admin/dashboard
   */
  async getDashboard() {
    return this.adminRepo.getDashboardAnalytics();
  }

  /**
   * GET /api/admin/hospitals
   */
  async listHospitals(rawQuery = {}) {
    const parsed = listHospitalsSchema.safeParse(this._cleanQuery(rawQuery));
    if (!parsed.success) {
      const err = parsed.error.issues[0];
      throw new ValidationError(err.message, { field: err.path.join('.') });
    }

    const { search, verification_status, city_id, sort_by, sort_order, page, limit } = parsed.data;
    const offset = (page - 1) * limit;

    const { items, total } = await this.adminRepo.listHospitals({
      search: search || null,
      verificationStatus: verification_status || null,
      cityId: city_id || null,
      sortBy: sort_by,
      sortOrder: sort_order.toUpperCase(),
      limit,
      offset
    });

    return {
      hospitals: items.map((h) => ({
        ...h,
        licence_url: normalizeLicenceUrl(h.licence_file, h.id)
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit))
      }
    };
  }

  /**
   * GET /api/admin/hospitals/:id/licence
   * Safely resolves stored PDF outside public web root for authorized admin audit.
   */
  async getHospitalLicenceFile(hospitalUserId) {
    if (!uuidSchema.safeParse(hospitalUserId).success) {
      throw new NotFoundError('Hospital facility not found');
    }

    const hospital = await this.adminRepo.findHospitalLicenceById(hospitalUserId);
    if (!hospital || !hospital.licence_file) {
      throw new NotFoundError('Hospital license document not found');
    }

    const safeFilename = path.basename(String(hospital.licence_file));
    const licenceDir = path.resolve('uploads/licenses');
    const resolvedPath = path.resolve(licenceDir, safeFilename);
    if (!resolvedPath.startsWith(licenceDir + path.sep) || !fs.existsSync(resolvedPath)) {
      throw new NotFoundError('Hospital license document not found on storage');
    }

    return {
      filePath: resolvedPath,
      filename: safeFilename
    };
  }

  /**
   * PATCH /api/admin/hospitals/:id/verify
   */
  async verifyHospital(hospitalUserId, rawBody, adminUserId, ipAddress = null) {
    if (!uuidSchema.safeParse(hospitalUserId).success) {
      throw new NotFoundError('Hospital facility not found');
    }

    const parsed = verifyHospitalSchema.safeParse(rawBody);
    if (!parsed.success) {
      const err = parsed.error.issues[0];
      throw new ValidationError(err.message, { field: err.path.join('.') });
    }

    const targetStatus =
      parsed.data.status || (parsed.data.action === 'approve' ? 'verified' : 'rejected');
    const rejectionReason = parsed.data.rejection_reason || null;

    if (targetStatus === 'rejected' && (!rejectionReason || rejectionReason.length < 5)) {
      throw new ValidationError(
        'A descriptive rejection reason (at least 5 characters) is required when rejecting a hospital.',
        { field: 'rejection_reason' }
      );
    }

    return await withTransaction(async (client) => {
      const existing = await this.adminRepo.findHospitalByIdForUpdate(hospitalUserId, client);
      if (!existing) {
        throw new NotFoundError('Hospital facility not found');
      }

      const nextUserStatus = targetStatus === 'verified' ? 'active' : 'pending';
      const updated = await this.adminRepo.updateHospitalVerification(
        hospitalUserId,
        {
          verificationStatus: targetStatus,
          rejectionReason: targetStatus === 'rejected' ? rejectionReason : null,
          userStatus: nextUserStatus
        },
        client
      );

      await this.notificationRepo.createNotification(
        hospitalUserId,
        targetStatus === 'verified'
          ? `Congratulations! ${existing.hospital_name} has been verified by DonorNexa administration. Emergency request broadcasting and blood inventory are now unlocked.`
          : `Verification rejected for ${existing.hospital_name}. Reason: ${rejectionReason}`,
        client
      );

      await this.auditService.log(
        {
          userId: adminUserId,
          action: targetStatus === 'verified' ? 'VERIFY_HOSPITAL' : 'REJECT_HOSPITAL',
          entity: 'hospitals',
          entityId: hospitalUserId,
          oldValue: {
            verification_status: existing.verification_status,
            rejection_reason: existing.rejection_reason
          },
          newValue: {
            verification_status: targetStatus,
            rejection_reason: targetStatus === 'rejected' ? rejectionReason : null
          },
          ip: ipAddress
        },
        client
      );

      return updated;
    });
  }

  /**
   * GET /api/admin/users
   */
  async listUsers(rawQuery = {}) {
    const parsed = listUsersSchema.safeParse(this._cleanQuery(rawQuery));
    if (!parsed.success) {
      const err = parsed.error.issues[0];
      throw new ValidationError(err.message, { field: err.path.join('.') });
    }

    const { search, role, status, sort_by, sort_order, page, limit } = parsed.data;
    const offset = (page - 1) * limit;

    const { items, total } = await this.adminRepo.listUsers({
      search: search || null,
      role: role || null,
      status: status || null,
      sortBy: sort_by,
      sortOrder: sort_order.toUpperCase(),
      limit,
      offset
    });

    return {
      users: items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit))
      }
    };
  }

  /**
   * PATCH /api/admin/users/:id/block | unblock
   */
  async setUserBlockStatus(targetUserId, shouldBlock, adminUserId, ipAddress = null) {
    if (!uuidSchema.safeParse(targetUserId).success) {
      throw new NotFoundError('User account not found');
    }

    if (shouldBlock && targetUserId === adminUserId) {
      throw new ConflictError('Administrators cannot block their own active account');
    }

    const nextStatus = shouldBlock ? 'blocked' : 'active';

    return await withTransaction(async (client) => {
      const existing = await this.adminRepo.findUserByIdForUpdate(targetUserId, client);
      if (!existing) {
        throw new NotFoundError('User account not found');
      }

      if (existing.status === nextStatus) {
        throw new ConflictError(`User account is already ${nextStatus}`);
      }

      const updated = await this.adminRepo.updateUserStatus(targetUserId, nextStatus, client);

      await this.auditService.log(
        {
          userId: adminUserId,
          action: shouldBlock ? 'BLOCK_USER' : 'UNBLOCK_USER',
          entity: 'users',
          entityId: targetUserId,
          oldValue: { status: existing.status },
          newValue: { status: nextStatus },
          ip: ipAddress
        },
        client
      );

      return updated;
    });
  }

  /**
   * Cities CRUD
   */
  async listCities() {
    return this.adminRepo.listCities();
  }

  async createCity(rawBody, adminUserId, ipAddress = null) {
    const parsed = cityBodySchema.safeParse(rawBody);
    if (!parsed.success) {
      const err = parsed.error.issues[0];
      throw new ValidationError(err.message, { field: err.path.join('.') });
    }

    return await withTransaction(async (client) => {
      try {
        const city = await this.adminRepo.createCity(
          { cityName: parsed.data.city_name, province: parsed.data.province },
          client
        );

        await this.auditService.log(
          {
            userId: adminUserId,
            action: 'CREATE_CITY',
            entity: 'cities',
            entityId: String(city.id),
            newValue: city,
            ip: ipAddress
          },
          client
        );

        return city;
      } catch (err) {
        if (err.code === '23505') {
          throw new ConflictError('A city with this name already exists');
        }
        throw err;
      }
    });
  }

  async updateCity(idParam, rawBody, adminUserId, ipAddress = null) {
    const cityId = Number(idParam);
    if (!Number.isInteger(cityId) || cityId <= 0) {
      throw new NotFoundError('City not found');
    }

    const parsed = cityBodySchema.safeParse(rawBody);
    if (!parsed.success) {
      const err = parsed.error.issues[0];
      throw new ValidationError(err.message, { field: err.path.join('.') });
    }

    return await withTransaction(async (client) => {
      const existing = await this.adminRepo.findCityById(cityId, client);
      if (!existing) {
        throw new NotFoundError('City not found');
      }

      try {
        const updated = await this.adminRepo.updateCity(
          cityId,
          { cityName: parsed.data.city_name, province: parsed.data.province },
          client
        );

        await this.auditService.log(
          {
            userId: adminUserId,
            action: 'UPDATE_CITY',
            entity: 'cities',
            entityId: String(cityId),
            oldValue: existing,
            newValue: updated,
            ip: ipAddress
          },
          client
        );

        return updated;
      } catch (err) {
        if (err.code === '23505') {
          throw new ConflictError('Another city with this name already exists');
        }
        throw err;
      }
    });
  }

  async deleteCity(idParam, adminUserId, ipAddress = null) {
    const cityId = Number(idParam);
    if (!Number.isInteger(cityId) || cityId <= 0) {
      throw new NotFoundError('City not found');
    }

    return await withTransaction(async (client) => {
      const existing = await this.adminRepo.findCityById(cityId, client);
      if (!existing) {
        throw new NotFoundError('City not found');
      }

      try {
        await this.adminRepo.deleteCity(cityId, client);

        await this.auditService.log(
          {
            userId: adminUserId,
            action: 'DELETE_CITY',
            entity: 'cities',
            entityId: String(cityId),
            oldValue: existing,
            ip: ipAddress
          },
          client
        );

        return { deleted: true, id: cityId };
      } catch (err) {
        if (err.code === '23503' || err.code === '23001') {
          throw new ConflictError(
            'Cannot delete this city because donors or hospitals are registered in it'
          );
        }
        throw err;
      }
    });
  }

  /**
   * System Settings GET / PUT
   */
  async getSettings() {
    return this.adminRepo.getAllSettings();
  }

  async updateSettings(rawBody, adminUserId, ipAddress = null) {
    const parsed = updateSettingsSchema.safeParse(rawBody);
    if (!parsed.success) {
      const err = parsed.error.issues[0];
      throw new ValidationError(err.message, { field: err.path.join('.') });
    }

    const entries = Object.entries(parsed.data).filter(([, val]) => val !== undefined);
    if (entries.length === 0) {
      throw new ValidationError('Provide at least one valid setting key to update');
    }

    return await withTransaction(async (client) => {
      const oldSettings = await this.adminRepo.getAllSettings(client);

      for (const [key, val] of entries) {
        await this.adminRepo.upsertSetting(key, val, client);
      }

      const newSettings = await this.adminRepo.getAllSettings(client);

      await this.auditService.log(
        {
          userId: adminUserId,
          action: 'UPDATE_SETTINGS',
          entity: 'settings',
          entityId: 'system_config',
          oldValue: oldSettings,
          newValue: parsed.data,
          ip: ipAddress
        },
        client
      );

      return newSettings;
    });
  }

  /**
   * GET /api/admin/audit-logs
   */
  async listAuditLogs(rawQuery = {}) {
    const parsed = listAuditLogsSchema.safeParse(this._cleanQuery(rawQuery));
    if (!parsed.success) {
      const err = parsed.error.issues[0];
      throw new ValidationError(err.message, { field: err.path.join('.') });
    }

    const {
      user_id,
      action,
      entity,
      start_date,
      end_date,
      sort_by,
      sort_order,
      page,
      limit
    } = parsed.data;

    let actorSystem = false;
    let resolvedUserId = null;
    if (user_id) {
      if (user_id.toLowerCase() === 'system') {
        actorSystem = true;
      } else if (uuidSchema.safeParse(user_id).success) {
        resolvedUserId = user_id;
      } else {
        throw new ValidationError("user_id filter must be a valid UUID or 'system'", {
          field: 'user_id'
        });
      }
    }

    const offset = (page - 1) * limit;
    const { items, total } = await this.adminRepo.listAuditLogs({
      userId: resolvedUserId,
      actorSystem,
      action: action || null,
      entity: entity || null,
      startDate: start_date ? new Date(start_date).toISOString() : null,
      endDate: end_date ? new Date(end_date).toISOString() : null,
      sortBy: sort_by,
      sortOrder: sort_order.toUpperCase(),
      limit,
      offset
    });

    return {
      logs: items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit))
      }
    };
  }

  /**
   * GET /api/admin/export/:type — Streaming CSV with OWASP formula injection escaping
   */
  async createCsvExportStream(rawType, adminUserId, ipAddress = null) {
    const normalizedType = rawType === 'audit_logs' ? 'audit-logs' : rawType;
    const columns = EXPORT_COLUMNS[normalizedType];
    if (!columns) {
      throw new ValidationError(
        'Invalid export type. Allowed: requests, donors, hospitals, audit-logs',
        { field: 'type' }
      );
    }

    await this.auditService.log({
      userId: adminUserId,
      action: 'EXPORT_CSV',
      entity: normalizedType,
      newValue: { export_type: normalizedType },
      ip: ipAddress
    });

    const repo = this.adminRepo;
    const batchSize = 200;
    let offset = 0;
    let headerSent = false;
    let exhausted = false;

    const stream = new Readable({
      async read() {
        try {
          if (!headerSent) {
            headerSent = true;
            this.push(`${columns.map(escapeCsvCell).join(',')}\r\n`);
          }

          if (exhausted) {
            this.push(null);
            return;
          }

          const rows = await repo.fetchExportBatch(normalizedType, batchSize, offset);
          if (!rows || rows.length === 0) {
            exhausted = true;
            this.push(null);
            return;
          }

          const chunkLines = rows
            .map((row) => columns.map((col) => escapeCsvCell(row[col])).join(','))
            .join('\r\n');

          offset += rows.length;
          if (rows.length < batchSize) {
            exhausted = true;
          }

          this.push(`${chunkLines}\r\n`);
          if (exhausted) {
            this.push(null);
          }
        } catch (err) {
          this.destroy(err);
        }
      }
    });

    const timestamp = new Date().toISOString().split('T')[0];
    return {
      stream,
      filename: `donornexa-${normalizedType}-${timestamp}.csv`,
      contentType: 'text/csv; charset=utf-8'
    };
  }
}

export const adminService = new AdminService();
