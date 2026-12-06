import { pool } from '../../config/db.js';

export class RememberTokenRepository {
  constructor(dbPool = pool) {
    this.pool = dbPool;
  }

  /**
   * Save a hashed remember-me token
   */
  async saveToken({ userId, tokenHash, expiresAt }, client = this.pool) {
    const query = `
      INSERT INTO remember_tokens (user_id, token_hash, expires_at)
      VALUES ($1, $2, $3)
      RETURNING id, user_id, expires_at;
    `;
    const result = await client.query(query, [userId, tokenHash, expiresAt]);
    return result.rows[0];
  }

  /**
   * Find a valid, non-expired token by hash
   */
  async findValidToken(tokenHash, client = this.pool) {
    const query = `
      SELECT id, user_id, token_hash, expires_at
      FROM remember_tokens
      WHERE token_hash = $1 AND expires_at > CURRENT_TIMESTAMP;
    `;
    const result = await client.query(query, [tokenHash]);
    return result.rows[0] || null;
  }

  /**
   * Delete specific token
   */
  async deleteToken(tokenHash, client = this.pool) {
    const query = `
      DELETE FROM remember_tokens
      WHERE token_hash = $1;
    `;
    await client.query(query, [tokenHash]);
  }

  /**
   * Delete all tokens for a user (e.g. on password reset or full logout)
   */
  async deleteTokensForUser(userId, client = this.pool) {
    const query = `
      DELETE FROM remember_tokens
      WHERE user_id = $1;
    `;
    await client.query(query, [userId]);
  }
}

export const rememberTokenRepository = new RememberTokenRepository();
