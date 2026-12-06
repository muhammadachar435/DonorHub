-- ============================================================================
-- DonorNexa Database Schema
-- Dialect: PostgreSQL 14+ (Compatible with PostgreSQL 18)
-- Timezone: Asia/Karachi (TIMESTAMPTZ)
-- Normal Form: 3NF (Third Normal Form)
-- ============================================================================

-- Enable required core cryptographic and UUID extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. ENUM DEFINITIONS (Domain Integrity)
-- ============================================================================

DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('admin', 'hospital', 'donor');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE user_status AS ENUM ('active', 'blocked', 'pending');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE blood_group_enum AS ENUM ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE hospital_verification_status AS ENUM ('pending', 'verified', 'rejected');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE request_urgency AS ENUM ('critical', 'urgent', 'normal');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE request_status AS ENUM ('open', 'fulfilled', 'closed', 'cancelled', 'expired');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE match_status AS ENUM ('notified', 'accepted', 'declined', 'no_response', 'donated');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- ============================================================================
-- 2. TABLE DEFINITIONS (3NF Normalized)
-- ============================================================================

-- Settings Table: Key-value system parameters (cool_down_days, top_n, radius)
CREATE TABLE IF NOT EXISTS settings (
    key VARCHAR(50) PRIMARY KEY,
    value TEXT NOT NULL
);

-- Blood Compatibility Table: Static medical rules mapping compatible donor-recipient groups
CREATE TABLE IF NOT EXISTS blood_compatibility (
    donor_group blood_group_enum NOT NULL,
    recipient_group blood_group_enum NOT NULL,
    PRIMARY KEY (donor_group, recipient_group)
);

-- Cities Table: Geographic catalog for Pakistan
CREATE TABLE IF NOT EXISTS cities (
    id SERIAL PRIMARY KEY,
    city_name VARCHAR(100) NOT NULL UNIQUE,
    province VARCHAR(50) NOT NULL
);

-- Users Table: Authentication, security credentials, and identity
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role user_role NOT NULL,
    status user_status NOT NULL DEFAULT 'pending',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Donors Table: Voluntary blood donor medical profile (Subtype of Users)
CREATE TABLE IF NOT EXISTS donors (
    user_id UUID PRIMARY KEY,
    cnic VARCHAR(15) NOT NULL UNIQUE,
    blood_group blood_group_enum NOT NULL,
    dob DATE NOT NULL,
    weight_kg NUMERIC(5, 2) NOT NULL CHECK (weight_kg >= 30),
    city_id INT NOT NULL,
    phone VARCHAR(20) NOT NULL,
    last_donation_date DATE,
    is_available BOOLEAN NOT NULL DEFAULT true,
    photo VARCHAR(255),
    response_rate NUMERIC(5, 2) NOT NULL DEFAULT 100.00 CHECK (response_rate >= 0 AND response_rate <= 100),

    -- Foreign Key: Cascades on user deletion because donor profile cannot exist without a user
    CONSTRAINT fk_donors_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    -- Foreign Key: Restricts city deletion if donors are assigned to preserve geographic integrity
    CONSTRAINT fk_donors_city FOREIGN KEY (city_id) REFERENCES cities(id) ON DELETE RESTRICT
);

-- Hospitals Table: Healthcare provider institutional profile (Subtype of Users)
CREATE TABLE IF NOT EXISTS hospitals (
    user_id UUID PRIMARY KEY,
    hospital_name VARCHAR(200) NOT NULL,
    licence_no VARCHAR(100) NOT NULL UNIQUE,
    licence_file VARCHAR(255) NOT NULL,
    city_id INT NOT NULL,
    verification_status hospital_verification_status NOT NULL DEFAULT 'pending',
    trust_score INT NOT NULL DEFAULT 100 CHECK (trust_score >= 0 AND trust_score <= 100),
    rejection_reason TEXT,

    -- Foreign Key: Cascades on user account removal
    CONSTRAINT fk_hospitals_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    -- Foreign Key: Restricts city deletion to maintain hospital regional mapping
    CONSTRAINT fk_hospitals_city FOREIGN KEY (city_id) REFERENCES cities(id) ON DELETE RESTRICT
);

-- Blood Requests Table: Emergency hospital blood requisitions
CREATE TABLE IF NOT EXISTS blood_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    hospital_id UUID NOT NULL,
    blood_group blood_group_enum NOT NULL,
    units_needed INT NOT NULL CHECK (units_needed > 0),
    units_fulfilled INT NOT NULL DEFAULT 0 CHECK (units_fulfilled >= 0 AND units_fulfilled <= units_needed),
    urgency request_urgency NOT NULL DEFAULT 'normal',
    required_by TIMESTAMPTZ NOT NULL,
    ward_notes TEXT,
    status request_status NOT NULL DEFAULT 'open',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    -- Foreign Key: Restricts hospital deletion if historical blood requests exist (audit requirement)
    CONSTRAINT fk_requests_hospital FOREIGN KEY (hospital_id) REFERENCES hospitals(user_id) ON DELETE RESTRICT
);

