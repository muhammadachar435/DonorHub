import fs from 'fs';
import path from 'path';
import { z } from 'zod';
import { sanitizePlainText, PG_UUID_REGEX } from '../utils/sanitize.js';
import { withTransaction } from '../../config/db.js';
import { hospitalRepository } from '../repositories/HospitalRepository.js';
import { bloodRequestRepository } from '../repositories/BloodRequestRepository.js';
import { notificationRepository } from '../repositories/NotificationRepository.js';
import { auditService, resolveAuditService } from './AuditService.js';
import { matchingService } from './MatchingService.js';
import {
  maskDonorPhone,
  serializeMatchedDonorForHospital
} from '../utils/privacySerializer.js';
import {
  ValidationError,
  NotFoundError,
  ConflictError
} from '../exceptions/index.js';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const URGENCY_LEVELS = ['critical', 'urgent', 'normal'];
const REQUEST_STATUSES = ['open', 'fulfilled', 'closed', 'cancelled', 'expired'];
const SORT_FIELDS = ['created_at', 'required_by', 'urgency', 'units_needed', 'status'];

const uuidSchema = z.string().regex(PG_UUID_REGEX, 'Invalid UUID format');

const createRequestSchema = z.object({
  blood_group: z.enum(BLOOD_GROUPS, {
    error: 'Invalid blood group selection'
  }),
  units_needed: z.coerce
    .number()
    .int('Units needed must be a whole number')
    .min(1, 'At least 1 unit must be requested')
    .max(50, 'Maximum 50 units per single request'),
  urgency: z.enum(URGENCY_LEVELS, {
    error: 'Urgency must be critical, urgent, or normal'
  }),
  required_by: z
    .string()
    .refine((val) => !isNaN(Date.parse(val)), 'Valid required_by date/time is required')
    .refine(
      (val) => new Date(val).getTime() > Date.now(),
      'required_by deadline must be strictly in the future'
    ),
  ward_notes: z
    .string()
    .transform(sanitizePlainText)
    .pipe(z.string().max(1000, 'Ward notes cannot exceed 1000 characters'))
    .optional()
    .nullable()
});

const listRequestsQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  status: z.enum(REQUEST_STATUSES).optional(),
  urgency: z.enum(URGENCY_LEVELS).optional(),
  blood_group: z.enum(BLOOD_GROUPS).optional(),
  sort_by: z.enum(SORT_FIELDS).default('created_at'),
  sort_order: z.enum(['ASC', 'DESC', 'asc', 'desc']).default('DESC'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10)
});

const recordDonationSchema = z.object({
  match_id: z.string().regex(PG_UUID_REGEX, 'Valid match_id UUID is required'),
  units: z.coerce
    .number()
    .int('Units must be a whole integer')
    .min(1, 'Donation units must be at least 1')
    .max(10, 'Maximum 10 units per single donation record')
    .default(1)
});

const cancelRequestSchema = z.object({
  reason: z
    .string()
    .transform(sanitizePlainText)
    .pipe(z.string().max(500, 'Cancellation reason cannot exceed 500 characters'))
    .optional()
});

const inventoryItemSchema = z.object({
  blood_group: z.enum(BLOOD_GROUPS),
  units_available: z.coerce
    .number()
    .int('Units must be an integer')
    .min(0, 'Inventory units cannot be negative')
    .max(10000, 'Inventory units exceed realistic threshold')
});

const updateInventorySchema = z.union([
  inventoryItemSchema,
  z.object({
    items: z.array(inventoryItemSchema).min(1, 'At least one blood group item is required').max(8)
  })
]);

/**
 * Defense-in-depth server-side phone masking helper (delegates to privacySerializer)
 */
export function maskPhoneNumber(phone) {
  return maskDonorPhone(phone);
}

export class HospitalService {
  constructor(
    hospRepo = hospitalRepository,
    reqRepo = bloodRequestRepository,
    notifRepo = notificationRepository,
    auditSvc = auditService,
    matchSvc = matchingService
  ) {
    this.hospitalRepo = hospRepo;
    this.requestRepo = reqRepo;
    this.notificationRepo = notifRepo;
    this.auditService = resolveAuditService(auditSvc);
    this.matchingService = matchSvc;
  }

