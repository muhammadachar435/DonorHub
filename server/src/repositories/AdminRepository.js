import { pool } from '../../config/db.js';

const ALL_BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const HOSPITAL_SORT_MAP = {
  created_at: 'u.created_at',
  hospital_name: 'h.hospital_name',
  verification_status: 'h.verification_status',
  trust_score: 'h.trust_score',
  city_name: 'c.city_name'
};

const USER_SORT_MAP = {
  created_at: 'u.created_at',
  name: 'u.name',
  email: 'u.email',
  role: 'u.role',
  status: 'u.status'
};

const AUDIT_SORT_MAP = {
  created_at: 'al.created_at',
  action: 'al.action',
  entity: 'al.entity'
};

export class AdminRepository {
  constructor(dbPool = pool) {
    this.pool = dbPool;
  }

  /**
   * Dashboard Analytics:
   * - Requests per week (last 8 weeks using generate_series)
   * - Blood-group demand vs supply (units demanded, units fulfilled, eligible donors, hospital stock)
   * - Fulfilment rate (overall & weekly)
   * - Summary platform counts
   */
  async getDashboardAnalytics(client = this.pool) {
    const countsQuery = `
      SELECT
        (SELECT COUNT(*)::INT FROM users) AS total_users,
        (SELECT COUNT(*)::INT FROM users WHERE role = 'donor' AND status = 'active') AS active_donors,
        (SELECT COUNT(*)::INT FROM v_eligible_donors) AS eligible_donors,
        (SELECT COUNT(*)::INT FROM hospitals WHERE verification_status = 'verified') AS verified_hospitals,
        (SELECT COUNT(*)::INT FROM hospitals WHERE verification_status = 'pending') AS pending_hospitals,
        (SELECT COUNT(*)::INT FROM blood_requests WHERE status = 'open') AS open_requests,
        (SELECT COUNT(*)::INT FROM blood_requests WHERE status = 'fulfilled') AS fulfilled_requests,
        (SELECT COUNT(*)::INT FROM blood_requests) AS total_requests,
        (SELECT COALESCE(SUM(units_needed), 0)::INT FROM blood_requests) AS total_units_needed,
        (SELECT COALESCE(SUM(units_fulfilled), 0)::INT FROM blood_requests) AS total_units_fulfilled,
        (SELECT COALESCE(SUM(units), 0)::INT FROM donations) AS total_donations_units;
    `;

    const weeklyQuery = `
      WITH weeks AS (
        SELECT generate_series(
          DATE_TRUNC('week', CURRENT_TIMESTAMP) - INTERVAL '7 weeks',
          DATE_TRUNC('week', CURRENT_TIMESTAMP),
          INTERVAL '1 week'
        ) AS week_start
      )
      SELECT
        TO_CHAR(w.week_start, 'DD Mon') AS week_label,
        w.week_start,
        COUNT(br.id)::INT AS total_requests,
        COUNT(br.id) FILTER (WHERE br.urgency = 'critical')::INT AS critical_count,
        COUNT(br.id) FILTER (WHERE br.status = 'fulfilled')::INT AS fulfilled_count,
        CASE
          WHEN COUNT(br.id) = 0 THEN 0
          ELSE ROUND((COUNT(br.id) FILTER (WHERE br.status = 'fulfilled')::NUMERIC / COUNT(br.id)::NUMERIC) * 100, 1)
        END AS fulfilment_rate
      FROM weeks w
      LEFT JOIN blood_requests br
        ON DATE_TRUNC('week', br.created_at) = w.week_start
      GROUP BY w.week_start
      ORDER BY w.week_start ASC;
    `;

    const demandVsSupplyQuery = `
      SELECT
        bg.blood_group,
        COALESCE(req_agg.units_demanded, 0)::INT AS units_demanded,
        COALESCE(req_agg.units_fulfilled, 0)::INT AS units_fulfilled,
        COALESCE(elig_agg.eligible_donors_count, 0)::INT AS eligible_donors_count,
        COALESCE(inv_agg.hospital_stock_units, 0)::INT AS hospital_stock_units
      FROM unnest($1::blood_group_enum[]) AS bg(blood_group)
      LEFT JOIN (
        SELECT
          blood_group,
          SUM(units_needed)::INT AS units_demanded,
          SUM(units_fulfilled)::INT AS units_fulfilled
        FROM blood_requests
        GROUP BY blood_group
      ) req_agg ON req_agg.blood_group = bg.blood_group
      LEFT JOIN (
        SELECT
          blood_group,
          COUNT(*)::INT AS eligible_donors_count
        FROM v_eligible_donors
        GROUP BY blood_group
      ) elig_agg ON elig_agg.blood_group = bg.blood_group
      LEFT JOIN (
        SELECT
          bi.blood_group,
          SUM(bi.units_available)::INT AS hospital_stock_units
        FROM blood_inventory bi
        JOIN hospitals h ON bi.hospital_id = h.user_id
        WHERE h.verification_status = 'verified'
        GROUP BY bi.blood_group
      ) inv_agg ON inv_agg.blood_group = bg.blood_group
      ORDER BY array_position($1::blood_group_enum[], bg.blood_group);
    `;

    const [countsRes, weeklyRes, dvsRes] = await Promise.all([
      client.query(countsQuery),
      client.query(weeklyQuery),
      client.query(demandVsSupplyQuery, [ALL_BLOOD_GROUPS])
    ]);

    const c = countsRes.rows[0];
    const requestFulfilmentRate =
      c.total_requests > 0
        ? Number(((c.fulfilled_requests / c.total_requests) * 100).toFixed(1))
        : 0;
    const unitFulfilmentRate =
      c.total_units_needed > 0
        ? Number(((c.total_units_fulfilled / c.total_units_needed) * 100).toFixed(1))
        : 0;

    return {
      counts: {
        totalUsers: c.total_users,
        activeDonors: c.active_donors,
        eligibleDonors: c.eligible_donors,
        verifiedHospitals: c.verified_hospitals,
        pendingHospitals: c.pending_hospitals,
        openRequests: c.open_requests,
        fulfilledRequests: c.fulfilled_requests,
        totalRequests: c.total_requests,
        totalDonationsUnits: c.total_donations_units
      },
      fulfilmentRate: {
        requestLevelPct: requestFulfilmentRate,
        unitLevelPct: unitFulfilmentRate,
        trend: weeklyRes.rows.map((w) => ({
          week_label: w.week_label,
          fulfilment_rate: Number(w.fulfilment_rate)
        }))
      },
      requestsPerWeek: weeklyRes.rows.map((w) => ({
        week_label: w.week_label,
        week_start: w.week_start,
        total_requests: w.total_requests,
        critical_count: w.critical_count,
        fulfilled_count: w.fulfilled_count
      })),
      demandVsSupply: dvsRes.rows
    };
  }

