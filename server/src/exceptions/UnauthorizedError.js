import { AppError } from './AppError.js';

/**
 * 401 Unauthorized Error
 * Used when authentication is required and has failed or has not been provided.
 */
export class UnauthorizedError extends AppError {
  constructor(message = 'Authentication required to access this resource', details = null) {
    super(message, 401, details);
  }
}
