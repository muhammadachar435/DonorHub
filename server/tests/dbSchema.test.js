import { describe, it, expect } from 'vitest';
import { pool } from '../config/db.js';

describe('PostgreSQL Database Layer (Schema, Constraints, Views, Triggers)', () => {
  // --------------------------------------------------------------------------
  // 1. Constraint Verification
  // --------------------------------------------------------------------------
  describe('Integrity & Check Constraints', () => {
    it('should reject donor insertion with weight_kg below 30kg', async () => {
      let error = null;
      try {
        await pool.query(`
          INSERT INTO donors (user_id, cnic, blood_group, dob, weight_kg, city_id, phone)
          VALUES ('00000000-0000-0000-0000-000000000001', '42101-9999999-9', 'O+', '2000-01-01', 25.00, 1, '+923009999999');
        `);
      } catch (err) {
        error = err;
      }

      expect(error).not.toBeNull();
      expect(error.code).toBe('23514'); // check_violation
    });

    it('should reject blood request with units_needed <= 0', async () => {
      let error = null;
      try {
        await pool.query(`
          INSERT INTO blood_requests (hospital_id, blood_group, units_needed, required_by)
          VALUES ('10000000-0000-0000-0000-000000000001', 'A+', 0, NOW() + INTERVAL '1 day');
        `);
      } catch (err) {
        error = err;
      }

      expect(error).not.toBeNull();
      expect(error.code).toBe('23514'); // check_violation
    });

    it('should reject blood request where units_fulfilled exceeds units_needed', async () => {
      let error = null;
      try {
        await pool.query(`
          INSERT INTO blood_requests (hospital_id, blood_group, units_needed, units_fulfilled, required_by)
          VALUES ('10000000-0000-0000-0000-000000000001', 'A+', 2, 5, NOW() + INTERVAL '1 day');
        `);
      } catch (err) {
        error = err;
      }

      expect(error).not.toBeNull();
      expect(error.code).toBe('23514'); // check_violation
    });
  });

  // --------------------------------------------------------------------------
  // 2. View Verification (v_eligible_donors)
  // --------------------------------------------------------------------------
  describe('TC-34: VIEW v_eligible_donors', () => {
    it('TC-34: should only return donors satisfying all clinical eligibility constraints', async () => {
      const res = await pool.query('SELECT * FROM v_eligible_donors;');

      expect(res.rows.length).toBeGreaterThan(0);

      res.rows.forEach((donor) => {
        // Must be active user
        expect(donor.user_status).toBe('active');
        // Must be currently available
        expect(donor.is_available).toBe(true);
        // Must weigh at least 50 kg
        expect(Number(donor.weight_kg)).toBeGreaterThanOrEqual(50);
        // Age must be between 18 and 60
        expect(donor.age).toBeGreaterThanOrEqual(18);
        expect(donor.age).toBeLessThanOrEqual(60);

        // Cooldown check (NULL or older than 90 days)
        if (donor.last_donation_date !== null) {
          expect(Number(donor.days_since_last_donation)).toBeGreaterThanOrEqual(90);
        }
      });
    });

    it('should exclude underweight, blocked, and cooldown donors from the view', async () => {
      const res = await pool.query(`
        SELECT user_id FROM v_eligible_donors
        WHERE user_id IN (
          '20000000-0000-0000-0000-000000000016', -- underweight (48kg)
          '20000000-0000-0000-0000-000000000031', -- blocked user
          '20000000-0000-0000-0000-000000000004'  -- recent cooldown
        );
      `);

      expect(res.rows.length).toBe(0);
    });
  });

  // --------------------------------------------------------------------------
  // 3. Trigger Verification
  // --------------------------------------------------------------------------
  describe('Triggers (Automated Actions)', () => {
    it('should trigger update on donors.last_donation_date and blood_requests.units_fulfilled upon donation insert', async () => {
      // 1. Create a test request
      const reqRes = await pool.query(`
        INSERT INTO blood_requests (hospital_id, blood_group, units_needed, units_fulfilled, urgency, required_by, status)
        VALUES ('10000000-0000-0000-0000-000000000001', 'O+', 1, 0, 'urgent', NOW() + INTERVAL '2 hours', 'open')
        RETURNING id;
      `);
      const testReqId = reqRes.rows[0].id;

      // 2. Create a test match with an available donor (Donor 6)
      const matchRes = await pool.query(`
        INSERT INTO request_matches (request_id, donor_id, score, status)
        VALUES ($1, '20000000-0000-0000-0000-000000000006', 99.00, 'accepted')
        RETURNING id;
      `, [testReqId]);
      const testMatchId = matchRes.rows[0].id;

      // 3. Insert donation to fire trigger
      await pool.query(`
        INSERT INTO donations (match_id, units, donated_on, verified_by)
        VALUES ($1, 1, NOW(), '10000000-0000-0000-0000-000000000001');
      `, [testMatchId]);

      // 4. Verify donor last_donation_date updated and is_available turned false
      const donorCheck = await pool.query(
        'SELECT last_donation_date, is_available FROM donors WHERE user_id = $1;',
        ['20000000-0000-0000-0000-000000000006']
      );
      expect(donorCheck.rows[0].last_donation_date).not.toBeNull();
      expect(donorCheck.rows[0].is_available).toBe(false);

      // 5. Verify blood request marked fulfilled
      const reqCheck = await pool.query(
        'SELECT units_fulfilled, status FROM blood_requests WHERE id = $1;',
        [testReqId]
      );
      expect(reqCheck.rows[0].units_fulfilled).toBe(1);
      expect(reqCheck.rows[0].status).toBe('fulfilled');

      // Cleanup: Delete donation first due to ON DELETE RESTRICT on donations.match_id
      await pool.query('DELETE FROM donations WHERE match_id = $1;', [testMatchId]);
      await pool.query('DELETE FROM blood_requests WHERE id = $1;', [testReqId]);
    });

    it('should write an audit log entry when blood request status changes', async () => {
      // Create request
      const reqRes = await pool.query(`
        INSERT INTO blood_requests (hospital_id, blood_group, units_needed, required_by, status)
        VALUES ('10000000-0000-0000-0000-000000000002', 'B+', 2, NOW() + INTERVAL '5 hours', 'open')
        RETURNING id;
      `);
      const testReqId = reqRes.rows[0].id;

      // Update status to 'cancelled' to fire trigger
      await pool.query(
        "UPDATE blood_requests SET status = 'cancelled' WHERE id = $1;",
        [testReqId]
      );

      // Verify audit log
      const auditRes = await pool.query(`
        SELECT * FROM audit_logs
        WHERE entity = 'blood_requests' AND entity_id = $1
        ORDER BY created_at DESC LIMIT 1;
      `, [testReqId]);

      expect(auditRes.rows.length).toBe(1);
      expect(auditRes.rows[0].action).toBe('STATUS_CHANGE');
      expect(auditRes.rows[0].old_value.status).toBe('open');
      expect(auditRes.rows[0].new_value.status).toBe('cancelled');

      // Cleanup
      await pool.query('DELETE FROM blood_requests WHERE id = $1;', [testReqId]);
    });
  });

  // --------------------------------------------------------------------------
  // 4. Analytical Queries Execution Verification
  // --------------------------------------------------------------------------
  describe('Queries Execution (queries.sql)', () => {
    it('Query 1: should calculate Demand vs. Supply for all blood groups', async () => {
      const res = await pool.query(`
        WITH Demand AS (
            SELECT blood_group, COALESCE(SUM(units_needed - units_fulfilled), 0) AS units_demanded
            FROM blood_requests WHERE status = 'open' GROUP BY blood_group
        ),
        InventorySupply AS (
            SELECT blood_group, COALESCE(SUM(units_available), 0) AS total_inventory_units
            FROM blood_inventory GROUP BY blood_group
        ),
        DonorSupply AS (
            SELECT blood_group, COUNT(user_id) AS eligible_donors_available
            FROM v_eligible_donors GROUP BY blood_group
        )
        SELECT bg.blood_group,
               COALESCE(d.units_demanded, 0) AS demanded,
               COALESCE(inv.total_inventory_units, 0) AS inventory,
               COALESCE(don.eligible_donors_available, 0) AS donors_ready
        FROM (SELECT unnest(enum_range(NULL::blood_group_enum)) AS blood_group) bg
        LEFT JOIN Demand d ON bg.blood_group = d.blood_group
        LEFT JOIN InventorySupply inv ON bg.blood_group = inv.blood_group
        LEFT JOIN DonorSupply don ON bg.blood_group = don.blood_group;
      `);
      expect(res.rows.length).toBe(8);
    });

    it('Query 2: should calculate hospital fulfillment percentages', async () => {
      const res = await pool.query(`
        SELECT h.hospital_name, br.urgency,
               ROUND((SUM(br.units_fulfilled)::numeric / NULLIF(SUM(br.units_needed), 0)) * 100, 2) AS fulfilment_percentage
        FROM hospitals h
        JOIN blood_requests br ON h.user_id = br.hospital_id
        GROUP BY h.hospital_name, br.urgency;
      `);
      expect(res.rows.length).toBeGreaterThan(0);
    });

    it('Query 4: should return ranked top donors with positive contribution or high response rate', async () => {
      const res = await pool.query(`
        SELECT DENSE_RANK() OVER (ORDER BY COALESCE(SUM(d.units), 0) DESC, don.response_rate DESC) AS donor_rank,
               u.name, don.blood_group, COALESCE(SUM(d.units), 0) AS total_units
        FROM donors don
        JOIN users u ON don.user_id = u.id
        LEFT JOIN request_matches rm ON don.user_id = rm.donor_id
        LEFT JOIN donations d ON rm.id = d.match_id
        GROUP BY don.user_id, u.name, don.blood_group, don.response_rate;
      `);
      expect(res.rows.length).toBeGreaterThan(0);
      expect(Number(res.rows[0].donor_rank)).toBe(1);
    });
  });
});
