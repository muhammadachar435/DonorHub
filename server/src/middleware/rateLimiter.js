import rateLimit from 'express-rate-limit';

/**
 * Strict Rate Limiter for Login Endpoint (Defense against Brute Force & Credential Stuffing)
 * Maximum 5 attempts per 15 minutes per IP address.
 */
export const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  statusCode: 429,
  message: {
    success: false,
    message: 'Too many login attempts from this IP address. Please try again after 15 minutes.',
    details: null
  }
});

/**
 * Stricter Rate Limiter for Registration & Session Auth Mutations
 * Maximum 20 attempts per 15 minutes per IP address to curb spam & enumeration.
 */
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  statusCode: 429,
  message: {
    success: false,
    message: 'Too many authentication requests from this IP address. Please try again later.',
    details: null
  }
});
