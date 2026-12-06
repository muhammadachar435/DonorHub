import { pool } from '../../config/db.js';

export class UserRepository {
  constructor(dbPool = pool) {
    this.pool = dbPool;
  }

  /**
   * Find user by unique email
   */
  async findByEmail(email, client = this.pool) {
    const query = `
      SELECT id, name, email, password_hash, role, status, created_at
      FROM users
      WHERE LOWER(email) = LOWER($1);
    `;
    const result = await client.query(query, [email]);
    return result.rows[0] || null;
  }

  /**
   * Find user by primary UUID
   */
  async findById(id, client = this.pool) {
    const query = `
      SELECT id, name, email, role, status, created_at
      FROM users
      WHERE id = $1;
    `;
    const result = await client.query(query, [id]);
    return result.rows[0] || null;
  }

  /**
   * Insert a new user into users table
   */
  async createUser({ name, email, passwordHash, role, status = 'active' }, client = this.pool) {
    const query = `
      INSERT INTO users (name, email, password_hash, role, status)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id, name, email, role, status, created_at;
    `;
    const result = await client.query(query, [name, email, passwordHash, role, status]);
    return result.rows[0];
  }

  /**
   * Update account status (active/blocked/pending)
   */
  async updateStatus(id, status, client = this.pool) {
    const query = `
      UPDATE users
      SET status = $1
      WHERE id = $2
      RETURNING id, name, email, role, status;
    `;
    const result = await client.query(query, [status, id]);
    return result.rows[0] || null;
  }
}

export const userRepository = new UserRepository();
