import { pool } from '../../config/db.js';

export class DonorRepository {
  constructor(dbPool = pool) {
    this.pool = dbPool;
  }

  /**
   * Find donor by CNIC
   */
  async findByCnic(cnic, client = this.pool) {
    const query = `
      SELECT user_id, cnic, blood_group, dob, weight_kg, city_id, phone, last_donation_date, is_available
      FROM donors
      WHERE cnic = $1;
    `;
    const result = await client.query(query, [cnic]);
    return result.rows[0] || null;
  }

  /**
   * Find donor by phone number
   */
  async findByPhone(phone, client = this.pool) {
    const query = `
      SELECT user_id, cnic, blood_group, dob, weight_kg, city_id, phone, last_donation_date, is_available
      FROM donors
      WHERE phone = $1;
    `;
    const result = await client.query(query, [phone]);
    return result.rows[0] || null;
  }

  /**
   * Insert donor profile linked to user_id
   */
  async createDonor(
    { userId, cnic, bloodGroup, dob, weightKg, cityId, phone, photo = null },
    client = this.pool
  ) {
    const query = `
      INSERT INTO donors (user_id, cnic, blood_group, dob, weight_kg, city_id, phone, photo)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING user_id, cnic, blood_group, dob, weight_kg, city_id, phone, last_donation_date, is_available, response_rate;
    `;
    const result = await client.query(query, [
      userId,
      cnic,
      bloodGroup,
      dob,
      weightKg,
      cityId,
      phone,
      photo
    ]);
    return result.rows[0];
  }

  /**
   * Get full donor profile joined with user and city details
   */
  async getDonorProfile(userId, client = this.pool) {
    const query = `
      SELECT
        u.id, u.name, u.email, u.role, u.status, u.created_at,
        d.cnic, d.blood_group, d.dob, d.weight_kg, d.phone,
        d.last_donation_date, d.is_available, d.photo, d.response_rate,
        c.id AS city_id, c.city_name, c.province
      FROM users u
      JOIN donors d ON u.id = d.user_id
      JOIN cities c ON d.city_id = c.id
      WHERE u.id = $1;
    `;
    const result = await client.query(query, [userId]);
    return result.rows[0] || null;
  }

  /**
   * Update donor profile fields and user's full name
   */
  async updateProfile(
    userId,
    { name, phone, weightKg, cityId, dob },
    client = this.pool
  ) {
    if (name !== undefined) {
      await client.query('UPDATE users SET name = $1 WHERE id = $2;', [
        name,
        userId
      ]);
    }

    const query = `
      UPDATE donors
      SET
        phone = COALESCE($1, phone),
        weight_kg = COALESCE($2, weight_kg),
        city_id = COALESCE($3, city_id),
        dob = COALESCE($4, dob)
      WHERE user_id = $5
      RETURNING user_id, cnic, blood_group, dob, weight_kg, city_id, phone, last_donation_date, is_available, photo, response_rate;
    `;
    const result = await client.query(query, [
      phone || null,
      weightKg || null,
      cityId || null,
      dob || null,
      userId
    ]);
    return result.rows[0] || null;
  }

  /**
   * Update donor photo path and return the previous photo path
   */
  async updatePhoto(userId, photoPath, client = this.pool) {
    // 1. Fetch existing photo path
    const prevQuery = 'SELECT photo FROM donors WHERE user_id = $1;';
    const prevResult = await client.query(prevQuery, [userId]);
    const oldPhoto = prevResult.rows[0]?.photo || null;

    // 2. Set new photo
    const updateQuery = `
      UPDATE donors
      SET photo = $1
      WHERE user_id = $2
      RETURNING user_id, photo;
    `;
    const result = await client.query(updateQuery, [photoPath, userId]);

    return {
      oldPhoto,
      updated: result.rows[0] || null
    };
  }

  /**
   * Update donor availability toggle
   */
  async updateAvailability(userId, isAvailable, client = this.pool) {
    const query = `
      UPDATE donors
      SET is_available = $1
      WHERE user_id = $2
      RETURNING user_id, is_available;
    `;
    const result = await client.query(query, [isAvailable, userId]);
    return result.rows[0] || null;
  }

  /**
   * Manually update donor last donation date
   */
  async updateLastDonationDate(userId, lastDonationDate, client = this.pool) {
    const query = `
      UPDATE donors
      SET last_donation_date = $1
      WHERE user_id = $2
      RETURNING user_id, last_donation_date;
    `;
    const result = await client.query(query, [lastDonationDate, userId]);
    return result.rows[0] || null;
  }

  /**
   * Get dynamic cooldown days setting
   */
  async getCoolDownDays(client = this.pool) {
    const query = `
      SELECT COALESCE(
        (SELECT value::INT FROM settings WHERE key = 'cool_down_days'),
        90
      ) AS cool_down_days;
    `;
    const result = await client.query(query);
    return Number(result.rows[0]?.cool_down_days) || 90;
  }

