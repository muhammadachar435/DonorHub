import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { pool } from '../config/db.js';
import { ExpiryJob, expiryJob } from '../src/jobs/ExpiryJob.js';
import { notificationService } from '../src/services/NotificationService.js';

describe('ExpiryJob & NotificationService Module (TC-31)', () => {
  const createdRequestIds = [];
  const createdNotificationIds = [];
  const hospitalId = '10000000-0000-0000-0000-000000000001'; // AKUH
  const donorA = '20000000-0000-0000-0000-000000000012'; // Multan A+ (clean matches in seed)
  const donorB = '20000000-0000-0000-0000-000000000027'; // Multan AB+

  let reqSnapshots = [];
  let matchSnapshots = [];
  let donorSnapshots = [];

  beforeAll(async () => {
    // Snapshot existing open requests, notified matches, and donor response_rates so DB restores cleanly
    const rSnap = await pool.query(`SELECT id, status FROM blood_requests WHERE status = 'open';`);
    reqSnapshots = rSnap.rows;

    const mSnap = await pool.query(`SELECT id, status FROM request_matches WHERE status = 'notified';`);
    matchSnapshots = mSnap.rows;

    const dSnap = await pool.query(`SELECT user_id, response_rate FROM donors;`);
    donorSnapshots = dSnap.rows;
  });

  afterAll(async () => {
    if (createdNotificationIds.length > 0) {
      await pool.query(`DELETE FROM notifications WHERE id = ANY($1::uuid[]);`, [
        createdNotificationIds
      ]);
    }

    if (createdRequestIds.length > 0) {
      await pool.query(`DELETE FROM blood_requests WHERE id = ANY($1::uuid[]);`, [
        createdRequestIds
      ]);
    }

    // Restore pre-existing seeded open requests, matches, and donor response rates
    for (const r of reqSnapshots) {
      await pool.query(`UPDATE blood_requests SET status = $1 WHERE id = $2;`, [r.status, r.id]);
    }
    for (const m of matchSnapshots) {
      await pool.query(`UPDATE request_matches SET status = $1 WHERE id = $2;`, [m.status, m.id]);
    }
    for (const d of donorSnapshots) {
      await pool.query(`UPDATE donors SET response_rate = $1 WHERE user_id = $2;`, [
        d.response_rate,
        d.user_id
      ]);
    }
  });

  // --------------------------------------------------------------------------
  // TC-31 (Part 1): Overdue Request Expiry, Match Closure, Response Rate, System Audit & Idempotency
  // --------------------------------------------------------------------------
  it('TC-31: expires overdue open requests atomically, updates response_rate, writes system audit logs, and is idempotent', async () => {
    // Set donorA to 100.00 response_rate cleanly
    await pool.query(`UPDATE donors SET response_rate = 100.00 WHERE user_id = $1;`, [donorA]);

    // 1. Insert overdue open request (required_by 15 mins in the past)
    const reqRes = await pool.query(
      `INSERT INTO blood_requests (hospital_id, blood_group, units_needed, units_fulfilled, urgency, required_by, status)
       VALUES ($1, 'A+', 2, 0, 'urgent', NOW() - INTERVAL '15 minutes', 'open')
       RETURNING id;`,
      [hospitalId]
    );
    const overdueReqId = reqRes.rows[0].id;
    createdRequestIds.push(overdueReqId);

    const matchRes = await pool.query(
      `INSERT INTO request_matches (request_id, donor_id, score, status)
       VALUES ($1, $2, 91.00, 'notified')
       RETURNING id;`,
      [overdueReqId, donorA]
    );
    const matchId = matchRes.rows[0].id;

    // 2. Run ExpiryJob manually once
    const summary1 = await expiryJob.runOnce();
    expect(summary1.executed).toBe(true);
    expect(summary1.expiredRequestsCount).toBeGreaterThanOrEqual(1);
    expect(summary1.expiredMatchesNoResponseCount).toBeGreaterThanOrEqual(1);

    // Verify request became 'expired'
    const reqCheck = await pool.query(`SELECT status FROM blood_requests WHERE id = $1;`, [
      overdueReqId
    ]);
    expect(reqCheck.rows[0].status).toBe('expired');

    // Verify notified match became 'no_response'
    const matchCheck = await pool.query(`SELECT status FROM request_matches WHERE id = $1;`, [
      matchId
    ]);
    expect(matchCheck.rows[0].status).toBe('no_response');

    // Verify donor response_rate updated (< 100% since donorA now has a no_response)
    const donorCheck = await pool.query(`SELECT response_rate FROM donors WHERE user_id = $1;`, [
      donorA
    ]);
    const rateAfterFirstRun = Number(donorCheck.rows[0].response_rate);
    expect(rateAfterFirstRun).toBeLessThan(100);

    // Verify system audit log (user_id NULL, new_value.actor === 'system', ip_address === 'system')
    const auditCheck = await pool.query(
      `SELECT user_id, action, new_value, ip_address
       FROM audit_logs
       WHERE entity_id = $1 AND action = 'REQUEST_EXPIRED';`,
      [overdueReqId]
    );
    expect(auditCheck.rows).toHaveLength(1);
    expect(auditCheck.rows[0].user_id).toBeNull();
    expect(auditCheck.rows[0].new_value.actor).toBe('system');
    expect(auditCheck.rows[0].ip_address).toBe('system');

    // Verify notifications generated for hospital and donor
    const notifHosp = await pool.query(
      `SELECT message FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1;`,
      [hospitalId]
    );
    expect(notifHosp.rows[0].message).toMatch(/expired/i);

    // 3. Re-run ExpiryJob immediately to verify strict idempotency
    const summary2 = await expiryJob.runOnce();
    expect(summary2.executed).toBe(true);
    expect(summary2.expiredRequestsCount).toBe(0);

    const auditCountAfterSecond = await pool.query(
      `SELECT COUNT(*)::INT AS cnt FROM audit_logs WHERE entity_id = $1 AND action = 'REQUEST_EXPIRED';`,
      [overdueReqId]
    );
    expect(auditCountAfterSecond.rows[0].cnt).toBe(1);

    const donorRateAfterSecond = await pool.query(
      `SELECT response_rate FROM donors WHERE user_id = $1;`,
      [donorA]
    );
    expect(Number(donorRateAfterSecond.rows[0].response_rate)).toBe(rateAfterFirstRun);
  });

  // --------------------------------------------------------------------------
  // TC-31 (Part 2): Multi-Instance Advisory Lock Safety
  // --------------------------------------------------------------------------
  it('TC-31: guarantees safe mutual exclusion when two ExpiryJob instances execute concurrently', async () => {
    const reqRes = await pool.query(
      `INSERT INTO blood_requests (hospital_id, blood_group, units_needed, units_fulfilled, urgency, required_by, status)
       VALUES ($1, 'O-', 1, 0, 'normal', NOW() - INTERVAL '5 minutes', 'open')
       RETURNING id;`,
      [hospitalId]
    );
    const reqId = reqRes.rows[0].id;
    createdRequestIds.push(reqId);

    const instance1 = new ExpiryJob();
    const instance2 = new ExpiryJob();

    // Run both instances simultaneously
    const [res1, res2] = await Promise.all([instance1.runOnce(), instance2.runOnce()]);

    // Total expired count for this request across both runs must never double-count
    const totalExpired = (res1.expiredRequestsCount || 0) + (res2.expiredRequestsCount || 0);
    expect(totalExpired).toBe(1);

    // Only 1 REQUEST_EXPIRED audit log entry written
    const auditCount = await pool.query(
      `SELECT COUNT(*)::INT AS cnt FROM audit_logs WHERE entity_id = $1 AND action = 'REQUEST_EXPIRED';`,
      [reqId]
    );
    expect(auditCount.rows[0].cnt).toBe(1);

    // Explicitly verify advisory lock contention skips second instance when Instance 1 is mid-transaction
    const lockClient = await pool.connect();
    try {
      await lockClient.query('BEGIN');
      await lockClient.query('SELECT pg_advisory_xact_lock(73910421);');

      const lockedOut = await instance2.runOnce();
      expect(lockedOut).toEqual({ executed: false, reason: 'advisory_lock_held' });

      await lockClient.query('COMMIT');
    } finally {
      lockClient.release();
    }
  });

  // --------------------------------------------------------------------------
  // TC-31 (Part 3): Configurable Response Window Timeout & Next Batch Escalation
  // --------------------------------------------------------------------------
  it('TC-31: marks stale notified matches no_response after critical 30m window and notifies next batch via MatchingService', async () => {
    // 1. Active critical request (required_by still 4 hours in future)
    const reqRes = await pool.query(
      `INSERT INTO blood_requests (hospital_id, blood_group, units_needed, units_fulfilled, urgency, required_by, status)
       VALUES ($1, 'AB+', 2, 0, 'critical', NOW() + INTERVAL '4 hours', 'open')
       RETURNING id;`,
      [hospitalId]
    );
    const criticalReqId = reqRes.rows[0].id;
    createdRequestIds.push(criticalReqId);

    // 2. Insert a notified match sent 45 minutes ago (exceeds 30m critical window)
    const staleMatchRes = await pool.query(
      `INSERT INTO request_matches (request_id, donor_id, score, status, notified_at)
       VALUES ($1, $2, 95.00, 'notified', NOW() - INTERVAL '45 minutes')
       RETURNING id;`,
      [criticalReqId, donorB]
    );
    const staleMatchId = staleMatchRes.rows[0].id;

    // 3. Execute ExpiryJob
    const summary = await expiryJob.runOnce();
    expect(summary.executed).toBe(true);
    expect(summary.timedOutMatchesCount).toBeGreaterThanOrEqual(1);
    expect(summary.nextBatchNotifiedCount).toBeGreaterThanOrEqual(1);

    // Verify stale match marked 'no_response' and request stays 'open'
    const staleCheck = await pool.query(`SELECT status FROM request_matches WHERE id = $1;`, [
      staleMatchId
    ]);
    expect(staleCheck.rows[0].status).toBe('no_response');

    const reqCheck = await pool.query(`SELECT status FROM blood_requests WHERE id = $1;`, [
      criticalReqId
    ]);
    expect(reqCheck.rows[0].status).toBe('open');

    // Verify next batch of eligible donors was notified on the same request
    const newMatchesRes = await pool.query(
      `SELECT id, donor_id, status FROM request_matches WHERE request_id = $1 AND status = 'notified';`,
      [criticalReqId]
    );
    expect(newMatchesRes.rows.length).toBeGreaterThanOrEqual(1);
    expect(newMatchesRes.rows.every((m) => m.donor_id !== donorB)).toBe(true);

    // Verify MATCH_RESPONSE_TIMEOUT and NOTIFY_NEXT_BATCH audit logs written with actor 'system'
    const timeoutAudit = await pool.query(
      `SELECT action, new_value FROM audit_logs WHERE entity_id = $1 AND action IN ('MATCH_RESPONSE_TIMEOUT', 'NOTIFY_NEXT_BATCH');`,
      [criticalReqId]
    );
    expect(timeoutAudit.rows.length).toBeGreaterThanOrEqual(2);
  });

  // --------------------------------------------------------------------------
  // NotificationService & GET /api/notifications/unread-count
  // --------------------------------------------------------------------------
  it('NotificationService supports create, list, unread count, markRead, and /api/notifications/unread-count polling', async () => {
    // 1. Login as donor
    const agent = request.agent(app);
    const csrfRes = await agent.get('/api/auth/csrf');
    const loginRes = await agent
      .post('/api/auth/login')
      .set('X-CSRF-Token', csrfRes.body.data.csrfToken)
      .send({ email: 'hira.a_pos@gmail.com', password: 'Password@123' });
    expect(loginRes.status).toBe(200);
    const userId = loginRes.body.data.user.id;
    const csrfToken = loginRes.body.data.csrfToken;

    const initialCountObj = await notificationService.getUnreadCount(userId);

    // 2. Create notification via NotificationService.create
    const created = await notificationService.create(
      userId,
      'Unit test alert: New emergency blood request in Lahore.'
    );
    createdNotificationIds.push(created.id);
    expect(created.is_read).toBe(false);

    // 3. Poll unread-count HTTP endpoint (used by React NotificationBell every 30s)
    const pollRes1 = await agent.get('/api/notifications/unread-count');
    expect(pollRes1.status).toBe(200);
    expect(pollRes1.body.data.unread_count).toBe(initialCountObj.unread_count + 1);

    // 4. List via NotificationService.list
    const listed = await notificationService.list(userId, 20);
    expect(listed.notifications.some((n) => n.id === created.id)).toBe(true);

    // 5. Mark read via API & confirm unread count drops
    const markRes = await agent
      .patch(`/api/notifications/${created.id}/read`)
      .set('X-CSRF-Token', csrfToken);
    expect(markRes.status).toBe(200);
    expect(markRes.body.data.is_read).toBe(true);

    const pollRes2 = await agent.get('/api/notifications/unread-count');
    expect(pollRes2.status).toBe(200);
    expect(pollRes2.body.data.unread_count).toBe(initialCountObj.unread_count);
  });
});
