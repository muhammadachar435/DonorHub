import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { pool, withTransaction } from '../config/db.js';

describe('Database Transaction Management (withTransaction)', () => {
  beforeAll(async () => {
    // Setup temporary test table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS test_transaction_items (
        id SERIAL PRIMARY KEY,
        item_name VARCHAR(100) NOT NULL
      );
    `);
  });

  afterAll(async () => {
    await pool.query('DROP TABLE IF EXISTS test_transaction_items;');
  });

  it('should successfully commit operations inside callback', async () => {
    const result = await withTransaction(async (client) => {
      const insertRes = await client.query(
        'INSERT INTO test_transaction_items (item_name) VALUES ($1) RETURNING *;',
        ['Unit-Commit-Item']
      );
      return insertRes.rows[0];
    });

    expect(result.item_name).toBe('Unit-Commit-Item');

    // Verify row persisted
    const checkRes = await pool.query(
      'SELECT * FROM test_transaction_items WHERE item_name = $1;',
      ['Unit-Commit-Item']
    );
    expect(checkRes.rows.length).toBe(1);
  });

  it('should automatically rollback when an exception occurs inside callback', async () => {
    let thrownError = null;

    try {
      await withTransaction(async (client) => {
        await client.query(
          'INSERT INTO test_transaction_items (item_name) VALUES ($1);',
          ['Rollback-Test-Item']
        );
        // Simulate unexpected failure
        throw new Error('Simulated transaction failure');
      });
    } catch (err) {
      thrownError = err;
    }

    expect(thrownError).not.toBeNull();
    expect(thrownError.message).toBe('Simulated transaction failure');

    // Verify row was rolled back and NOT persisted
    const checkRes = await pool.query(
      'SELECT * FROM test_transaction_items WHERE item_name = $1;',
      ['Rollback-Test-Item']
    );
    expect(checkRes.rows.length).toBe(0);
  });
});
