import { ZodError } from 'zod';
import { AppError } from '../exceptions/AppError.js';
import { logger } from '../utils/logger.js';
import { env } from '../../config/env.js';

/**
 * Central Error Handler Middleware
 * Normalizes all operational and unexpected errors into a consistent JSON response:
 * { success: false, message: string, details: any }
 * Logs errors to logs/error.log via Winston.
 * Stack traces are omitted in production for security.
 */
export function errorHandler(err, req, res, next) {
  let statusCode = 500;
  let message = 'Internal Server Error';
  let details = null;

  // Handle Known Application Errors (AppError and subclasses)
  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    details = err.details;
  }
  // Handle Zod Validation Errors
  else if (err instanceof ZodError) {
    statusCode = 400;
    message = 'Validation failed';
    details = (err.issues || err.errors || []).map((e) => ({
      path: e.path.join('.'),
      message: e.message
    }));
  }
  // Handle JSON parse errors from body-parser
  else if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'Malformed JSON body in request';
  }
  // Handle PostgreSQL unique constraint violations (code 23505)
  else if (err.code === '23505') {
    statusCode = 409;
    message = 'A record with these unique details already exists';
    details = env.NODE_ENV === 'production' ? null : err.detail || null;
  }
  // Fallback for unexpected system errors
  else {
    statusCode = err.status || err.statusCode || 500;
    message = env.NODE_ENV === 'production' ? 'An unexpected server error occurred' : err.message;
  }

  // Always log errors through Winston (writes to logs/error.log)
  logger.error(err.message || 'Unhandled error', {
    statusCode,
    path: req.originalUrl,
    method: req.method,
    ip: req.ip,
    stack: err.stack,
    details
  });

  const response = {
    success: false,
    message,
    details
  };

  // Only expose stack trace in non-production environments for debugging
  if (env.NODE_ENV !== 'production' && err.stack) {
    response.stack = err.stack;
  }

  return res.status(statusCode).json(response);
}
