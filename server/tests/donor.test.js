import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import fs from 'fs';
import path from 'path';
import app from '../src/app.js';
import { pool } from '../config/db.js';

describe('Donor APIs & Eligibility Module (TC-10, TC-11, TC-13, TC-24, TC-25, TC-26)', () => {
  let donorAgent;
  let donorCsrfToken;
  let donorUser;

  let hospitalAgent;
  let hospitalCsrfToken;

  const validPngBuffer = Buffer.from(
    '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360606060000000050001a7e485450000000049454e44ae426082',
    'hex'
  );
  const spoofedFakeImage = Buffer.from('Fake text content posing as image');

  beforeAll(async () => {
    // 1. Authenticate as seeded donor (Hira Noor: hira.a_pos@gmail.com / Password@123)
    donorAgent = request.agent(app);
    const donorCsrfRes = await donorAgent.get('/api/auth/csrf');
    donorCsrfToken = donorCsrfRes.body.data.csrfToken;

    const donorLoginRes = await donorAgent
      .post('/api/auth/login')
      .set('X-CSRF-Token', donorCsrfToken)
      .send({
        email: 'hira.a_pos@gmail.com',
        password: 'Password@123'
      });

    expect(donorLoginRes.status).toBe(200);
    expect(donorLoginRes.body.data.user.role).toBe('donor');
    donorUser = donorLoginRes.body.data.user;
    donorCsrfToken = donorLoginRes.body.data.csrfToken;

    // 2. Authenticate as seeded hospital to test RBAC role guard
    hospitalAgent = request.agent(app);
    const hospCsrfRes = await hospitalAgent.get('/api/auth/csrf');
    hospitalCsrfToken = hospCsrfRes.body.data.csrfToken;

    const hospLoginRes = await hospitalAgent
      .post('/api/auth/login')
      .set('X-CSRF-Token', hospitalCsrfToken)
      .send({
        email: 'emergency@akuh.edu.pk',
        password: 'Password@123'
      });

    expect(hospLoginRes.status).toBe(200);
    hospitalCsrfToken = hospLoginRes.body.data.csrfToken;
  });

  afterAll(async () => {
    // Restore donor Hira Noor's original state
    await pool.query(
      `UPDATE users SET name = 'Hira Noor' WHERE email = 'hira.a_pos@gmail.com';`
    );
    await pool.query(
      `UPDATE donors
       SET weight_kg = 56.50, is_available = true, last_donation_date = NULL, phone = '+923000000010', city_id = 2
       WHERE user_id = '20000000-0000-0000-0000-000000000010';`
    );
    // Reset match status & parent request #002 state
    await pool.query(
      `UPDATE request_matches
       SET status = 'notified', decline_reason = NULL, responded_at = NULL
       WHERE id = '40000000-0000-0000-0000-000000000005';`
    );
    await pool.query(
      `UPDATE blood_requests
       SET units_fulfilled = 0, status = 'open'
       WHERE id = '30000000-0000-0000-0000-000000000002';`
    );
  });

  // --------------------------------------------------------------------------
  // TC-10: GET /api/donor/profile and PUT /api/donor/profile
  // --------------------------------------------------------------------------
  describe('TC-10: Donor Profile Management', () => {
    it('should retrieve full donor profile with user, medical and city details (200)', async () => {
      const res = await donorAgent.get('/api/donor/profile');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('id', donorUser.id);
      expect(res.body.data).toHaveProperty('name', 'Hira Noor');
      expect(res.body.data).toHaveProperty('blood_group', 'A+');
      expect(res.body.data).toHaveProperty('cnic');
      expect(res.body.data).toHaveProperty('weight_kg');
      expect(res.body.data).toHaveProperty('city_name');
      expect(res.body.data).toHaveProperty('is_available', true);
    });

    it('should update donor profile fields with validation (200)', async () => {
      const updatePayload = {
        name: 'Hira Noor Tariq',
        phone: '0300-9876543',
        weight_kg: 58.5,
        dob: '2000-02-28',
        city_id: 1
      };

      const res = await donorAgent
        .put('/api/donor/profile')
        .set('X-CSRF-Token', donorCsrfToken)
        .send(updatePayload);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe('Hira Noor Tariq');
      expect(res.body.data.phone).toBe('0300-9876543');
      expect(Number(res.body.data.weight_kg)).toBe(58.5);
      expect(res.body.data.city_id).toBe(1);
    });

    it('should reject invalid mobile phone format with 400 ValidationError', async () => {
      const res = await donorAgent
        .put('/api/donor/profile')
        .set('X-CSRF-Token', donorCsrfToken)
        .send({ phone: '12345' }); // Invalid format

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/format 03XX-XXXXXXX/i);
    });

    it('should reject weight below 30 kg with 400 ValidationError', async () => {
      const res = await donorAgent
        .put('/api/donor/profile')
        .set('X-CSRF-Token', donorCsrfToken)
        .send({ weight_kg: 25.0 }); // Below minimum threshold

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/at least 30 kg/i);
    });

    it('should reject unauthorized access from unauthenticated guests with 401', async () => {
      const unauthRes = await request(app).get('/api/donor/profile');
      expect(unauthRes.status).toBe(401);
      expect(unauthRes.body.success).toBe(false);
    });

    it('should reject hospital role accessing donor profile with 403 Forbidden', async () => {
      const forbiddenRes = await hospitalAgent.get('/api/donor/profile');
      expect(forbiddenRes.status).toBe(403);
      expect(forbiddenRes.body.success).toBe(false);
    });
  });

  // --------------------------------------------------------------------------
  // TC-11: POST /api/donor/photo
  // --------------------------------------------------------------------------
  describe('TC-11: Donor Photo Upload with Magic Byte Inspection', () => {
    let uploadedPhotoPath = null;

    it('should successfully upload genuine PNG image, inspect magic bytes, and store filename (200)', async () => {
      const res = await donorAgent
        .post('/api/donor/photo')
        .set('X-CSRF-Token', donorCsrfToken)
        .attach('photo', validPngBuffer, 'profile.png');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('photo');
      expect(res.body.data.photo).toMatch(/^\/uploads\/photos\/donor-/);
      expect(res.body.data.mimeType).toBe('image/png');

      uploadedPhotoPath = res.body.data.photo;

      // Verify file actually exists on disk
      const diskPath = path.resolve('.' + uploadedPhotoPath);
      expect(fs.existsSync(diskPath)).toBe(true);
    });

    it('should reject spoofed non-image file with valid extension via magic-byte check (400)', async () => {
      const res = await donorAgent
        .post('/api/donor/photo')
        .set('X-CSRF-Token', donorCsrfToken)
        .attach('photo', spoofedFakeImage, 'fake_image.png');

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/magic/i);
    });

    it('should safely delete previous photo when new photo is uploaded', async () => {
      const initialDiskPath = path.resolve('.' + uploadedPhotoPath);
      expect(fs.existsSync(initialDiskPath)).toBe(true);

      // Upload a second valid photo
      const res2 = await donorAgent
        .post('/api/donor/photo')
        .set('X-CSRF-Token', donorCsrfToken)
        .attach('photo', validPngBuffer, 'new_profile.png');

      expect(res2.status).toBe(200);
      expect(res2.body.data.photo).not.toBe(uploadedPhotoPath);

      // Verify old photo was unlinked from disk
      expect(fs.existsSync(initialDiskPath)).toBe(false);

      // Clean up the second photo
      const secondDiskPath = path.resolve('.' + res2.body.data.photo);
      if (fs.existsSync(secondDiskPath)) {
        fs.unlinkSync(secondDiskPath);
      }
    });
  });

  // --------------------------------------------------------------------------
  // TC-13: GET /api/donor/eligibility
  // --------------------------------------------------------------------------
  describe('TC-13: Donor Clinical Eligibility Evaluation', () => {
    it('should evaluate eligible donor who meets weight, age, and cool-down criteria (200)', async () => {
      // Set donor to eligible state: weight 60kg, availability true, last donation NULL
      await pool.query(
        `UPDATE donors
         SET weight_kg = 60.0, is_available = true, last_donation_date = NULL
         WHERE user_id = $1;`,
        [donorUser.id]
      );

      const res = await donorAgent.get('/api/donor/eligibility');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.is_eligible).toBe(true);
      expect(res.body.data.reasons).toHaveLength(0);
      expect(res.body.data.cool_down_days).toBe(90);
    });

    it('should return ineligible with cool-down countdown if donor donated recently', async () => {
      // Set last donation to 10 days ago (within 90-day cooldown)
      const tenDaysAgo = new Date();
      tenDaysAgo.setDate(tenDaysAgo.getDate() - 10);
      const dateStr = tenDaysAgo.toISOString().split('T')[0];

      await donorAgent
        .patch('/api/donor/last-donation')
        .set('X-CSRF-Token', donorCsrfToken)
        .send({ last_donation_date: dateStr });

      const res = await donorAgent.get('/api/donor/eligibility');

      expect(res.status).toBe(200);
      expect(res.body.data.is_eligible).toBe(false);
      expect(res.body.data.eligible_again_on).toBeDefined();
      expect(res.body.data.reasons.some((r) => r.includes('cool-down'))).toBe(true);
    });

    it('should flag ineligibility if donor weight is below clinical 50 kg threshold', async () => {
      // Set weight to 45 kg
      await pool.query(
        `UPDATE donors SET weight_kg = 45.0 WHERE user_id = $1;`,
        [donorUser.id]
      );

      const res = await donorAgent.get('/api/donor/eligibility');

      expect(res.status).toBe(200);
      expect(res.body.data.is_eligible).toBe(false);
      expect(res.body.data.reasons.some((r) => r.includes('minimum weight of 50 kg'))).toBe(true);
    });

    it('should flag ineligibility if donor availability is toggled off', async () => {
      await pool.query(
        `UPDATE donors SET is_available = false WHERE user_id = $1;`,
        [donorUser.id]
      );

      const res = await donorAgent.get('/api/donor/eligibility');

      expect(res.status).toBe(200);
      expect(res.body.data.is_eligible).toBe(false);
      expect(res.body.data.reasons.some((r) => r.includes('availability is currently turned off'))).toBe(true);
    });
  });

  // --------------------------------------------------------------------------
  // TC-24: PATCH /api/donor/availability
  // --------------------------------------------------------------------------
  describe('TC-24: Donor Availability Toggle', () => {
    it('should toggle availability flag to false and persist in DB (200)', async () => {
      const res = await donorAgent
        .patch('/api/donor/availability')
        .set('X-CSRF-Token', donorCsrfToken)
        .send({ is_available: false });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.is_available).toBe(false);

      // Verify DB record
      const dbRes = await pool.query(
        'SELECT is_available FROM donors WHERE user_id = $1;',
        [donorUser.id]
      );
      expect(dbRes.rows[0].is_available).toBe(false);
    });

    it('should toggle availability flag back to true (200)', async () => {
      const res = await donorAgent
        .patch('/api/donor/availability')
        .set('X-CSRF-Token', donorCsrfToken)
        .send({ is_available: true });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.is_available).toBe(true);
    });
  });

  // --------------------------------------------------------------------------
  // TC-25: GET /api/donor/matches and POST /api/donor/matches/:id/decline / accept
  // --------------------------------------------------------------------------
  describe('TC-25: Emergency Match Coordination & Privacy Rules', () => {
    const testMatchId = '40000000-0000-0000-0000-000000000005';

    it('should retrieve matched emergency requests for authenticated donor (200)', async () => {
      const res = await donorAgent.get('/api/donor/matches');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);

      const targetMatch = res.body.data.find((m) => m.match_id === testMatchId);
      expect(targetMatch).toBeDefined();
      expect(targetMatch.hospital_name).toBeDefined();
      expect(targetMatch.blood_group).toBe('A+');

      // Privacy assertion: Patient names must NEVER be present
      expect(targetMatch).not.toHaveProperty('patient_name');
      expect(targetMatch).not.toHaveProperty('patientName');

      // Privacy assertion: Hospital contact email is hidden while match is unaccepted
      if (targetMatch.match_status === 'notified') {
        expect(targetMatch.hospital_contact_email).toBeNull();
      }
    });

    it('should decline emergency match with optional reason and record timestamp (200)', async () => {
      const res = await donorAgent
        .post(`/api/donor/matches/${testMatchId}/decline`)
        .set('X-CSRF-Token', donorCsrfToken)
        .send({ decline_reason: 'Traveling outside Karachi for 3 days' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('declined');
      expect(res.body.data.decline_reason).toBe('Traveling outside Karachi for 3 days');
      expect(res.body.data.responded_at).toBeDefined();
    });

    it('should accept an emergency match request and reveal hospital contact (200)', async () => {
      // Reset match back to 'notified' and ensure request deadline is active
      await pool.query(
        `UPDATE request_matches SET status = 'notified', decline_reason = NULL WHERE id = $1;`,
        [testMatchId]
      );
      await pool.query(
        `UPDATE blood_requests
         SET required_by = NOW() + INTERVAL '4 hours', status = 'open', units_fulfilled = 0
         WHERE id = '30000000-0000-0000-0000-000000000002';`
      );

      const acceptRes = await donorAgent
        .post(`/api/donor/matches/${testMatchId}/accept`)
        .set('X-CSRF-Token', donorCsrfToken);

      expect(acceptRes.status).toBe(200);
      expect(acceptRes.body.data.status).toBe('accepted');

      // Now fetch matches: hospital contact email should be unlocked
      const matchesRes = await donorAgent.get('/api/donor/matches');
      const acceptedMatch = matchesRes.body.data.find((m) => m.match_id === testMatchId);
      expect(acceptedMatch.match_status).toBe('accepted');
      expect(acceptedMatch.hospital_contact_email).toBeDefined();
      expect(acceptedMatch.hospital_contact_email).toMatch(/@/);
    });
  });

  // --------------------------------------------------------------------------
  // TC-26: GET /api/donor/history and GET /api/donor/badges
  // --------------------------------------------------------------------------
  describe('TC-26: Donation History & Milestone Badges', () => {
    it('should retrieve verified donation history records for donor (200)', async () => {
      // Donor Zainab Bibi (id: 20000000-0000-0000-0000-000000000001) has verified donations in seed
      const zainabAgent = request.agent(app);
      const csrfRes = await zainabAgent.get('/api/auth/csrf');
      await zainabAgent
        .post('/api/auth/login')
        .set('X-CSRF-Token', csrfRes.body.data.csrfToken)
        .send({
          email: 'zainab.o_neg@gmail.com',
          password: 'Password@123'
        });

      const res = await zainabAgent.get('/api/donor/history');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);

      const firstDonation = res.body.data[0];
      expect(firstDonation).toHaveProperty('donation_id');
      expect(firstDonation).toHaveProperty('units');
      expect(firstDonation).toHaveProperty('hospital_name');
      expect(firstDonation).toHaveProperty('donated_on');
    });

    it('should compute milestone badges (1st, 5th, 10th) dynamically from donations (200)', async () => {
      const zainabAgent = request.agent(app);
      const csrfRes = await zainabAgent.get('/api/auth/csrf');
      await zainabAgent
        .post('/api/auth/login')
        .set('X-CSRF-Token', csrfRes.body.data.csrfToken)
        .send({
          email: 'zainab.o_neg@gmail.com',
          password: 'Password@123'
        });

      const res = await zainabAgent.get('/api/donor/badges');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('total_donations');
      expect(res.body.data).toHaveProperty('badges');

      const badges = res.body.data.badges;
      expect(badges).toHaveLength(3);

      const firstDrop = badges.find((b) => b.id === 'first_drop');
      const lifeSaver = badges.find((b) => b.id === 'life_saver');
      const hero = badges.find((b) => b.id === 'hero_of_humanity');

      expect(firstDrop).toBeDefined();
      expect(firstDrop.threshold).toBe(1);
      expect(firstDrop.unlocked).toBe(true); // Zainab has 1 donation

      expect(lifeSaver).toBeDefined();
      expect(lifeSaver.threshold).toBe(5);

      expect(hero).toBeDefined();
      expect(hero.threshold).toBe(10);
    });
  });

  // --------------------------------------------------------------------------
  // Notifications Endpoints
  // --------------------------------------------------------------------------
  describe('In-App Notifications Module', () => {
    let testNotificationId;

    beforeAll(async () => {
      // Seed a notification for donorUser
      const res = await pool.query(
        `INSERT INTO notifications (user_id, message, is_read)
         VALUES ($1, 'Emergency blood match found at Aga Khan Hospital!', false)
         RETURNING id;`,
        [donorUser.id]
      );
      testNotificationId = res.rows[0].id;
    });

    it('GET /api/notifications returns user notifications with unread count (200)', async () => {
      const res = await donorAgent.get('/api/notifications');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('unread_count');
      expect(res.body.data.unread_count).toBeGreaterThanOrEqual(1);
      expect(Array.isArray(res.body.data.notifications)).toBe(true);
    });

    it('PATCH /api/notifications/:id/read marks single notification as read (200)', async () => {
      const res = await donorAgent
        .patch(`/api/notifications/${testNotificationId}/read`)
        .set('X-CSRF-Token', donorCsrfToken);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.is_read).toBe(true);
    });

    it('PATCH /api/notifications/read-all marks all notifications as read (200)', async () => {
      const res = await donorAgent
        .patch('/api/notifications/read-all')
        .set('X-CSRF-Token', donorCsrfToken);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });
});
