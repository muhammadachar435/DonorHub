import { z } from 'zod';
import { withTransaction } from '../../config/db.js';
import { allocationRepository } from '../repositories/AllocationRepository.js';
import { auditService, resolveAuditService } from './AuditService.js';
import { notificationRepository } from '../repositories/NotificationRepository.js';
import { PG_UUID_REGEX } from '../utils/sanitize.js';
import {
  NotFoundError,
  ForbiddenError,
  ConflictError
} from '../exceptions/index.js';

const uuidSchema = z.string().regex(PG_UUID_REGEX, 'Invalid UUID format');

/**
 * AllocationService handles race-condition-safe atomic allocation of donor acceptances
 * to blood requests using consistent pessimistic row-level locking (SELECT ... FOR UPDATE).
 */
export class AllocationService {
  constructor(
    allocRepo = allocationRepository,
    auditSvc = auditService,
    notifRepo = notificationRepository
  ) {
    this.allocRepo = allocRepo;
    this.auditService = resolveAuditService(auditSvc);
    this.notificationRepo = notifRepo;
  }

  /**
   * Atomically allocate a donor match acceptance inside a database transaction:
   * 1. Resolve request_id, then lock blood_requests row FIRST (consistent lock order).
   * 2. Lock request_matches row SECOND.
   * 3. Validate donor ownership, notified status, request open + non-expired + units capacity.
   * 4. Set match='accepted', increment units_fulfilled, mark request='fulfilled' if full
   *    (closing remaining 'notified' matches as 'no_response').
   * 5. Write audit_logs (old/new values + IP) and notify the requesting hospital.
   */
  async acceptMatch(matchId, donorUserId, ipAddress = null) {
    if (!uuidSchema.safeParse(matchId).success) {
      throw new NotFoundError('Emergency match record not found.');
    }

    return await withTransaction(async (client) => {
      // Resolve parent request_id so lock acquisition order is always: blood_requests -> request_matches
      const requestId = await this.allocRepo.findRequestIdForMatch(matchId, client);
      if (!requestId) {
        throw new NotFoundError('Emergency match record not found.');
      }

      // Lock 1: Parent blood_requests row (serializes concurrent accepts on the same request)
      const request = await this.allocRepo.lockRequestForUpdate(requestId, client);
      if (!request) {
        throw new NotFoundError('Associated blood request not found.');
      }

      // Lock 2: Target request_matches row
      const match = await this.allocRepo.lockMatchForUpdate(matchId, client);
      if (!match) {
        throw new NotFoundError('Emergency match record not found.');
      }

      // Ownership check: verify match belongs to this donor
      if (match.donor_id !== donorUserId) {
        throw new ForbiddenError('You do not have permission to respond to this match.');
      }

      // Capacity & request status checks (checked AFTER acquiring FOR UPDATE lock)
      if (
        request.status === 'fulfilled' ||
        Number(request.units_fulfilled) >= Number(request.units_needed)
      ) {
        throw new ConflictError('Request already fulfilled');
      }

      if (request.status !== 'open') {
        throw new ConflictError(
          `Request is ${request.status} and is no longer accepting donors.`
        );
      }

      if (new Date(request.required_by).getTime() <= Date.now()) {
        throw new ConflictError('Request deadline has expired.');
      }

      // Match state check
      if (match.status !== 'notified') {
        throw new ConflictError(
          `Cannot accept match because current status is '${match.status}'.`
        );
      }

      // Perform atomic updates
      const updatedMatch = await this.allocRepo.markMatchAccepted(matchId, client);

      const prevUnitsFulfilled = Number(request.units_fulfilled);
      const unitsNeeded = Number(request.units_needed);
      const newUnitsFulfilled = prevUnitsFulfilled + 1;
      const isNowFulfilled = newUnitsFulfilled >= unitsNeeded;
      const newRequestStatus = isNowFulfilled ? 'fulfilled' : 'open';

      const updatedRequest = await this.allocRepo.incrementRequestFulfilled(
        request.id,
        newUnitsFulfilled,
        newRequestStatus,
        client
      );

      let closedRemainingCount = 0;
      if (isNowFulfilled) {
        const closedMatches = await this.allocRepo.closeRemainingNotifiedMatches(
          request.id,
          matchId,
          client
        );
        closedRemainingCount = closedMatches.length;
      }

      // Write audit_logs entry for atomic acceptance & allocation
      await this.auditService.log(
        {
          userId: donorUserId,
          action: 'ACCEPT_MATCH',
          entity: 'request_matches',
          entityId: matchId,
          oldValue: {
            match_status: match.status,
            request_id: request.id,
            request_status: request.status,
            units_fulfilled: prevUnitsFulfilled
          },
          newValue: {
            match_status: 'accepted',
            request_id: request.id,
            request_status: newRequestStatus,
            units_fulfilled: newUnitsFulfilled,
            closed_remaining_notified_count: closedRemainingCount
          },
          ip: ipAddress
        },
        client
      );

      if (isNowFulfilled) {
        await this.auditService.log(
          {
            userId: donorUserId,
            action: 'REQUEST_FULFILLED',
            entity: 'blood_requests',
            entityId: request.id,
            oldValue: {
              status: request.status,
              units_fulfilled: prevUnitsFulfilled
            },
            newValue: {
              status: 'fulfilled',
              units_fulfilled: newUnitsFulfilled,
              closed_remaining_notified_count: closedRemainingCount
            },
            ip: ipAddress
          },
          client
        );
      }

      // Notify requesting hospital
      await this.notificationRepo.createNotification(
        request.hospital_id,
        `Donor ${match.donor_name} (${match.donor_blood_group}) accepted your ${request.blood_group} emergency request (${newUnitsFulfilled}/${unitsNeeded} unit(s) allocated). View Request Details to coordinate.`,
        client
      );

      return {
        ...updatedMatch,
        request: updatedRequest,
        closed_remaining_notified_count: closedRemainingCount
      };
    });
  }
}

export const allocationService = new AllocationService();
