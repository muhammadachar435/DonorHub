import { pool } from '../../config/db.js';

const EXPIRY_ADVISORY_LOCK_KEY = 73910421;

export class ExpiryRepository {
  constructor(dbPool = pool) {
    this.pool = dbPool;
  }

  /**
   * Acquire a non-blocking PostgreSQL transaction-level advisory lock.
   * Ensures only one server instance runs ExpiryJob work at a time.
   */
  async tryAcquireAdvisoryLock(client) {
    const result = await client.query(
      'SELECT pg_try_advisory_xact_lock($1) AS acquired;',
      [EXPIRY_ADVISORY_LOCK_KEY]
    );
    return Boolean(result.rows[0]?.acquired);
  }

  /**
   * Load configurable response windows from settings table (in minutes)
   */
  async getResponseWindowSettings(client = this.pool) {
    const query = `
      SELECT key, value
      FROM settings
      WHERE key IN (
        'critical_match_response_window_minutes',
        'match_response_window_minutes'
      );
    `;
    const result = await client.query(query);
    const map = {};
    for (const row of result.rows) {
      map[row.key] = row.value;
    }

    const criticalMinutes = Number(map.critical_match_response_window_minutes);
    const defaultMinutes = Number(map.match_response_window_minutes);

    return {
      criticalWindowMinutes:
        Number.isFinite(criticalMinutes) && criticalMinutes > 0 ? criticalMinutes : 30,
      defaultWindowMinutes:
        Number.isFinite(defaultMinutes) && defaultMinutes > 0 ? defaultMinutes : 120
    };
  }

  /**
   * Mark open requests whose required_by deadline has passed as 'expired'
   */
  async expireOverdueRequests(client) {
    const query = `
      WITH overdue AS (
        SELECT id, hospital_id, blood_group, units_needed, units_fulfilled, required_by
        FROM blood_requests
        WHERE status = 'open'
          AND required_by < CURRENT_TIMESTAMP
        FOR UPDATE SKIP LOCKED
      )
      UPDATE blood_requests br
      SET status = 'expired'
      FROM overdue o
      WHERE br.id = o.id
      RETURNING
        o.id,
        o.hospital_id,
        o.blood_group,
        o.units_needed,
        o.units_fulfilled,
        o.required_by;
    `;
    const result = await client.query(query);
    return result.rows;
  }

  /**
   * Mark all 'notified' matches on expired requests as 'no_response'
   */
  async markMatchesNoResponseForRequests(requestIds, client) {
    if (!requestIds || requestIds.length === 0) return [];
    const query = `
      UPDATE request_matches
      SET status = 'no_response'
      WHERE request_id = ANY($1::uuid[])
        AND status = 'notified'
      RETURNING id, request_id, donor_id;
    `;
    const result = await client.query(query, [requestIds]);
    return result.rows;
  }

  /**
   * Find active open requests having 'notified' matches past their response window
   * and mark those stale matches as 'no_response'.
   */
  async timeoutStaleNotifiedMatches(
    { criticalWindowMinutes = 30, defaultWindowMinutes = 120 },
    client
  ) {
    const query = `
      WITH stale_targets AS (
        SELECT rm.id, rm.request_id, rm.donor_id, br.urgency
        FROM request_matches rm
        JOIN blood_requests br ON rm.request_id = br.id
        WHERE br.status = 'open'
          AND br.required_by >= CURRENT_TIMESTAMP
          AND rm.status = 'notified'
          AND (
            (br.urgency = 'critical' AND rm.notified_at <= (CURRENT_TIMESTAMP - ($1::INT * INTERVAL '1 minute')))
            OR
            (br.urgency <> 'critical' AND rm.notified_at <= (CURRENT_TIMESTAMP - ($2::INT * INTERVAL '1 minute')))
          )
        FOR UPDATE OF rm, br SKIP LOCKED
      )
      UPDATE request_matches rm
      SET status = 'no_response'
      FROM stale_targets st
      WHERE rm.id = st.id
      RETURNING st.id, st.request_id, st.donor_id, st.urgency;
    `;
    const result = await client.query(query, [
      criticalWindowMinutes,
      defaultWindowMinutes
    ]);
    return result.rows;
  }

  /**
   * Idempotently recalculate donor response_rate from request_matches history
   * for all affected donor UUIDs.
   */
  async recalculateDonorResponseRates(donorIds, client) {
    if (!donorIds || donorIds.length === 0) return [];
    const uniqueDonorIds = Array.from(new Set(donorIds));

    const query = `
      WITH stats AS (
        SELECT
          rm.donor_id,
          COUNT(*) FILTER (WHERE rm.status IN ('accepted', 'declined', 'donated'))::NUMERIC AS responded_cnt,
          COUNT(*) FILTER (WHERE rm.status IN ('accepted', 'declined', 'donated', 'no_response'))::NUMERIC AS resolved_cnt
        FROM request_matches rm
        WHERE rm.donor_id = ANY($1::uuid[])
        GROUP BY rm.donor_id
      )
      UPDATE donors d
      SET response_rate = CASE
        WHEN COALESCE(s.resolved_cnt, 0) = 0 THEN 100.00
        ELSE LEAST(100.00, GREATEST(0.00, ROUND((s.responded_cnt / s.resolved_cnt) * 100.00, 2)))
      END
      FROM stats s
      WHERE d.user_id = s.donor_id
      RETURNING d.user_id AS donor_id, d.response_rate;
    `;
    const result = await client.query(query, [uniqueDonorIds]);
    return result.rows;
  }
}

export const expiryRepository = new ExpiryRepository();
