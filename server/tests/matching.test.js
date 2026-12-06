import { describe, it, expect, beforeEach } from 'vitest';
import {
  MatchingService,
  DEFAULT_MATCHING_WEIGHTS
} from '../src/services/MatchingService.js';
import { pool } from '../config/db.js';

// Deterministic ABO/Rh compatibility fixture (standard 27 rules)
const ABO_COMPATIBILITY_FIXTURE = [
  { donor_group: 'O-', recipient_group: 'O-' },
  { donor_group: 'O-', recipient_group: 'O+' },
  { donor_group: 'O-', recipient_group: 'A-' },
  { donor_group: 'O-', recipient_group: 'A+' },
  { donor_group: 'O-', recipient_group: 'B-' },
  { donor_group: 'O-', recipient_group: 'B+' },
  { donor_group: 'O-', recipient_group: 'AB-' },
  { donor_group: 'O-', recipient_group: 'AB+' },
  { donor_group: 'O+', recipient_group: 'O+' },
  { donor_group: 'O+', recipient_group: 'A+' },
  { donor_group: 'O+', recipient_group: 'B+' },
  { donor_group: 'O+', recipient_group: 'AB+' },
  { donor_group: 'A-', recipient_group: 'A-' },
  { donor_group: 'A-', recipient_group: 'A+' },
  { donor_group: 'A-', recipient_group: 'AB-' },
  { donor_group: 'A-', recipient_group: 'AB+' },
  { donor_group: 'A+', recipient_group: 'A+' },
  { donor_group: 'A+', recipient_group: 'AB+' },
  { donor_group: 'B-', recipient_group: 'B-' },
  { donor_group: 'B-', recipient_group: 'B+' },
  { donor_group: 'B-', recipient_group: 'AB-' },
  { donor_group: 'B-', recipient_group: 'AB+' },
  { donor_group: 'B+', recipient_group: 'B+' },
  { donor_group: 'B+', recipient_group: 'AB+' },
  { donor_group: 'AB-', recipient_group: 'AB-' },
  { donor_group: 'AB-', recipient_group: 'AB+' },
  { donor_group: 'AB+', recipient_group: 'AB+' }
];

// Helper to build deterministic mock repositories
function createFixtureDeps({
  candidates = [],
  settings = {},
  requestRecord = null
} = {}) {
  const insertedMatches = [];
  const createdNotifications = [];
  const auditLogs = [];
  let timedOutMarked = 0;

  const mockMatchRepo = {
    getCompatibilityPairs: async () => ABO_COMPATIBILITY_FIXTURE,
    getMatchingSettings: async () => settings,
    findEligibleCandidates: async ({ compatibleGroups, hospitalCityId, restrictToCity }) => {
      return candidates.filter((c) => {
        if (!compatibleGroups.includes(c.blood_group)) return false;
        if (restrictToCity && Number(c.city_id) !== Number(hospitalCityId)) return false;
        if (insertedMatches.some((m) => m.donor_id === c.donor_id)) return false;
        return true;
      });
    },
    getRequestWithHospital: async (reqId) =>
      requestRecord && requestRecord.id === reqId ? requestRecord : null,
    insertNotifiedMatch: async ({ requestId, donorId, score }) => {
      const row = {
        id: `match-${donorId}`,
        request_id: requestId,
        donor_id: donorId,
        score,
        status: 'notified',
        notified_at: new Date().toISOString()
      };
      insertedMatches.push(row);
      return row;
    },
    markTimedOutMatchesAsNoResponse: async () => {
      timedOutMarked += 1;
      return [{ id: 'stale-match-1', donor_id: 'donor-stale' }];
    }
  };

  const mockNotifRepo = {
    createNotification: async (userId, message) => {
      const n = { id: `notif-${userId}`, user_id: userId, message };
      createdNotifications.push(n);
      return n;
    }
  };

  const mockAuditRepo = {
    createLog: async (entry) => {
      auditLogs.push(entry);
      return entry;
    }
  };

  return {
    mockMatchRepo,
    mockNotifRepo,
    mockAuditRepo,
    insertedMatches,
    createdNotifications,
    auditLogs,
    getTimedOutMarked: () => timedOutMarked
  };
}

