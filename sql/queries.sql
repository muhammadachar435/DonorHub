-- ============================================================================
-- DonorNexa Common Analytical & Operational Query Catalog
-- Contains 6 Advanced Multi-Table JOIN, Aggregate, Window & Subquery Operations
-- ============================================================================

-- ----------------------------------------------------------------------------
-- QUERY 1: Real-Time Blood Demand vs. Supply Matrix by Blood Group
-- Evaluates open emergency demand against on-hand hospital inventory and
-- registered eligible voluntary donors ready for immediate dispatch.
-- ----------------------------------------------------------------------------
WITH Demand AS (
    SELECT
        blood_group,
        COALESCE(SUM(units_needed - units_fulfilled), 0) AS units_demanded,
        COUNT(id) AS active_requests_count
    FROM blood_requests
    WHERE status = 'open'
    GROUP BY blood_group
),
InventorySupply AS (
    SELECT
        blood_group,
        COALESCE(SUM(units_available), 0) AS total_inventory_units
    FROM blood_inventory
    GROUP BY blood_group
),
DonorSupply AS (
    SELECT
        blood_group,
        COUNT(user_id) AS eligible_donors_available
    FROM v_eligible_donors
    GROUP BY blood_group
)
SELECT
    bg.blood_group,
    COALESCE(d.units_demanded, 0) AS units_demanded,
    COALESCE(inv.total_inventory_units, 0) AS units_in_inventory,
    COALESCE(don.eligible_donors_available, 0) AS eligible_donors_ready,
    (COALESCE(inv.total_inventory_units, 0) + COALESCE(don.eligible_donors_available, 0)) - COALESCE(d.units_demanded, 0) AS net_balance,
    CASE
        WHEN (COALESCE(inv.total_inventory_units, 0) + COALESCE(don.eligible_donors_available, 0)) < COALESCE(d.units_demanded, 0) THEN 'CRITICAL DEFICIT'
        WHEN (COALESCE(inv.total_inventory_units, 0) + COALESCE(don.eligible_donors_available, 0)) = COALESCE(d.units_demanded, 0) THEN 'HIGH RISK EQUILIBRIUM'
        ELSE 'SUFFICIENT RESERVE'
    END AS supply_status
FROM (
    SELECT unnest(enum_range(NULL::blood_group_enum)) AS blood_group
) bg
LEFT JOIN Demand d ON bg.blood_group = d.blood_group
LEFT JOIN InventorySupply inv ON bg.blood_group = inv.blood_group
LEFT JOIN DonorSupply don ON bg.blood_group = don.blood_group
ORDER BY net_balance ASC, bg.blood_group;


-- ----------------------------------------------------------------------------
-- QUERY 2: Requisition Fulfilment Rate by Hospital & Urgency Tier
-- Analyzes hospital efficiency, response completion, and delivery performance.
-- ----------------------------------------------------------------------------
SELECT
    h.hospital_name,
    c.city_name,
    br.urgency,
    COUNT(br.id) AS total_requests,
    SUM(br.units_needed) AS total_units_demanded,
    SUM(br.units_fulfilled) AS total_units_fulfilled,
    ROUND(
        (SUM(br.units_fulfilled)::numeric / NULLIF(SUM(br.units_needed), 0)) * 100,
        2
    ) AS fulfilment_percentage,
    COUNT(CASE WHEN br.status = 'fulfilled' THEN 1 END) AS fully_fulfilled_count,
    COUNT(CASE WHEN br.status = 'expired' THEN 1 END) AS expired_count
FROM hospitals h
JOIN users u ON h.user_id = u.id
JOIN cities c ON h.city_id = c.id
JOIN blood_requests br ON h.user_id = br.hospital_id
GROUP BY h.hospital_name, c.city_name, br.urgency
ORDER BY h.hospital_name, br.urgency DESC;


