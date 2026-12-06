import { AppError } from './AppError.js';

/**
 * 409 Conflict Error
 * Used when resource creation or update conflicts with existing state (e.g., duplicate email/phone).
 */
export class ConflictError extends AppError {
  constructor(message = 'Resource conflict occurred', details = null) {
    super(message, 409, details);
  }
}
