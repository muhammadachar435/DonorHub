import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { pool } from '../config/db.js';

describe('Authentication & Authorization Module (TC-01 to TC-06, TC-35, TC-37 to TC-40, TC-42)', () => {
  let csrfToken = null;
  let sessionCookie = null;
  const samplePdfBuffer = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF');
  const sampleTxtBuffer = Buffer.from('Not a PDF file content');

  beforeAll(async () => {
    // 1. Fetch CSRF token and session cookie from the CSRF endpoint
    const res = await request(app).get('/api/auth/csrf');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('csrfToken');

    csrfToken = res.body.data.csrfToken;
    const cookies = res.headers['set-cookie'];
    sessionCookie = cookies ? cookies[0] : null;
  });

  afterAll(async () => {
    // Clean up test data inserted during tests
    await pool.query("DELETE FROM users WHERE email IN ('tc01.donor@example.com', 'tc04.hospital@example.com');");
  });

  // --------------------------------------------------------------------------
  // TC-39: CSRF Protection for state-changing routes
  // --------------------------------------------------------------------------
  it('TC-39: CSRF protection rejects state-changing requests missing or having invalid CSRF token (403)', async () => {
    // Attempt POST without CSRF header
    const resNoToken = await request(app)
      .post('/api/auth/register/donor')
      .set('Cookie', sessionCookie)
      .send({ email: 'any@test.com' });

    expect(resNoToken.status).toBe(403);
    expect(resNoToken.body.success).toBe(false);
    expect(resNoToken.body.message).toMatch(/CSRF/i);

    // Attempt POST with invalid CSRF token
    const resInvalidToken = await request(app)
      .post('/api/auth/register/donor')
      .set('Cookie', sessionCookie)
      .set('X-CSRF-Token', 'invalid_bogus_token_12345')
      .send({ email: 'any@test.com' });

    expect(resInvalidToken.status).toBe(403);
    expect(resInvalidToken.body.success).toBe(false);
  });

  // --------------------------------------------------------------------------
  // TC-01: Successful donor registration
  // --------------------------------------------------------------------------
  it('TC-01: Successfully registers a voluntary donor with Zod validation and bcrypt cost 12 (201)', async () => {
    const payload = {
      name: 'Ahmed Tariq',
      email: 'tc01.donor@example.com',
      password: 'Password@123',
      cnic: '42101-9988776-1',
      phone: '0300-9988776',
      blood_group: 'B+',
      dob: '1996-05-15',
      weight_kg: 72.5,
      city_id: 1
    };

    const res = await request(app)
      .post('/api/auth/register/donor')
      .set('Cookie', sessionCookie)
      .set('X-CSRF-Token', csrfToken)
      .send(payload);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.role).toBe('donor');
    expect(res.body.data.status).toBe('active');
    expect(res.body.data.donor.cnic).toBe('42101-9988776-1');

    // Verify password is not in plain text in database and starts with bcrypt prefix $2b$12$
    const dbUser = await pool.query('SELECT password_hash FROM users WHERE email = $1;', [payload.email]);
    expect(dbUser.rows.length).toBe(1);
    expect(dbUser.rows[0].password_hash).toMatch(/^\$2[aby]\$12\$/);
  });

  // --------------------------------------------------------------------------
  // TC-02: Registration validation failure (CNIC, Mobile, Password rules)
  // --------------------------------------------------------------------------
  it('TC-02: Fails registration when CNIC, phone, or password violate required regex (400)', async () => {
    const invalidPayload = {
      name: 'A',
      email: 'not-an-email',
      password: 'weak', // no uppercase, no digit, < 8 chars
      cnic: '4210112345671', // missing dashes
      phone: '03001234567', // missing dash
      blood_group: 'Z+', // invalid blood group
      dob: 'invalid-date',
      weight_kg: 20, // < 30kg
      city_id: -1
    };

    const res = await request(app)
      .post('/api/auth/register/donor')
      .set('Cookie', sessionCookie)
      .set('X-CSRF-Token', csrfToken)
      .send(invalidPayload);

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Validation failed');
    expect(Array.isArray(res.body.details)).toBe(true);

    const paths = res.body.details.map((d) => d.path);
    expect(paths).toContain('email');
    expect(paths).toContain('password');
    expect(paths).toContain('cnic');
    expect(paths).toContain('phone');
    expect(paths).toContain('blood_group');
    expect(paths).toContain('weight_kg');
  });

  // --------------------------------------------------------------------------
  // TC-03: Duplicate registration failure (Email or CNIC collision)
  // --------------------------------------------------------------------------
  it('TC-03: Rejects duplicate donor registration with 409 Conflict', async () => {
    const duplicatePayload = {
      name: 'Ahmed Tariq Duplicate',
      email: 'tc01.donor@example.com', // already registered in TC-01
      password: 'Password@123',
      cnic: '42101-9988776-1', // already registered in TC-01
      phone: '0300-9988776',
      blood_group: 'B+',
      dob: '1996-05-15',
      weight_kg: 72.5,
      city_id: 1
    };

    const res = await request(app)
      .post('/api/auth/register/donor')
      .set('Cookie', sessionCookie)
      .set('X-CSRF-Token', csrfToken)
      .send(duplicatePayload);

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/already registered/i);
  });

  // --------------------------------------------------------------------------
  // TC-04: Successful hospital registration with PDF upload
  // --------------------------------------------------------------------------
  it('TC-04: Successfully registers a hospital with multipart license PDF upload (201)', async () => {
    const res = await request(app)
      .post('/api/auth/register/hospital')
      .set('Cookie', sessionCookie)
      .set('X-CSRF-Token', csrfToken)
      .field('name', 'Dr. Farooq Sattar')
      .field('email', 'tc04.hospital@example.com')
      .field('password', 'Password@123')
      .field('hospital_name', 'Metropolitan Blood & Trauma Hospital')
      .field('licence_no', 'SHCC-KHI-2026-9999')
      .field('city_id', '1')
      .attach('licence_file', samplePdfBuffer, 'licence.pdf');

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.role).toBe('hospital');
    expect(res.body.data.status).toBe('pending');
    expect(res.body.data.hospital.verification_status).toBe('pending');
  });

  // --------------------------------------------------------------------------
  // TC-05: Hospital registration with invalid file or missing file
  // --------------------------------------------------------------------------
  it('TC-05: Rejects hospital registration when file is not PDF or is missing (400)', async () => {
    // 1. Missing file
    const resMissing = await request(app)
      .post('/api/auth/register/hospital')
      .set('Cookie', sessionCookie)
      .set('X-CSRF-Token', csrfToken)
      .field('name', 'Dr. Test')
      .field('email', 'missing.file@hospital.com')
      .field('password', 'Password@123')
      .field('hospital_name', 'Test Hospital')
      .field('licence_no', 'LIC-000-1111')
      .field('city_id', '1');

    expect(resMissing.status).toBe(400);
    expect(resMissing.body.success).toBe(false);

    // 2. Non-PDF file (.txt)
    const resWrongFile = await request(app)
      .post('/api/auth/register/hospital')
      .set('Cookie', sessionCookie)
      .set('X-CSRF-Token', csrfToken)
      .field('name', 'Dr. Test')
      .field('email', 'wrong.file@hospital.com')
      .field('password', 'Password@123')
      .field('hospital_name', 'Test Hospital')
      .field('licence_no', 'LIC-000-2222')
      .field('city_id', '1')
      .attach('licence_file', sampleTxtBuffer, 'licence.txt');

    expect(resWrongFile.status).toBe(400);
    expect(resWrongFile.body.success).toBe(false);
  });

  // --------------------------------------------------------------------------
  // TC-35: Generic wrong credentials message (No user enumeration)
  // --------------------------------------------------------------------------
  it('TC-35: Returns generic "Invalid email or password" for wrong credentials without user enumeration (401)', async () => {
    // Wrong email
    const resWrongEmail = await request(app)
      .post('/api/auth/login')
      .set('Cookie', sessionCookie)
      .set('X-CSRF-Token', csrfToken)
      .send({ email: 'nonexistent.user.999@donornexa.pk', password: 'Password@123' });

    expect(resWrongEmail.status).toBe(401);
    expect(resWrongEmail.body.message).toBe('Invalid email or password');

    // Correct email, wrong password
    const resWrongPassword = await request(app)
      .post('/api/auth/login')
      .set('Cookie', sessionCookie)
      .set('X-CSRF-Token', csrfToken)
      .send({ email: 'admin@donornexa.pk', password: 'IncorrectPassword999!' });

    expect(resWrongPassword.status).toBe(401);
    expect(resWrongPassword.body.message).toBe('Invalid email or password');
  });

  // --------------------------------------------------------------------------
  // TC-38: Blocked user account check
  // --------------------------------------------------------------------------
  it('TC-38: Blocks login for a suspended/blocked account with 403 Forbidden', async () => {
    // User Adeel Hussain (Donor 31) was seeded as 'blocked'
    const res = await request(app)
      .post('/api/auth/login')
      .set('Cookie', sessionCookie)
      .set('X-CSRF-Token', csrfToken)
      .send({ email: 'adeel.ab_neg@gmail.com', password: 'Password@123' });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/suspended/i);
  });

  // --------------------------------------------------------------------------
  // TC-06: Successful login with valid credentials & session regeneration
  // --------------------------------------------------------------------------
  let loggedInCookie = null;
  it('TC-06: Successfully authenticates user, regenerates session, sets cookie, and writes audit log (200)', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Cookie', sessionCookie)
      .set('X-CSRF-Token', csrfToken)
      .send({ email: 'admin@donornexa.pk', password: 'Password@123', remember_me: true });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe('admin@donornexa.pk');
    expect(res.body.data.user.role).toBe('admin');

    // Verify session cookie was set
    const cookies = res.headers['set-cookie'];
    expect(cookies).toBeDefined();
    loggedInCookie = cookies.join('; ');

    // Verify LOGIN_SUCCESS was recorded in audit_logs
    const auditRes = await pool.query(
      "SELECT * FROM audit_logs WHERE action = 'LOGIN_SUCCESS' AND user_id = '00000000-0000-0000-0000-000000000001' ORDER BY created_at DESC LIMIT 1;"
    );
    expect(auditRes.rows.length).toBe(1);
  });

  // --------------------------------------------------------------------------
  // TC-40: GET /api/auth/me returns current user profile
  // --------------------------------------------------------------------------
  it('TC-40: GET /api/auth/me returns current user profile when authenticated (200), or 401 when unauthenticated', async () => {
    // Authenticated request
    const resAuth = await request(app)
      .get('/api/auth/me')
      .set('Cookie', loggedInCookie);

    expect(resAuth.status).toBe(200);
    expect(resAuth.body.success).toBe(true);
    expect(resAuth.body.data.email).toBe('admin@donornexa.pk');

    // Unauthenticated request
    const resUnauth = await request(app).get('/api/auth/me');
    expect(resUnauth.status).toBe(401);
    expect(resUnauth.body.success).toBe(false);
  });

  // --------------------------------------------------------------------------
  // TC-42: POST /api/auth/logout
  // --------------------------------------------------------------------------
  it('TC-42: Successfully logs out user, destroys session, and invalidates subsequent /api/auth/me (200 -> 401)', async () => {
    // Fetch active CSRF token for the logged-in session
    const csrfRes = await request(app)
      .get('/api/auth/csrf')
      .set('Cookie', loggedInCookie);

    const activeCsrf = csrfRes.body.data.csrfToken;

    const resLogout = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', loggedInCookie)
      .set('X-CSRF-Token', activeCsrf);

    expect(resLogout.status).toBe(200);
    expect(resLogout.body.success).toBe(true);

    // Subsequent call to /me should return 401
    const resAfterLogout = await request(app)
      .get('/api/auth/me')
      .set('Cookie', loggedInCookie);

    expect(resAfterLogout.status).toBe(401);
  });

  // --------------------------------------------------------------------------
  // TC-37: Login lockout / rate limit (5 attempts per 15 minutes)
  // --------------------------------------------------------------------------
  it('TC-37: Triggers 429 Too Many Requests after exceeding 5 login attempts within rate limit window', async () => {
    // We already made 2 login attempts in TC-35 and 1 in TC-06 = 3 attempts.
    // Let's fire requests until we hit the 5-attempt limit and expect 429 on the 6th+.
    let lastStatus = null;
    let rateLimitHit = false;

    for (let i = 0; i < 6; i++) {
      const res = await request(app)
        .post('/api/auth/login')
        .set('Cookie', sessionCookie)
        .set('X-CSRF-Token', csrfToken)
        .send({ email: 'rate.limit.test@donornexa.pk', password: 'DummyPassword123!' });

      lastStatus = res.status;
      if (res.status === 429) {
        rateLimitHit = true;
        expect(res.body.success).toBe(false);
        expect(res.body.message).toMatch(/Too many login attempts/i);
        break;
      }
    }

    expect(rateLimitHit).toBe(true);
    expect(lastStatus).toBe(429);
  });
});