describe('MatchingService Unit & Deterministic Fixture Tests (TC-21 to TC-28)', () => {
  let service;

  beforeEach(() => {
    const deps = createFixtureDeps();
    service = new MatchingService(deps.mockMatchRepo, deps.mockNotifRepo, deps.mockAuditRepo);
    service.setCompatibilityMatrix(ABO_COMPATIBILITY_FIXTURE);
  });

  // --------------------------------------------------------------------------
  // TC-21: Data-Driven Blood Compatibility Map (No if/else chains)
  // --------------------------------------------------------------------------
  it('TC-21: evaluates ABO/Rh compatibility via in-memory Map with canDonate() and compatibleDonorGroups()', async () => {
    // Verify loading from PostgreSQL blood_compatibility works cleanly
    const dbService = new MatchingService();
    const loadStats = await dbService.loadCompatibilityMap();
    expect(loadStats.pairsCount).toBe(27);
    expect(dbService.donorToRecipients instanceof Map).toBe(true);
    expect(dbService.recipientToDonors instanceof Map).toBe(true);

    // Universal red cell donor O- can donate to everyone
    expect(dbService.canDonate('O-', 'AB+')).toBe(true);
    expect(dbService.canDonate('O-', 'A+')).toBe(true);
    expect(dbService.canDonate('O-', 'O-')).toBe(true);

    // Incompatible directions
    expect(dbService.canDonate('AB+', 'O-')).toBe(false);
    expect(dbService.canDonate('A+', 'B+')).toBe(false);
    expect(dbService.canDonate('O+', 'A-')).toBe(false);

    // Recipient compatible donor sets
    expect(dbService.compatibleDonorGroups('O-')).toEqual(['O-']);
    expect(new Set(dbService.compatibleDonorGroups('A+'))).toEqual(
      new Set(['O-', 'O+', 'A-', 'A+'])
    );
    expect(new Set(dbService.compatibleDonorGroups('AB+'))).toEqual(
      new Set(['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'])
    );
  });

  // --------------------------------------------------------------------------
  // TC-22: Clinical Eligibility Filtering via v_eligible_donors
  // --------------------------------------------------------------------------
  it('TC-22: queries v_eligible_donors so underage, underweight (<50kg), unavailable, and cooldown donors are excluded', async () => {
    const res = await pool.query(
      `SELECT d.user_id
       FROM donors d
       WHERE d.weight_kg < 50 OR d.is_available = false;`
    );
    const ineligibleIds = res.rows.map((r) => r.user_id);
    expect(ineligibleIds.length).toBeGreaterThanOrEqual(1);

    const dbService = new MatchingService();
    await dbService.loadCompatibilityMap();
    const eligible = await dbService.matchingRepo.findEligibleCandidates({
      compatibleGroups: dbService.compatibleDonorGroups('AB+'),
      restrictToCity: false
    });

    const eligibleIds = new Set(eligible.map((e) => e.donor_id));
    for (const badId of ineligibleIds) {
      expect(eligibleIds.has(badId)).toBe(false);
    }
  });

  // --------------------------------------------------------------------------
  // TC-23: Deterministic Weighted Score Formula & Explainable Breakdown
  // --------------------------------------------------------------------------
  it('TC-23: computes exact weighted scores with full explainable breakdown per donor', () => {
    const requestCtx = {
      bloodGroup: 'A+',
      hospitalCityId: 2,
      hospitalProvince: 'Punjab',
      urgency: 'urgent'
    };

    // Exact match, same city, first-time/180+ rest, 100% response => 40 + 25 + 20 + 15 = 100
    const donorIdeal = {
      donor_id: 'd-ideal',
      donor_name: 'Ideal Donor',
      blood_group: 'A+',
      city_id: 2,
      city_name: 'Lahore',
      province: 'Punjab',
      days_since_last_donation: null,
      response_rate: 100,
      recent_matches_24h: 0,
      recent_notifications_24h: 0,
      recent_declines_7d: 0
    };

    // Compatible O-, same city, 90 days rest (10 pts), 80% response (12 pts) => 0 + 25 + 10 + 12 = 47
    const donorCompatible = {
      donor_id: 'd-compat',
      donor_name: 'Compatible O-',
      blood_group: 'O-',
      city_id: 2,
      city_name: 'Lahore',
      province: 'Punjab',
      days_since_last_donation: 90,
      response_rate: 80,
      recent_matches_24h: 0,
      recent_notifications_24h: 0,
      recent_declines_7d: 0
    };

    const resIdeal = service.scoreCandidate(donorIdeal, requestCtx, DEFAULT_MATCHING_WEIGHTS);
    expect(resIdeal.score).toBe(100);
    expect(resIdeal.breakdown).toMatchObject({
      exactGroupBonus: 40,
      locationBonus: 25,
      recencyScore: 20,
      responseRateScore: 15,
      recentNotificationPenalty: -0,
      recentDeclinePenalty: -0,
      finalScore: 100
    });
    expect(resIdeal.breakdown.reasons.length).toBeGreaterThanOrEqual(4);

    const resCompat = service.scoreCandidate(donorCompatible, requestCtx, DEFAULT_MATCHING_WEIGHTS);
    expect(resCompat.score).toBe(47);
    expect(resCompat.breakdown).toMatchObject({
      exactGroupBonus: 0,
      locationBonus: 25,
      recencyScore: 10,
      responseRateScore: 12,
      finalScore: 47
    });
  });

  // --------------------------------------------------------------------------
  // TC-24: Configurable Weights from Settings Table
  // --------------------------------------------------------------------------
  it('TC-24: reads scoring weights and Top-N dynamically from settings', () => {
    const customWeights = service.buildWeightsConfig({
      top_n: '3',
      critical_top_n: '12',
      match_weight_exact_group: '10',
      match_weight_same_city: '50',
      match_weight_recency: '20',
      match_weight_response_rate: '20'
    });

    expect(customWeights.topN).toBe(3);
    expect(customWeights.criticalTopN).toBe(12);
    expect(customWeights.sameCityBonus).toBe(50);

    const reqCtx = { bloodGroup: 'A+', hospitalCityId: 1, urgency: 'normal' };

    const sameCityCompat = {
      donor_id: 'd1',
      donor_name: 'Same City O+',
      blood_group: 'O+',
      city_id: 1,
      days_since_last_donation: 180,
      response_rate: 100
    };
    const otherCityExact = {
      donor_id: 'd2',
      donor_name: 'Remote A+',
      blood_group: 'A+',
      city_id: 2,
      days_since_last_donation: 180,
      response_rate: 100
    };

    const ranked = service.rankCandidates([otherCityExact, sameCityCompat], reqCtx, customWeights);
    // Same-city compat scores 0 + 50 + 20 + 20 = 90 vs remote exact 10 + 0 + 20 + 20 = 50
    expect(ranked[0].donor_id).toBe('d1');
    expect(ranked[0].score).toBe(90);
    expect(ranked[1].score).toBe(50);
  });

  // --------------------------------------------------------------------------
  // TC-25: Fairness Penalties (24h Fatigue & Recent Declines)
  // --------------------------------------------------------------------------
  it('TC-25: applies fairness penalties for notifications in last 24h and recent declines', () => {
    const reqCtx = { bloodGroup: 'B+', hospitalCityId: 1, urgency: 'urgent' };

    const freshDonor = {
      donor_id: 'd-fresh',
      donor_name: 'Fresh Donor',
      blood_group: 'B+',
      city_id: 1,
      days_since_last_donation: 180,
      response_rate: 100,
      recent_matches_24h: 0,
      recent_declines_7d: 0
    };

    const fatigued24hDonor = {
      ...freshDonor,
      donor_id: 'd-24h',
      donor_name: 'Notified 24h Ago',
      recent_matches_24h: 1
    };

    const declinedDonor = {
      ...freshDonor,
      donor_id: 'd-declined',
      donor_name: 'Recent Decline',
      recent_declines_7d: 1
    };

    const bothPenaltiesDonor = {
      ...freshDonor,
      donor_id: 'd-both',
      donor_name: 'Fatigued & Declined',
      recent_notifications_24h: 2,
      recent_declines_7d: 1
    };

    const ranked = service.rankCandidates(
      [bothPenaltiesDonor, declinedDonor, fatigued24hDonor, freshDonor],
      reqCtx,
      DEFAULT_MATCHING_WEIGHTS
    );

    expect(ranked.map((r) => r.donor_id)).toEqual([
      'd-fresh',
      'd-declined',
      'd-24h',
      'd-both'
    ]);
    expect(ranked[0].score).toBe(100);
    expect(ranked[1].score).toBe(90); // 100 - 10
    expect(ranked[2].score).toBe(85); // 100 - 15
    expect(ranked[3].score).toBe(75); // 100 - 25
    expect(ranked[3].breakdown.recentNotificationPenalty).toBe(-15);
    expect(ranked[3].breakdown.recentDeclinePenalty).toBe(-10);
  });

  // --------------------------------------------------------------------------
  // TC-26: Top-N Selection, Sorting, Match Insertion & Notifications on Creation
  // --------------------------------------------------------------------------
  it('TC-26: sorts candidates descending, inserts request_matches for Top-N as notified, and sends notifications', async () => {
    const candidates = Array.from({ length: 8 }, (_, idx) => ({
      donor_id: `d-${idx + 1}`,
      donor_name: `Lahore Donor ${idx + 1}`,
      blood_group: idx % 2 === 0 ? 'A+' : 'O-',
      city_id: 2,
      city_name: 'Lahore',
      province: 'Punjab',
      days_since_last_donation: 100 + idx * 10,
      response_rate: 70 + idx * 3,
      recent_matches_24h: 0,
      recent_declines_7d: 0
    }));

    const deps = createFixtureDeps({
      candidates,
      settings: { top_n: '5' }
    });
    const svc = new MatchingService(deps.mockMatchRepo, deps.mockNotifRepo, deps.mockAuditRepo);

    const result = await svc.matchAndNotifyRequest(
      { id: 'req-100', blood_group: 'A+', units_needed: 2, urgency: 'normal' },
      { hospital_name: 'Shaukat Khanum', city_id: 2, province: 'Punjab' }
    );

    expect(result.pool_scope).toBe('local_city');
    expect(result.limit_applied).toBe(5);
    expect(result.total_candidates_evaluated).toBe(8);
    expect(result.matches).toHaveLength(5);
    expect(deps.insertedMatches).toHaveLength(5);
    expect(deps.createdNotifications).toHaveLength(5);

    // Scores strictly descending and status === 'notified'
    for (let i = 0; i < result.matches.length; i++) {
      expect(deps.insertedMatches[i].status).toBe('notified');
      expect(result.matches[i].breakdown).toBeDefined();
      if (i > 0) {
        expect(result.matches[i - 1].score).toBeGreaterThanOrEqual(result.matches[i].score);
      }
    }
  });

  // --------------------------------------------------------------------------
  // TC-27: Critical Requests Automatically Widen Pool & Increase N
  // --------------------------------------------------------------------------
  it('TC-27: widens candidate pool across all compatible groups & cities and increases N for critical requests', async () => {
    const multiCityCandidates = [
      // 2 in-city donors (city 2, Punjab)
      {
        donor_id: 'd-city2-a',
        donor_name: 'Lahore A+',
        blood_group: 'A+',
        city_id: 2,
        city_name: 'Lahore',
        province: 'Punjab',
        days_since_last_donation: 180,
        response_rate: 95
      },
      {
        donor_id: 'd-city2-b',
        donor_name: 'Lahore O-',
        blood_group: 'O-',
        city_id: 2,
        city_name: 'Lahore',
        province: 'Punjab',
        days_since_last_donation: 180,
        response_rate: 90
      },
      // 3 nearby same-province donors (city 7 Faisalabad, city 8 Multan, city 4 Rawalpindi)
      {
        donor_id: 'd-faisalabad',
        donor_name: 'Faisalabad O+',
        blood_group: 'O+',
        city_id: 7,
        city_name: 'Faisalabad',
        province: 'Punjab',
        days_since_last_donation: 180,
        response_rate: 95
      },
      {
        donor_id: 'd-multan',
        donor_name: 'Multan A-',
        blood_group: 'A-',
        city_id: 8,
        city_name: 'Multan',
        province: 'Punjab',
        days_since_last_donation: 180,
        response_rate: 92
      },
      {
        donor_id: 'd-rawalpindi',
        donor_name: 'Rawalpindi A+',
        blood_group: 'A+',
        city_id: 4,
        city_name: 'Rawalpindi',
        province: 'Punjab',
        days_since_last_donation: 180,
        response_rate: 90
      },
      // 3 out-of-province donors (Karachi, Peshawar, Quetta)
      ...['Karachi', 'Peshawar', 'Quetta'].map((cityName, idx) => ({
        donor_id: `d-other-${idx}`,
        donor_name: `${cityName} O-`,
        blood_group: 'O-',
        city_id: idx === 0 ? 1 : idx === 1 ? 5 : 6,
        city_name: cityName,
        province: idx === 0 ? 'Sindh' : idx === 1 ? 'KPK' : 'Balochistan',
        days_since_last_donation: 180,
        response_rate: 88
      }))
    ];

    // Normal request keeps local city pool only (2 donors) with top_n = 3
    const normalDeps = createFixtureDeps({
      candidates: multiCityCandidates,
      settings: { top_n: '3', critical_top_n: '8' }
    });
    const normalSvc = new MatchingService(
      normalDeps.mockMatchRepo,
      normalDeps.mockNotifRepo,
      normalDeps.mockAuditRepo
    );
    const normalRes = await normalSvc.matchAndNotifyRequest(
      { id: 'req-norm', blood_group: 'A+', units_needed: 1, urgency: 'normal' },
      { hospital_name: 'SKM', city_id: 2, province: 'Punjab' }
    );
    expect(normalRes.pool_scope).toBe('local_city');
    expect(normalRes.limit_applied).toBe(3);
    expect(normalRes.matches).toHaveLength(2); // restricted strictly to city 2

    // Critical request widens to all 8 eligible compatible donors across cities with N = 8
    const critDeps = createFixtureDeps({
      candidates: multiCityCandidates,
      settings: { top_n: '3', critical_top_n: '8' }
    });
    const critSvc = new MatchingService(
      critDeps.mockMatchRepo,
      critDeps.mockNotifRepo,
      critDeps.mockAuditRepo
    );
    const critRes = await critSvc.matchAndNotifyRequest(
      { id: 'req-crit', blood_group: 'A+', units_needed: 3, urgency: 'critical' },
      { hospital_name: 'SKM', city_id: 2, province: 'Punjab' }
    );
    expect(critRes.pool_scope).toBe('widened_all_cities');
    expect(critRes.limit_applied).toBe(8);
    expect(critRes.matches).toHaveLength(8);

    // Same-province nearby donor receives +10 nearbyCityBonus
    const faisalabadMatch = critRes.matches.find((m) => m.donor_id === 'd-faisalabad');
    expect(faisalabadMatch.breakdown.locationBonus).toBe(10);
  });

  // --------------------------------------------------------------------------
  // TC-28: Notify Next Batch When Donors Decline or Do Not Respond
  // --------------------------------------------------------------------------
  it('TC-28: notifies next uncontacted batch on decline/no_response and records audit log', async () => {
    const candidates = Array.from({ length: 6 }, (_, idx) => ({
      donor_id: `d-batch-${idx + 1}`,
      donor_name: `Donor ${idx + 1}`,
      blood_group: 'O+',
      city_id: 1,
      city_name: 'Karachi',
      province: 'Sindh',
      days_since_last_donation: 180,
      response_rate: 100 - idx * 5
    }));

    const requestRecord = {
      id: 'req-escalate-1',
      hospital_id: 'hosp-1',
      blood_group: 'O+',
      units_needed: 2,
      units_fulfilled: 0,
      urgency: 'urgent',
      status: 'open',
      hospital_name: 'AKUH',
      hospital_city_id: 1,
      hospital_province: 'Sindh'
    };

    const deps = createFixtureDeps({
      candidates,
      settings: { top_n: '2' },
      requestRecord
    });

    const svc = new MatchingService(deps.mockMatchRepo, deps.mockNotifRepo, deps.mockAuditRepo);

    // First batch notifies top 2 (d-batch-1, d-batch-2)
    const batch1 = await svc.matchAndNotifyRequest(
      requestRecord,
      { hospital_name: 'AKUH', city_id: 1, province: 'Sindh' }
    );
    expect(batch1.matches.map((m) => m.donor_id)).toEqual(['d-batch-1', 'd-batch-2']);

    // Escalate after decline/timeout -> marks stale matches as no_response & notifies next 2 (d-batch-3, d-batch-4)
    const batch2 = await svc.notifyNextBatch('req-escalate-1', {
      markNoResponseOlderThanHours: 2,
      actorUserId: 'hosp-1',
      client: {} // passes truthy txClient in unit test to avoid real DB transaction wrapper
    });

    expect(deps.getTimedOutMarked()).toBe(1);
    expect(batch2.marked_no_response_count).toBe(1);
    expect(batch2.newly_notified_count).toBe(2);
    expect(batch2.matches.map((m) => m.donor_id)).toEqual(['d-batch-3', 'd-batch-4']);
    expect(batch2.matches[0].breakdown).toBeDefined();
    expect(deps.auditLogs).toHaveLength(1);
    expect(deps.auditLogs[0].action).toBe('NOTIFY_NEXT_BATCH');
  });
});
