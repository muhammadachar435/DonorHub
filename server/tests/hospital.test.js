import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { pool } from '../config/db.js';

describe('Hospital APIs Module (TC-05, TC-07, TC-08, TC-09, TC-14, TC-15, TC-39, TC-44)', () => {
  let skmAgent;
  let skmCsrf;
  let skmUser;

  let akuhAgent;
  let akuhCsrf;

  let pendingAgent;
  let pendingCsrf;

  let donorAgent;
  let donorCsrf;

  const createdRequestIds = [];
  const donorSnapshots = [];
  let donorSnapshot = null;
  let initialSkmInventoryBPos = 14;
  let initialSkmTrustScore = 100;
  let initialSkmOpenCritical = 0;

  const futureIso = (hoursFromNow = 12) =>
    new Date(Date.now() + hoursFromNow * 60 * 60 * 1000).toISOString();

  beforeAll(async () => {
    // 1. Login Verified Hospital A: Shaukat Khanum Lahore (1 open critical in seed)
    skmAgent = request.agent(app);
    const skmCsrfRes = await skmAgent.get('/api/auth/csrf');
    const skmLogin = await skmAgent
      .post('/api/auth/login')
      .set('X-CSRF-Token', skmCsrfRes.body.data.csrfToken)
      .send({ email: 'bloodbank@skm.org.pk', password: 'Password@123' });
    expect(skmLogin.status).toBe(200);
    skmUser = skmLogin.body.data.user;
    skmCsrf = skmLogin.body.data.csrfToken;

    // Record SKM initial B+ inventory, trust score, and open critical count
    const invRes = await pool.query(
      `SELECT units_available FROM blood_inventory WHERE hospital_id = $1 AND blood_group = 'B+';`,
      [skmUser.id]
    );
    initialSkmInventoryBPos = Number(invRes.rows[0]?.units_available ?? 0);

    const hospRes = await pool.query(
      `SELECT trust_score FROM hospitals WHERE user_id = $1;`,
      [skmUser.id]
    );
    initialSkmTrustScore = Number(hospRes.rows[0]?.trust_score ?? 100);

    const critRes = await pool.query(
      `SELECT COUNT(*)::INT AS cnt FROM blood_requests WHERE hospital_id = $1 AND urgency = 'critical' AND status = 'open';`,
      [skmUser.id]
    );
    initialSkmOpenCritical = Number(critRes.rows[0]?.cnt ?? 0);

    // 2. Login Verified Hospital B: AKUH Karachi (used for cross-hospital IDOR tests)
    akuhAgent = request.agent(app);
    const akuhCsrfRes = await akuhAgent.get('/api/auth/csrf');
    const akuhLogin = await akuhAgent
      .post('/api/auth/login')
      .set('X-CSRF-Token', akuhCsrfRes.body.data.csrfToken)
      .send({ email: 'emergency@akuh.edu.pk', password: 'Password@123' });
    expect(akuhLogin.status).toBe(200);
    akuhCsrf = akuhLogin.body.data.csrfToken;

    // 3. Login Unverified Pending Hospital: Sandeman Quetta
    pendingAgent = request.agent(app);
    const pendCsrfRes = await pendingAgent.get('/api/auth/csrf');
    const pendLogin = await pendingAgent
      .post('/api/auth/login')
      .set('X-CSRF-Token', pendCsrfRes.body.data.csrfToken)
      .send({ email: 'emergency@sandeman.gob.pk', password: 'Password@123' });
    expect(pendLogin.status).toBe(200);
    pendingCsrf = pendLogin.body.data.csrfToken;

    // 4. Login Seeded Donor (for accepting match in TC-14 / TC-15)
    donorAgent = request.agent(app);
    const donorCsrfRes = await donorAgent.get('/api/auth/csrf');
    const donorLogin = await donorAgent
      .post('/api/auth/login')
      .set('X-CSRF-Token', donorCsrfRes.body.data.csrfToken)
      .send({ email: 'hira.a_pos@gmail.com', password: 'Password@123' });
    expect(donorLogin.status).toBe(200);
    donorCsrf = donorLogin.body.data.csrfToken;

    const snapRes = await pool.query(
      `SELECT user_id, last_donation_date, is_available FROM donors WHERE user_id = $1;`,
      [donorLogin.body.data.user.id]
    );
    donorSnapshot = snapRes.rows[0];
  });

  afterAll(async () => {
    if (createdRequestIds.length > 0) {
      // Remove donations first (ON DELETE RESTRICT on match_id)
      await pool.query(
        `DELETE FROM donations
         WHERE match_id IN (
           SELECT id FROM request_matches WHERE request_id = ANY($1::uuid[])
         );`,
        [createdRequestIds]
      );
      await pool.query(
        `DELETE FROM blood_requests WHERE id = ANY($1::uuid[]);`,
        [createdRequestIds]
      );
    }

    // Restore SKM trust_score and inventory
    await pool.query(
      `UPDATE hospitals SET trust_score = $1 WHERE user_id = $2;`,
      [initialSkmTrustScore, skmUser.id]
    );
    await pool.query(
      `UPDATE blood_inventory SET units_available = $1 WHERE hospital_id = $2 AND blood_group = 'B+';`,
      [initialSkmInventoryBPos, skmUser.id]
    );

    // Restore any donor snapshots modified by donation triggers
    for (const snap of donorSnapshots) {
      await pool.query(
        `UPDATE donors SET last_donation_date = $1, is_available = $2 WHERE user_id = $3;`,
        [snap.last_donation_date, snap.is_available, snap.user_id]
      );
    }
    if (donorSnapshot) {
      await pool.query(
        `UPDATE donors SET last_donation_date = $1, is_available = $2 WHERE user_id = $3;`,
        [donorSnapshot.last_donation_date, donorSnapshot.is_available, donorSnapshot.user_id]
      );
    }
  });

  // --------------------------------------------------------------------------
  // TC-05: Unverified / Pending Hospital Gate vs Profile View Exception
  // --------------------------------------------------------------------------
  describe('TC-05: Hospital Verification Gate & Profile Access', () => {
    it('allows pending hospital to view its own profile (200)', async () => {
      const res = await pendingAgent.get('/api/hospital/profile');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.verification_status).toBe('pending');
    });

    it('blocks pending hospital from creating requests or accessing clinical endpoints (403)', async () => {
      const createRes = await pendingAgent
        .post('/api/hospital/requests')
        .set('X-CSRF-Token', pendingCsrf)
        .send({
          blood_group: 'O+',
          units_needed: 2,
          urgency: 'urgent',
          required_by: futureIso(6)
        });
      expect(createRes.status).toBe(403);
      expect(createRes.body.message).toMatch(/verification pending/i);

      const listRes = await pendingAgent.get('/api/hospital/requests');
      expect(listRes.status).toBe(403);

      const invRes = await pendingAgent.get('/api/hospital/inventory');
      expect(invRes.status).toBe(403);
    });
  });

  // --------------------------------------------------------------------------
  // TC-39: CSRF Protection on State-Changing Hospital Endpoints
  // --------------------------------------------------------------------------
  describe('TC-39: CSRF Protection on Hospital Mutations', () => {
    it('rejects POST /api/hospital/requests without CSRF token (403)', async () => {
      const res = await skmAgent.post('/api/hospital/requests').send({
        blood_group: 'A+',
        units_needed: 1,
        urgency: 'normal',
        required_by: futureIso(10)
      });
      expect(res.status).toBe(403);
      expect(res.body.message).toMatch(/CSRF/i);
    });

    it('rejects PUT /api/hospital/inventory with bogus CSRF token (403)', async () => {
      const res = await skmAgent
        .put('/api/hospital/inventory')
        .set('X-CSRF-Token', 'bad_csrf_token')
        .send({ blood_group: 'A+', units_available: 10 });
      expect(res.status).toBe(403);
    });
  });

  // --------------------------------------------------------------------------
  // TC-07 & TC-08: Request Creation, Validation & Max 3 Open Critical Rule
  // --------------------------------------------------------------------------
  describe('TC-07 & TC-08: Create Request & Max 3 Open Critical Limit', () => {
    let firstCreatedId;

    it('TC-07: rejects request with required_by in the past or invalid units (400)', async () => {
      const pastDate = new Date(Date.now() - 3600 * 1000).toISOString();
      const resPast = await skmAgent
        .post('/api/hospital/requests')
        .set('X-CSRF-Token', skmCsrf)
        .send({
          blood_group: 'A+',
          units_needed: 2,
          urgency: 'urgent',
          required_by: pastDate,
          ward_notes: 'Invalid past date'
        });

      expect(resPast.status).toBe(400);
      expect(resPast.body.message).toMatch(/future/i);

      const resBadUnits = await skmAgent
        .post('/api/hospital/requests')
        .set('X-CSRF-Token', skmCsrf)
        .send({
          blood_group: 'A+',
          units_needed: 0,
          urgency: 'urgent',
          required_by: futureIso(6)
        });
      expect(resBadUnits.status).toBe(400);
    });

    it('TC-07: creates blood request inside transaction and auto-matches eligible donors (201)', async () => {
      const res = await skmAgent
        .post('/api/hospital/requests')
        .set('X-CSRF-Token', skmCsrf)
        .send({
          blood_group: 'A+',
          units_needed: 2,
          urgency: 'urgent',
          required_by: futureIso(8),
          ward_notes: 'Surgical ICU Ward-B TestCase07'
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.blood_group).toBe('A+');
      expect(res.body.data.status).toBe('open');
      expect(res.body.data.matched_donors_count).toBeGreaterThanOrEqual(1);

      firstCreatedId = res.body.data.id;
      createdRequestIds.push(firstCreatedId);
    });

    it('TC-08: enforces max 3 open Critical requests per hospital inside transaction (409)', async () => {
      // Fill remaining slots up to 3 open critical requests
      const slotsRemaining = Math.max(0, 3 - initialSkmOpenCritical);
      for (let i = 1; i <= slotsRemaining; i++) {
        const res = await skmAgent
          .post('/api/hospital/requests')
          .set('X-CSRF-Token', skmCsrf)
          .send({
            blood_group: 'O-',
            units_needed: 1,
            urgency: 'critical',
            required_by: futureIso(2),
            ward_notes: `Critical Capacity Slot ${i}`
          });
        expect(res.status).toBe(201);
        createdRequestIds.push(res.body.data.id);
      }

      // 4th open critical request MUST be rejected with 409 ConflictError
      const fourthRes = await skmAgent
        .post('/api/hospital/requests')
        .set('X-CSRF-Token', skmCsrf)
        .send({
          blood_group: 'B+',
          units_needed: 1,
          urgency: 'critical',
          required_by: futureIso(2),
          ward_notes: '4th critical should fail'
        });

      expect(fourthRes.status).toBe(409);
      expect(fourthRes.body.success).toBe(false);
      expect(fourthRes.body.message).toMatch(/3 open Critical/i);
    });
  });

  // --------------------------------------------------------------------------
  // TC-09: Search, Filters, Sort Whitelist & Pagination
  // --------------------------------------------------------------------------
  describe('TC-09: Hospital Requests Search, Filter, Sort Whitelist & Pagination', () => {
    it('filters by search term, urgency, status and blood_group with pagination (200)', async () => {
      const res = await skmAgent.get('/api/hospital/requests').query({
        search: 'Ward-B TestCase07',
        urgency: 'urgent',
        blood_group: 'A+',
        status: 'open',
        sort_by: 'required_by',
        sort_order: 'ASC',
        page: 1,
        limit: 5
      });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data.requests)).toBe(true);
      expect(res.body.data.requests.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data.requests[0].ward_notes).toContain('Ward-B TestCase07');
      expect(res.body.data.pagination).toMatchObject({ page: 1, limit: 5 });
    });

    it('rejects non-whitelisted sort_by field to prevent SQL injection (400)', async () => {
      const res = await skmAgent.get('/api/hospital/requests').query({
        sort_by: 'id; DROP TABLE blood_requests;--'
      });
      expect(res.status).toBe(400);
    });
  });

  // --------------------------------------------------------------------------
  // TC-44: Cross-Hospital Request Isolation (Returns 404 Otherwise)
  // --------------------------------------------------------------------------
  describe('TC-44: Cross-Hospital Isolation / IDOR Guard', () => {
    it('returns 404 when Hospital B tries to view, match, close, cancel, or donate on Hospital A request', async () => {
      // SKM's seeded request 005
      const skmRequestId = '30000000-0000-0000-0000-000000000005';

      const detailRes = await akuhAgent.get(`/api/hospital/requests/${skmRequestId}`);
      expect(detailRes.status).toBe(404);

      const matchesRes = await akuhAgent.get(`/api/hospital/requests/${skmRequestId}/matches`);
      expect(matchesRes.status).toBe(404);

      const closeRes = await akuhAgent
        .patch(`/api/hospital/requests/${skmRequestId}/close`)
        .set('X-CSRF-Token', akuhCsrf);
      expect(closeRes.status).toBe(404);

      const cancelRes = await akuhAgent
        .patch(`/api/hospital/requests/${skmRequestId}/cancel`)
        .set('X-CSRF-Token', akuhCsrf)
        .send({ reason: 'Unauthorized attempt' });
      expect(cancelRes.status).toBe(404);

      const donateRes = await akuhAgent
        .post(`/api/hospital/requests/${skmRequestId}/donations`)
        .set('X-CSRF-Token', akuhCsrf)
        .send({ match_id: '40000000-0000-0000-0000-000000000006', units: 1 });
      expect(donateRes.status).toBe(404);
    });
  });

  // --------------------------------------------------------------------------
  // TC-14: Ranked Donors & Server-Side Phone Masking
  // --------------------------------------------------------------------------
  describe('TC-14: Ranked Donors & Phone Masking Privacy Rule', () => {
    let testReqId;
    let targetMatchId;

    beforeAll(async () => {
      // Create an A+ request at SKM Lahore (matches Hira Noor in Lahore)
      const createRes = await skmAgent
        .post('/api/hospital/requests')
        .set('X-CSRF-Token', skmCsrf)
        .send({
          blood_group: 'A+',
          units_needed: 1,
          urgency: 'normal',
          required_by: futureIso(12),
          ward_notes: 'TC-14 Phone Masking Verification'
        });
      expect(createRes.status).toBe(201);
      testReqId = createRes.body.data.id;
      createdRequestIds.push(testReqId);
    });

    it('masks donor phone server-side while match status is notified and sorts by score DESC', async () => {
      const res = await skmAgent.get(`/api/hospital/requests/${testReqId}/matches`);
      expect(res.status).toBe(200);
      const matches = res.body.data;
      expect(matches.length).toBeGreaterThanOrEqual(1);

      // Verify descending score order
      for (let i = 1; i < matches.length; i++) {
        expect(matches[i - 1].score).toBeGreaterThanOrEqual(matches[i].score);
      }

      const hiraMatch = matches.find((m) => m.donor_id === donorSnapshot.user_id) || matches[0];
      targetMatchId = hiraMatch.match_id;

      expect(hiraMatch.status).toBe('notified');
      expect(hiraMatch.phone_masked).toBe(true);
      expect(hiraMatch.phone).toContain('*');
      expect(hiraMatch.phone).not.toBe('+923000000010');
    });

    it('reveals full donor phone only after donor accepts the match', async () => {
      // Donor accepts via donor endpoint (if match wasn't Hira's, ensure we test with Hira's match)
      const acceptRes = await donorAgent
        .post(`/api/donor/matches/${targetMatchId}/accept`)
        .set('X-CSRF-Token', donorCsrf);
      expect(acceptRes.status).toBe(200);

      const res = await skmAgent.get(`/api/hospital/requests/${testReqId}/matches`);
      expect(res.status).toBe(200);
      const acceptedMatch = res.body.data.find((m) => m.match_id === targetMatchId);

      expect(acceptedMatch.status).toBe('accepted');
      expect(acceptedMatch.phone_masked).toBe(false);
      expect(acceptedMatch.phone).not.toContain('*');
    });
  });

  // --------------------------------------------------------------------------
  // TC-15: Record Donation, Close Request, Cancel Request (Trust Score + Audit) & Inventory
  // --------------------------------------------------------------------------
  describe('TC-15: Donation Completion, Close/Cancel & Inventory Management', () => {
    it('completes donation atomically: inserts donation, sets match=donated, increments inventory, updates request, notifies donor', async () => {
      // Create a 1-unit B+ request at SKM
      const reqRes = await skmAgent
        .post('/api/hospital/requests')
        .set('X-CSRF-Token', skmCsrf)
        .send({
          blood_group: 'B+',
          units_needed: 1,
          urgency: 'normal',
          required_by: futureIso(10),
          ward_notes: 'TC-15 Donation Flow'
        });
      expect(reqRes.status).toBe(201);
      const reqId = reqRes.body.data.id;
      createdRequestIds.push(reqId);

      const matchesRes = await skmAgent.get(`/api/hospital/requests/${reqId}/matches`);
      expect(matchesRes.body.data.length).toBeGreaterThanOrEqual(1);
      const chosenMatch = matchesRes.body.data[0];

      const chosenSnap = await pool.query(
        `SELECT user_id, last_donation_date, is_available FROM donors WHERE user_id = $1;`,
        [chosenMatch.donor_id]
      );
      if (chosenSnap.rows[0]) {
        donorSnapshots.push(chosenSnap.rows[0]);
      }

      const beforeInvRes = await pool.query(
        `SELECT units_available FROM blood_inventory WHERE hospital_id = $1 AND blood_group = 'B+';`,
        [skmUser.id]
      );
      const invBefore = Number(beforeInvRes.rows[0]?.units_available ?? 0);

      const donateRes = await skmAgent
        .post(`/api/hospital/requests/${reqId}/donations`)
        .set('X-CSRF-Token', skmCsrf)
        .send({ match_id: chosenMatch.match_id, units: 1 });

      expect(donateRes.status).toBe(201);
      expect(donateRes.body.data.donation.units).toBe(1);
      expect(donateRes.body.data.request.units_fulfilled).toBe(1);
      expect(donateRes.body.data.request.status).toBe('fulfilled');
      expect(donateRes.body.data.inventory.units_available).toBe(invBefore + 1);

      // Verify match status set to donated & notification created for donor
      const matchCheck = await pool.query(
        `SELECT status FROM request_matches WHERE id = $1;`,
        [chosenMatch.match_id]
      );
      expect(matchCheck.rows[0].status).toBe('donated');

      const notifCheck = await pool.query(
        `SELECT message FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1;`,
        [chosenMatch.donor_id]
      );
      expect(notifCheck.rows[0].message).toMatch(/verified your donation/i);
    });

    it('closes an open request without trust score penalty (200)', async () => {
      const reqRes = await skmAgent
        .post('/api/hospital/requests')
        .set('X-CSRF-Token', skmCsrf)
        .send({
          blood_group: 'AB+',
          units_needed: 1,
          urgency: 'normal',
          required_by: futureIso(10),
          ward_notes: 'TC-15 Close Flow'
        });
      const reqId = reqRes.body.data.id;
      createdRequestIds.push(reqId);

      const closeRes = await skmAgent
        .patch(`/api/hospital/requests/${reqId}/close`)
        .set('X-CSRF-Token', skmCsrf);

      expect(closeRes.status).toBe(200);
      expect(closeRes.body.data.status).toBe('closed');
    });

    it('cancels an open request, reduces hospital trust_score, and writes audit log (200)', async () => {
      const reqRes = await skmAgent
        .post('/api/hospital/requests')
        .set('X-CSRF-Token', skmCsrf)
        .send({
          blood_group: 'AB+',
          units_needed: 1,
          urgency: 'normal',
          required_by: futureIso(10),
          ward_notes: 'TC-15 Cancel Flow'
        });
      const reqId = reqRes.body.data.id;
      createdRequestIds.push(reqId);

      const cancelRes = await skmAgent
        .patch(`/api/hospital/requests/${reqId}/cancel`)
        .set('X-CSRF-Token', skmCsrf)
        .send({ reason: 'Patient discharged prior to transfusion' });

      const expectedScore = Math.max(0, initialSkmTrustScore - 5);
      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.data.request.status).toBe('cancelled');
      expect(cancelRes.body.data.trust_score).toBe(expectedScore);

      const auditCheck = await pool.query(
        `SELECT action, new_value FROM audit_logs WHERE entity_id = $1 AND action = 'CANCEL_BLOOD_REQUEST';`,
        [reqId]
      );
      expect(auditCheck.rows.length).toBe(1);
      expect(auditCheck.rows[0].new_value.trust_score).toBe(expectedScore);
    });

    it('GET and PUT /api/hospital/inventory retrieves all 8 blood groups and persists updates (200)', async () => {
      const getRes = await skmAgent.get('/api/hospital/inventory');
      expect(getRes.status).toBe(200);
      expect(getRes.body.data).toHaveLength(8);

      const putRes = await skmAgent
        .put('/api/hospital/inventory')
        .set('X-CSRF-Token', skmCsrf)
        .send({ blood_group: 'B+', units_available: initialSkmInventoryBPos + 3 });

      expect(putRes.status).toBe(200);
      const bPos = putRes.body.data.find((i) => i.blood_group === 'B+');
      expect(bPos.units_available).toBe(initialSkmInventoryBPos + 3);
    });
  });
});
