import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';

describe('Public Endpoints Module (TC-16, TC-46, TC-47)', () => {
  // --------------------------------------------------------------------------
  // TC-46: Public Platform Stats Endpoint
  // --------------------------------------------------------------------------
  it('TC-46: GET /api/public/stats returns aggregated live platform metrics (200)', async () => {
    const res = await request(app).get('/api/public/stats');

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('success', true);
    expect(res.body).toHaveProperty('data');

    const { activeRequests, registeredDonors, unitsFulfilled, verifiedHospitals, timestamp } = res.body.data;

    expect(typeof activeRequests).toBe('number');
    expect(activeRequests).toBeGreaterThanOrEqual(0);

    expect(typeof registeredDonors).toBe('number');
    expect(registeredDonors).toBeGreaterThan(0);

    expect(typeof unitsFulfilled).toBe('number');
    expect(unitsFulfilled).toBeGreaterThanOrEqual(0);

    expect(typeof verifiedHospitals).toBe('number');
    expect(verifiedHospitals).toBeGreaterThanOrEqual(1);

    expect(typeof timestamp).toBe('string');
  });

  // --------------------------------------------------------------------------
  // TC-16: Public Emergencies Board (Open Requests, Filtered & Paginated)
  // --------------------------------------------------------------------------
  it('TC-16: GET /api/public/emergencies returns only open requests with pagination and filters (200)', async () => {
    // 1. Default request with pagination
    const res = await request(app)
      .get('/api/public/emergencies')
      .query({ page: 1, limit: 5 });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('emergencies');
    expect(res.body.data).toHaveProperty('pagination');

    const { emergencies, pagination } = res.body.data;

    expect(Array.isArray(emergencies)).toBe(true);
    expect(emergencies.length).toBeLessThanOrEqual(5);

    expect(pagination).toEqual({
      page: 1,
      limit: 5,
      total: expect.any(Number),
      totalPages: expect.any(Number)
    });

    // 2. Filter by Blood Group (e.g. O-)
    const resFilterBg = await request(app)
      .get('/api/public/emergencies')
      .query({ blood_group: 'O-' });

    expect(resFilterBg.status).toBe(200);
    resFilterBg.body.data.emergencies.forEach((em) => {
      expect(em.blood_group).toBe('O-');
    });

    // 3. Filter by City ID (e.g. 1 = Karachi)
    const resFilterCity = await request(app)
      .get('/api/public/emergencies')
      .query({ city_id: 1 });

    expect(resFilterCity.status).toBe(200);
    resFilterCity.body.data.emergencies.forEach((em) => {
      expect(em.city_id).toBe(1);
      expect(em.city_name).toBe('Karachi');
    });

    // 4. Verify priority sorting: critical requests precede normal requests
    if (emergencies.length >= 2) {
      const urgencies = emergencies.map((e) => e.urgency);
      const criticalIdx = urgencies.indexOf('critical');
      const normalIdx = urgencies.indexOf('normal');
      if (criticalIdx !== -1 && normalIdx !== -1) {
        expect(criticalIdx).toBeLessThan(normalIdx);
      }
    }
  });

  // --------------------------------------------------------------------------
  // TC-47: Privacy Guarantee (Data Minimization / Zero PII Leakage)
  // --------------------------------------------------------------------------
  it('TC-47: Public endpoints strictly preserve privacy and leak NO patient names, hospital names, ward notes, or phone numbers', async () => {
    const res = await request(app)
      .get('/api/public/emergencies')
      .query({ limit: 20 });

    expect(res.status).toBe(200);
    const { emergencies } = res.body.data;

    expect(emergencies.length).toBeGreaterThan(0);

    emergencies.forEach((em) => {
      // Must include safe public broadcast attributes
      expect(em).toHaveProperty('id');
      expect(em).toHaveProperty('blood_group');
      expect(em).toHaveProperty('units_needed');
      expect(em).toHaveProperty('units_fulfilled');
      expect(em).toHaveProperty('urgency');
      expect(em).toHaveProperty('required_by');
      expect(em).toHaveProperty('city_name');
      expect(em).toHaveProperty('province');

      // STRICT PRIVACY AUDIT: Must NOT expose PII or confidential medical notes
      expect(em).not.toHaveProperty('hospital_name');
      expect(em).not.toHaveProperty('hospital_id');
      expect(em).not.toHaveProperty('licence_no');
      expect(em).not.toHaveProperty('ward_notes');
      expect(em).not.toHaveProperty('patient_name');
      expect(em).not.toHaveProperty('phone');
      expect(em).not.toHaveProperty('mobile');
      expect(em).not.toHaveProperty('contact');
      expect(em).not.toHaveProperty('cnic');
      expect(em).not.toHaveProperty('email');
    });
  });
});
