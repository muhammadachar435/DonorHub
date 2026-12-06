-- ============================================================================
-- DonorNexa Database Triggers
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