-- Request Matches Table: Real-time matches between blood requests and eligible donors
CREATE TABLE IF NOT EXISTS request_matches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    request_id UUID NOT NULL,
    donor_id UUID NOT NULL,
    score NUMERIC(6, 2) NOT NULL DEFAULT 0,
    status match_status NOT NULL DEFAULT 'notified',
    decline_reason TEXT,
    notified_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    responded_at TIMESTAMPTZ,

    -- Ensures a donor is matched only once per emergency request
    CONSTRAINT uq_request_donor UNIQUE (request_id, donor_id),
    -- Foreign Key: Cascades on request purge
    CONSTRAINT fk_matches_request FOREIGN KEY (request_id) REFERENCES blood_requests(id) ON DELETE CASCADE,
    -- Foreign Key: Cascades on donor account removal
    CONSTRAINT fk_matches_donor FOREIGN KEY (donor_id) REFERENCES donors(user_id) ON DELETE CASCADE
);

-- Donations Table: Confirmed, verified clinical blood donations
CREATE TABLE IF NOT EXISTS donations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    match_id UUID NOT NULL UNIQUE,
    units INT NOT NULL DEFAULT 1 CHECK (units > 0),
    donated_on TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    verified_by UUID,

    -- Foreign Key: Restricts match record deletion to protect clinical legal history
    CONSTRAINT fk_donations_match FOREIGN KEY (match_id) REFERENCES request_matches(id) ON DELETE RESTRICT,
    -- Foreign Key: Sets null if the hospital verifier account is deleted while preserving the donation record
    CONSTRAINT fk_donations_verifier FOREIGN KEY (verified_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Blood Inventory Table: Live on-hand blood stock per hospital
CREATE TABLE IF NOT EXISTS blood_inventory (
    hospital_id UUID NOT NULL,
    blood_group blood_group_enum NOT NULL,
    units_available INT NOT NULL DEFAULT 0 CHECK (units_available >= 0),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (hospital_id, blood_group),
    -- Foreign Key: Cascades if hospital is removed
    CONSTRAINT fk_inventory_hospital FOREIGN KEY (hospital_id) REFERENCES hospitals(user_id) ON DELETE CASCADE
);

-- Notifications Table: User in-app notifications
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    -- Foreign Key: Cascades when user is deleted
    CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Audit Logs Table: Immutable administrative and security audit trail
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID,
    action VARCHAR(100) NOT NULL,
    entity VARCHAR(100) NOT NULL,
    entity_id VARCHAR(100),
    old_value JSONB,
    new_value JSONB,
    ip_address VARCHAR(50),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    -- Foreign Key: Sets null on user deletion so the audit trail is permanently preserved
    CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Connect-PG-Simple Session Table (Express session persistence)
CREATE TABLE IF NOT EXISTS "session" (
    "sid" varchar NOT NULL COLLATE "default",
    "sess" json NOT NULL,
    "expire" timestamp(6) NOT NULL,
    CONSTRAINT "session_pkey" PRIMARY KEY ("sid")
);

-- Rotating Remember-Me Token Store (SHA-256 hashed persistent login tokens)
CREATE TABLE IF NOT EXISTS remember_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_remember_tokens_user ON remember_tokens(user_id);

-- ============================================================================
-- 3. INDEXES (Performance Optimizations with Justifications)
-- ============================================================================

-- Justification: Accelerates login and credential checks (O(log n) B-Tree lookup vs O(n) full scan)
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- Justification: High-frequency filtering on donor blood groups during emergency dispatch queries
CREATE INDEX IF NOT EXISTS idx_donors_blood_group ON donors(blood_group);

-- Justification: Enables fast geographic filtering by city to locate local donors
CREATE INDEX IF NOT EXISTS idx_donors_city_id ON donors(city_id);

-- Justification: Crucial composite index for real-time donor matching algorithm
-- Allows instant index-only scan on compatible blood group, city, and active availability
CREATE INDEX IF NOT EXISTS idx_donors_matching ON donors(blood_group, city_id, is_available);

-- Justification: Speeds up dashboard queries filtering for active ('open') requests
CREATE INDEX IF NOT EXISTS idx_blood_requests_status ON blood_requests(status);

-- Justification: Accelerates matching requests to inventory and donor supply
CREATE INDEX IF NOT EXISTS idx_blood_requests_blood_group ON blood_requests(blood_group);

-- Justification: Used in automated cron jobs and order-by clauses to prioritize expiring urgent requests
CREATE INDEX IF NOT EXISTS idx_blood_requests_required_by ON blood_requests(required_by);

-- Justification: Enables rapid chronological scanning of audit trails for compliance reporting
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at DESC);