  /**
   * Ensure valid UUID or immediately raise 404 to prevent PostgreSQL cast errors and probing
   */
  _assertValidRequestId(requestId) {
    if (!uuidSchema.safeParse(requestId).success) {
      throw new NotFoundError('Blood request not found');
    }
  }

  /**
   * Get hospital profile (accessible even while verification is pending/rejected)
   */
  async getProfile(hospitalId) {
    const profile = await this.hospitalRepo.getHospitalProfile(hospitalId);
    if (!profile) {
      throw new NotFoundError('Hospital profile not found');
    }
    return profile;
  }

  /**
   * Resolve safe disk path for the authenticated hospital's own licence PDF
   */
  async getOwnLicenceFile(hospitalId) {
    const profile = await this.getProfile(hospitalId);
    if (!profile.licence_file) {
      throw new NotFoundError('Hospital license document not found');
    }

    const safeFilename = path.basename(String(profile.licence_file));
    const licenceDir = path.resolve('uploads/licenses');
    const resolvedPath = path.resolve(licenceDir, safeFilename);
    if (!resolvedPath.startsWith(licenceDir + path.sep) || !fs.existsSync(resolvedPath)) {
      throw new NotFoundError('Hospital license document not found');
    }

    return {
      filePath: resolvedPath,
      filename: safeFilename
    };
  }

  /**
   * Create a blood request inside an atomic transaction enforcing max 3 open Critical requests
   * and matching eligible donors automatically.
   */
  async createRequest(hospitalId, rawData, ipAddress = null) {
    const normalizedInput = {
      ...rawData,
      units_needed: rawData?.units_needed ?? rawData?.units
    };

    const parsed = createRequestSchema.safeParse(normalizedInput);
    if (!parsed.success) {
      const firstErr = parsed.error.issues[0];
      throw new ValidationError(firstErr.message, { field: firstErr.path.join('.') });
    }

    const { blood_group, units_needed, urgency, required_by, ward_notes } = parsed.data;

    return await withTransaction(async (client) => {
      // 1. Lock hospital row to serialize concurrent request creation checks
      const hospital = await this.hospitalRepo.lockHospitalForUpdate(hospitalId, client);
      if (!hospital) {
        throw new NotFoundError('Hospital institution record not found');
      }

      // 2. Enforce max 3 open Critical requests per hospital
      if (urgency === 'critical') {
        const openCriticalCount = await this.requestRepo.countOpenCriticalByHospital(
          hospitalId,
          client
        );
        if (openCriticalCount >= 3) {
          throw new ConflictError(
            'Maximum limit of 3 open Critical blood requests reached for your hospital. Please close or fulfill an existing critical request first.'
          );
        }
      }

      // 3. Insert blood request
      const createdRequest = await this.requestRepo.createRequest(
        {
          hospitalId,
          bloodGroup: blood_group,
          unitsNeeded: units_needed,
          urgency,
          requiredBy: new Date(required_by).toISOString(),
          wardNotes: ward_notes || null
        },
        client
      );

      // 4. Automatically discover, score, rank, and notify compatible eligible donors via MatchingService
      const matchResult = await this.matchingService.matchAndNotifyRequest(
        createdRequest,
        hospital,
        { client }
      );

      // 5. Audit log
      await this.auditService.log(
        {
          userId: hospitalId,
          action: 'CREATE_BLOOD_REQUEST',
          entity: 'blood_requests',
          entityId: createdRequest.id,
          newValue: {
            blood_group,
            units_needed,
            urgency,
            required_by: createdRequest.required_by,
            pool_scope: matchResult.pool_scope,
            matched_donors_count: matchResult.matches.length
          },
          ip: ipAddress
        },
        client
      );

      return {
        ...createdRequest,
        pool_scope: matchResult.pool_scope,
        matched_donors_count: matchResult.matches.length,
        matches: matchResult.matches
      };
    });
  }

