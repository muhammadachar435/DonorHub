import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { pool } from '../config/db.js';
import { escapeCsvCell } from '../src/services/AdminService.js';

describe('Admin APIs, RBAC, Analytics, Moderation & CSV Export Module (TC-06, TC-17 to TC-20)', () => {
  let adminAgent;
  let adminCsrf;
  let adminUser;

  let donorAgent;
  let donorUser;

  const createdCityIds = [];
  const createdRequestIds = [];

  const sandemanHospitalId = '10000000-0000-0000-0000-000000000005';
  let sandemanInitialState = null;
  let initialSettings = {};

  beforeAll(async () => {
    // 1. Login Admin (admin@donornexa.pk / Password@123)
    adminAgent = request.agent(app);
    const aCsrf = await adminAgent.get('/api/auth/csrf');
    const aLogin = await adminAgent
      .post('/api/auth/login')
      .set('X-CSRF-Token', aCsrf.body.data.csrfToken)
      .send({ email: 'admin@donornexa.pk', password: 'Password@123' });
    expect(aLogin.status).toBe(200);
    adminUser = aLogin.body.data.user;
    adminCsrf = aLogin.body.data.csrfToken;

    // 2. Login Donor (used for RBAC & block/unblock check)
    donorAgent = request.agent(app);
    const dCsrf = await donorAgent.get('/api/auth/csrf');
    const dLogin = await donorAgent
      .post('/api/auth/login')
      .set('X-CSRF-Token', dCsrf.body.data.csrfToken)
      .send({ email: 'ali.o_pos@gmail.com', password: 'Password@123' });
    expect(dLogin.status).toBe(200);
    donorUser = dLogin.body.data.user;

    // Snapshot Sandeman Hospital & Settings to restore in afterAll
    const hSnap = await pool.query(
      `SELECT h.verification_status, h.rejection_reason, u.status AS user_status
       FROM hospitals h JOIN users u ON h.user_id = u.id
       WHERE h.user_id = $1;`,
      [sandemanHospitalId]
    );
    sandemanInitialState = hSnap.rows[0];

    const sSnap = await pool.query(`SELECT key, value FROM settings;`);
    for (const r of sSnap.rows) {
      initialSettings[r.key] = r.value;
    }
  });

  afterAll(async () => {
    if (createdRequestIds.length > 0) {
      await pool.query(`DELETE FROM blood_requests WHERE id = ANY($1::uuid[]);`, [
        createdRequestIds
      ]);
    }
    if (createdCityIds.length > 0) {
      await pool.query(`DELETE FROM cities WHERE id = ANY($1::int[]);`, [createdCityIds]);
    }

    if (sandemanInitialState) {
      await pool.query(
        `UPDATE hospitals SET verification_status = $1, rejection_reason = $2 WHERE user_id = $3;`,
        [
          sandemanInitialState.verification_status,
          sandemanInitialState.rejection_reason,
          sandemanHospitalId
        ]
      );
      await pool.query(`UPDATE users SET status = $1 WHERE id = $2;`, [
        sandemanInitialState.user_status,
        sandemanHospitalId
      ]);
    }

    // Ensure donorUser restored to active
    await pool.query(`UPDATE users SET status = 'active' WHERE id = $1;`, [donorUser.id]);

    // Restore settings values
    for (const [k, v] of Object.entries(initialSettings)) {
      await pool.query(`UPDATE settings SET value = $1 WHERE key = $2;`, [v, k]);
    }
  });

  // --------------------------------------------------------------------------
  // TC-06: Admin RBAC & Dashboard Analytics
  // --------------------------------------------------------------------------
  describe('TC-06: Admin Role Guard & Dashboard Analytics', () => {
    it('blocks unauthenticated (401) and non-admin (403) access to /api/admin/*', async () => {
      const guestRes = await request(app).get('/api/admin/dashboard');
      expect(guestRes.status).toBe(401);

      const donorRes = await donorAgent.get('/api/admin/dashboard');
      expect(donorRes.status).toBe(403);
    });

    it('returns 8-week request counts, blood-group demand vs supply, fulfilment rate & counts (200)', async () => {
      const res = await adminAgent.get('/api/admin/dashboard');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const { counts, fulfilmentRate, requestsPerWeek, demandVsSupply } = res.body.data;
      expect(counts).toHaveProperty('totalUsers');
      expect(counts).toHaveProperty('eligibleDonors');
      expect(counts).toHaveProperty('verifiedHospitals');
      expect(counts).toHaveProperty('openRequests');

      expect(requestsPerWeek).toHaveLength(8);
      expect(demandVsSupply).toHaveLength(8);
      expect(typeof fulfilmentRate.unitLevelPct).toBe('number');
      expect(typeof fulfilmentRate.requestLevelPct).toBe('number');
      expect(fulfilmentRate.trend).toHaveLength(8);
    });
  });

  // --------------------------------------------------------------------------
  // TC-17: Hospital Verification Workflow (Approve / Reject with Reason)
  // --------------------------------------------------------------------------
  describe('TC-17: Hospital Verification & Audit', () => {
    it('lists pending hospitals with normalized licence_url (200)', async () => {
      const res = await adminAgent
        .get('/api/admin/hospitals')
        .query({ verification_status: 'pending' });
      expect(res.status).toBe(200);
      expect(res.body.data.hospitals.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data.hospitals[0].licence_url).toMatch(
        /^\/api\/admin\/hospitals\/[0-9a-f-]+\/licence$/i
      );
    });

    it('requires a descriptive rejection reason when rejecting (400)', async () => {
      const res = await adminAgent
        .patch(`/api/admin/hospitals/${sandemanHospitalId}/verify`)
        .set('X-CSRF-Token', adminCsrf)
        .send({ action: 'reject', rejection_reason: 'no' });
      expect(res.status).toBe(400);
    });

    it('rejects then approves hospital atomically with notifications and audit logs (200)', async () => {
      // 1. Reject with valid reason
      const rejectRes = await adminAgent
        .patch(`/api/admin/hospitals/${sandemanHospitalId}/verify`)
        .set('X-CSRF-Token', adminCsrf)
        .send({
          action: 'reject',
          rejection_reason: 'Submitted PDF certificate scan is blurry and illegible'
        });

      expect(rejectRes.status).toBe(200);
      expect(rejectRes.body.data.verification_status).toBe('rejected');
      expect(rejectRes.body.data.rejection_reason).toContain('blurry');

      // 2. Approve hospital
      const approveRes = await adminAgent
        .patch(`/api/admin/hospitals/${sandemanHospitalId}/verify`)
        .set('X-CSRF-Token', adminCsrf)
        .send({ action: 'approve' });

      expect(approveRes.status).toBe(200);
      expect(approveRes.body.data.verification_status).toBe('verified');
      expect(approveRes.body.data.rejection_reason).toBeNull();

      const auditCheck = await pool.query(
        `SELECT action FROM audit_logs WHERE entity_id = $1 AND action IN ('REJECT_HOSPITAL', 'VERIFY_HOSPITAL');`,
        [sandemanHospitalId]
      );
      expect(auditCheck.rows.length).toBeGreaterThanOrEqual(2);
    });
  });

  // --------------------------------------------------------------------------
  // TC-18: User Search/Filter/Sort/Pagination & Immediate Block/Unblock
  // --------------------------------------------------------------------------
  describe('TC-18: Users Listing & Block/Unblock Enforcement', () => {
    it('supports search, role filter, sort whitelist, and pagination without leaking password_hash (200)', async () => {
      const res = await adminAgent.get('/api/admin/users').query({
        search: 'ali.o_pos',
        role: 'donor',
        sort_by: 'name',
        sort_order: 'ASC',
        page: 1,
        limit: 5
      });

      expect(res.status).toBe(200);
      expect(res.body.data.users).toHaveLength(1);
      expect(res.body.data.users[0]).not.toHaveProperty('password_hash');

      // Reject invalid sort column cleanly
      const badSort = await adminAgent
        .get('/api/admin/users')
        .query({ sort_by: 'password_hash' });
      expect(badSort.status).toBe(400);
    });

    it('prevents admin from blocking own account (409) and immediately blocks target user session (403)', async () => {
      const selfBlock = await adminAgent
        .patch(`/api/admin/users/${adminUser.id}/block`)
        .set('X-CSRF-Token', adminCsrf);
      expect(selfBlock.status).toBe(409);

      // Block donorUser
      const blockRes = await adminAgent
        .patch(`/api/admin/users/${donorUser.id}/block`)
        .set('X-CSRF-Token', adminCsrf);
      expect(blockRes.status).toBe(200);
      expect(blockRes.body.data.status).toBe('blocked');

      // Donor's existing agent session must immediately fail (401 because session revoked, and re-login fails with 403)
      const blockedCheck = await donorAgent.get('/api/donor/profile');
      expect(blockedCheck.status).toBe(401);

      const dCsrf2 = await donorAgent.get('/api/auth/csrf');
      const blockedLogin = await donorAgent
        .post('/api/auth/login')
        .set('X-CSRF-Token', dCsrf2.body.data.csrfToken)
        .send({ email: 'ali.o_pos@gmail.com', password: 'Password@123' });
      expect(blockedLogin.status).toBe(403);

      // Unblock donorUser
      const unblockRes = await adminAgent
        .patch(`/api/admin/users/${donorUser.id}/unblock`)
        .set('X-CSRF-Token', adminCsrf);
      expect(unblockRes.status).toBe(200);
      expect(unblockRes.body.data.status).toBe('active');
    });
  });

  // --------------------------------------------------------------------------
  // TC-19: Cities CRUD & Settings Validation
  // --------------------------------------------------------------------------
  describe('TC-19: Cities CRUD & System Settings Management', () => {
    it('creates, updates, lists, and deletes a city while rejecting deletion of in-use cities (409)', async () => {
      const createRes = await adminAgent
        .post('/api/admin/cities')
        .set('X-CSRF-Token', adminCsrf)
        .send({ city_name: 'Sukkur Test City', province: 'Sindh' });
      expect(createRes.status).toBe(201);
      const newCityId = createRes.body.data.id;
      createdCityIds.push(newCityId);

      const updateRes = await adminAgent
        .put(`/api/admin/cities/${newCityId}`)
        .set('X-CSRF-Token', adminCsrf)
        .send({ city_name: 'Sukkur Updated', province: 'Sindh' });
      expect(updateRes.status).toBe(200);
      expect(updateRes.body.data.city_name).toBe('Sukkur Updated');

      // Cannot delete Karachi (city_id 1) because donors/hospitals reference it (FK ON DELETE RESTRICT)
      const deleteInUse = await adminAgent
        .delete('/api/admin/cities/1')
        .set('X-CSRF-Token', adminCsrf);
      expect(deleteInUse.status).toBe(409);

      // Unused newly created city deletes cleanly
      const deleteUnused = await adminAgent
        .delete(`/api/admin/cities/${newCityId}`)
        .set('X-CSRF-Token', adminCsrf);
      expect(deleteUnused.status).toBe(200);
    });

    it('validates and updates cool_down_days, top_n, scoring weights & response window settings (200 / 400)', async () => {
      const invalidRes = await adminAgent
        .put('/api/admin/settings')
        .set('X-CSRF-Token', adminCsrf)
        .send({ cool_down_days: 5 }); // Below min 30
      expect(invalidRes.status).toBe(400);

      const validRes = await adminAgent
        .put('/api/admin/settings')
        .set('X-CSRF-Token', adminCsrf)
        .send({
          cool_down_days: 95,
          top_n: 6,
          match_weight_exact_group: 45,
          critical_match_response_window_minutes: 25
        });

      expect(validRes.status).toBe(200);
      expect(validRes.body.data.cool_down_days).toBe('95');
      expect(validRes.body.data.top_n).toBe('6');
      expect(validRes.body.data.match_weight_exact_group).toBe('45');
      expect(validRes.body.data.critical_match_response_window_minutes).toBe('25');
    });
  });

  // --------------------------------------------------------------------------
  // TC-20: Audit Log Filtering & Streaming CSV Export with Formula Injection Escaping
  // --------------------------------------------------------------------------
  describe('TC-20: Audit Log Explorer & Safe CSV Streaming Export', () => {
    it('filters audit logs by action, entity, date range and paginates safely (200)', async () => {
      const today = new Date().toISOString().split('T')[0];
      const res = await adminAgent.get('/api/admin/audit-logs').query({
        action: 'VERIFY_HOSPITAL',
        entity: 'hospitals',
        start_date: `${today}T00:00:00Z`,
        end_date: `${today}T23:59:59Z`,
        sort_by: 'created_at',
        sort_order: 'DESC',
        page: 1,
        limit: 10
      });

      expect(res.status).toBe(200);
      expect(res.body.data.logs.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data.logs[0].action).toBe('VERIFY_HOSPITAL');
    });

    it('escapes spreadsheet formula injection payloads (=, +, -, @) in CSV cells', () => {
      expect(escapeCsvCell("=CMD|'/C calc'!A0")).toBe(`"'=CMD|'/C calc'!A0"`);
      expect(escapeCsvCell('+1+1')).toBe(`"'+1+1"`);
      expect(escapeCsvCell('-2+3')).toBe(`"'-2+3"`);
      expect(escapeCsvCell('@SUM(A1:A5)')).toBe(`"'@SUM(A1:A5)"`);
      expect(escapeCsvCell('Normal "Ward" Note')).toBe(`"Normal ""Ward"" Note"`);
    });

    it('streams CSV exports for requests, donors, hospitals, and audit-logs while neutralizing formulas', async () => {
      // Insert a blood request containing a formula injection attempt in ward_notes
      const injReq = await pool.query(
        `INSERT INTO blood_requests (hospital_id, blood_group, units_needed, urgency, required_by, ward_notes, status)
         VALUES ('10000000-0000-0000-0000-000000000001', 'O+', 1, 'normal', NOW() + INTERVAL '5 hours', '=HYPERLINK("http://evil.example","Click")', 'open')
         RETURNING id;`
      );
      createdRequestIds.push(injReq.rows[0].id);

      const exportReqRes = await adminAgent.get('/api/admin/export/requests');
      expect(exportReqRes.status).toBe(200);
      expect(exportReqRes.headers['content-type']).toMatch(/text\/csv/i);
      expect(exportReqRes.headers['content-disposition']).toMatch(/donornexa-requests-/);
      // Assert formula prefix is quoted with single tick inside CSV
      expect(exportReqRes.text).toContain(`"'=HYPERLINK`);

      // Verify other allowed export types stream 200 and invalid type returns 400
      const donorsCsv = await adminAgent.get('/api/admin/export/donors');
      expect(donorsCsv.status).toBe(200);
      expect(donorsCsv.text).toContain('"cnic"');

      const hospCsv = await adminAgent.get('/api/admin/export/hospitals');
      expect(hospCsv.status).toBe(200);

      const auditCsv = await adminAgent.get('/api/admin/export/audit-logs');
      expect(auditCsv.status).toBe(200);

      const invalidType = await adminAgent.get('/api/admin/export/secrets');
      expect(invalidType.status).toBe(400);
    });
  });
});
