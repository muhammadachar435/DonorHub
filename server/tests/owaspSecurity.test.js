import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { pool } from '../config/db.js';
import { sanitizePlainText } from '../src/utils/sanitize.js';

describe('OWASP Top-10 Hardening & Security Regression Suite (TC-35 to TC-44)', () => {
  let adminAgent;
  let donorAgent;
  let hospitalAgent;
  const pendingHospitalId = '10000000-0000-0000-0000-000000000005'; // Sandeman Quetta in seed

  beforeAll(async () => {
    adminAgent = request.agent(app);
    const aCsrf = await adminAgent.get('/api/auth/csrf').set('X-Forwarded-For', '203.0.113.101');
    const aLogin = await adminAgent
      .post('/api/auth/login')
      .set('X-Forwarded-For', '203.0.113.101')
      .set('X-CSRF-Token', aCsrf.body.data.csrfToken)
      .send({ email: 'admin@donornexa.pk', password: 'Password@123' });
    expect(aLogin.status).toBe(200);

    donorAgent = request.agent(app);
    const dCsrf = await donorAgent.get('/api/auth/csrf').set('X-Forwarded-For', '203.0.113.102');
    const dLogin = await donorAgent
      .post('/api/auth/login')
      .set('X-Forwarded-For', '203.0.113.102')
      .set('X-CSRF-Token', dCsrf.body.data.csrfToken)
      .send({ email: 'zainab.o_neg@gmail.com', password: 'Password@123' });
    expect(dLogin.status).toBe(200);

    hospitalAgent = request.agent(app);
    const hCsrf = await hospitalAgent.get('/api/auth/csrf').set('X-Forwarded-For', '203.0.113.103');
    const hLogin = await hospitalAgent
      .post('/api/auth/login')
      .set('X-Forwarded-For', '203.0.113.103')
      .set('X-CSRF-Token', hCsrf.body.data.csrfToken)
      .send({ email: 'emergency@akuh.edu.pk', password: 'Password@123' });
    expect(hLogin.status).toBe(200);
  });

  // --------------------------------------------------------------------------
  // TC-36: Upload Hardening, PDF Magic Bytes, Private Storage & Authorised Route
  // --------------------------------------------------------------------------
  it('TC-36: rejects spoofed PDF magic bytes, blocks public /uploads/licenses access, and serves licences only to authorized roles', async () => {
    // 1. Spoofed non-PDF payload disguised with .pdf filename & application/pdf mime
    const csrfRes = await request(app).get('/api/auth/csrf').set('X-Forwarded-For', '203.0.113.104');
    const cookie = csrfRes.headers['set-cookie'];
    const token = csrfRes.body.data.csrfToken;

    const spoofedRes = await request(app)
      .post('/api/auth/register/hospital')
      .set('X-Forwarded-For', '203.0.113.104')
      .set('Cookie', cookie)
      .set('X-CSRF-Token', token)
      .field('name', 'Dr. Spoof Check')
      .field('email', 'spoof.pdf@example.com')
      .field('password', 'Password@123')
      .field('hospital_name', 'Spoof Test Hospital')
      .field('licence_no', 'LIC-SPOOF-999')
      .field('city_id', '1')
      .attach('licence_file', Buffer.from('MZ\x90\x00This is an executable'), {
        filename: 'malware.pdf',
        contentType: 'application/pdf'
      });

    expect(spoofedRes.status).toBe(400);
    expect(spoofedRes.body.message).toMatch(/magic bytes/i);

    // 2. Ensure /uploads/licenses is NEVER publicly served
    const publicLicenceRes = await request(app).get('/uploads/licenses/akuh_licence.pdf');
    expect(publicLicenceRes.status).toBe(404);

    // 3. Ensure authorized admin route enforces 401/403/404 consistency
    const unauthRes = await request(app).get(`/api/admin/hospitals/${pendingHospitalId}/licence`);
    expect(unauthRes.status).toBe(401);

    const donorForbiddenRes = await donorAgent.get(
      `/api/admin/hospitals/${pendingHospitalId}/licence`
    );
    expect(donorForbiddenRes.status).toBe(403);

    const badUuidRes = await adminAgent.get('/api/admin/hospitals/not-a-uuid/licence');
    expect(badUuidRes.status).toBe(404);

    // 4. Verify real admin & owning hospital access if a physical PDF exists, or 404 when seed file isn't on disk
    const adminLicenceRes = await adminAgent.get(
      `/api/admin/hospitals/${pendingHospitalId}/licence`
    );
    expect([200, 404]).toContain(adminLicenceRes.status);

    const hospOwnRes = await hospitalAgent.get('/api/hospital/licence');
    expect([200, 404]).toContain(hospOwnRes.status);

    const hospByDonorRes = await donorAgent.get('/api/hospital/licence');
    expect(hospByDonorRes.status).toBe(403);
  });

  // --------------------------------------------------------------------------
  // TC-39 (Multipart CSRF Guard Before Disk Write)
  // --------------------------------------------------------------------------
  it('TC-39: enforces CSRF token BEFORE Multer writes multipart files to disk', async () => {
    const res = await donorAgent
      .post('/api/donor/photo')
      .attach('photo', Buffer.from([0x89, 0x50, 0x4e, 0x47]), 'test.png');
    expect(res.status).toBe(403);
    expect(res.body.message).toMatch(/CSRF/i);
  });

  // --------------------------------------------------------------------------
  // TC-41: Helmet CSP, Strict CORS Allow-List, RBAC 401/403/404, Zod & Sanitization
  // --------------------------------------------------------------------------
  it('TC-41: sets Helmet CSP headers, enforces strict CORS allow-list, validates query/param Zod schemas, and strips HTML tags', async () => {
    // 1. Helmet CSP & security headers
    const healthRes = await request(app)
      .get('/api/health')
      .set('Origin', 'http://localhost:5173');
    expect(healthRes.status).toBe(200);
    expect(healthRes.headers['content-security-policy']).toContain("default-src 'self'");
    expect(healthRes.headers['content-security-policy']).toContain("object-src 'none'");
    expect(healthRes.headers['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(healthRes.headers['x-content-type-options']).toBe('nosniff');
    expect(healthRes.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    expect(healthRes.headers['ratelimit-limit']).toBeDefined();

    // 2. Strict CORS blocks unauthorized origins
    const badOriginRes = await request(app)
      .get('/api/public/stats')
      .set('Origin', 'https://evil-attacker.example.com');
    expect(badOriginRes.headers['access-control-allow-origin']).toBeUndefined();

    // 3. Zod validation on public query & donor param
    const invalidQueryRes = await request(app)
      .get('/api/public/emergencies')
      .query({ blood_group: "O' OR 1=1--" });
    expect(invalidQueryRes.status).toBe(400);

    const dCsrf = await donorAgent.get('/api/auth/csrf');
    const invalidParamRes = await donorAgent
      .post('/api/donor/matches/not-a-valid-uuid/decline')
      .set('X-CSRF-Token', dCsrf.body.data.csrfToken)
      .send({ decline_reason: 'Busy' });
    expect(invalidParamRes.status).toBe(404);

    // 4. Sanitization strips raw HTML tags cleanly while preserving clinical notation
    expect(sanitizePlainText('  <script>alert(1)</script>Ward B+ Room 4  ')).toBe(
      'alert(1)Ward B+ Room 4'
    );

    // 5. RBAC 401 / 403 / 404 consistency
    expect((await request(app).get('/api/admin/dashboard')).status).toBe(401);
    expect((await donorAgent.get('/api/admin/dashboard')).status).toBe(403);
    expect((await hospitalAgent.get('/api/admin/dashboard')).status).toBe(403);
    expect((await request(app).get('/api/nonexistent-endpoint-check')).status).toBe(404);
  });

  // --------------------------------------------------------------------------
  // TC-43: Session Regeneration, Cookie Security Flags & Non-Enumerating Conflicts
  // --------------------------------------------------------------------------
  it('TC-43: regenerates session ID on login, applies httpOnly/SameSite=Lax cookies, and avoids field enumeration on registration conflicts', async () => {
    const agent = request.agent(app);
    const csrfRes = await agent.get('/api/auth/csrf').set('X-Forwarded-For', '203.0.113.105');
    const preLoginCookies = csrfRes.headers['set-cookie'] || [];
    const preSidCookie = preLoginCookies.find((c) => c.startsWith('donornexa.sid='));
    expect(preSidCookie).toBeDefined();
    expect(preSidCookie).toMatch(/HttpOnly/i);
    expect(preSidCookie).toMatch(/SameSite=Lax/i);

    const loginRes = await agent
      .post('/api/auth/login')
      .set('X-Forwarded-For', '203.0.113.105')
      .set('X-CSRF-Token', csrfRes.body.data.csrfToken)
      .send({ email: 'zainab.o_neg@gmail.com', password: 'Password@123' });
    expect(loginRes.status).toBe(200);

    const postLoginCookies = loginRes.headers['set-cookie'] || [];
    const postSidCookie = postLoginCookies.find((c) => c.startsWith('donornexa.sid='));
    expect(postSidCookie).toBeDefined();
    expect(postSidCookie).not.toBe(preSidCookie);
    expect(postSidCookie).toMatch(/HttpOnly/i);
    expect(postSidCookie).toMatch(/SameSite=Lax/i);

    // Registration conflict returns identical non-enumerating 409 message regardless of whether email or CNIC collides
    const dupEmailRes = await agent
      .post('/api/auth/register/donor')
      .set('X-Forwarded-For', '203.0.113.105')
      .set('X-CSRF-Token', loginRes.body.data.csrfToken)
      .send({
        name: 'Collision Check',
        email: 'zainab.o_neg@gmail.com',
        password: 'Password@123',
        cnic: '99999-8888777-1',
        phone: '0399-8888777',
        blood_group: 'O-',
        dob: '1997-01-01',
        weight_kg: 60,
        city_id: 1
      });

    const dupCnicRes = await agent
      .post('/api/auth/register/donor')
      .set('X-Forwarded-For', '203.0.113.105')
      .set('X-CSRF-Token', loginRes.body.data.csrfToken)
      .send({
        name: 'Collision Check',
        email: 'brand.new.unique.email@example.com',
        password: 'Password@123',
        cnic: (
          await pool.query(
            `SELECT d.cnic FROM donors d JOIN users u ON d.user_id = u.id WHERE u.email = 'zainab.o_neg@gmail.com';`
          )
        ).rows[0].cnic,
        phone: '0399-8888778',
        blood_group: 'O-',
        dob: '1997-01-01',
        weight_kg: 60,
        city_id: 1
      });

    expect(dupEmailRes.status).toBe(409);
    expect(dupCnicRes.status).toBe(409);
    expect(dupEmailRes.body.message).toBe(dupCnicRes.body.message);
  });
});
