import { pool } from '../../config/db.js';

// Strict SQL sort whitelist to prevent SQL injection
const SORT_COLUMN_MAP = {
  created_at: 'br.created_at',
  required_by: 'br.required_by',
  units_needed: 'br.units_needed',
  status: 'br.status',
  urgency:
    "CASE br.urgency WHEN 'critical' THEN 1 WHEN 'urgent' THEN 2 ELSE 3 END"
};

export class BloodRequestRepository {
  constructor(dbPool = pool) {
    this.pool = dbPool;
  }

  /**
   * Count active 'open' critical requests for a hospital
   */
  async countOpenCriticalByHospital(hospitalId, client = this.pool) {
    const query = `
      SELECT COUNT(*)::INT AS open_critical_count
      FROM blood_requests
      WHERE hospital_id = $1
        AND urgency = 'critical'
        AND status = 'open';
    `;
    const result = await client.query(query, [hospitalId]);
    return Number(result.rows[0]?.open_critical_count) || 0;
  }

  /**
   * Create a new emergency blood request
   */
  async createRequest(
    { hospitalId, bloodGroup, unitsNeeded, urgency, requiredBy, wardNotes = null },
    client = this.pool
  ) {
    const query = `
      INSERT INTO blood_requests (
        hospital_id, blood_group, units_needed, urgency, required_by, ward_notes
      )
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING
        id, hospital_id, blood_group, units_needed, units_fulfilled,
        urgency, required_by, ward_notes, status, created_at;
    `;
    const result = await client.query(query, [
      hospitalId,
      bloodGroup,
      unitsNeeded,
      urgency,
      requiredBy,
      wardNotes
    ]);
    return result.rows[0];
  }

  /**
   * Read dynamic top_n setting for donor matching
   */
  async getTopNSetting(client = this.pool) {
    const query = `
      SELECT COALESCE(
        (SELECT value::INT FROM settings WHERE key = 'top_n'),
        5
      ) AS top_n;
    `;
    const result = await client.query(query);
    return Number(result.rows[0]?.top_n) || 5;
  }

  /**
   * Find and rank compatible eligible donors from v_eligible_donors
   */
  async findEligibleCompatibleDonors(
    { bloodGroup, hospitalCityId, limit = 5 },
    client = this.pool
  ) {
    const query = `
      SELECT
        v.user_id AS donor_id,
        v.name AS donor_name,
        v.blood_group,
        v.city_id,
        v.city_name,
        v.response_rate,
        ROUND(
          (
            CASE WHEN v.city_id = $2 THEN 40 ELSE 10 END
            + CASE WHEN v.blood_group = $1 THEN 30 ELSE 15 END
            + (v.response_rate * 0.20)
            + LEAST(10, COALESCE(v.days_since_last_donation, 180) / 18.0)
          )::NUMERIC,
          2
        ) AS score
      FROM v_eligible_donors v
      JOIN blood_compatibility bc
        ON v.blood_group = bc.donor_group
      WHERE bc.recipient_group = $1
      ORDER BY score DESC, v.response_rate DESC, v.last_donation_date ASC NULLS FIRST
      LIMIT $3;
    `;
    const result = await client.query(query, [bloodGroup, hospitalCityId, limit]);
    return result.rows;
  }

  /**
   * Insert a donor match into request_matches
   */
  async insertMatch({ requestId, donorId, score }, client = this.pool) {
    const query = `
      INSERT INTO request_matches (request_id, donor_id, score, status)
      VALUES ($1, $2, $3, 'notified')
      ON CONFLICT (request_id, donor_id) DO NOTHING
      RETURNING id, request_id, donor_id, score, status, notified_at;
    `;
    const result = await client.query(query, [requestId, donorId, score]);
    return result.rows[0] || null;
  }

  /**
   * Search, filter, sort, and paginate requests belonging strictly to one hospital
   */
  async findRequestsByHospital(
    hospitalId,
    {
      search = null,
      status = null,
      urgency = null,
      bloodGroup = null,
      sortBy = 'created_at',
      sortOrder = 'DESC',
      limit = 10,
      offset = 0
    },
    client = this.pool
  ) {
    const conditions = ['br.hospital_id = $1'];
    const params = [hospitalId];

    if (status) {
      params.push(status);
      conditions.push(`br.status = $${params.length}`);
    }

    if (urgency) {
      params.push(urgency);
      conditions.push(`br.urgency = $${params.length}`);
    }

    if (bloodGroup) {
      params.push(bloodGroup);
      conditions.push(`br.blood_group = $${params.length}`);
    }

    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      conditions.push(
        `(COALESCE(br.ward_notes, '') ILIKE $${idx} OR br.blood_group::TEXT ILIKE $${idx} OR br.id::TEXT ILIKE $${idx})`
      );
    }

    const whereClause = conditions.join(' AND ');
    const safeSortColumn = SORT_COLUMN_MAP[sortBy] || SORT_COLUMN_MAP.created_at;
    const safeSortOrder = sortOrder === 'ASC' ? 'ASC' : 'DESC';

    const countQuery = `
      SELECT COUNT(*)::INT AS total
      FROM blood_requests br
      WHERE ${whereClause};
    `;
    const countResult = await client.query(countQuery, params);
    const total = Number(countResult.rows[0]?.total) || 0;

