import { withTransaction } from '../../config/db.js';
import { matchingRepository } from '../repositories/MatchingRepository.js';
import { notificationRepository } from '../repositories/NotificationRepository.js';
import { auditService, resolveAuditService } from './AuditService.js';
import { NotFoundError, ConflictError } from '../exceptions/index.js';

export const DEFAULT_MATCHING_WEIGHTS = Object.freeze({
  exactGroupBonus: 40,
  sameCityBonus: 25,
  nearbyCityBonus: 10,
  recencyWeight: 20,
  responseRateWeight: 15,
  recentNotificationPenalty: 15,
  recentDeclinePenalty: 10,
  topN: 5,
  criticalTopN: 10
});

/**
 * MatchingService encapsulates DonorNexa's emergency donor compatibility,
 * clinical eligibility filtering, explainable scoring, fairness throttling,
 * critical-request pool widening, and batch escalation logic.
 *
 * Scoring Formula (configurable via `settings` table):
 *   Score = max(0,
 *     exactGroupBonus
 *     + locationBonus (sameCityBonus or nearbyCityBonus in widened critical pool)
 *     + (min(daysSinceLastDonation, 180) / 180) * recencyWeight
 *     + (responseRate / 100) * responseRateWeight
 *     - recentNotificationPenalty (if notified in last 24h)
 *     - recentDeclinePenalty (if declined recently)
 *   )
 */
export class MatchingService {
  constructor(
    matchRepo = matchingRepository,
    notifRepo = notificationRepository,
    auditSvc = auditService
  ) {
    this.matchingRepo = matchRepo;
    this.notificationRepo = notifRepo;
    this.auditService = resolveAuditService(auditSvc);

    // Data-driven compatibility maps loaded from blood_compatibility table
    this.donorToRecipients = new Map();
    this.recipientToDonors = new Map();
    this.compatibilityLoaded = false;
  }

  /**
   * Populate in-memory compatibility Maps from { donor_group, recipient_group } rows.
   * Uses Map<string, Set<string>> with zero hardcoded blood-group if/else chains.
   */
  setCompatibilityMatrix(pairs = []) {
    const donorMap = new Map();
    const recipientMap = new Map();

    for (const row of pairs) {
      const donor = row.donor_group;
      const recipient = row.recipient_group;
      if (!donor || !recipient) continue;

      if (!donorMap.has(donor)) donorMap.set(donor, new Set());
      donorMap.get(donor).add(recipient);

      if (!recipientMap.has(recipient)) recipientMap.set(recipient, new Set());
      recipientMap.get(recipient).add(donor);
    }

    this.donorToRecipients = donorMap;
    this.recipientToDonors = recipientMap;
    this.compatibilityLoaded = pairs.length > 0;
  }

  /**
   * Load blood_compatibility table into Map at server startup
   */
  async loadCompatibilityMap(client = undefined) {
    const pairs = await this.matchingRepo.getCompatibilityPairs(client);
    this.setCompatibilityMatrix(pairs);
    return {
      pairsCount: pairs.length,
      donorGroupsCount: this.donorToRecipients.size,
      recipientGroupsCount: this.recipientToDonors.size
    };
  }

  /**
   * Lazy-load compatibility matrix on demand if startup hook hasn't run (e.g., Supertest imports)
   */
  async ensureCompatibilityLoaded(client = undefined) {
    if (!this.compatibilityLoaded) {
      await this.loadCompatibilityMap(client);
    }
  }

  /**
   * Data-driven ABO/Rh compatibility check in O(1)
   */
  canDonate(donorGroup, recipientGroup) {
    return Boolean(this.donorToRecipients.get(donorGroup)?.has(recipientGroup));
  }

  /**
   * Return all compatible donor blood groups for a recipient blood group
   */
  compatibleDonorGroups(recipientGroup) {
    return Array.from(this.recipientToDonors.get(recipientGroup) || []);
  }

  /**
   * Parse configurable scoring weights and Top-N thresholds from settings
   */
  buildWeightsConfig(settingsMap = {}) {
    const num = (key, fallback) => {
      const parsed = Number(settingsMap[key]);
      return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
    };

    const topN = Math.max(1, Math.floor(num('top_n', DEFAULT_MATCHING_WEIGHTS.topN)));
    const criticalTopN = Math.max(
      topN,
      Math.floor(num('critical_top_n', Math.max(topN * 2, DEFAULT_MATCHING_WEIGHTS.criticalTopN)))
    );

    return {
      exactGroupBonus: num('match_weight_exact_group', DEFAULT_MATCHING_WEIGHTS.exactGroupBonus),
      sameCityBonus: num('match_weight_same_city', DEFAULT_MATCHING_WEIGHTS.sameCityBonus),
      nearbyCityBonus: num('match_weight_nearby_city', DEFAULT_MATCHING_WEIGHTS.nearbyCityBonus),
      recencyWeight: num('match_weight_recency', DEFAULT_MATCHING_WEIGHTS.recencyWeight),
      responseRateWeight: num(
        'match_weight_response_rate',
        DEFAULT_MATCHING_WEIGHTS.responseRateWeight
      ),
      recentNotificationPenalty: num(
        'match_penalty_recent_notification_24h',
        DEFAULT_MATCHING_WEIGHTS.recentNotificationPenalty
      ),
      recentDeclinePenalty: num(
        'match_penalty_recent_decline',
        DEFAULT_MATCHING_WEIGHTS.recentDeclinePenalty
      ),
      topN,
      criticalTopN
    };
  }

