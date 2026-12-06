import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';

describe('Health Check API (GET /api/health)', () => {
  it('should return 200 OK with database connection status UP', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('success', true);
    expect(response.body).toHaveProperty('data');
    expect(response.body.data.status).toBe('UP');
    expect(response.body.data.database.status).toBe('CONNECTED');
    expect(response.body.data.database).toHaveProperty('latencyMs');
    expect(typeof response.body.data.database.latencyMs).toBe('number');
  });
});
