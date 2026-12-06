/**
 * BaseController provides standardized HTTP response patterns across all controllers.
 * Ensures consistent JSON envelope { success, message, data }.
 */
export class BaseController {
  /**
   * Sends a successful JSON response.
   * @param {import('express').Response} res
   * @param {any} [data=null]
   * @param {string} [message='Operation successful']
   * @param {number} [statusCode=200]
   */
  sendSuccess(res, data = null, message = 'Operation successful', statusCode = 200) {
    return res.status(statusCode).json({
      success: true,
      message,
      data
    });
  }

  /**
   * Sends a 201 Created JSON response.
   * @param {import('express').Response} res
   * @param {any} [data=null]
   * @param {string} [message='Resource created successfully']
   */
  sendCreated(res, data = null, message = 'Resource created successfully') {
    return this.sendSuccess(res, data, message, 201);
  }

  /**
   * Sends a 204 No Content response.
   * @param {import('express').Response} res
   */
  sendNoContent(res) {
    return res.status(204).send();
  }
}