  /**
   * List hospitals with search, verification_status/city filters, whitelisted sorting, and pagination
   */
  async listHospitals(
    {
      search = null,
      verificationStatus = null,
      cityId = null,
      sortBy = 'created_at',
      sortOrder = 'DESC',
      limit = 10,
      offset = 0
    },
    client = this.pool
  ) {
    const conditions = ["u.role = 'hospital'"];
    const params = [];

    if (verificationStatus) {
      params.push(verificationStatus);
      conditions.push(`h.verification_status = $${params.length}`);
    }

    if (cityId) {
      params.push(cityId);
      conditions.push(`h.city_id = $${params.length}`);
    }

    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      conditions.push(
        `(h.hospital_name ILIKE $${idx} OR h.licence_no ILIKE $${idx} OR u.email ILIKE $${idx})`
      );
    }

    const whereClause = conditions.join(' AND ');
    const safeSortCol = HOSPITAL_SORT_MAP[sortBy] || HOSPITAL_SORT_MAP.created_at;
    const safeSortOrd = sortOrder === 'ASC' ? 'ASC' : 'DESC';

    const countQuery = `
      SELECT COUNT(*)::INT AS total
      FROM hospitals h
      JOIN users u ON h.user_id = u.id
      JOIN cities c ON h.city_id = c.id
      WHERE ${whereClause};
    `;
    const countRes = await client.query(countQuery, params);
    const total = Number(countRes.rows[0]?.total) || 0;