  /**
   * Compute explainable suitability score for a single eligible donor candidate
   */
  scoreCandidate(donor, requestContext, weights = DEFAULT_MATCHING_WEIGHTS) {
    const reasons = [];

    // 1. Exact blood group bonus
    const isExactGroup = donor.blood_group === requestContext.bloodGroup;
    const exactGroupBonus = isExactGroup ? weights.exactGroupBonus : 0;
    if (isExactGroup) {
      reasons.push(`Exact blood group match (${donor.blood_group}): +${exactGroupBonus}`);
    } else {
      reasons.push(`Compatible blood group (${donor.blood_group} -> ${requestContext.bloodGroup}): +0`);
    }

    // 2. Geographic proximity bonus (same city vs nearby same-province city in widened critical pool)
    const isSameCity = Number(donor.city_id) === Number(requestContext.hospitalCityId);
    const isSameProvince =
      Boolean(requestContext.hospitalProvince) &&
      donor.province === requestContext.hospitalProvince;

    let locationBonus = 0;
    if (isSameCity) {
      locationBonus = weights.sameCityBonus;
      reasons.push(`Same city (${donor.city_name || donor.city_id}): +${locationBonus}`);
    } else if (requestContext.urgency === 'critical' && isSameProvince) {
      locationBonus = weights.nearbyCityBonus;
      reasons.push(`Nearby regional city (${donor.city_name || donor.province}): +${locationBonus}`);
    } else {
      reasons.push(`Cross-region donor: +0`);
    }

    // 3. Clinical rest / recency component: min(daysSinceLastDonation, 180) / 180 * recencyWeight
    const effectiveDays =
      donor.days_since_last_donation === null || donor.days_since_last_donation === undefined
        ? 180
        : Math.max(0, Number(donor.days_since_last_donation));
    const cappedDays = Math.min(effectiveDays, 180);
    const recencyScore = Number(((cappedDays / 180) * weights.recencyWeight).toFixed(2));
    reasons.push(`Donor rest (${cappedDays}/180 days): +${recencyScore}`);

    // 4. Donor responsiveness component: (response_rate / 100) * responseRateWeight
    const responseRatePct = Math.max(0, Math.min(100, Number(donor.response_rate ?? 100)));
    const responseRateScore = Number(
      ((responseRatePct / 100) * weights.responseRateWeight).toFixed(2)
    );
    reasons.push(`Response rate (${responseRatePct}%): +${responseRateScore}`);

    // 5. Fairness penalties to prevent donor fatigue
    const notified24h =
      Number(donor.recent_matches_24h || 0) > 0 ||
      Number(donor.recent_notifications_24h || 0) > 0;
    const declinedRecently = Number(donor.recent_declines_7d || 0) > 0;

    const recentNotificationPenalty = notified24h ? weights.recentNotificationPenalty : 0;
    if (notified24h) {
      reasons.push(`24h notification fatigue penalty: -${recentNotificationPenalty}`);
    }

    const recentDeclinePenalty = declinedRecently ? weights.recentDeclinePenalty : 0;
    if (declinedRecently) {
      reasons.push(`Recent decline fairness penalty: -${recentDeclinePenalty}`);
    }

    const rawTotal =
      exactGroupBonus +
      locationBonus +
      recencyScore +
      responseRateScore -
      recentNotificationPenalty -
      recentDeclinePenalty;

    const finalScore = Math.max(0, Number(rawTotal.toFixed(2)));

    return {
      donor_id: donor.donor_id,
      donor_name: donor.donor_name,
      blood_group: donor.blood_group,
      city_id: donor.city_id,
      city_name: donor.city_name,
      province: donor.province,
      score: finalScore,
      breakdown: {
        exactGroupBonus,
        locationBonus,
        recencyScore,
        responseRateScore,
        recentNotificationPenalty: -recentNotificationPenalty,
        recentDeclinePenalty: -recentDeclinePenalty,
        rawTotal: Number(rawTotal.toFixed(2)),
        finalScore,
        reasons
      }
    };
  }