-- Justification: Connect-pg-simple session expiration cleanup query index
CREATE INDEX IF NOT EXISTS idx_session_expire ON "session"("expire");

-- ============================================================================
-- 4. VIEWS (Encapsulated Business Logic)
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

-- ============================================================================
-- 5. TRIGGERS (Automated Data Consistency & Audit Trails)
-- ============================================================================

-- Function: update_donor_last_donation()
-- Automatically updates the donor's last_donation_date, toggles availability to false (cooldown),
-- and updates the units_fulfilled count on the associated blood request.
CREATE OR REPLACE FUNCTION fn_update_donor_last_donation()
RETURNS TRIGGER AS $$
DECLARE
    v_donor_id UUID;
    v_request_id UUID;
    v_needed INT;
    v_fulfilled INT;
BEGIN
    -- Retrieve donor_id and request_id from the linked request match
    SELECT donor_id, request_id INTO v_donor_id, v_request_id
    FROM request_matches
    WHERE id = NEW.match_id;

    IF v_donor_id IS NOT NULL THEN
        -- 1. Update donor last donation date and place on cooldown
        UPDATE donors
        SET
            last_donation_date = NEW.donated_on::DATE,
            is_available = false
        WHERE user_id = v_donor_id;

        -- 2. Update request match status to 'donated'
        UPDATE request_matches
        SET status = 'donated', responded_at = COALESCE(responded_at, NEW.donated_on)
        WHERE id = NEW.match_id;

        -- 3. Increment units fulfilled on blood request
        UPDATE blood_requests
        SET units_fulfilled = units_fulfilled + NEW.units
        WHERE id = v_request_id
        RETURNING units_needed, units_fulfilled INTO v_needed, v_fulfilled;

        -- 4. Mark request fulfilled if target met
        IF v_fulfilled >= v_needed THEN
            UPDATE blood_requests
            SET status = 'fulfilled'
            WHERE id = v_request_id;
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_update_last_donation ON donations;
CREATE TRIGGER trg_update_last_donation
AFTER INSERT ON donations
FOR EACH ROW
EXECUTE FUNCTION fn_update_donor_last_donation();

-- Function: audit_blood_request_status_change()
-- Safety-net trigger that records any change in blood_requests status to audit_logs
CREATE OR REPLACE FUNCTION fn_audit_blood_request_status_change()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.status IS DISTINCT FROM NEW.status THEN
        INSERT INTO audit_logs (
            user_id,
            action,
            entity,
            entity_id,
            old_value,
            new_value,
            created_at
        ) VALUES (
            NEW.hospital_id,
            'STATUS_CHANGE',
            'blood_requests',
            NEW.id::TEXT,
            jsonb_build_object('status', OLD.status, 'units_fulfilled', OLD.units_fulfilled),
            jsonb_build_object('status', NEW.status, 'units_fulfilled', NEW.units_fulfilled),
            CURRENT_TIMESTAMP
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_audit_blood_request_status ON blood_requests;
CREATE TRIGGER trg_audit_blood_request_status
AFTER UPDATE OF status ON blood_requests
FOR EACH ROW
EXECUTE FUNCTION fn_audit_blood_request_status_change();

-- Function: fn_prevent_audit_log_mutation()
-- Enforces strict append-only immutability on audit_logs by blocking UPDATE and DELETE.
-- Permits only PostgreSQL's own FK ON DELETE SET NULL anonymization when the referenced
-- users row no longer exists, ensuring audit history cannot be forged or purged.
CREATE OR REPLACE FUNCTION fn_prevent_audit_log_mutation()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'UPDATE'
       AND OLD.user_id IS NOT NULL
       AND NEW.user_id IS NULL
       AND NEW.id = OLD.id
       AND NEW.action = OLD.action
       AND NEW.entity = OLD.entity
       AND NEW.entity_id IS NOT DISTINCT FROM OLD.entity_id
       AND NEW.old_value IS NOT DISTINCT FROM OLD.old_value
       AND NEW.new_value IS NOT DISTINCT FROM OLD.new_value
       AND NEW.ip_address IS NOT DISTINCT FROM OLD.ip_address
       AND NEW.created_at = OLD.created_at
       AND NOT EXISTS (SELECT 1 FROM users WHERE id = OLD.user_id)
    THEN
        RETURN NEW;
    END IF;

    RAISE EXCEPTION 'Security Violation: audit_logs is strictly append-only; UPDATE and DELETE operations are prohibited'
        USING ERRCODE = '42501';
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_prevent_audit_log_mutation ON audit_logs;
CREATE TRIGGER trg_prevent_audit_log_mutation
BEFORE UPDATE OR DELETE ON audit_logs
FOR EACH ROW
EXECUTE FUNCTION fn_prevent_audit_log_mutation();
