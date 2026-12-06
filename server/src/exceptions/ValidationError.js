import { AppError } from './AppError.js';

/**
 * 400 Bad Request - Validation Error
 * Used when incoming payload fails Zod validation or semantic constraints.
 */
export class ValidationError extends AppError {
  constructor(message = 'Validation failed', details = null) {
    super(message, 400, details);
  }
}
