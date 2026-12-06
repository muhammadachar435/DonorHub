import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const TEST_DB_URL =
  process.env.TEST_DATABASE_URL ||
  'postgresql://postgres:Abcd1234@localhost:5432/donornexa_test';

/**
 * Global Vitest setup for backend API & service suites.
 * Resets the isolated `donornexa_test` database cleanly using sql/schema.sql + sql/seed.sql
 * before the suite begins so dev/prod data in `donornexa` is never touched.
 */
export async function setup() {
  process.env.NODE_ENV = 'test';
  process.env.DATABASE_URL = TEST_DB_URL;

  const schemaSql = fs.readFileSync(path.resolve(__dirname, '../../sql/schema.sql'), 'utf8');
  const seedSql = fs.readFileSync(path.resolve(__dirname, '../../sql/seed.sql'), 'utf8');

  const client = new pg.Client({ connectionString: TEST_DB_URL });
  await client.connect();
  try {
    await client.query('DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;');
    await client.query(schemaSql);
    await client.query(seedSql);
  } finally {
    await client.end();
  }
}

export default setup;
