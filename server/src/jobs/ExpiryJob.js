import cron from 'node-cron';
import { withTransaction } from '../../config/db.js';
import { env } from '../../config/env.js';
import { expiryRepository } from '../repositories/ExpiryRepository.js';
import { notificationRepository } from '../repositories/NotificationRepository.js';
import { auditService, resolveAuditService } from '../services/AuditService.js';
import { matchingService } from '../services/MatchingService.js';
import { logger } from '../utils/logger.js';

/**
 * ExpiryJob runs every minute via node-cron (and can be invoked manually via runOnce())
 * inside a single atomic transaction protected by PostgreSQL transaction advisory locking:
 *  1. Marks overdue open blood requests as 'expired', sets their notified matches to 'no_response',
 *     recalculates affected donor response_rate, writes 'system' audit logs, and notifies hospitals.
 *  2. Marks active open requests' stale notified matches as 'no_response' after configurable response
 *     windows (30m critical, 120m default), recalculates response_rate, and triggers next-batch matching.
 */
export class ExpiryJob {
  constructor(
    expRepo = expiryRepository,
    notifRepo = notificationRepository,
    auditSvc = auditService,
    matchSvc = matchingService
  ) {
    this.expiryRepo = expRepo;
    this.notificationRepo = notifRepo;
    this.auditService = resolveAuditService(auditSvc);
    this.matchingService = matchSvc;
    this.task = null;
    this.isRunning = false;
  }

  /**
   * Execute one full expiration and escalation sweep atomically.
   * Safe across multiple application instances via pg_try_advisory_xact_lock.
   */
  async runOnce() {
    if (this.isRunning) {
      return { executed: false, reason: 'already_running_in_process' };
    }

    this.isRunning = true;
    try {
      return await withTransaction(async (client) => {
        // 1. Acquire transaction-level PostgreSQL advisory lock (multi-instance mutex)
        const lockAcquired = await this.expiryRepo.tryAcquireAdvisoryLock(client);
        if (!lockAcquired) {
          return { executed: false, reason: 'advisory_lock_held' };
        }

        // 2. Expire open requests whose required_by deadline has passed
        const expiredRequests = await this.expiryRepo.expireOverdueRequests(client);
        const expiredRequestIds = expiredRequests.map((r) => r.id);

        const expiredNoResponseMatches =
          await this.expiryRepo.markMatchesNoResponseForRequests(expiredRequestIds, client);

        // Group closed matches per expired request for accurate audit counts
        const noResponseCountByReq = new Map();
        for (const m of expiredNoResponseMatches) {
          noResponseCountByReq.set(
            m.request_id,
            (noResponseCountByReq.get(m.request_id) || 0) + 1
          );
        }

        for (const req of expiredRequests) {
          await this.auditService.log(
            {
              userId: null,
              action: 'REQUEST_EXPIRED',
              entity: 'blood_requests',
              entityId: req.id,
              oldValue: {
                status: 'open',
                units_fulfilled: req.units_fulfilled,
                required_by: req.required_by
              },
              newValue: {
                actor: 'system',
                status: 'expired',
                no_response_matches_count: noResponseCountByReq.get(req.id) || 0
              },
              ip: 'system'
            },
            client
          );

          await this.notificationRepo.createNotification(
            req.hospital_id,
            `Emergency ${req.blood_group} blood request expired past its deadline (${req.units_fulfilled}/${req.units_needed} unit(s) fulfilled).`,
            client
          );
        }

        // Notify donors whose notified match closed due to request expiry
        for (const m of expiredNoResponseMatches) {
          await this.notificationRepo.createNotification(
            m.donor_id,
            `Emergency blood match has closed because the hospital request expired.`,
            client
          );
        }

        // 3. Time out stale 'notified' matches on active open requests and notify next batch
        const windowSettings = await this.expiryRepo.getResponseWindowSettings(client);
        const timedOutMatches = await this.expiryRepo.timeoutStaleNotifiedMatches(
          windowSettings,
          client
        );

        // Collect affected donors from BOTH expiry and active response-window timeouts
        const affectedDonorIds = [
          ...expiredNoResponseMatches.map((m) => m.donor_id),
          ...timedOutMatches.map((m) => m.donor_id)
        ];

        const updatedRates = await this.expiryRepo.recalculateDonorResponseRates(
          affectedDonorIds,
          client
        );

        // Group timed-out matches per active request for batch escalation
        const timedOutByRequest = new Map();
        for (const tm of timedOutMatches) {
          if (!timedOutByRequest.has(tm.request_id)) {
            timedOutByRequest.set(tm.request_id, {
              urgency: tm.urgency,
              count: 0
            });
          }
          timedOutByRequest.get(tm.request_id).count += 1;
        }

        let nextBatchNotifiedCount = 0;
        for (const [reqId, info] of timedOutByRequest.entries()) {
          const appliedWindow =
            info.urgency === 'critical'
              ? windowSettings.criticalWindowMinutes
              : windowSettings.defaultWindowMinutes;

          await this.auditService.log(
            {
              userId: null,
              action: 'MATCH_RESPONSE_TIMEOUT',
              entity: 'blood_requests',
              entityId: reqId,
              newValue: {
                actor: 'system',
                timed_out_matches_count: info.count,
                window_minutes: appliedWindow
              },
              ip: 'system'
            },
            client
          );

          const batchRes = await this.matchingService.notifyNextBatch(reqId, {
            actorUserId: 'system',
            ipAddress: 'system',
            client
          });
          nextBatchNotifiedCount += batchRes.newly_notified_count || 0;
        }

        return {
          executed: true,
          expiredRequestsCount: expiredRequests.length,
          expiredMatchesNoResponseCount: expiredNoResponseMatches.length,
          timedOutRequestsEscalatedCount: timedOutByRequest.size,
          timedOutMatchesCount: timedOutMatches.length,
          nextBatchNotifiedCount,
          updatedDonorResponseRatesCount: updatedRates.length
        };
      });
    } finally {
      this.isRunning = false;
    }
  }

  /**
   * Schedule ExpiryJob to run every minute in Asia/Karachi timezone
   */
  start() {
    if (this.task) {
      return this.task;
    }

    this.task = cron.schedule(
      '* * * * *',
      async () => {
        try {
          const summary = await this.runOnce();
          if (
            summary.executed &&
            (summary.expiredRequestsCount > 0 || summary.timedOutMatchesCount > 0)
          ) {
            logger.info('ExpiryJob sweep completed', summary);
          }
        } catch (err) {
          logger.error('ExpiryJob sweep failed:', err);
        }
      },
      {
        timezone: env.TZ || 'Asia/Karachi'
      }
    );

    logger.info(`ExpiryJob scheduled every minute (timezone: ${env.TZ || 'Asia/Karachi'})`);
    return this.task;
  }

  /**
   * Stop scheduled cron job gracefully during shutdown
   */
  stop() {
    if (this.task) {
      this.task.stop();
      this.task = null;
      logger.info('ExpiryJob stopped.');
    }
  }
}

export const expiryJob = new ExpiryJob();
