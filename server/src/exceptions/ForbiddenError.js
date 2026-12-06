import { AppError } from './AppError.js';

/**
 * 403 Forbidden Error
 * Used when user is authenticated but does not possess required role/permissions.
 */
export class ForbiddenError extends AppError {
  constructor(message = 'You do not have permission to perform this action', details = null) {
    super(message, 403, details);
  }
}
