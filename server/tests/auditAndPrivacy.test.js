import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { pool } from '../config/db.js';
import { AuditService, auditService } from '../src/services/AuditService.js';
import {
  maskDonorPhone,
  serializeMatchedDonorForHospital
} from '../src/utils/privacySerializer.js';

describe('AuditService, Append-Only Logs, Trust Proxy IP & Privacy DTO (TC-12, TC-32, TC-44)', () => {
  const createdRequestIds = [];

  let akuhAgent;
  let akuhCsrf;
  let akuhId;

  let skmAgent;
  let skmCsrf;

  let zainabAgent;
  let zainabCsrf;
  let zainabId;

  let aliAgent;
  let aliCsrf;
  let aliId;

  beforeAll(async () => {
    // Use distinct client IPs per actor via X-Forwarded-For so login rate limiters stay isolated
    akuhAgent = request.agent(app);
    const akCsrf = await akuhAgent.get('/api/auth/csrf').set('X-Forwarded-For', '198.51.100.11');
    const akLogin = await akuhAgent
      .post('/api/auth/login')
      .set('X-Forwarded-For', '198.51.100.11')
      .set('X-CSRF-Token', akCsrf.body.data.csrfToken)
      .send({ email: 'emergency@akuh.edu.pk', password: 'Password@123' });
    expect(akLogin.status).toBe(200);
    akuhId = akLogin.body.data.user.id;
    akuhCsrf = akLogin.body.data.csrfToken;

    skmAgent = request.agent(app);
    const skCsrf = await skmAgent.get('/api/auth/csrf').set('X-Forwarded-For', '198.51.100.12');
    const skLogin = await skmAgent
      .post('/api/auth/login')
      .set('X-Forwarded-For', '198.51.100.12')
      .set('X-CSRF-Token', skCsrf.body.data.csrfToken)
      .send({ email: 'bloodbank@skm.org.pk', password: 'Password@123' });
    expect(skLogin.status).toBe(200);
    skmCsrf = skLogin.body.data.csrfToken;

    zainabAgent = request.agent(app);
    const zCsrf = await zainabAgent.get('/api/auth/csrf').set('X-Forwarded-For', '198.51.100.13');
    const zLogin = await zainabAgent
      .post('/api/auth/login')
      .set('X-Forwarded-For', '198.51.100.13')
      .set('X-CSRF-Token', zCsrf.body.data.csrfToken)
      .send({ email: 'zainab.o_neg@gmail.com', password: 'Password@123' });
    expect(zLogin.status).toBe(200);
    zainabId = zLogin.body.data.user.id;
    zainabCsrf = zLogin.body.data.csrfToken;

    aliAgent = request.agent(app);
    const alCsrf = await aliAgent.get('/api/auth/csrf').set('X-Forwarded-For', '198.51.100.14');
    const alLogin = await aliAgent
      .post('/api/auth/login')
      .set('X-Forwarded-For', '198.51.100.14')
      .set('X-CSRF-Token', alCsrf.body.data.csrfToken)
      .send({ email: 'ali.o_pos@gmail.com', password: 'Password@123' });
    expect(alLogin.status).toBe(200);
    aliId = alLogin.body.data.user.id;
    aliCsrf = alLogin.body.data.csrfToken;
  });

  afterAll(async () => {
    if (createdRequestIds.length > 0) {
      await pool.query(`DELETE FROM blood_requests WHERE id = ANY($1::uuid[]);`, [
        createdRequestIds
      ]);
    }
  });

  // --------------------------------------------------------------------------
  // 1. Unit tests for IP normalization & Privacy Serializer DTO
  // --------------------------------------------------------------------------
  it('normalizes IPv4-mapped IPv6 addresses cleanly inside AuditService', () => {
    const svc = new AuditService();
    expect(svc.normalizeIp('::ffff:203.0.113.45')).toBe('203.0.113.45');
    expect(svc.normalizeIp('192.168.1.10')).toBe('192.168.1.10');
    expect(svc.normalizeIp('   ')).toBeNull();
    expect(svc.normalizeIp(null)).toBeNull();
  });

  it('masks donor phone as 03XX-XXX-**89 and omits CNIC, email, exact DOB until acceptance (TC-32)', () => {
    expect(maskDonorPhone('0300-1234589')).toBe('03XX-XXX-**89');
    expect(maskDonorPhone('03219876543')).toBe('03XX-XXX-**43');

    const rawDonorRow = {
      match_id: '33333333-0000-0000-0000-000000000001',
      request_id: '44444444-0000-0000-0000-000000000001',
      donor_id: '20000000-0000-0000-0000-000000000001',
      donor_name: 'Zainab Tariq',
      donor_email: 'zainab.o_neg@gmail.com',
      blood_group: 'O-',
      cnic: '42101-1234567-2',
      dob: '1997-05-14',
      phone: '0300-1234589',
      city_name: 'Karachi',
      province: 'Sindh',
      score: '95.50',
      status: 'notified',
      decline_reason: null,
      notified_at: new Date().toISOString(),
      responded_at: null,
      response_rate: '100',
      last_donation_date: null
    };

    const maskedDto = serializeMatchedDonorForHospital(rawDonorRow);
    expect(maskedDto.phone).toBe('03XX-XXX-**89');
    expect(maskedDto.phone_masked).toBe(true);
    expect(maskedDto.contact_revealed).toBe(false);
    expect(maskedDto.cnic).toBeUndefined();
    expect(maskedDto.email).toBeUndefined();
    expect(maskedDto.dob).toBeUndefined();
    expect(typeof maskedDto.age_years).toBe('number');

    const acceptedDto = serializeMatchedDonorForHospital({
      ...rawDonorRow,
      status: 'accepted'
    });
    expect(acceptedDto.phone).toBe('0300-1234589');
    expect(acceptedDto.phone_masked).toBe(false);
    expect(acceptedDto.contact_revealed).toBe(true);
    expect(acceptedDto.cnic).toBe('42101-1234567-2');
    expect(acceptedDto.email).toBe('zainab.o_neg@gmail.com');
    expect(acceptedDto.dob).toBe('1997-05-14');
  });

  // --------------------------------------------------------------------------
  // TC-33: Append-Only Immutability Proof on audit_logs (PostgreSQL Trigger 42501)
  // --------------------------------------------------------------------------
  it('TC-33: enforces strict append-only immutability on audit_logs (blocks UPDATE and DELETE with SQLSTATE 42501)', async () => {
    const inserted = await auditService.log({
      userId: akuhId,
      action: 'APPEND_ONLY_IMMUTABILITY_TEST',
      entity: 'audit_logs',
      entityId: akuhId,
      newValue: { verified: true },
      ip: '::ffff:198.51.100.99'
    });

    expect(inserted).toBeTruthy();
    expect(inserted.id).toBeTruthy();
    expect(inserted.ip_address).toBe('198.51.100.99');

    await expect(
      pool.query(`UPDATE audit_logs SET action = 'TAMPERED_ACTION' WHERE id = $1;`, [inserted.id])
    ).rejects.toMatchObject({
      code: '42501',
      message: expect.stringMatching(/append-only/i)
    });

    await expect(
      pool.query(`DELETE FROM audit_logs WHERE id = $1;`, [inserted.id])
    ).rejects.toMatchObject({
      code: '42501',
      message: expect.stringMatching(/append-only/i)
    });
  });

  // --------------------------------------------------------------------------
  // 3. Real Client IP Capture via Trust Proxy & HTTP Privacy / Contact Reveal (TC-12, TC-32, TC-44)
  // --------------------------------------------------------------------------
  it('captures real client IP from X-Forwarded-For, hides PII pre-acceptance, isolates hospitals (TC-44), and logs CONTACT_REVEALED on reveal (TC-12, TC-32)', async () => {
    const reqRes = await pool.query(
      `INSERT INTO blood_requests (hospital_id, blood_group, units_needed, units_fulfilled, urgency, required_by, status)
       VALUES ($1, 'O-', 1, 0, 'urgent', NOW() + INTERVAL '5 hours', 'open')
       RETURNING id;`,
      [akuhId]
    );
    const reqId = reqRes.rows[0].id;
    createdRequestIds.push(reqId);

    const matchRes = await pool.query(
      `INSERT INTO request_matches (request_id, donor_id, score, status)
       VALUES ($1, $2, 98.50, 'notified')
       RETURNING id;`,
      [reqId, zainabId]
    );
    const matchId = matchRes.rows[0].id;

    // A. Pre-acceptance: Hospital fetches matches -> phone masked 03XX-XXX-**XX, PII omitted
    const preMatchesRes = await akuhAgent
      .get(`/api/hospital/requests/${reqId}/matches`)
      .set('X-Forwarded-For', '203.0.113.71');
    expect(preMatchesRes.status).toBe(200);
    expect(preMatchesRes.body.data).toHaveLength(1);
    const preMatch = preMatchesRes.body.data[0];
    expect(preMatch.phone).toMatch(/^03XX-XXX-\*\*\d{2}$/);
    expect(preMatch.phone_masked).toBe(true);
    expect(preMatch.cnic).toBeUndefined();
    expect(preMatch.email).toBeUndefined();
    expect(preMatch.dob).toBeUndefined();

    // B. Pre-acceptance explicit reveal endpoint is blocked (409 Conflict)
    const preRevealRes = await akuhAgent
      .post(`/api/hospital/requests/${reqId}/matches/${matchId}/reveal`)
      .set('X-Forwarded-For', '203.0.113.71')
      .set('X-CSRF-Token', akuhCsrf);
    expect(preRevealRes.status).toBe(409);

    // C. TC-44 Cross-hospital isolation: SKM receives 404 on AKUH request matches & reveal
    const skmMatchesRes = await skmAgent
      .get(`/api/hospital/requests/${reqId}/matches`)
      .set('X-Forwarded-For', '203.0.113.72');
    expect(skmMatchesRes.status).toBe(404);

    const skmRevealRes = await skmAgent
      .post(`/api/hospital/requests/${reqId}/matches/${matchId}/reveal`)
      .set('X-Forwarded-For', '203.0.113.72')
      .set('X-CSRF-Token', skmCsrf);
    expect(skmRevealRes.status).toBe(404);

    // D. Donor accepts match using forwarded IP -> AllocationService writes ACCEPT_MATCH with real IP
    const acceptRes = await zainabAgent
      .post(`/api/donor/matches/${matchId}/accept`)
      .set('X-Forwarded-For', '203.0.113.73')
      .set('X-CSRF-Token', zainabCsrf);
    expect(acceptRes.status).toBe(200);

    const acceptAudit = await pool.query(
      `SELECT user_id, action, ip_address
       FROM audit_logs
       WHERE action = 'ACCEPT_MATCH' AND entity_id = $1
       ORDER BY created_at DESC LIMIT 1;`,
      [matchId]
    );
    expect(acceptAudit.rows).toHaveLength(1);
    expect(acceptAudit.rows[0].user_id).toBe(zainabId);
    expect(acceptAudit.rows[0].ip_address).toBe('203.0.113.73');

    // E. Post-acceptance explicit reveal returns full phone/email/cnic/dob & logs CONTACT_REVEALED with hospital's real IP
    const revealRes = await akuhAgent
      .post(`/api/hospital/requests/${reqId}/matches/${matchId}/reveal`)
      .set('X-Forwarded-For', '203.0.113.77')
      .set('X-CSRF-Token', akuhCsrf);
    expect(revealRes.status).toBe(200);
    expect(revealRes.body.data.phone_masked).toBe(false);
    expect(revealRes.body.data.phone).not.toContain('*');
    expect(revealRes.body.data.email).toBe('zainab.o_neg@gmail.com');
    expect(revealRes.body.data.cnic).toBeTruthy();
    expect(revealRes.body.data.dob).toBeTruthy();

    const revealAudit = await pool.query(
      `SELECT user_id, action, entity, entity_id, ip_address, new_value
       FROM audit_logs
       WHERE action = 'CONTACT_REVEALED' AND entity_id = $1
       ORDER BY created_at DESC LIMIT 1;`,
      [matchId]
    );
    expect(revealAudit.rows).toHaveLength(1);
    expect(revealAudit.rows[0].user_id).toBe(akuhId);
    expect(revealAudit.rows[0].ip_address).toBe('203.0.113.77');
    expect(revealAudit.rows[0].new_value.revealed_to_hospital).toBe(true);
  });

  // --------------------------------------------------------------------------
  // 4. Donor Decline Match Audit Logging with Real Client IP
  // --------------------------------------------------------------------------
  it('records DECLINE_MATCH in audit_logs with old/new status and real client IP', async () => {
    const reqRes = await pool.query(
      `INSERT INTO blood_requests (hospital_id, blood_group, units_needed, units_fulfilled, urgency, required_by, status)
       VALUES ($1, 'O+', 1, 0, 'normal', NOW() + INTERVAL '6 hours', 'open')
       RETURNING id;`,
      [akuhId]
    );
    const reqId = reqRes.rows[0].id;
    createdRequestIds.push(reqId);

    const matchRes = await pool.query(
      `INSERT INTO request_matches (request_id, donor_id, score, status)
       VALUES ($1, $2, 85.00, 'notified')
       RETURNING id;`,
      [reqId, aliId]
    );
    const matchId = matchRes.rows[0].id;

    const declineRes = await aliAgent
      .post(`/api/donor/matches/${matchId}/decline`)
      .set('X-Forwarded-For', '198.51.100.55')
      .set('X-CSRF-Token', aliCsrf)
      .send({ decline_reason: 'Out of station' });
    expect(declineRes.status).toBe(200);

    const declineAudit = await pool.query(
      `SELECT user_id, action, entity, entity_id, old_value, new_value, ip_address
       FROM audit_logs
       WHERE action = 'DECLINE_MATCH' AND entity_id = $1
       ORDER BY created_at DESC LIMIT 1;`,
      [matchId]
    );
    expect(declineAudit.rows).toHaveLength(1);
    expect(declineAudit.rows[0].user_id).toBe(aliId);
    expect(declineAudit.rows[0].old_value.status).toBe('notified');
    expect(declineAudit.rows[0].new_value.status).toBe('declined');
    expect(declineAudit.rows[0].new_value.decline_reason).toBe('Out of station');
    expect(declineAudit.rows[0].ip_address).toBe('198.51.100.55');
  });
});