-- ----------------------------------------------------------------------------
-- QUERY 3: Weekly Emergency Blood Requisitions Trend & Velocity
-- Groups historical requisitions by week to identify surge periods and triage patterns.
-- ----------------------------------------------------------------------------
SELECT
    DATE_TRUNC('week', br.created_at)::DATE AS week_start_date,
    COUNT(br.id) AS total_requisitions,
    SUM(br.units_needed) AS total_units_needed,
    SUM(br.units_fulfilled) AS total_units_fulfilled,
    COUNT(CASE WHEN br.urgency = 'critical' THEN 1 END) AS critical_count,
    COUNT(CASE WHEN br.urgency = 'urgent' THEN 1 END) AS urgent_count,
    COUNT(CASE WHEN br.urgency = 'normal' THEN 1 END) AS normal_count,
    ROUND(AVG(EXTRACT(EPOCH FROM (br.required_by - br.created_at)) / 3600)::numeric, 1) AS avg_lead_time_hours
FROM blood_requests br
GROUP BY DATE_TRUNC('week', br.created_at)
ORDER BY week_start_date DESC;


-- ----------------------------------------------------------------------------
-- QUERY 4: Top Voluntary Donors Leaderboard
-- Identifies top lifesaving contributors ranked by total donated units,
-- confirmed donation instances, and response rate reliability.
-- ----------------------------------------------------------------------------
SELECT
    DENSE_RANK() OVER (ORDER BY COALESCE(SUM(d.units), 0) DESC, don.response_rate DESC) AS donor_rank,
    u.name AS donor_name,
    don.blood_group,
    c.city_name,
    don.response_rate,
    COUNT(d.id) AS total_donations_count,
    COALESCE(SUM(d.units), 0) AS total_units_contributed,
    don.last_donation_date,
    CASE
        WHEN don.is_available THEN 'AVAILABLE'
        ELSE 'COOLDOWN / INACTIVE'
    END AS current_status
FROM donors don
JOIN users u ON don.user_id = u.id
JOIN cities c ON don.city_id = c.id
LEFT JOIN request_matches rm ON don.user_id = rm.donor_id
LEFT JOIN donations d ON rm.id = d.match_id
GROUP BY don.user_id, u.name, don.blood_group, c.city_name, don.response_rate, don.last_donation_date, don.is_available
HAVING COALESCE(SUM(d.units), 0) > 0 OR don.response_rate >= 90.00
ORDER BY donor_rank ASC, total_units_contributed DESC
LIMIT 10;


-- ----------------------------------------------------------------------------
-- QUERY 5: Hospital Institutional Trust & Verification Ranking
-- Evaluates healthcare provider reliability based on audit history, trust score,
-- and request execution integrity.
-- ----------------------------------------------------------------------------
SELECT
    DENSE_RANK() OVER (ORDER BY h.trust_score DESC, COUNT(br.id) DESC) AS ranking,
    h.hospital_name,
    h.licence_no,
    h.verification_status,
    h.trust_score,
    c.city_name,
    c.province,
    COUNT(br.id) AS total_requests_created,
    COALESCE(SUM(br.units_fulfilled), 0) AS total_units_received,
    (
        SELECT COUNT(al.id)
        FROM audit_logs al
        WHERE al.user_id = h.user_id
    ) AS total_audit_events
FROM hospitals h
JOIN cities c ON h.city_id = c.id
LEFT JOIN blood_requests br ON h.user_id = br.hospital_id
GROUP BY h.user_id, h.hospital_name, h.licence_no, h.verification_status, h.trust_score, c.city_name, c.province
ORDER BY ranking ASC;


-- ----------------------------------------------------------------------------
-- QUERY 6: Geographic Distribution of Eligible Ready Donors per City
-- Crucial for emergency dispatch triage: aggregates eligible donors available
-- right now by blood group across Pakistani cities.
-- ----------------------------------------------------------------------------
SELECT
    c.province,
    c.city_name,
    ved.blood_group,
    COUNT(ved.user_id) AS ready_donors_count,
    ROUND(AVG(ved.age), 1) AS avg_donor_age,
    ROUND(AVG(ved.weight_kg), 1) AS avg_donor_weight_kg,
    ROUND(AVG(ved.response_rate), 1) AS avg_response_rate
FROM cities c
JOIN v_eligible_donors ved ON c.id = ved.city_id
GROUP BY c.province, c.city_name, ved.blood_group
ORDER BY c.province, c.city_name, ved.blood_group;
