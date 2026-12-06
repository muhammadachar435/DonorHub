import { pool } from '../../config/db.js';

export class PublicRepository {
  constructor(dbPool = pool) {
    this.pool = dbPool;
  }

  /**
   * Retrieves high-level aggregated platform statistics
   */
  async getPlatformStats(client = this.pool) {
    const query = `
      SELECT
        (SELECT COUNT(*)::INT FROM blood_requests WHERE status = 'open') AS active_requests,
        (SELECT COUNT(*)::INT FROM donors d JOIN users u ON d.user_id = u.id WHERE u.status = 'active') AS registered_donors,
        (SELECT COALESCE(SUM(units_fulfilled), 0)::INT FROM blood_requests) AS units_fulfilled,
        (SELECT COUNT(*)::INT FROM hospitals WHERE verification_status = 'verified') AS verified_hospitals;
    `;
    const result = await client.query(query);
    return result.rows[0];
  }

  /**
   * Retrieves paginated active emergency blood requests.
   * STRICT PRIVACY GUARANTEE: Excludes hospital names, ward notes, patient data, and phone numbers.
   */
  async getActiveEmergencies({ page = 1, limit = 10, bloodGroup = null, cityId = null }, client = this.pool) {
    const offset = (page - 1) * limit;
    const conditions = ["br.status = 'open'"];
    const params = [];

    if (bloodGroup) {
      params.push(bloodGroup);
      conditions.push(`br.blood_group = $${params.length}`);
    }

    if (cityId) {
      params.push(cityId);
      conditions.push(`c.id = $${params.length}`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    // 1. Total count query for pagination metadata
    const countQuery = `
      SELECT COUNT(*)::INT AS total
      FROM blood_requests br
      JOIN hospitals h ON br.hospital_id = h.user_id
      JOIN cities c ON h.city_id = c.id
      ${whereClause};
    `;
    const countResult = await client.query(countQuery, params);
    const total = countResult.rows[0]?.total || 0;

    // 2. Data query with prioritized sorting (Critical > Urgent > Normal, then earliest required_by)
    params.push(limit, offset);
    const dataQuery = `
      SELECT
        br.id,
        br.blood_group,
        br.units_needed,
        br.units_fulfilled,
        br.urgency,
        br.required_by,
        br.created_at,
        c.id AS city_id,
        c.city_name,
        c.province
      FROM blood_requests br
      JOIN hospitals h ON br.hospital_id = h.user_id
      JOIN cities c ON h.city_id = c.id
      ${whereClause}
      ORDER BY
        CASE
          WHEN br.urgency = 'critical' THEN 1
          WHEN br.urgency = 'urgent' THEN 2
          ELSE 3
        END ASC,
        br.required_by ASC
      LIMIT $${params.length - 1} OFFSET $${params.length};
    `;

    const dataResult = await client.query(dataQuery, params);

    return {
      emergencies: dataResult.rows,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / limit) || 1
      }
    };
  }
}

export const publicRepository = new PublicRepository();
