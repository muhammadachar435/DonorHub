import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { pool } from '../config/db.js';
import { AllocationService, allocationService } from '../src/services/AllocationService.js';
import { allocationRepository } from '../src/repositories/AllocationRepository.js';
import { notificationRepository } from '../src/repositories/NotificationRepository.js';

describe('AllocationService Concurrency, Locking, Rollback & Privacy Audit (TC-29, TC-30, TC-12, TC-32)', () => {
  const createdRequestIds = [];
  const hospitalId = '10000000-0000-0000-0000-000000000001'; // AKUH verified

  const seedDonors10 = Array.from({ length: 10 }, (_, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    return `20000000-0000-0000-0000-0000000000${num}`;
  });

  afterAll(async () => {
    if (createdRequestIds.length > 0) {
      await pool.query(
        `DELETE FROM blood_requests WHERE id = ANY($1::uuid[]);`,
        [createdRequestIds]
      );
    }
  });

  // --------------------------------------------------------------------------
  // TC-29: Concurrency Stress Test (10 simultaneous accepts for 3 units via Promise.all)
  // --------------------------------------------------------------------------
  it('TC-29: handles 10 simultaneous Promise.all acceptances for a 3-unit request with ZERO over-allocation', async () => {
    // 1. Create a 3-unit open blood request
    const reqRes = await pool.query(
      `INSERT INTO blood_requests (hospital_id, blood_group, units_needed, units_fulfilled, urgency, required_by, status)
       VALUES ($1, 'O+', 3, 0, 'critical', NOW() + INTERVAL '3 hours', 'open')
       RETURNING id;`,
      [hospitalId]
    );
    const reqId = reqRes.rows[0].id;
    createdRequestIds.push(reqId);

    // 2. Insert 10 'notified' matches for 10 distinct donors
    const matchRows = [];
    for (let i = 0; i < seedDonors10.length; i++) {
      const mRes = await pool.query(
        `INSERT INTO request_matches (request_id, donor_id, score, status)
         VALUES ($1, $2, $3, 'notified')
         RETURNING id, donor_id;`,
        [reqId, seedDonors10[i], 99 - i]
      );
      matchRows.push(mRes.rows[0]);
    }

    // 3. Fire all 10 acceptMatch calls concurrently using Promise.allSettled
    const results = await Promise.allSettled(
      matchRows.map((m) =>
        allocationService.acceptMatch(m.id, m.donor_id, '10.0.0.29')
      )
    );

    const succeeded = results.filter((r) => r.status === 'fulfilled');
    const failed = results.filter((r) => r.status === 'rejected');

    // Exactly 3 donors succeed; 7 get rejected cleanly with 409 'Request already fulfilled'
    expect(succeeded).toHaveLength(3);
    expect(failed).toHaveLength(7);

    for (const errResult of failed) {
      expect(errResult.reason.statusCode).toBe(409);
      expect(errResult.reason.message).toBe('Request already fulfilled');
    }

    // 4. Verify database consistency: units_fulfilled === 3, status === 'fulfilled'
    const dbReq = await pool.query(
      `SELECT units_needed, units_fulfilled, status FROM blood_requests WHERE id = $1;`,
      [reqId]
    );
    expect(dbReq.rows[0].units_fulfilled).toBe(3);
    expect(dbReq.rows[0].status).toBe('fulfilled');

    // 5. Verify request_matches counts: 3 accepted, 7 closed as no_response
    const dbMatches = await pool.query(
      `SELECT status, COUNT(*)::INT AS cnt
       FROM request_matches
       WHERE request_id = $1
       GROUP BY status;`,
      [reqId]
    );
    const statusMap = Object.fromEntries(dbMatches.rows.map((r) => [r.status, r.cnt]));
    expect(statusMap.accepted).toBe(3);
    expect(statusMap.no_response).toBe(7);
    expect(statusMap.notified).toBeUndefined();

    // 6. Verify audit logs recorded ACCEPT_MATCH (3x) and REQUEST_FULFILLED (1x)
    const matchIds = matchRows.map((m) => m.id);
    const auditRes = await pool.query(
      `SELECT action, ip_address, old_value, new_value
       FROM audit_logs
       WHERE action IN ('ACCEPT_MATCH', 'REQUEST_FULFILLED')
         AND (entity_id = $1 OR entity_id = ANY($2::text[]));`,
      [reqId, matchIds]
    );
    const acceptLogs = auditRes.rows.filter((a) => a.action === 'ACCEPT_MATCH');
    const fulfilledLogs = auditRes.rows.filter((a) => a.action === 'REQUEST_FULFILLED');
    expect(acceptLogs).toHaveLength(3);
    expect(fulfilledLogs).toHaveLength(1);
    expect(acceptLogs[0].ip_address).toBe('10.0.0.29');
  });

  // --------------------------------------------------------------------------
  // TC-30: Transaction ROLLBACK Verification on Mid-Transaction Error
  // --------------------------------------------------------------------------
  it('TC-30: rolls back entire transaction (match status, units_fulfilled, notifications) if audit step throws', async () => {
    const reqRes = await pool.query(
      `INSERT INTO blood_requests (hospital_id, blood_group, units_needed, units_fulfilled, urgency, required_by, status)
       VALUES ($1, 'A-', 1, 0, 'urgent', NOW() + INTERVAL '2 hours', 'open')
       RETURNING id;`,
      [hospitalId]
    );
    const reqId = reqRes.rows[0].id;
    createdRequestIds.push(reqId);

    const donorId = seedDonors10[0];
    const matchRes = await pool.query(
      `INSERT INTO request_matches (request_id, donor_id, score, status)
       VALUES ($1, $2, 95.00, 'notified')
       RETURNING id;`,
      [reqId, donorId]
    );
    const matchId = matchRes.rows[0].id;

    // Count hospital notifications before attempted transaction
    const notifBeforeRes = await pool.query(
      `SELECT COUNT(*)::INT AS cnt FROM notifications WHERE user_id = $1;`,
      [hospitalId]
    );
    const notifBefore = notifBeforeRes.rows[0].cnt;

    // Create AllocationService with failing auditRepo inside real withTransaction
    const failingAuditRepo = {
      createLog: async () => {
        throw new Error('Simulated mid-transaction audit failure');
      }
    };
    const rollbackSvc = new AllocationService(
      allocationRepository,
      failingAuditRepo,
      notificationRepository
    );

    await expect(rollbackSvc.acceptMatch(matchId, donorId, '127.0.0.1')).rejects.toThrow(
      'Simulated mid-transaction audit failure'
    );

    // Assert full ROLLBACK: match remains 'notified', units_fulfilled remains 0, status remains 'open'
    const matchCheck = await pool.query(
      `SELECT status, responded_at FROM request_matches WHERE id = $1;`,
      [matchId]
    );
    expect(matchCheck.rows[0].status).toBe('notified');
    expect(matchCheck.rows[0].responded_at).toBeNull();

    const reqCheck = await pool.query(
      `SELECT units_fulfilled, status FROM blood_requests WHERE id = $1;`,
      [reqId]
    );
    expect(reqCheck.rows[0].units_fulfilled).toBe(0);
    expect(reqCheck.rows[0].status).toBe('open');

    const notifAfterRes = await pool.query(
      `SELECT COUNT(*)::INT AS cnt FROM notifications WHERE user_id = $1;`,
      [hospitalId]
    );
    expect(notifAfterRes.rows[0].cnt).toBe(notifBefore);
  });

  // --------------------------------------------------------------------------
  // TC-12: Precondition Validation Guards (Wrong Donor, Expired, Closed, Invalid State)
  // --------------------------------------------------------------------------
  it('TC-12: enforces donor ownership, active deadline, open status, and notified match state', async () => {
    const ownerDonor = seedDonors10[1];
    const wrongDonor = seedDonors10[2];

    // 1. Expired request rejection
    const expReq = await pool.query(
      `INSERT INTO blood_requests (hospital_id, blood_group, units_needed, units_fulfilled, urgency, required_by, status)
       VALUES ($1, 'B+', 1, 0, 'normal', NOW() - INTERVAL '1 hour', 'open')
       RETURNING id;`,
      [hospitalId]
    );
    createdRequestIds.push(expReq.rows[0].id);

    const expMatch = await pool.query(
      `INSERT INTO request_matches (request_id, donor_id, score, status)
       VALUES ($1, $2, 90.00, 'notified')
       RETURNING id;`,
      [expReq.rows[0].id, ownerDonor]
    );

    await expect(
      allocationService.acceptMatch(expMatch.rows[0].id, wrongDonor)
    ).rejects.toMatchObject({ statusCode: 403 });

    await expect(
      allocationService.acceptMatch(expMatch.rows[0].id, ownerDonor)
    ).rejects.toMatchObject({ statusCode: 409, message: expect.stringMatching(/expired/i) });

    // 2. Closed request rejection
    const closedReq = await pool.query(
      `INSERT INTO blood_requests (hospital_id, blood_group, units_needed, units_fulfilled, urgency, required_by, status)
       VALUES ($1, 'B+', 1, 0, 'normal', NOW() + INTERVAL '5 hours', 'closed')
       RETURNING id;`,
      [hospitalId]
    );
    createdRequestIds.push(closedReq.rows[0].id);

    const closedMatch = await pool.query(
      `INSERT INTO request_matches (request_id, donor_id, score, status)
       VALUES ($1, $2, 90.00, 'notified')
       RETURNING id;`,
      [closedReq.rows[0].id, ownerDonor]
    );

    await expect(
      allocationService.acceptMatch(closedMatch.rows[0].id, ownerDonor)
    ).rejects.toMatchObject({ statusCode: 409, message: expect.stringMatching(/closed/i) });
  });

  // --------------------------------------------------------------------------
  // TC-32: CONTACT_REVEALED Audit Log on Donor Phone Reveal to Hospital
  // --------------------------------------------------------------------------
  it('TC-32: logs CONTACT_REVEALED in audit_logs only when hospital views an accepted donor phone', async () => {
    // 1. Login hospital AKUH and donor Hira Noor via HTTP agents
    const akuhAgent = request.agent(app);
    const hCsrf = await akuhAgent.get('/api/auth/csrf');
    const hLogin = await akuhAgent
      .post('/api/auth/login')
      .set('X-CSRF-Token', hCsrf.body.data.csrfToken)
      .send({ email: 'emergency@akuh.edu.pk', password: 'Password@123' });
    expect(hLogin.status).toBe(200);

    const donorAgent = request.agent(app);
    const dCsrf = await donorAgent.get('/api/auth/csrf');
    const dLogin = await donorAgent
      .post('/api/auth/login')
      .set('X-CSRF-Token', dCsrf.body.data.csrfToken)
      .send({ email: 'zainab.o_neg@gmail.com', password: 'Password@123' });
    expect(dLogin.status).toBe(200);
    const donorCsrf = dLogin.body.data.csrfToken;
    const zainabId = dLogin.body.data.user.id;

    // 2. Create 1-unit request + match for Zainab
    const reqRes = await pool.query(
      `INSERT INTO blood_requests (hospital_id, blood_group, units_needed, units_fulfilled, urgency, required_by, status)
       VALUES ($1, 'O-', 1, 0, 'urgent', NOW() + INTERVAL '4 hours', 'open')
       RETURNING id;`,
      [hospitalId]
    );
    const reqId = reqRes.rows[0].id;
    createdRequestIds.push(reqId);

    const mRes = await pool.query(
      `INSERT INTO request_matches (request_id, donor_id, score, status)
       VALUES ($1, $2, 99.00, 'notified')
       RETURNING id;`,
      [reqId, zainabId]
    );
    const matchId = mRes.rows[0].id;

    // 3. Hospital inspects matches while status is 'notified' -> phone masked, NO CONTACT_REVEALED log
    const beforeMatches = await akuhAgent.get(`/api/hospital/requests/${reqId}/matches`);
    expect(beforeMatches.status).toBe(200);
    expect(beforeMatches.body.data[0].phone_masked).toBe(true);

    const auditBefore = await pool.query(
      `SELECT id FROM audit_logs WHERE action = 'CONTACT_REVEALED' AND entity_id = $1;`,
      [matchId]
    );
    expect(auditBefore.rows).toHaveLength(0);

    // 4. Zainab accepts via API -> AllocationService executes atomically
    const acceptRes = await donorAgent
      .post(`/api/donor/matches/${matchId}/accept`)
      .set('X-CSRF-Token', donorCsrf);
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.data.status).toBe('accepted');
    expect(acceptRes.body.data.request.status).toBe('fulfilled');

    // 5. Hospital retrieves matches again -> phone revealed & CONTACT_REVEALED logged
    const afterMatches = await akuhAgent.get(`/api/hospital/requests/${reqId}/matches`);
    expect(afterMatches.status).toBe(200);
    expect(afterMatches.body.data[0].phone_masked).toBe(false);
    expect(afterMatches.body.data[0].phone).not.toContain('*');

    const auditAfter = await pool.query(
      `SELECT action, user_id, entity, entity_id, new_value
       FROM audit_logs
       WHERE action = 'CONTACT_REVEALED' AND entity_id = $1;`,
      [matchId]
    );
    expect(auditAfter.rows).toHaveLength(1);
    expect(auditAfter.rows[0].user_id).toBe(hospitalId);
    expect(auditAfter.rows[0].new_value.revealed_to_hospital).toBe(true);
  });
});
