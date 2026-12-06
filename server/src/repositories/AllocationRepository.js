import { pool } from '../../config/db.js';

export class AllocationRepository {
  constructor(dbPool = pool) {
    this.pool = dbPool;
  }

  /**
   * Non-locking lookup to resolve the parent request_id so we can lock
   * blood_requests FIRST (consistent lock ordering to prevent deadlocks).
   */
  async findRequestIdForMatch(matchId, client = this.pool) {
    const query = `
      SELECT request_id
      FROM request_matches
      WHERE id = $1;
    `;
    const result = await client.query(query, [matchId]);
    return result.rows[0]?.request_id || null;
  }

  /**
   * Step 1 Lock: Lock parent blood_requests row with SELECT ... FOR UPDATE
   */
  async lockRequestForUpdate(requestId, client) {
    const query = `
      SELECT
        br.id,
        br.hospital_id,
        br.blood_group,
        br.units_needed,
        br.units_fulfilled,
        br.urgency,
        br.required_by,
        br.status,
        h.hospital_name
      FROM blood_requests br
      JOIN hospitals h ON br.hospital_id = h.user_id
      WHERE br.id = $1
      FOR UPDATE OF br;
    `;
    const result = await client.query(query, [requestId]);
    return result.rows[0] || null;
  }

  /**
   * Step 2 Lock: Lock target request_matches row with SELECT ... FOR UPDATE
   */
  async lockMatchForUpdate(matchId, client) {
    const query = `
      SELECT
        rm.id,
        rm.request_id,
        rm.donor_id,
        rm.score,
        rm.status,
        rm.decline_reason,
        rm.notified_at,
        rm.responded_at,
        u.name AS donor_name,
        d.blood_group AS donor_blood_group
      FROM request_matches rm
      JOIN donors d ON rm.donor_id = d.user_id
      JOIN users u ON d.user_id = u.id
      WHERE rm.id = $1
      FOR UPDATE OF rm;
    `;
    const result = await client.query(query, [matchId]);
    return result.rows[0] || null;
  }

  /**
   * Mark match as accepted with response timestamp
   */
  async markMatchAccepted(matchId, client) {
    const query = `
      UPDATE request_matches
      SET status = 'accepted', responded_at = CURRENT_TIMESTAMP, decline_reason = NULL
      WHERE id = $1
      RETURNING id, request_id, donor_id, score, status, notified_at, responded_at;
    `;
    const result = await client.query(query, [matchId]);
    return result.rows[0];
  }

  /**
   * Increment units_fulfilled and update request status when fulfilled
   */
  async incrementRequestFulfilled(requestId, newUnitsFulfilled, newStatus, client) {
    const query = `
      UPDATE blood_requests
      SET units_fulfilled = $1, status = $2
      WHERE id = $3
      RETURNING id, hospital_id, blood_group, units_needed, units_fulfilled, urgency, required_by, status;
    `;
    const result = await client.query(query, [newUnitsFulfilled, newStatus, requestId]);
    return result.rows[0];
  }

  /**
   * Close remaining 'notified' matches on a newly fulfilled request by marking them 'no_response'
   */
  async closeRemainingNotifiedMatches(requestId, acceptedMatchId, client) {
    const query = `
      UPDATE request_matches
      SET status = 'no_response'
      WHERE request_id = $1
        AND id <> $2
        AND status = 'notified'
      RETURNING id, donor_id;
    `;
    const result = await client.query(query, [requestId, acceptedMatchId]);
    return result.rows;
  }
}

export const allocationRepository = new AllocationRepository();
