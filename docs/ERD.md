# DonorNexa — Entity-Relationship Diagram (3NF PostgreSQL Schema)

All entities are normalized to **Third Normal Form (3NF)** in [schema.sql](file:///E:/Daxora/DonorNexa/sql/schema.sql), using domain `ENUM` types (`user_role`, `user_status`, `blood_group_enum`, `hospital_verification_status`, `request_urgency`, `request_status`, `match_status`) and strict `CHECK` / foreign-key integrity rules.

```mermaid
erDiagram
    CITIES ||--o{ DONORS : "resides in (RESTRICT)"
    CITIES ||--o{ HOSPITALS : "located in (RESTRICT)"

    USERS ||--o| DONORS : "subtype 1:1 (CASCADE)"
    USERS ||--o| HOSPITALS : "subtype 1:1 (CASCADE)"
    USERS ||--o{ NOTIFICATIONS : "receives (CASCADE)"
    USERS ||--o{ AUDIT_LOGS : "performs (SET NULL)"
    USERS ||--o{ REMEMBER_TOKENS : "holds (CASCADE)"
    USERS ||--o{ DONATIONS : "verifies (SET NULL)"

    HOSPITALS ||--o{ BLOOD_REQUESTS : "raises (RESTRICT)"
    HOSPITALS ||--o{ BLOOD_INVENTORY : "tracks stock (CASCADE)"

    BLOOD_REQUESTS ||--o{ REQUEST_MATCHES : "dispatches (CASCADE)"
    DONORS ||--o{ REQUEST_MATCHES : "matched to (CASCADE)"
    REQUEST_MATCHES ||--o| DONATIONS : "verified as 1:1 (RESTRICT)"

    CITIES {
        serial id PK
        varchar city_name UK
        varchar province
    }

    USERS {
        uuid id PK
        varchar name
        varchar email UK
        varchar password_hash
        user_role role
        user_status status
        timestamptz created_at
    }

    DONORS {
        uuid user_id PK,FK
        varchar cnic UK
        blood_group_enum blood_group
        date dob
        numeric weight_kg
        int city_id FK
        varchar phone
        date last_donation_date
        boolean is_available
        varchar photo
        numeric response_rate
    }

    HOSPITALS {
        uuid user_id PK,FK
        varchar hospital_name
        varchar licence_no UK
        varchar licence_file
        int city_id FK
        hospital_verification_status verification_status
        int trust_score
        text rejection_reason
    }

    BLOOD_REQUESTS {
        uuid id PK
        uuid hospital_id FK
        blood_group_enum blood_group
        int units_needed
        int units_fulfilled
        request_urgency urgency
        timestamptz required_by
        text ward_notes
        request_status status
        timestamptz created_at
    }

    REQUEST_MATCHES {
        uuid id PK
        uuid request_id FK
        uuid donor_id FK
        numeric score
        match_status status
        text decline_reason
        timestamptz notified_at
        timestamptz responded_at
    }

    DONATIONS {
        uuid id PK
        uuid match_id PK_UK_FK
        int units
        timestamptz donated_on
        uuid verified_by FK
    }

    BLOOD_INVENTORY {
        uuid hospital_id PK,FK
        blood_group_enum blood_group PK
        int units_available
        timestamptz updated_at
    }

    BLOOD_COMPATIBILITY {
        blood_group_enum donor_group PK
        blood_group_enum recipient_group PK
    }

    SETTINGS {
        varchar key PK
        text value
    }

    NOTIFICATIONS {
        uuid id PK
        uuid user_id FK
        text message
        boolean is_read
        timestamptz created_at
    }

    AUDIT_LOGS {
        uuid id PK
        uuid user_id FK
        varchar action
        varchar entity
        varchar entity_id
        jsonb old_value
        jsonb new_value
        varchar ip_address
        timestamptz created_at
    }

    REMEMBER_TOKENS {
        uuid id PK
        uuid user_id FK
        varchar token_hash
        timestamptz expires_at
        timestamptz created_at
    }

    SESSION {
        varchar sid PK
        json sess
        timestamp expire
    }
```

---

## Key Constraints, Views, Triggers & Indexes

- **Unique & Check Invariants**:
  - `request_matches`: composite `UNIQUE (request_id, donor_id)` guarantees a donor cannot be matched twice to the same request.
  - `donors`: `CHECK (weight_kg >= 30)` and `CHECK (response_rate >= 0 AND response_rate <= 100)`.
  - `hospitals`: `CHECK (trust_score >= 0 AND trust_score <= 100)`.
  - `blood_requests`: `CHECK (units_needed > 0)` and `CHECK (units_fulfilled >= 0 AND units_fulfilled <= units_needed)`.
  - `blood_inventory`: composite PK `(hospital_id, blood_group)` with `CHECK (units_available >= 0)`.
- **Encapsulated Eligibility View (`v_eligible_donors`)**: Filters active donors (`u.status = 'active'`, `d.is_available = true`), safe clinical thresholds (`weight_kg >= 50.00`, age `18..60`), and dynamic cooldown days read from `settings` (`cool_down_days`, default `90`).
- **Automated Database Triggers**:
  1. `trg_update_last_donation` (`AFTER INSERT ON donations`): sets `donors.last_donation_date`, places donor on cooldown (`is_available = false`), marks match `donated`, increments `blood_requests.units_fulfilled`, and marks request `fulfilled` once target units are reached.
  2. `trg_audit_blood_request_status` (`AFTER UPDATE OF status ON blood_requests`): writes a safety-net `STATUS_CHANGE` entry to `audit_logs`.
  3. `trg_prevent_audit_log_mutation` (`BEFORE UPDATE OR DELETE ON audit_logs`): enforces strict append-only immutability by raising SQLSTATE `42501` (permitting only PostgreSQL's own `ON DELETE SET NULL` user-anonymization FK update).
- **Performance Indexes**: `idx_donors_matching(blood_group, city_id, is_available)`, `idx_users_email`, `idx_donors_blood_group`, `idx_donors_city_id`, `idx_blood_requests_status`, `idx_blood_requests_blood_group`, `idx_blood_requests_required_by`, `idx_audit_logs_created_at DESC`, `idx_session_expire`, and `idx_remember_tokens_user`.
