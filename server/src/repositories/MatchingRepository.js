import { pool } from '../../config/db.js';

export class MatchingRepository {
  constructor(dbPool = pool) {
    this.pool = dbPool;
  }

  /**
   * Load all valid blood_group compatibility pairs from blood_compatibility table
   */
  async getCompatibilityPairs(client = this.pool) {
    const query = `
      SELECT donor_group, recipient_group
      FROM blood_compatibility;
    `;
    const result = await client.query(query);
    return result.rows;
  }

  /**
   * Load all matching & scoring configuration keys from settings table
   */
  async getMatchingSettings(client = this.pool) {
    const query = `
      SELECT key, value
      FROM settings;
    `;
    const result = await client.query(query);
    const map = {};
    for (const row of result.rows) {
      map[row.key] = row.value;
    }
    return map;
  }

  /**
   * Query eligible donors from v_eligible_donors filtered by compatible blood groups,
   * optional city restriction, excluding donors already matched to this request,
   * and attaching 24h notification & recent decline counts for fairness penalties.
   */
  async findEligibleCandidates(
    { compatibleGroups, hospitalCityId = null, restrictToCity = false, requestId = null },
    client = this.pool
  ) {
    const params = [compatibleGroups];
    const conditions = ['v.blood_group = ANY($1::blood_group_enum[])'];

    if (restrictToCity && hospitalCityId != null) {
      params.push(hospitalCityId);
      conditions.push(`v.city_id = $${params.length}`);
    }

    if (requestId) {
      params.push(requestId);
      conditions.push(
        `NOT EXISTS (
          SELECT 1
          FROM request_matches rm_ex
          WHERE rm_ex.request_id = $${params.length}
            AND rm_ex.donor_id = v.user_id
        )`
      );
    }

    const query = `
      SELECT
        v.user_id AS donor_id,
        v.name AS donor_name,
        v.blood_group,
        v.city_id,
        v.city_name,
        v.province,
        v.last_donation_date,
        v.days_since_last_donation,
        v.response_rate,
        (
          SELECT COUNT(*)::INT
          FROM request_matches rm_24
          WHERE rm_24.donor_id = v.user_id
            AND rm_24.notified_at >= (CURRENT_TIMESTAMP - INTERVAL '24 hours')
        ) AS recent_matches_24h,
        (
          SELECT COUNT(*)::INT
          FROM notifications n_24
          WHERE n_24.user_id = v.user_id
            AND n_24.created_at >= (CURRENT_TIMESTAMP - INTERVAL '24 hours')
        ) AS recent_notifications_24h,
        (
          SELECT COUNT(*)::INT
          FROM request_matches rm_dec
          WHERE rm_dec.donor_id = v.user_id
            AND rm_dec.status = 'declined'
            AND rm_dec.responded_at >= (CURRENT_TIMESTAMP - INTERVAL '7 days')
        ) AS recent_declines_7d
      FROM v_eligible_donors v
      WHERE ${conditions.join(' AND ')};
    `;

    const result = await client.query(query, params);
    return result.rows;
  }

  /**
   * Fetch blood request with hospital location details for batch notifications
   */
  async getRequestWithHospital(requestId, client = this.pool) {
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
        h.hospital_name,
        h.city_id AS hospital_city_id,
        c.province AS hospital_province
      FROM blood_requests br
      JOIN hospitals h ON br.hospital_id = h.user_id
      JOIN cities c ON h.city_id = c.id
      WHERE br.id = $1;
    `;
    const result = await client.query(query, [requestId]);
    return result.rows[0] || null;
  }

  /**
   * Insert a match row with computed score and status='notified'
   */
  async insertNotifiedMatch({ requestId, donorId, score }, client = this.pool) {
    const query = `
      INSERT INTO request_matches (request_id, donor_id, score, status, notified_at)
      VALUES ($1, $2, $3, 'notified', CURRENT_TIMESTAMP)
      ON CONFLICT (request_id, donor_id) DO NOTHING
      RETURNING id, request_id, donor_id, score, status, notified_at;
    `;
    const result = await client.query(query, [requestId, donorId, score]);
    return result.rows[0] || null;
  }

  /**
   * Mark stale notified matches older than expiry hours as 'no_response'
   */
  async markTimedOutMatchesAsNoResponse(requestId, timeoutHours = 2, client = this.pool) {
    const query = `
      UPDATE request_matches
      SET status = 'no_response'
      WHERE request_id = $1
        AND status = 'notified'
        AND notified_at <= (CURRENT_TIMESTAMP - ($2::INT * INTERVAL '1 hour'))
      RETURNING id, donor_id;
    `;
    const result = await client.query(query, [requestId, timeoutHours]);
    return result.rows;
  }
}

export const matchingRepository = new MatchingRepository();
