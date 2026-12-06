import crypto from 'crypto';
import { ForbiddenError } from '../exceptions/ForbiddenError.js';

/**
 * Generates or retrieves the session CSRF token
 */
export function getOrCreateCsrfToken(req) {
  if (!req.session) return null;
  if (!req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(32).toString('hex');
  }
  return req.session.csrfToken;
}

/**
 * CSRF Protection Middleware
 * Verifies that state-changing HTTP requests (POST, PUT, PATCH, DELETE) provide
 * a valid X-CSRF-Token matching the session's CSRF token.
 */
export function verifyCsrf(req, res, next) {
  // Safe HTTP methods do not change state
  const safeMethods = ['GET', 'HEAD', 'OPTIONS'];
  if (safeMethods.includes(req.method)) {
    return next();
  }

  // Retrieve expected token from session
  const sessionToken = req.session?.csrfToken;
  if (!sessionToken) {
    return next(new ForbiddenError('CSRF protection error: Session token not initialized. Fetch /api/auth/csrf first.'));
  }

  // Extract client token from request headers or body
  const rawClientToken =
    req.headers['x-csrf-token'] ||
    req.headers['x-xsrf-token'] ||
    req.body?._csrf;

  if (!rawClientToken || typeof rawClientToken !== 'string') {
    return next(new ForbiddenError('Invalid or missing CSRF token'));
  }

  const expectedBuf = Buffer.from(sessionToken, 'utf8');
  const receivedBuf = Buffer.from(rawClientToken, 'utf8');
  if (
    expectedBuf.length !== receivedBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, receivedBuf)
  ) {
    return next(new ForbiddenError('Invalid or missing CSRF token'));
  }

  next();
}