  /**
   * Rank a list of eligible donor records deterministically by score DESC
   */
  rankCandidates(candidates, requestContext, weights = DEFAULT_MATCHING_WEIGHTS) {
    const scored = candidates.map((donor) =>
      this.scoreCandidate(donor, requestContext, weights)
    );

    scored.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.breakdown.responseRateScore !== a.breakdown.responseRateScore) {
        return b.breakdown.responseRateScore - a.breakdown.responseRateScore;
      }
      return String(a.donor_id).localeCompare(String(b.donor_id));
    });

    return scored;
  }

  /**
   * Discover, score, sort, insert request_matches (status='notified'), and send notifications
   * for a blood request (used on creation or batch escalation).
   */
  async matchAndNotifyRequest(
    request,
    hospital,
    { batchSize = null, client = undefined } = {}
  ) {
    await this.ensureCompatibilityLoaded(client);

    const settingsMap = await this.matchingRepo.getMatchingSettings(client);
    const weights = this.buildWeightsConfig(settingsMap);

    const compatibleGroups = this.compatibleDonorGroups(request.blood_group);
    if (compatibleGroups.length === 0) {
      return {
        pool_scope: 'none',
        limit_applied: 0,
        total_candidates_evaluated: 0,
        matches: []
      };
    }

    const isCritical = request.urgency === 'critical';
    // Critical widens pool to all compatible groups across all/nearby cities and increases N
    const restrictToCity = !isCritical;
    const effectiveLimit = batchSize ?? (isCritical ? weights.criticalTopN : weights.topN);
    const poolScope = isCritical ? 'widened_all_cities' : 'local_city';

    const rawCandidates = await this.matchingRepo.findEligibleCandidates(
      {
        compatibleGroups,
        hospitalCityId: hospital.city_id,
        restrictToCity,
        requestId: request.id
      },
      client
    );

    const ranked = this.rankCandidates(
      rawCandidates,
      {
        bloodGroup: request.blood_group,
        hospitalCityId: hospital.city_id,
        hospitalProvince: hospital.province || null,
        urgency: request.urgency
      },
      weights
    );

    const selected = ranked.slice(0, effectiveLimit);
    const createdMatches = [];

    for (const candidate of selected) {
      const insertedMatch = await this.matchingRepo.insertNotifiedMatch(
        {
          requestId: request.id,
          donorId: candidate.donor_id,
          score: candidate.score
        },
        client
      );

      if (insertedMatch) {
        await this.notificationRepo.createNotification(
          candidate.donor_id,
          `${request.urgency.toUpperCase()} Blood Alert: ${hospital.hospital_name} urgently requires ${request.blood_group} blood (${request.units_needed} unit${request.units_needed > 1 ? 's' : ''}). Check Matched Requests to respond.`,
          client
        );

        createdMatches.push({
          match_id: insertedMatch.id,
          ...candidate
        });
      }
    }

    return {
      pool_scope: poolScope,
      limit_applied: effectiveLimit,
      total_candidates_evaluated: ranked.length,
      matches: createdMatches
    };
  }

  /**
   * Escalation helper: optionally marks stale 'notified' rows as 'no_response' and
   * notifies the next Top-N uncontacted eligible compatible donors for an open request.
   */
  async notifyNextBatch(
    requestId,
    {
      batchSize = null,
      markNoResponseOlderThanHours = null,
      actorUserId = null,
      ipAddress = null,
      client = null
    } = {}
  ) {
    const run = async (txClient) => {
      const reqData = await this.matchingRepo.getRequestWithHospital(requestId, txClient);
      if (!reqData) {
        throw new NotFoundError('Blood request not found');
      }

      if (reqData.status !== 'open') {
        throw new ConflictError(
          `Cannot notify next batch because request status is '${reqData.status}'`
        );
      }

      let markedNoResponseCount = 0;
      if (
        markNoResponseOlderThanHours !== null &&
        Number(markNoResponseOlderThanHours) >= 0
      ) {
        const timedOut = await this.matchingRepo.markTimedOutMatchesAsNoResponse(
          requestId,
          Number(markNoResponseOlderThanHours),
          txClient
        );
        markedNoResponseCount = timedOut.length;
      }

      const result = await this.matchAndNotifyRequest(
        reqData,
        {
          hospital_name: reqData.hospital_name,
          city_id: reqData.hospital_city_id,
          province: reqData.hospital_province
        },
        { batchSize, client: txClient }
      );

      await this.auditService.log(
        {
          userId: actorUserId === 'system' ? null : actorUserId || reqData.hospital_id,
          action: 'NOTIFY_NEXT_BATCH',
          entity: 'blood_requests',
          entityId: requestId,
          newValue: {
            actor: actorUserId === 'system' ? 'system' : 'hospital',
            marked_no_response_count: markedNoResponseCount,
            newly_notified_count: result.matches.length,
            pool_scope: result.pool_scope
          },
          ip: ipAddress
        },
        txClient
      );

      return {
        request_id: requestId,
        marked_no_response_count: markedNoResponseCount,
        newly_notified_count: result.matches.length,
        pool_scope: result.pool_scope,
        matches: result.matches
      };
    };

    if (client) {
      return run(client);
    }
    return withTransaction(run);
  }
}

export const matchingService = new MatchingService();
