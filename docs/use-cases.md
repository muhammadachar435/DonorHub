 

# DonorNexa — Roles & Use-Case Diagram

DonorNexa enforces strict Role-Based Access Control (RBAC) across **4 human actors** (`Public Guest`, `Voluntary Donor`, `Hospital Coordinator`, `System Admin`) plus the **automated background `ExpiryJob` scheduler**.

## Use-Case Overview

```mermaid
flowchart LR
    Guest(["Public / Guest"])
    Donor(["Voluntary Donor"])
    Hospital(["Verified Hospital"])
    Admin(["System Administrator"])
    System(["ExpiryJob Cron"])

    subgraph Public["Public Portal"]
        UC1["View Live Stats & Emergencies Board (Zero PII)"]
        UC2["Register as Donor"]
        UC3["Register as Hospital (Upload PDF Licence)"]
        UC4["Sign In / Logout"]
    end

    subgraph DonorPortal["Donor Operations"]
        UC5["Manage Profile & Upload Photo"]
        UC6["Check Clinical Eligibility & Cooldown"]
        UC7["Toggle Availability"]
        UC8["Accept / Decline Emergency Match"]
        UC9["View Donation History & Badges"]
    end

    subgraph HospitalPortal["Hospital Operations"]
        UC10["View Pending Verification Notice & Own Profile"]
        UC11["Broadcast Blood Request (Max 3 Critical)"]
        UC12["Inspect Ranked Donors & Reveal Accepted Contact"]
        UC13["Verify Completed Donation (+Inventory)"]
        UC14["Close / Cancel Request & Edit Inventory"]
    end

    subgraph AdminPortal["Administration & Compliance"]
        UC15["Approve / Reject Hospitals + View PDF Licence"]
        UC16["Search & Block / Unblock Users"]
        UC17["Manage Cities & Scoring/Cooldown Settings"]
        UC18["View Analytics Dashboard & Audit Logs"]
        UC19["Export CSV Reports (Formula-Escaped)"]
    end

    subgraph Background["System Automation"]
        UC20["Expire Overdue Requests & Escalate Timed-Out Matches"]
    end

    Guest --> UC1
    Guest --> UC2
    Guest --> UC3
    Guest --> UC4

    Donor --> UC4
    Donor --> UC5
    Donor --> UC6
    Donor --> UC7
    Donor --> UC8
    Donor --> UC9

    Hospital --> UC4
    Hospital --> UC10
    Hospital --> UC11
    Hospital --> UC12
    Hospital --> UC13
    Hospital --> UC14

    Admin --> UC4
    Admin --> UC15
    Admin --> UC16
    Admin --> UC17
    Admin --> UC18
    Admin --> UC19

    System --> UC20
```

---

## Role Responsibilities & Portal Mapping

1. **Public / Guest** (`Home.jsx`, `Emergency.jsx`, `RegisterDonor.jsx`, `RegisterHospital.jsx`, `Login.jsx`):
   - Inspects anonymized live platform metrics (`GET /api/public/stats`) and open emergency requisitions (`GET /api/public/emergencies`) with zero patient, hospital-internal, or phone leakage.
   - Self-registers as a voluntary blood donor (Zod + regex validation on Pakistani CNIC `XXXXX-XXXXXXX-X` and mobile `03XX-XXXXXXX`) or as a hospital by uploading a PDF licence stored outside the public web root.
2. **Voluntary Donor** (`DonorDashboard.jsx`, `DonorProfile.jsx`, `DonorMatches.jsx`, `DonorHistory.jsx`, `NotificationsPage.jsx`):
   - Checks live clinical eligibility (age 18–60, weight >= 50 kg, dynamic 90-day post-donation cooldown) and toggles readiness (`PATCH /api/donor/availability`).
   - Uploads a profile picture validated by image magic bytes (`JPG`/`PNG`), responds to emergency notifications (`accept` atomically via `AllocationService` or `decline` with reason), and tracks donation milestones (`1st`, `5th`, `10th` badges).
3. **Hospital Coordinator** (`HospitalDashboard.jsx`, `CreateBloodRequest.jsx`, `RequestDetail.jsx`, `HospitalInventory.jsx`, `HospitalVerificationNotice.jsx`):
   - **Unverified / Pending hospitals** may only view their own verification notice, profile, and uploaded licence (`GET /api/hospital/profile`, `GET /api/hospital/licence`); all clinical endpoints return `403`.
   - **Verified hospitals** can create blood requisitions (max `3` open `critical` requests per hospital enforced in a transaction), search/filter/paginate their own requests (`404` for other hospitals' IDs), view ranked candidates with masked phones until acceptance, record verified donations (incrementing stock inventory and triggering donor cooldown), close or cancel requests (`cancel` reduces `trust_score` by 5 points and audits the event), and maintain 8-group blood inventory levels.
4. **System Administrator** (`AdminDashboard.jsx`, `AdminHospitals.jsx`, `AdminUsers.jsx`, `AdminCities.jsx`, `AdminSettings.jsx`, `AdminAuditLogs.jsx`):
   - Reviews pending hospital registrations with secure in-app PDF licence streaming, approves or rejects with mandatory reason (`PATCH /api/admin/hospitals/:id/verify`), searches/blocks/unblocks users (blocking immediately invalidates active sessions), maintains cities CRUD (`409` on in-use city deletion), tunes matching/cooldown/response-window settings (`GET/PUT /api/admin/settings`), monitors 8-week demand-vs-supply Recharts analytics, filters immutable audit logs, and streams formula-safe CSV exports.
5. **Automated Scheduler (`ExpiryJob`)** (`server/src/jobs/ExpiryJob.js`):
   - Runs every minute under a PostgreSQL transaction advisory lock (`pg_try_advisory_xact_lock`) to expire past-deadline `open` requests, close timed-out `notified` matches (`30` minutes for `critical`, `120` minutes default), recalculate donor `response_rate`, notify next donor batches via `MatchingService`, and log `system` audit entries.
