# DonorNexa — Database Dump, ZIP Packaging & Demo Video Script

---

## 1. PostgreSQL Dump & Restoration (`donornexa_dump.sql`)

A fresh snapshot generated from the live `donornexa` database is stored at [sql/donornexa_dump.sql](file:///E:/Daxora/DonorNexa/sql/donornexa_dump.sql).

### Regenerate `donornexa_dump.sql` Using `pg_dump`

**PowerShell (Windows):**
```powershell
$env:PGPASSWORD="YOUR_POSTGRES_PASSWORD"
pg_dump -U postgres -h localhost -d donornexa --clean --if-exists --no-owner --no-privileges -f "sql\donornexa_dump.sql"
```

**Bash (macOS / Linux):**
```bash
PGPASSWORD="YOUR_POSTGRES_PASSWORD" pg_dump \
  -U postgres -h localhost -d donornexa \
  --clean --if-exists --no-owner --no-privileges \
  -f sql/donornexa_dump.sql
```

### Flags Explained
- `--clean --if-exists`: Emits `DROP ... IF EXISTS` statements before recreating enums, tables, views, triggers, and data so the dump restores cleanly over an existing database.
- `--no-owner --no-privileges`: Strips local OS/role ownership statements so examiners can restore smoothly into their own local `postgres` instance.

### Restore `donornexa_dump.sql` on Examiner Machine
```bash
psql -U postgres -h localhost -c "CREATE DATABASE donornexa;"
psql -U postgres -h localhost -d donornexa -f sql/donornexa_dump.sql
```

---

## 2. Final Submission ZIP Checklist

Verify every item below before compressing the final archive (`DonorNexa_Submission.zip`):

- [ ] **Exclude generated/heavy directories** so the ZIP stays lightweight and reproducible:
  - Do **NOT** include `node_modules/`, `server/node_modules/`, `client/node_modules/`
  - Do **NOT** include `.env` files (`server/.env`, `client/.env`) containing local secrets — keep `.env.example` templates only
  - Do **NOT** include `client/dist/`, `server/coverage/`, `client/coverage/`, `playwright-report/`, `test-results/`, `.git/`, or raw runtime logs (`server/logs/*.log`)
- [ ] **Verify core deliverables are present**:
  - [ ] Source code: `server/` (`src/`, `config/`, `tests/`, `package.json`), `client/` (`src/`, `public/`, `tests/`, `index.html`, `package.json`), `e2e/`
  - [ ] Database scripts & dump: `sql/schema.sql`, `sql/seed.sql`, `sql/views.sql`, `sql/triggers.sql`, `sql/queries.sql`, `sql/donornexa_dump.sql`
  - [ ] Root config & security files: `package.json`, `package-lock.json`, `playwright.config.js`, `README.md`, `SECURITY.md`
  - [ ] Complete `docs/` folder:
    - `docs/ERD.md`
    - `docs/use-cases.md`
    - `docs/algorithm.md`
    - `docs/concept-matrix.md`
    - `docs/security.md`
    - `docs/limitations.md`
    - `docs/test-report.md`
    - `docs/submission-guide.md`
    - `docs/viva-prep.md`
- [ ] **Clean-room sanity test (optional final check)**: Unzip into a temporary folder, run `npm install`, restore `sql/donornexa_dump.sql`, copy `.env.example` to `.env`, and run `npm run test:server` + `npm run test:client`.

---

## 3. 3–5 Minute Demo Video Script (Target: ~4 Minutes)

### `0:00 – 0:35` | Problem Statement & Public Emergency Board
- **Screen**: Open `/` (`Home.jsx`) and resize/scroll briefly to `/emergency` (`Emergency.jsx`), toggle English <-> `اردو` in header.
- **Narration**: "In medical emergencies across Pakistan, finding compatible eligible blood donors quickly without leaking patient or donor privacy is a critical bottleneck. DonorNexa is a PERN-stack emergency blood coordination platform. Notice that public visitors see live metrics (`GET /api/public/stats`) and open blood requests without any donor phone numbers, patient names, or hospital ward notes (`TC-47`)."

### `0:35 – 1:15` | Donor & Hospital Registration + Security Hardening
- **Screen**: Briefly show `/register-donor` (trigger inline validation error on CNIC, then register a donor) and `/register-hospital` (uploading a PDF licence).
- **Narration**: "Donor registration validates CNIC (`12345-1234567-1`), Pakistani mobile (`03XX-XXXXXXX`), age 18–60, and body weight >= 50 kg on both client and server via Zod. Hospitals must upload a genuine PDF licence validated via magic bytes (`file-type`) and stored outside the public web root (`server/uploads/licenses`). Pending hospitals are restricted to viewing only their profile until an administrator verifies them (`TC-05`, `TC-36`)."

### `1:15 – 1:55` | Admin Verification & Analytics Portal
- **Screen**: Sign in as `admin@donornexa.pk` -> `/admin` (Recharts charts) -> `/admin/hospitals` -> click **Review / Verify**, inspect PDF preview link, click **Approve & Verify** -> logout.
- **Narration**: "Admins see 8-week demand-vs-supply analytics built with Recharts. Pending hospital licences stream strictly through an authenticated route. Approving a hospital transitions it atomically, sends a notification, and logs an immutable record in `audit_logs`."

### `1:55 – 2:45` | Verified Hospital Broadcasts Critical Request & Data-Driven Matching
- **Screen**: Sign in as the verified hospital -> `/hospital/requests/new` -> submit a **Critical** `AB-` request -> lands on `/hospital/requests/:id`.
- **Narration**: "Verified hospitals can broadcast requisitions—strictly capped at max 3 open Critical requests per hospital inside a transaction (`TC-08`). At startup, `MatchingService` loads the 27-pair `blood_compatibility` table into an O(1) `Map` and queries PostgreSQL's `v_eligible_donors` view. For `critical` requests, the pool widens across cities and ranks donors using our explainable formula (exact group `+40`, location `+25/+10`, recency `+20`, response rate `+15`, minus 24h/decline fatigue penalties). Notice donor phone numbers remain server-side masked as `03XX-XXX-**89` (`TC-14`)."

### `2:45 – 3:40` | Race-Condition-Safe Donor Acceptance & Phone Reveal
- **Screen**: Sign in as matched donor -> `/donor/matches` -> click **Accept Emergency Call** -> sign back in as Hospital -> reload `/hospital/requests/:id`.
- **Narration**: "When a donor accepts, `AllocationService.acceptMatch()` locks the parent `blood_requests` row and then `request_matches` using `SELECT ... FOR UPDATE` in strict parent-to-child lock order (`TC-29` proves 10 concurrent accepts yield 0 over-allocations). Now back in the hospital view, the donor's phone number is revealed—and doing so records a `CONTACT_REVEALED` entry in `audit_logs` (`TC-32`)."

### `3:40 – 4:20` | Verified Donation, Cooldown Trigger & Immutable Audit Trail + Tests
- **Screen**: Hospital clicks **Verify Donation** -> submits modal -> sign in as Admin -> `/admin/audit-logs` -> briefly flash terminal/test summary (`106` server + `8` client + `TC-50` E2E).
- **Narration**: "Recording the completed donation updates hospital blood inventory and fires a PostgreSQL trigger placing the donor into 90-day clinical cooldown. In Admin Audit Logs we see the complete chronological trail—protected by a database trigger that blocks any `UPDATE` or `DELETE` (`TC-33`). All 50 test cases across Vitest API, React Testing Library, and Playwright E2E pass against an isolated `donornexa_test` database."
