import app from './app.js';
import { env } from '../config/env.js';
import { pool } from '../config/db.js';
import { logger } from './utils/logger.js';
import { matchingService } from './services/MatchingService.js';
import { expiryJob } from './jobs/ExpiryJob.js';

const PORT = env.PORT || 5000;

// Load data-driven blood compatibility Map at startup
try {
  const compatStats = await matchingService.loadCompatibilityMap();
  logger.info(
    `Blood compatibility matrix loaded into Map (${compatStats.pairsCount} rules across ${compatStats.donorGroupsCount} donor groups)`
  );
} catch (err) {
  logger.error('Failed to load blood_compatibility matrix at startup:', err);
}

// Start minute-level background expiration & escalation scheduler
expiryJob.start();

const server = app.listen(PORT, () => {
  logger.info(`DonorNexa Server running on http://localhost:${PORT}`);
  logger.info(`Environment: ${env.NODE_ENV} | Timezone: ${process.env.TZ || env.TZ}`);
  logger.info(`aEmergency blood-donor coordination system ready`);
});

// Graceful shutdown handling
const handleShutdown = async (signal) => {
  logger.info(`Received ${signal}. Starting graceful shutdown...`);
  expiryJob.stop();

  server.close(async () => {
    logger.info('HTTP server closed.');
    try {
      await pool.end();
      logger.info('PostgreSQL pool drained and closed.');
      process.exit(0);
    } catch (err) {
      logger.error('Error during database pool shutdown:', err);
      process.exit(1);
    }
  });

  // Force close after 10 seconds if lingering connections exist
  setTimeout(() => {
    logger.error('Forcefully terminating process after timeout.');
    process.exit(1);
  }, 10000).unref();
};

process.on('SIGTERM', () => handleShutdown('SIGTERM'));
process.on('SIGINT', () => handleShutdown('SIGINT'));

export default server;
