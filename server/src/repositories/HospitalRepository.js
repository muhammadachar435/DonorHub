import { pool } from '../../config/db.js';

const ALL_BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export class HospitalRepository {
  constructor(dbPool = pool) {
    this.pool = dbPool;
  }

  /**
   * Find hospital by license number
   */
  async findByLicenceNo(licenceNo, client = this.pool) {
    const query = `
      SELECT user_id, hospital_name, licence_no, licence_file, city_id, verification_status, trust_score
      FROM hospitals
      WHERE licence_no = $1;
    `;
    const result = await client.query(query, [licenceNo]);
    return result.rows[0] || null;
  }

  /**
   * Create hospital institutional profile
   */
  async createHospital(
    { userId, hospitalName, licenceNo, licenceFile, cityId, verificationStatus = 'pending' },
    client = this.pool
  ) {
    const query = `
      INSERT INTO hospitals (user_id, hospital_name, licence_no, licence_file, city_id, verification_status)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING user_id, hospital_name, licence_no, licence_file, city_id, verification_status, trust_score;
    `;
    const result = await client.query(query, [
      userId,
      hospitalName,
      licenceNo,
      licenceFile,
      cityId,
      verificationStatus
    ]);
    return result.rows[0];
  }

  /**
   * Get full hospital profile joined with user and city details
   */
  async getHospitalProfile(userId, client = this.pool) {
    const query = `
      SELECT
        u.id, u.name, u.email, u.role, u.status, u.created_at,
        h.hospital_name, h.licence_no, h.licence_file,
        h.verification_status, h.trust_score, h.rejection_reason,
        c.id AS city_id, c.city_name, c.province
      FROM users u
      JOIN hospitals h ON u.id = h.user_id
      JOIN cities c ON h.city_id = c.id
      WHERE u.id = $1;
    `;
    const result = await client.query(query, [userId]);
    return result.rows[0] || null;
  }

  /**
   * Lock hospital row inside transaction to serialize critical-request cap checks
   */
  async lockHospitalForUpdate(userId, client) {
    const query = `
      SELECT h.user_id, h.hospital_name, h.city_id, c.province, h.verification_status, h.trust_score
      FROM hospitals h
      JOIN cities c ON h.city_id = c.id
      WHERE h.user_id = $1
      FOR UPDATE OF h;
    `;
    const result = await client.query(query, [userId]);
    return result.rows[0] || null;
  }

  /**
   * Adjust hospital trust score safely clamped between 0 and 100
   */
  async adjustTrustScore(userId, delta, client = this.pool) {
    const query = `
      UPDATE hospitals
      SET trust_score = GREATEST(0, LEAST(100, trust_score + $1))
      WHERE user_id = $2
      RETURNING user_id, trust_score;
    `;
    const result = await client.query(query, [delta, userId]);
    return result.rows[0] || null;
  }

  /**
   * Get full 8-group blood inventory for a hospital (defaults missing groups to 0)
   */
  async getInventory(hospitalId, client = this.pool) {
    const query = `
      SELECT
        bg.blood_group,
        COALESCE(bi.units_available, 0)::INT AS units_available,
        bi.updated_at
      FROM unnest($2::blood_group_enum[]) AS bg(blood_group)
      LEFT JOIN blood_inventory bi
        ON bi.blood_group = bg.blood_group
       AND bi.hospital_id = $1
      ORDER BY array_position($2::blood_group_enum[], bg.blood_group);
    `;
    const result = await client.query(query, [hospitalId, ALL_BLOOD_GROUPS]);
    return result.rows;
  }

  /**
   * Set exact units available for a specific blood group in hospital inventory
   */
  async upsertInventoryItem(hospitalId, bloodGroup, unitsAvailable, client = this.pool) {
    const query = `
      INSERT INTO blood_inventory (hospital_id, blood_group, units_available, updated_at)
      VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
      ON CONFLICT (hospital_id, blood_group)
      DO UPDATE SET
        units_available = EXCLUDED.units_available,
        updated_at = CURRENT_TIMESTAMP
      RETURNING hospital_id, blood_group, units_available, updated_at;
    `;
    const result = await client.query(query, [hospitalId, bloodGroup, unitsAvailable]);
    return result.rows[0];
  }

  /**
   * Increment hospital blood inventory when a donation is verified
   */
  async incrementInventory(hospitalId, bloodGroup, unitsAdded, client = this.pool) {
    const query = `
      INSERT INTO blood_inventory (hospital_id, blood_group, units_available, updated_at)
      VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
      ON CONFLICT (hospital_id, blood_group)
      DO UPDATE SET
        units_available = blood_inventory.units_available + EXCLUDED.units_available,
        updated_at = CURRENT_TIMESTAMP
      RETURNING hospital_id, blood_group, units_available, updated_at;
    `;
    const result = await client.query(query, [hospitalId, bloodGroup, unitsAdded]);
    return result.rows[0];
  }
}

export const hospitalRepository = new HospitalRepository();
