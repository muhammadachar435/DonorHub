import { describe, it, expect } from 'vitest';
import request from 'supertest';
import express from 'express';
import {
  AppError,
  ValidationError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ConflictError
} from '../src/exceptions/index.js';
import { errorHandler } from '../src/middleware/errorHandler.js';

describe('Custom Exceptions & Central Error Handling', () => {
  it('should instantiate exception classes with correct HTTP status codes', () => {
    const appErr = new AppError('General application error', 500);
    expect(appErr.statusCode).toBe(500);
    expect(appErr.isOperational).toBe(true);

    const valErr = new ValidationError('Invalid email format', [{ field: 'email' }]);
    expect(valErr.statusCode).toBe(400);
    expect(valErr.details).toEqual([{ field: 'email' }]);

    const unauthErr = new UnauthorizedError('Please log in');
    expect(unauthErr.statusCode).toBe(401);

    const forbErr = new ForbiddenError('Admin access only');
    expect(forbErr.statusCode).toBe(403);

    const notFoundErr = new NotFoundError('Donor profile not found');
    expect(notFoundErr.statusCode).toBe(404);

    const conflictErr = new ConflictError('CNIC already registered');
    expect(conflictErr.statusCode).toBe(409);
  });

  it('should format errors consistently via errorHandler middleware', async () => {
    const testApp = express();
    testApp.use(express.json());

    testApp.get('/test-validation', (req, res, next) => {
      next(new ValidationError('Field missing', { field: 'bloodGroup' }));
    });

    testApp.get('/test-unauthorized', (req, res, next) => {
      next(new UnauthorizedError());
    });

    testApp.get('/test-forbidden', (req, res, next) => {
      next(new ForbiddenError());
    });

    testApp.get('/test-conflict', (req, res, next) => {
      next(new ConflictError('Duplicate key'));
    });

    testApp.use(errorHandler);

    // Test 400
    const res400 = await request(testApp).get('/test-validation');
    expect(res400.status).toBe(400);
    expect(res400.body).toEqual({
      success: false,
      message: 'Field missing',
      details: { field: 'bloodGroup' },
      stack: expect.any(String)
    });

    // Test 401
    const res401 = await request(testApp).get('/test-unauthorized');
    expect(res401.status).toBe(401);
    expect(res401.body.success).toBe(false);

    // Test 403
    const res403 = await request(testApp).get('/test-forbidden');
    expect(res403.status).toBe(403);
    expect(res403.body.success).toBe(false);

    // Test 409
    const res409 = await request(testApp).get('/test-conflict');
    expect(res409.status).toBe(409);
    expect(res409.body.success).toBe(false);
  });
});