  /**
   * List requests belonging only to the authenticated hospital
   */
  async listRequests(hospitalId, rawQuery = {}) {
    const cleanQuery = Object.fromEntries(
      Object.entries(rawQuery).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );

    const parsed = listRequestsQuerySchema.safeParse(cleanQuery);
    if (!parsed.success) {
      const firstErr = parsed.error.issues[0];
      throw new ValidationError(firstErr.message, { field: firstErr.path.join('.') });
    }

    const { search, status, urgency, blood_group, sort_by, sort_order, page, limit } = parsed.data;
    const offset = (page - 1) * limit;

    const { items, total } = await this.requestRepo.findRequestsByHospital(hospitalId, {
      search: search || null,
      status: status || null,
      urgency: urgency || null,
      bloodGroup: blood_group || null,
      sortBy: sort_by,
      sortOrder: sort_order.toUpperCase(),
      limit,
      offset
    });

    return {
      requests: items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit))
      }
    };
  }

  /**
   * Retrieve a single blood request owned by this hospital (404 otherwise)
   */
  async getRequestById(requestId, hospitalId) {
    this._assertValidRequestId(requestId);
    const request = await this.requestRepo.findByIdAndHospital(requestId, hospitalId);
    if (!request) {
      throw new NotFoundError('Blood request not found');
    }
    return request;
  }

  /**
   * Retrieve ranked donors matched to a hospital's blood request.
   * Uses privacySerializer to mask phone (03XX-XXX-**89) and omit CNIC/email/exact DOB
   * unless match status is 'accepted' or 'donated'.
   * Logs 'CONTACT_REVEALED' in audit_logs whenever an accepted donor's phone is revealed.
   */
  async getRequestMatches(requestId, hospitalId, ipAddress = null) {
    await this.getRequestById(requestId, hospitalId);
    const matches = await this.requestRepo.getMatchesForRequest(requestId, hospitalId);

    const revealedMatches = matches.filter((m) => m.status === 'accepted');
    for (const m of revealedMatches) {
      await this.auditService.log({
        userId: hospitalId,
        action: 'CONTACT_REVEALED',
        entity: 'request_matches',
        entityId: m.match_id,
        newValue: {
          request_id: requestId,
          donor_id: m.donor_id,
          hospital_id: hospitalId,
          revealed_to_hospital: true
        },
        ip: ipAddress
      });
    }

    return matches.map((m) => serializeMatchedDonorForHospital(m));
  }

  /**
   * Explicitly reveal full contact details (phone, email, cnic, dob) for an accepted donor match
   * and log a 'CONTACT_REVEALED' security audit entry. Rejects with 403/409 if not yet accepted.
   */
  async revealMatchContact(requestId, matchId, hospitalId, ipAddress = null) {
    this._assertValidRequestId(requestId);
    if (!uuidSchema.safeParse(matchId).success) {
      throw new NotFoundError('Match record not found');
    }

    const match = await this.requestRepo.findMatchForHospital(requestId, matchId, hospitalId);
    if (!match) {
      throw new NotFoundError('Blood request match not found');
    }

    if (match.status !== 'accepted' && match.status !== 'donated') {
      throw new ConflictError(
        'Donor contact details remain strictly confidential until the donor accepts the match'
      );
    }

    await this.auditService.log({
      userId: hospitalId,
      action: 'CONTACT_REVEALED',
      entity: 'request_matches',
      entityId: match.match_id,
      newValue: {
        request_id: requestId,
        donor_id: match.donor_id,
        hospital_id: hospitalId,
        revealed_to_hospital: true
      },
      ip: ipAddress
    });

    return serializeMatchedDonorForHospital(match);
  }

  /**
   * Mark a donation completed for a matched donor inside an atomic transaction:
   * - Insert donation (trigger sets donor cooldown, match = 'donated', increments request units_fulfilled & marks 'fulfilled' if target met)
   * - Increment hospital blood_inventory
   * - Send notification to donor
   */
  async recordDonation(requestId, hospitalId, rawData, ipAddress = null) {
    this._assertValidRequestId(requestId);

    const parsed = recordDonationSchema.safeParse(rawData);
    if (!parsed.success) {
      const firstErr = parsed.error.issues[0];
      throw new ValidationError(firstErr.message, { field: firstErr.path.join('.') });
    }

    const { match_id, units } = parsed.data;

    return await withTransaction(async (client) => {
      // 1. Lock and verify ownership of request (consistent lock order: blood_requests -> request_matches)
      const request = await this.requestRepo.findByIdAndHospital(
        requestId,
        hospitalId,
        client,
        true
      );
      if (!request) {
        throw new NotFoundError('Blood request not found');
      }

      // 2. Lock match record and verify state
      const match = await this.requestRepo.findMatchForRequestUpdate(match_id, requestId, client);
      if (!match) {
        throw new NotFoundError('Matched donor record not found for this blood request');
      }

      if (match.status === 'donated') {
        throw new ConflictError('A verified donation has already been recorded for this match');
      }

      if (match.status === 'declined' || match.status === 'no_response') {
        throw new ConflictError(
          `Cannot record donation because match status is '${match.status}'`
        );
      }

      // If match was pre-allocated via acceptMatch, allow fulfilled status and release 1 reserved unit before trigger re-adds it
      const wasPreAllocated = match.status === 'accepted' && request.units_fulfilled > 0;
      if (request.status !== 'open' && !(request.status === 'fulfilled' && wasPreAllocated)) {
        throw new ConflictError(
          `Cannot record a donation for a request with status '${request.status}'`
        );
      }

      const effectiveFulfilled = wasPreAllocated
        ? Math.max(0, request.units_fulfilled - 1)
        : request.units_fulfilled;

      if (effectiveFulfilled + units > request.units_needed) {
        throw new ValidationError(
          `Donation units (${units}) exceed remaining units needed (${request.units_needed - effectiveFulfilled}).`,
          { field: 'units' }
        );
      }

      if (wasPreAllocated) {
        await client.query(
          `UPDATE blood_requests SET units_fulfilled = $1, status = 'open' WHERE id = $2;`,
          [effectiveFulfilled, requestId]
        );
      }

      // 3. Insert donation (DB trigger updates donor, match = donated, and request units_fulfilled/status)
      const donation = await this.requestRepo.createDonation(
        {
          matchId: match_id,
          units,
          verifiedBy: hospitalId
        },
        client
      );

      // 4. Increase hospital blood inventory for the requested blood group
      const updatedInventory = await this.hospitalRepo.incrementInventory(
        hospitalId,
        request.blood_group,
        units,
        client
      );

      // 5. Notify donor of verified life-saving donation
      await this.notificationRepo.createNotification(
        match.donor_id,
        `Thank you for saving a life! ${request.hospital_name} verified your donation of ${units} unit(s) of ${request.blood_group}. Your 90-day clinical cooldown is now active.`,
        client
      );

      // 6. Audit log
      await this.auditService.log(
        {
          userId: hospitalId,
          action: 'RECORD_DONATION',
          entity: 'donations',
          entityId: donation.id,
          newValue: {
            request_id: requestId,
            match_id,
            donor_id: match.donor_id,
            blood_group: request.blood_group,
            units
          },
          ip: ipAddress
        },
        client
      );

      // 7. Re-read updated request post-trigger
      const updatedRequest = await this.requestRepo.findByIdAndHospital(
        requestId,
        hospitalId,
        client
      );

      return {
        donation,
        request: updatedRequest,
        inventory: updatedInventory
      };
    });
  }

  /**
   * Close an open blood request without penalty
   */
  async closeRequest(requestId, hospitalId, ipAddress = null) {
    this._assertValidRequestId(requestId);

    return await withTransaction(async (client) => {
      const request = await this.requestRepo.findByIdAndHospital(
        requestId,
        hospitalId,
        client,
        true
      );
      if (!request) {
        throw new NotFoundError('Blood request not found');
      }

      if (request.status !== 'open') {
        throw new ConflictError(
          `Only open requests can be closed (current status: '${request.status}')`
        );
      }

      const updated = await this.requestRepo.updateStatus(requestId, hospitalId, 'closed', client);

      await this.auditService.log(
        {
          userId: hospitalId,
          action: 'CLOSE_BLOOD_REQUEST',
          entity: 'blood_requests',
          entityId: requestId,
          oldValue: { status: request.status },
          newValue: { status: 'closed' },
          ip: ipAddress
        },
        client
      );

      return updated;
    });
  }

  /**
   * Cancel an open blood request: updates status to 'cancelled', reduces hospital trust_score, and writes audit log
   */
  async cancelRequest(requestId, hospitalId, rawData = {}, ipAddress = null) {
    this._assertValidRequestId(requestId);

    const parsed = cancelRequestSchema.safeParse(rawData);
    if (!parsed.success) {
      const firstErr = parsed.error.issues[0];
      throw new ValidationError(firstErr.message, { field: firstErr.path.join('.') });
    }

    const reason = parsed.data.reason || 'Cancelled by hospital';

    return await withTransaction(async (client) => {
      const hospital = await this.hospitalRepo.lockHospitalForUpdate(hospitalId, client);
      const request = await this.requestRepo.findByIdAndHospital(
        requestId,
        hospitalId,
        client,
        true
      );

      if (!request) {
        throw new NotFoundError('Blood request not found');
      }

      if (request.status !== 'open') {
        throw new ConflictError(
          `Only open requests can be cancelled (current status: '${request.status}')`
        );
      }

      const updatedRequest = await this.requestRepo.updateStatus(
        requestId,
        hospitalId,
        'cancelled',
        client
      );

      // Deduct 5 trust score points on manual cancellation of active dispatch
      const trustResult = await this.hospitalRepo.adjustTrustScore(hospitalId, -5, client);

      await this.auditService.log(
        {
          userId: hospitalId,
          action: 'CANCEL_BLOOD_REQUEST',
          entity: 'blood_requests',
          entityId: requestId,
          oldValue: {
            status: request.status,
            trust_score: hospital.trust_score
          },
          newValue: {
            status: 'cancelled',
            trust_score: trustResult.trust_score,
            reason
          },
          ip: ipAddress
        },
        client
      );

      return {
        request: updatedRequest,
        trust_score: trustResult.trust_score
      };
    });
  }

  /**
   * Notify next batch of uncontacted compatible donors for an owned blood request
   */
  async notifyNextBatch(requestId, hospitalId, rawData = {}, ipAddress = null) {
    await this.getRequestById(requestId, hospitalId);

    const batchSchema = z.object({
      batch_size: z.coerce.number().int().min(1).max(20).optional(),
      mark_no_response_hours: z.coerce.number().int().min(0).max(168).optional()
    });
    const parsed = batchSchema.safeParse(rawData);
    if (!parsed.success) {
      const firstErr = parsed.error.issues[0];
      throw new ValidationError(firstErr.message, { field: firstErr.path.join('.') });
    }

    return this.matchingService.notifyNextBatch(requestId, {
      batchSize: parsed.data.batch_size ?? null,
      markNoResponseOlderThanHours: parsed.data.mark_no_response_hours ?? null,
      actorUserId: hospitalId,
      ipAddress
    });
  }

  /**
   * Get hospital blood stock inventory across all 8 groups
   */
  async getInventory(hospitalId) {
    return this.hospitalRepo.getInventory(hospitalId);
  }

  /**
   * Update hospital blood stock inventory (single item or batch)
   */
  async updateInventory(hospitalId, rawData, ipAddress = null) {
    const parsed = updateInventorySchema.safeParse(rawData);
    if (!parsed.success) {
      const firstErr = parsed.error.issues[0];
      throw new ValidationError(firstErr.message, { field: firstErr.path.join('.') });
    }

    const items = 'items' in parsed.data ? parsed.data.items : [parsed.data];

    return await withTransaction(async (client) => {
      for (const item of items) {
        await this.hospitalRepo.upsertInventoryItem(
          hospitalId,
          item.blood_group,
          item.units_available,
          client
        );
      }

      await this.auditService.log(
        {
          userId: hospitalId,
          action: 'UPDATE_INVENTORY',
          entity: 'blood_inventory',
          entityId: hospitalId,
          newValue: { updated_items: items },
          ip: ipAddress
        },
        client
      );

      return this.hospitalRepo.getInventory(hospitalId, client);
    });
  }
}

export const hospitalService = new HospitalService();