    const listParams = [...params, limit, offset];
    const dataQuery = `
      SELECT
        u.id,
        u.name,
        u.email,
        u.status AS user_status,
        u.created_at,
        h.hospital_name,
        h.licence_no,
        h.licence_file,
        h.verification_status,
        h.trust_score,
        h.rejection_reason,
        c.id AS city_id,
        c.city_name,
        c.province
      FROM hospitals h
      JOIN users u ON h.user_id = u.id
      JOIN cities c ON h.city_id = c.id
      WHERE ${whereClause}
      ORDER BY ${safeSortCol} ${safeSortOrd}, u.created_at DESC
      LIMIT $${listParams.length - 1} OFFSET $${listParams.length};
    `;
    const dataRes = await client.query(dataQuery, listParams);

    return { items: dataRes.rows, total };
  }

  /**
   * Lock hospital row for verification decision
   */
  async findHospitalByIdForUpdate(hospitalUserId, client) {
    const query = `
      SELECT
        h.user_id, h.hospital_name, h.licence_no, h.verification_status, h.rejection_reason,
        u.status AS user_status, u.email
      FROM hospitals h
      JOIN users u ON h.user_id = u.id
      WHERE h.user_id = $1
      FOR UPDATE OF h, u;
    `;
    const result = await client.query(query, [hospitalUserId]);
    return result.rows[0] || null;
  }

  /**
   * Fetch hospital licence file metadata for authorized admin download
   */
  async findHospitalLicenceById(hospitalUserId, client = this.pool) {
    const query = `
      SELECT h.user_id, h.hospital_name, h.licence_file
      FROM hospitals h
      WHERE h.user_id = $1;
    `;
    const result = await client.query(query, [hospitalUserId]);
    return result.rows[0] || null;
  }

  /**
   * Update hospital verification status + user status inside transaction
   */
  async updateHospitalVerification(
    hospitalUserId,
    { verificationStatus, rejectionReason = null, userStatus = null },
    client
  ) {
    const hospQuery = `
      UPDATE hospitals
      SET verification_status = $1, rejection_reason = $2
      WHERE user_id = $3
      RETURNING user_id, hospital_name, licence_no, verification_status, trust_score, rejection_reason;
    `;
    const hospRes = await client.query(hospQuery, [
      verificationStatus,
      rejectionReason,
      hospitalUserId
    ]);

    if (userStatus) {
      await client.query(`UPDATE users SET status = $1 WHERE id = $2;`, [
        userStatus,
        hospitalUserId
      ]);
    }

    return hospRes.rows[0];
  }

  /**
   * List users with search, role/status filters, whitelisted sorting, and pagination (no password_hash)
   */
  async listUsers(
    {
      search = null,
      role = null,
      status = null,
      sortBy = 'created_at',
      sortOrder = 'DESC',
      limit = 10,
      offset = 0
    },
    client = this.pool
  ) {
    const conditions = ['1 = 1'];
    const params = [];

    if (role) {
      params.push(role);
      conditions.push(`u.role = $${params.length}`);
    }

    if (status) {
      params.push(status);
      conditions.push(`u.status = $${params.length}`);
    }

    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      conditions.push(`(u.name ILIKE $${idx} OR u.email ILIKE $${idx})`);
    }

    const whereClause = conditions.join(' AND ');
    const safeSortCol = USER_SORT_MAP[sortBy] || USER_SORT_MAP.created_at;
    const safeSortOrd = sortOrder === 'ASC' ? 'ASC' : 'DESC';

    const countQuery = `SELECT COUNT(*)::INT AS total FROM users u WHERE ${whereClause};`;
    const countRes = await client.query(countQuery, params);
    const total = Number(countRes.rows[0]?.total) || 0;

    const listParams = [...params, limit, offset];
    const dataQuery = `
      SELECT
        u.id,
        u.name,
        u.email,
        u.role,
        u.status,
        u.created_at,
        COALESCE(c_d.city_name, c_h.city_name) AS city_name,
        d.blood_group,
        h.hospital_name,
        h.verification_status
      FROM users u
      LEFT JOIN donors d ON u.id = d.user_id
      LEFT JOIN cities c_d ON d.city_id = c_d.id
      LEFT JOIN hospitals h ON u.id = h.user_id
      LEFT JOIN cities c_h ON h.city_id = c_h.id
      WHERE ${whereClause}
      ORDER BY ${safeSortCol} ${safeSortOrd}, u.created_at DESC
      LIMIT $${listParams.length - 1} OFFSET $${listParams.length};
    `;
    const dataRes = await client.query(dataQuery, listParams);

    return { items: dataRes.rows, total };
  }

  /**
   * Lock user row for block/unblock mutation
   */
  async findUserByIdForUpdate(userId, client) {
    const query = `
      SELECT id, name, email, role, status
      FROM users
      WHERE id = $1
      FOR UPDATE;
    `;
    const result = await client.query(query, [userId]);
    return result.rows[0] || null;
  }

  /**
   * Set user account status and revoke active sessions/tokens when blocked
   */
  async updateUserStatus(userId, newStatus, client) {
    const query = `
      UPDATE users
      SET status = $1
      WHERE id = $2
      RETURNING id, name, email, role, status, created_at;
    `;
    const result = await client.query(query, [newStatus, userId]);

    if (newStatus === 'blocked') {
      await client.query(`DELETE FROM remember_tokens WHERE user_id = $1;`, [userId]);
      await client.query(
        `DELETE FROM "session" WHERE sess::jsonb -> 'user' ->> 'id' = $1;`,
        [userId]
      );
    }

    return result.rows[0];
  }

  /**
   * Cities CRUD
   */
  async listCities(client = this.pool) {
    const query = `
      SELECT
        c.id,
        c.city_name,
        c.province,
        COUNT(DISTINCT d.user_id)::INT AS donors_count,
        COUNT(DISTINCT h.user_id)::INT AS hospitals_count
      FROM cities c
      LEFT JOIN donors d ON c.id = d.city_id
      LEFT JOIN hospitals h ON c.id = h.city_id
      GROUP BY c.id
      ORDER BY c.city_name ASC;
    `;
    const result = await client.query(query);
    return result.rows;
  }

  async findCityById(id, client = this.pool) {
    const result = await client.query(
      `SELECT id, city_name, province FROM cities WHERE id = $1;`,
      [id]
    );
    return result.rows[0] || null;
  }

  async createCity({ cityName, province }, client = this.pool) {
    const query = `
      INSERT INTO cities (city_name, province)
      VALUES ($1, $2)
      RETURNING id, city_name, province;
    `;
    const result = await client.query(query, [cityName, province]);
    return result.rows[0];
  }

  async updateCity(id, { cityName, province }, client = this.pool) {
    const query = `
      UPDATE cities
      SET city_name = $1, province = $2
      WHERE id = $3
      RETURNING id, city_name, province;
    `;
    const result = await client.query(query, [cityName, province, id]);
    return result.rows[0] || null;
  }

  async deleteCity(id, client = this.pool) {
    const result = await client.query(
      `DELETE FROM cities WHERE id = $1 RETURNING id, city_name, province;`,
      [id]
    );
    return result.rows[0] || null;
  }

  /**
   * System Settings GET / UPSERT
   */
  async getAllSettings(client = this.pool) {
    const result = await client.query(`SELECT key, value FROM settings ORDER BY key ASC;`);
    const map = {};
    for (const row of result.rows) {
      map[row.key] = row.value;
    }
    return map;
  }

  async upsertSetting(key, value, client) {
    const query = `
      INSERT INTO settings (key, value)
      VALUES ($1, $2)
      ON CONFLICT (key)
      DO UPDATE SET value = EXCLUDED.value
      RETURNING key, value;
    `;
    const result = await client.query(query, [key, String(value)]);
    return result.rows[0];
  }

  /**
   * Audit Logs Viewer with filtering, whitelisted sorting, and pagination
   */
  async listAuditLogs(
    {
      userId = null,
      actorSystem = false,
      action = null,
      entity = null,
      startDate = null,
      endDate = null,
      sortBy = 'created_at',
      sortOrder = 'DESC',
      limit = 20,
      offset = 0
    },
    client = this.pool
  ) {
    const conditions = ['1 = 1'];
    const params = [];

    if (actorSystem) {
      conditions.push('al.user_id IS NULL');
    } else if (userId) {
      params.push(userId);
      conditions.push(`al.user_id = $${params.length}`);
    }

    if (action) {
      params.push(`%${action}%`);
      conditions.push(`al.action ILIKE $${params.length}`);
    }

    if (entity) {
      params.push(entity);
      conditions.push(`al.entity = $${params.length}`);
    }

    if (startDate) {
      params.push(startDate);
      conditions.push(`al.created_at >= $${params.length}::timestamptz`);
    }

    if (endDate) {
      params.push(endDate);
      conditions.push(`al.created_at <= $${params.length}::timestamptz`);
    }

    const whereClause = conditions.join(' AND ');
    const safeSortCol = AUDIT_SORT_MAP[sortBy] || AUDIT_SORT_MAP.created_at;
    const safeSortOrd = sortOrder === 'ASC' ? 'ASC' : 'DESC';

    const countRes = await client.query(
      `SELECT COUNT(*)::INT AS total FROM audit_logs al WHERE ${whereClause};`,
      params
    );
    const total = Number(countRes.rows[0]?.total) || 0;

    const listParams = [...params, limit, offset];
    const dataQuery = `
      SELECT
        al.id,
        al.user_id,
        COALESCE(u.name, 'System') AS actor_name,
        u.email AS actor_email,
        u.role AS actor_role,
        al.action,
        al.entity,
        al.entity_id,
        al.old_value,
        al.new_value,
        al.ip_address,
        al.created_at
      FROM audit_logs al
      LEFT JOIN users u ON al.user_id = u.id
      WHERE ${whereClause}
      ORDER BY ${safeSortCol} ${safeSortOrd}
      LIMIT $${listParams.length - 1} OFFSET $${listParams.length};
    `;
    const dataRes = await client.query(dataQuery, listParams);

    return { items: dataRes.rows, total };
  }

  /**
   * Export queries (paginated batch chunks for streaming CSV)
   */
  async fetchExportBatch(type, limit, offset, client = this.pool) {
    if (type === 'requests') {
      const q = `
        SELECT
          br.id, h.hospital_name, c.city_name, br.blood_group, br.units_needed,
          br.units_fulfilled, br.urgency, br.status, br.required_by, br.ward_notes, br.created_at
        FROM blood_requests br
        JOIN hospitals h ON br.hospital_id = h.user_id
        JOIN cities c ON h.city_id = c.id
        ORDER BY br.created_at DESC
        LIMIT $1 OFFSET $2;
      `;
      return (await client.query(q, [limit, offset])).rows;
    }

    if (type === 'donors') {
      const q = `
        SELECT
          u.id, u.name, u.email, u.status, d.cnic, d.blood_group, d.weight_kg,
          c.city_name, d.phone, d.last_donation_date, d.is_available, d.response_rate, u.created_at
        FROM donors d
        JOIN users u ON d.user_id = u.id
        JOIN cities c ON d.city_id = c.id
        ORDER BY u.created_at DESC
        LIMIT $1 OFFSET $2;
      `;
      return (await client.query(q, [limit, offset])).rows;
    }

    if (type === 'hospitals') {
      const q = `
        SELECT
          u.id, h.hospital_name, u.email, h.licence_no, c.city_name, c.province,
          h.verification_status, h.trust_score, h.rejection_reason, u.status AS user_status, u.created_at
        FROM hospitals h
        JOIN users u ON h.user_id = u.id
        JOIN cities c ON h.city_id = c.id
        ORDER BY u.created_at DESC
        LIMIT $1 OFFSET $2;
      `;
      return (await client.query(q, [limit, offset])).rows;
    }

    // audit-logs
    const q = `
      SELECT
        al.id, COALESCE(u.email, 'system') AS actor_email, al.action, al.entity,
        al.entity_id, al.ip_address, al.old_value::TEXT AS old_value,
        al.new_value::TEXT AS new_value, al.created_at
      FROM audit_logs al
      LEFT JOIN users u ON al.user_id = u.id
      ORDER BY al.created_at DESC
      LIMIT $1 OFFSET $2;
    `;
    return (await client.query(q, [limit, offset])).rows;
  }
}

export const adminRepository = new AdminRepository();