  /**
   * Get donor raw clinical eligibility data
   */
  async getEligibilityData(userId, client = this.pool) {
    const query = `
      SELECT
        d.user_id,
        u.name,
        u.status AS user_status,
        d.dob,
        EXTRACT(YEAR FROM age(CURRENT_DATE, d.dob))::INT AS age,
        d.weight_kg,
        d.is_available,
        d.last_donation_date,
        (CURRENT_DATE - d.last_donation_date) AS days_since_last_donation,
        COALESCE(
          (SELECT value::INT FROM settings WHERE key = 'cool_down_days'),
          90
        ) AS cool_down_days,
        (
          d.last_donation_date + (
            COALESCE(
              (SELECT value::INT FROM settings WHERE key = 'cool_down_days'),
              90
            ) * INTERVAL '1 day'
          )
        )::DATE AS eligible_again_on,
        EXISTS(
          SELECT 1 FROM v_eligible_donors v WHERE v.user_id = d.user_id
        ) AS is_view_eligible
      FROM donors d
      JOIN users u ON d.user_id = u.id
      WHERE d.user_id = $1;
    `;
    const result = await client.query(query, [userId]);
    return result.rows[0] || null;
  }

  /**
   * Get emergency requests matched to this donor
   */
  async getMatches(userId, client = this.pool) {
    const query = `
      SELECT
        rm.id AS match_id,
        rm.request_id,
        rm.score,
        rm.status AS match_status,
        rm.decline_reason,
        rm.notified_at,
        rm.responded_at,
        br.blood_group,
        br.units_needed,
        br.units_fulfilled,
        br.urgency,
        br.required_by,
        br.ward_notes,
        br.status AS request_status,
        h.hospital_name,
        c.city_name,
        c.province,
        CASE
          WHEN rm.status IN ('accepted', 'donated') THEN u_hosp.email
          ELSE NULL
        END AS hospital_contact_email
      FROM request_matches rm
      JOIN blood_requests br ON rm.request_id = br.id
      JOIN hospitals h ON br.hospital_id = h.user_id
      JOIN users u_hosp ON h.user_id = u_hosp.id
      JOIN cities c ON h.city_id = c.id
      WHERE rm.donor_id = $1
      ORDER BY
        CASE br.urgency WHEN 'critical' THEN 1 WHEN 'urgent' THEN 2 ELSE 3 END,
        rm.notified_at DESC;
    `;
    const result = await client.query(query, [userId]);
    return result.rows;
  }

  /**
   * Find specific match by ID and donor ID
   */
  async findMatchById(matchId, donorId, client = this.pool) {
    const query = `
      SELECT id, request_id, donor_id, score, status, decline_reason, notified_at, responded_at
      FROM request_matches
      WHERE id = $1 AND donor_id = $2;
    `;
    const result = await client.query(query, [matchId, donorId]);
    return result.rows[0] || null;
  }

  /**
   * Update match status (e.g. accepted or declined with reason)
   */
  async updateMatchStatus(
    matchId,
    donorId,
    status,
    declineReason = null,
    client = this.pool
  ) {
    const query = `
      UPDATE request_matches
      SET status = $1, decline_reason = $2, responded_at = CURRENT_TIMESTAMP
      WHERE id = $3 AND donor_id = $4
      RETURNING id, request_id, donor_id, score, status, decline_reason, notified_at, responded_at;
    `;
    const result = await client.query(query, [
      status,
      declineReason,
      matchId,
      donorId
    ]);
    return result.rows[0] || null;
  }

  /**
   * Get verified donation history for a donor
   */
  async getDonationHistory(userId, client = this.pool) {
    const query = `
      SELECT
        don.id AS donation_id,
        don.units,
        don.donated_on,
        h.hospital_name,
        c.city_name,
        c.province,
        br.blood_group,
        br.urgency,
        u_ver.name AS verified_by_name
      FROM donations don
      JOIN request_matches rm ON don.match_id = rm.id
      JOIN blood_requests br ON rm.request_id = br.id
      JOIN hospitals h ON br.hospital_id = h.user_id
      JOIN cities c ON h.city_id = c.id
      LEFT JOIN users u_ver ON don.verified_by = u_ver.id
      WHERE rm.donor_id = $1
      ORDER BY don.donated_on DESC;
    `;
    const result = await client.query(query, [userId]);
    return result.rows;
  }

  /**
   * Get total verified donations count for badges computation
   */
  async getDonationCount(userId, client = this.pool) {
    const query = `
      SELECT COUNT(don.id)::INT AS total_donations
      FROM donations don
      JOIN request_matches rm ON don.match_id = rm.id
      WHERE rm.donor_id = $1;
    `;
    const result = await client.query(query, [userId]);
    return Number(result.rows[0]?.total_donations) || 0;
  }

  /**
   * Get dates of specific milestone donations (e.g. 1st, 5th, 10th)
   */
  async getMilestoneDonations(userId, client = this.pool) {
    const query = `
      WITH ranked_donations AS (
        SELECT
          don.id,
          don.donated_on,
          ROW_NUMBER() OVER (ORDER BY don.donated_on ASC) AS donation_rank
        FROM donations don
        JOIN request_matches rm ON don.match_id = rm.id
        WHERE rm.donor_id = $1
      )
      SELECT donation_rank, donated_on
      FROM ranked_donations
      WHERE donation_rank IN (1, 5, 10);
    `;
    const result = await client.query(query, [userId]);
    return result.rows;
  }
}

export const donorRepository = new DonorRepository();
