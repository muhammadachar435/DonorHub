import { AppError } from './AppError.js';

/**
 * 404 Not Found Error
 * Used when requested resource or route does not exist.
 */
export class NotFoundError extends AppError {
  constructor(message = 'Requested resource not found', details = null) {
    super(message, 404, details);
  }
}