    const listParams = [...params, limit, offset];
    const dataQuery = `
      SELECT
        br.id,
        br.hospital_id,
        br.blood_group,
        br.units_needed,
        br.units_fulfilled,
        br.urgency,
        br.required_by,
        br.ward_notes,
        br.status,
        br.created_at,
        COUNT(rm.id)::INT AS match_count,
        COUNT(rm.id) FILTER (WHERE rm.status = 'accepted')::INT AS accepted_count
      FROM blood_requests br
      LEFT JOIN request_matches rm ON br.id = rm.request_id
      WHERE ${whereClause}
      GROUP BY br.id
      ORDER BY ${safeSortColumn} ${safeSortOrder}, br.created_at DESC
      LIMIT $${listParams.length - 1} OFFSET $${listParams.length};
    `;
    const dataResult = await client.query(dataQuery, listParams);

    return {
      items: dataResult.rows,
      total
    };
  }

  /**
   * Fetch single blood request scoped by hospital_id (enforces ownership)
   */
  async findByIdAndHospital(requestId, hospitalId, client = this.pool, forUpdate = false) {
    const lockClause = forUpdate ? 'FOR UPDATE OF br' : '';
    const query = `
      SELECT
        br.id,
        br.hospital_id,
        br.blood_group,
        br.units_needed,
        br.units_fulfilled,
        br.urgency,
        br.required_by,
        br.ward_notes,
        br.status,
        br.created_at,
        h.hospital_name,
        h.trust_score,
        c.city_name,
        c.province
      FROM blood_requests br
      JOIN hospitals h ON br.hospital_id = h.user_id
      JOIN cities c ON h.city_id = c.id
      WHERE br.id = $1 AND br.hospital_id = $2
      ${lockClause};
    `;
    const result = await client.query(query, [requestId, hospitalId]);
    return result.rows[0] || null;
  }

  /**
   * Get ranked matched donors for a hospital's blood request.
   * Sensitive PII columns (phone, cnic, donor_email, dob) are strictly
   * filtered/masked in HospitalService via privacySerializer before any response leaves the server.
   */
  async getMatchesForRequest(requestId, hospitalId, client = this.pool) {
    const query = `
      SELECT
        rm.id AS match_id,
        rm.request_id,
        rm.donor_id,
        rm.score,
        rm.status,
        rm.decline_reason,
        rm.notified_at,
        rm.responded_at,
        u.name AS donor_name,
        u.email AS donor_email,
        d.blood_group,
        d.cnic,
        d.dob,
        d.phone,
        d.response_rate,
        d.last_donation_date,
        c.city_name,
        c.province
      FROM request_matches rm
      JOIN blood_requests br ON rm.request_id = br.id
      JOIN donors d ON rm.donor_id = d.user_id
      JOIN users u ON d.user_id = u.id
      JOIN cities c ON d.city_id = c.id
      WHERE rm.request_id = $1
        AND br.hospital_id = $2
      ORDER BY rm.score DESC, rm.notified_at ASC;
    `;
    const result = await client.query(query, [requestId, hospitalId]);
    return result.rows;
  }

  /**
   * Fetch a single matched donor scoped by hospital ownership (returns null if not owned)
   */
  async findMatchForHospital(requestId, matchId, hospitalId, client = this.pool) {
    const query = `
      SELECT
        rm.id AS match_id,
        rm.request_id,
        rm.donor_id,
        rm.score,
        rm.status,
        rm.decline_reason,
        rm.notified_at,
        rm.responded_at,
        u.name AS donor_name,
        u.email AS donor_email,
        d.blood_group,
        d.cnic,
        d.dob,
        d.phone,
        d.response_rate,
        d.last_donation_date,
        c.city_name,
        c.province
      FROM request_matches rm
      JOIN blood_requests br ON rm.request_id = br.id
      JOIN donors d ON rm.donor_id = d.user_id
      JOIN users u ON d.user_id = u.id
      JOIN cities c ON d.city_id = c.id
      WHERE rm.request_id = $1
        AND rm.id = $2
        AND br.hospital_id = $3;
    `;
    const result = await client.query(query, [requestId, matchId, hospitalId]);
    return result.rows[0] || null;
  }

  /**
   * Lock specific match record inside transaction
   */
  async findMatchForRequestUpdate(matchId, requestId, client) {
    const query = `
      SELECT id, request_id, donor_id, score, status, decline_reason, notified_at, responded_at
      FROM request_matches
      WHERE id = $1 AND request_id = $2
      FOR UPDATE;
    `;
    const result = await client.query(query, [matchId, requestId]);
    return result.rows[0] || null;
  }

  /**
   * Record verified donation (DB trigger updates donor cooldown, match status & request units_fulfilled)
   */
  async createDonation({ matchId, units = 1, verifiedBy }, client) {
    const query = `
      INSERT INTO donations (match_id, units, verified_by)
      VALUES ($1, $2, $3)
      RETURNING id, match_id, units, donated_on, verified_by;
    `;
    const result = await client.query(query, [matchId, units, verifiedBy]);
    return result.rows[0];
  }

  /**
   * Update request status (DB trigger writes status change audit log)
   */
  async updateStatus(requestId, hospitalId, newStatus, client = this.pool) {
    const query = `
      UPDATE blood_requests
      SET status = $1
      WHERE id = $2 AND hospital_id = $3
      RETURNING
        id, hospital_id, blood_group, units_needed, units_fulfilled,
        urgency, required_by, ward_notes, status, created_at;
    `;
    const result = await client.query(query, [newStatus, requestId, hospitalId]);
    return result.rows[0] || null;
  }
}

export const bloodRequestRepository = new BloodRequestRepository();
