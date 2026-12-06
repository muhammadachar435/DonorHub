import { BaseController } from './BaseController.js';
import { pool as defaultPool } from '../../config/db.js';

export class HealthController extends BaseController {
  constructor(dbPool = defaultPool) {
    super();
    this.pool = dbPool;
    this.checkHealth = this.checkHealth.bind(this);
  }

  /**
   * GET /api/health
   * Performs real-time health inspection including PostgreSQL connectivity and latency check.
   */
  async checkHealth(req, res, next) {
    const startTime = Date.now();
    try {
      // Query PostgreSQL to verify active connection
      const result = await this.pool.query('SELECT NOW() AS db_time, current_database() AS database_name;');
      const latencyMs = Date.now() - startTime;

      const healthPayload = {
        status: 'UP',
        timestamp: new Date().toISOString(),
        database: {
          status: 'CONNECTED',
          name: result.rows[0].database_name,
          dbTime: result.rows[0].db_time,
          latencyMs
        },
        uptime: process.uptime(),
        environment: process.env.NODE_ENV || 'development'
      };

      return this.sendSuccess(res, healthPayload, 'DonorNexa system healthy and connected');
    } catch (error) {
      const latencyMs = Date.now() - startTime;
      return res.status(503).json({
        success: false,
        message: 'Database connectivity check failed',
        details: {
          status: 'DOWN',
          database: {
            status: 'DISCONNECTED',
            error: error.message,
            latencyMs
          },
          timestamp: new Date().toISOString()
        }
      });
    }
  }
}

export const healthController = new HealthController();
