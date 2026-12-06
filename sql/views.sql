-- ============================================================================
-- DonorNexa Database Views
-- ============================================================================

-- View: v_eligible_donors
-- Encapsulates medical eligibility rules:
-- 1. Age must be between 18 and 60 years inclusive
-- 2. Weight must be >= 50 kg (safe clinical threshold)
-- 3. Donor must have toggled availability on (is_available = true)
-- 4. User account must be active (not blocked or pending)
-- 5. Last donation must be NULL (first time) or older than cooldown days (read dynamically from settings)
CREATE OR REPLACE VIEW v_eligible_donors AS
SELECT
    d.user_id,
    u.name,
    u.email,
    d.cnic,
    d.blood_group,
    d.dob,
    EXTRACT(YEAR FROM age(CURRENT_DATE, d.dob))::INT AS age,
    d.weight_kg,
    d.city_id,
    c.city_name,
    c.province,
    d.phone,
    d.last_donation_date,
    d.is_available,
    d.response_rate,
    u.status AS user_status,
    (CURRENT_DATE - d.last_donation_date) AS days_since_last_donation,
    COALESCE(
        (SELECT value::INT FROM settings WHERE key = 'cool_down_days'),
        90
    ) AS cool_down_days_required
FROM donors d
JOIN users u ON d.user_id = u.id
JOIN cities c ON d.city_id = c.id
WHERE
    u.status = 'active'
    AND d.is_available = true
    AND d.weight_kg >= 50.00
    AND EXTRACT(YEAR FROM age(CURRENT_DATE, d.dob)) BETWEEN 18 AND 60
    AND (
        d.last_donation_date IS NULL
        OR d.last_donation_date <= (
            CURRENT_DATE - (
                COALESCE(
                    (SELECT value::INT FROM settings WHERE key = 'cool_down_days'),
                    90
                ) * INTERVAL '1 day'
            )
        )
    );
