# DonorNexa — Automated Test Report & Coverage Summary

**Project:** DonorNexa (Emergency Blood-Donor Coordination Portal)  
**Test Database:** PostgreSQL (`donornexa_test`, dropped & recreated from `sql/schema.sql` + `sql/seed.sql` before each run via `server/tests/globalSetup.js`)  
**Tooling:** Vitest `5.1.2` + Supertest (Backend API & DB), Vitest + React Testing Library + `jsdom` (Frontend Components), `@playwright/test` `1.65.1` (E2E Browser), `@vitest/coverage-v8` (Code Coverage)

---

## 1. Execution Summary

| Layer | Command | Test Files | Test Cases | Skipped / Failed | Duration | Status |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **Backend API & Services** | `cd server && npm run test:coverage` | 14 / 14 passed | 106 / 106 passed | 0 | 34.63s | **PASS** |
| **Client Components (RTL)** | `cd client && npm run test:coverage` | 3 / 3 passed | 8 / 8 passed | 0 | 15.52s | **PASS** |
| **Full Clinical Lifecycle (E2E)** | `npx playwright test` | 1 / 1 passed | 1 / 1 passed (`TC-50`) | 0 | 20.0s | **PASS** |
| **Production Build (`client`)** | `cd client && npm run build` | — | Vite bundle + assets | 0 | 10.11s | **PASS** |
| **Lint & Dependency Security** | `npm audit`, `npm run lint` | — | `0` vulns, `0` ESLint errors | 0 | — | **PASS** |

> [!NOTE]
> Accessibility & Performance baselines captured via `axe-core` and Lighthouse during UI verification: `0` WCAG violations and `0` horizontal overflow across `/`, `/emergency`, `/login`, `/register-donor`, and `/register-hospital` (`320px` and `1280px` viewports); Lighthouse scores: `/` (`Perf 98`, `A11y 100`, `Best Practices 100`, `SEO 91`) and `/login` (`Perf 97`, `A11y 100`, `Best Practices 100`, `SEO 91`). (Measured during UI verification prior to the `RequestDetail.jsx` donation-button bugfix; `/` and `/login` source files did not change after that audit.)

---

## 2. V8 Code Coverage Summary

### 2.1 Backend (`server/src` — Overall: **85.78% Stmts | 73.38% Branch | 91.76% Funcs | 86.19% Lines**)

| Directory | % Stmts | % Branch | % Funcs | % Lines | Notes |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `src/app.js` | 96.77 | 100 | 75.00 | 96.55 | Express app, Helmet, CORS, CSRF, rate limiters |
| `src/controllers` | 81.79 | 78.26 | 91.04 | 82.28 | Auth, Donor, Hospital, Admin, Notification, Public, Health |
| `src/exceptions` | 100.00 | 100.00 | 100.00 | 100.00 | Structured domain error classes |
| `src/jobs` (`ExpiryJob.js`) | 75.00 | 45.16 | 66.66 | 74.57 | Cron expiry, advisory locks, response-window escalation |
| `src/middleware` | 74.65 | 55.75 | 89.47 | 75.52 | Auth/RBAC, CSRF, Multer magic bytes, rate limiter, errors |
| `src/repositories` | 92.41 | 74.04 | 92.07 | 92.37 | Parameterised PostgreSQL queries & transactions |
| `src/routes` | 94.20 | 0.00 | 0.00 | 94.20 | Route bindings (`auth`, `donor`, `hospital`, `admin`, `public`) |
| `src/services` | 85.12 | 77.01 | 94.78 | 85.22 | `AuthService` (96.87%), `MatchingService` (94.82%), `AuditService` (92.85%), `AllocationService` (88.37%), `PublicService` (100%) |
| `src/utils` | 89.36 | 72.00 | 100.00 | 100.00 | Zod schemas, PrivacySerializer, sanitize, Winston logger |

### 2.2 Frontend Key Components (`client/src` — Overall Repo: **19.93% Stmts | 17.57% Branch | 15.09% Funcs | 19.93% Lines**)

| Targeted Component / Module | % Stmts | % Branch | % Funcs | % Lines | Covered Flows |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `components/LiveCountdown.jsx` | 100.00 | 100.00 | 100.00 | 100.00 | Per-second timer, multi-day format, `Expired` transition |
| `hooks/useDebounce.js` | 100.00 | 100.00 | 100.00 | 100.00 | Search debounce behavior |
| `components/AccessibleModal.jsx` | 85.71 | 59.45 | 83.33 | 90.69 | Focus trap (`Tab`/`Shift+Tab`), `Escape`, focus restore |
| `context/LocaleContext.jsx` | 83.33 | 33.33 | 60.00 | 90.90 | English/Urdu bilingual dictionary hook |
| `pages/RegisterDonor.jsx` | 81.39 | 69.89 | 100.00 | 89.70 | CNIC, mobile, password, weight inline validation |
| `pages/hospital/CreateBloodRequest.jsx` | 76.05 | 60.29 | 91.66 | 75.36 | Future `required_by` validation & form errors |
| `pages/Login.jsx` | 62.22 | 68.42 | 37.50 | 66.66 | Inline `role="alert"` errors + Urdu UI labels |
| `pages/hospital/RequestDetail.jsx` | 41.33 | 41.17 | 23.52 | 41.89 | Ranked donor table, masked vs unmasked phone rendering |

---

## 3. Defects Uncovered & Fixed During Verification

1. **`sql/schema.sql` missing `remember_tokens` table**: Clean schema reset on `donornexa_test` exposed a missing `remember_tokens` DDL definition needed by `AuthService`. Added `remember_tokens` table and `idx_remember_tokens_user` index to `sql/schema.sql`.
2. **`LiveCountdown.jsx` stale timer & contrast**: Re-rendering `LiveCountdown` with a new `requiredBy` prop previously waited up to 1 second before recalculating. Updated `useEffect` to sync immediately on `requiredBy` change and hardened contrast colors.
3. **`Layout.jsx` & `AdminLayout.jsx` `aria-current` suppression**: Passing function-valued `aria-current={({ isActive }) => ...}` to React Router `NavLink` suppressed the native `aria-current="page"` attribute; removed the override so active navigation links expose `aria-current="page"`.
4. **`CreateBloodRequest.jsx` & `Login.jsx` accessibility/i18n**: Added `role="alert"` on inline validation messages in `CreateBloodRequest.jsx` and wired Urdu translation keys in `Login.jsx`.
5. **`RequestDetail.jsx` blocked donation verification on pre-accepted (`fulfilled`) requests**: Playwright E2E `TC-50` revealed that after `AllocationService.acceptMatch()` reserved the unit and transitioned a 1-unit request's status to `fulfilled`, `RequestDetail.jsx` hid the `Verify Donation` button and set `max={0}` on the modal input (`remainingUnits === 0`), blocking the hospital from calling `POST /api/hospital/requests/:id/donations`. Fixed `RequestDetail.jsx` to allow `Verify Donation` for `accepted` matches on both `open` and `fulfilled` requests with `modalMaxUnits` aligned to `HospitalService.recordDonation()`.

---

## 4. Test Cases Matrix (TC-01 to TC-50)

| ID | Description | Input | Expected | Actual | Pass/Fail |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-01** | Voluntary donor registration (`POST /api/auth/register/donor`) | Valid name, email, `Password@123`, `42101-9988776-1`, `0300-1234567`, `O+`, DOB, `65kg`, city + CSRF | HTTP `201`, donor profile inserted, password hashed with bcrypt cost `12` | HTTP `201`, DB record + bcrypt `$2b$12$` hash verified (`auth.test.js`) | **Pass** |
| **TC-02** | Donor registration validation failure | Short name, invalid email, weak password, invalid CNIC `12345`, invalid phone `051-12345`, weight `20kg` | HTTP `400` Zod validation errors with field messages | HTTP `400` returned with field-level Zod issues (`auth.test.js`) | **Pass** |
| **TC-03** | Duplicate donor email / CNIC registration | Existing `tc01.donor@example.com` and CNIC `42101-9988776-1` | HTTP `409 Conflict` with non-enumerating error | HTTP `409 Conflict` (`auth.test.js`) | **Pass** |
| **TC-04** | Hospital registration with PDF licence upload | Multipart form data + genuine `%PDF-1.4` binary buffer | HTTP `201`, hospital created as `pending_verification`, licence saved privately | HTTP `201`, pending hospital + private file persisted (`auth.test.js`) | **Pass** |
| **TC-05** | Invalid hospital licence file & unverified gate | Missing licence / non-PDF `.txt`; pending hospital hitting clinical vs profile routes | Invalid upload rejected `400`; pending hospital allowed `GET /api/hospital/profile` (`200`) and blocked on clinical routes (`403`) | Upload rejected `400` (`auth.test.js`); profile `200` & clinical `403` (`hospital.test.js`) | **Pass** |
| **TC-06** | Login & Admin RBAC analytics access | Valid credentials (`admin@donornexa.pk` / user) vs guest/non-admin on `/api/admin/*` | Login `200`, session cookie + audit log; guest `401`, donor/hospital `403`, admin `200` on dashboard | Login `200` + audit log (`auth.test.js`); RBAC `401`/`403` and admin dashboard `200` (`admin.test.js`) | **Pass** |
| **TC-07** | Hospital creates blood request (`POST /api/hospital/requests`) | Future `required_by`, valid blood group/units vs past `required_by` or invalid units | Past deadline/bad units `400`; valid payload `201` in transaction + auto-matches inserted | Past deadline `400`, valid request `201` with Top-N matches (`hospital.test.js`) | **Pass** |
| **TC-08** | Max 3 open Critical requests per hospital | Hospital creates 4th open `critical` request after 3 open critical requests | HTTP `409 Conflict` enforced inside transaction | HTTP `409` on 4th open critical request (`hospital.test.js`) | **Pass** |
| **TC-09** | Hospital request search, filter, sort whitelist & pagination | Query params `search`, `urgency`, `status`, `blood_group`, `page`, plus illegal `sort_by` | Matching paginated list `200`; illegal `sort_by` rejected `400` | Filtered results `200`, illegal `sort_by` `400` (`hospital.test.js`) | **Pass** |
| **TC-10** | Donor profile view & update (`GET`/`PUT /api/donor/profile`) | Authenticated donor read/update; invalid phone/weight `<30kg`; guest/wrong role | Read/update `200`; invalid payload `400`; guest `401`; hospital `403` | Exact `200`/`400`/`401`/`403` behavior verified (`donor.test.js`) | **Pass** |
| **TC-11** | Donor photo upload with magic-byte check | Valid PNG buffer vs spoofed text file with `.png` ext; second upload cleanup | Valid PNG `200` & old photo deleted; spoofed non-image rejected `400` | Magic-byte validation + old file removal verified (`donor.test.js`) | **Pass** |
| **TC-12** | Allocation preconditions & privacy reveal audit | Accept attempt by wrong donor, expired/closed request, declined match; hospital phone reveal | Invalid accept attempts rejected (`403`/`404`/`409`); reveal writes `CONTACT_REVEALED` audit | Preconditions enforced (`allocation.test.js`) + `CONTACT_REVEALED` logged (`auditAndPrivacy.test.js`) | **Pass** |
| **TC-13** | Donor clinical eligibility evaluation (`GET /api/donor/eligibility`) | Donor meeting criteria vs 10-day cooldown, `<50kg` weight, or unavailable toggle | Returns `eligible: true` vs specific ineligibility reasons & cooldown countdown (`200`) | All 4 eligibility states evaluated accurately (`donor.test.js`) | **Pass** |
| **TC-14** | Ranked donors & server-side phone masking | `GET /api/hospital/requests/:id/matches` before vs after donor accepts | Before accept: sorted by score DESC, phone masked (`03XX-XXX-**89`); after accept: full phone revealed | Masked pre-accept, unmasked post-accept (`hospital.test.js`) | **Pass** |
| **TC-15** | Record donation, close, cancel & inventory APIs | Record donation, close request, cancel request, `GET`/`PUT /api/hospital/inventory` | Donation inserts row, sets `match=donated`, increments inventory, notifies donor; cancel deducts trust score + logs audit; inventory `8` blood groups | All 4 operational flows passed with DB & audit assertions (`hospital.test.js`) | **Pass** |
| **TC-16** | Public emergencies board (`GET /api/public/emergencies`) | Unauthenticated GET with `blood_group`, `city_id`, pagination params | HTTP `200` returning only `open` requests filtered & paginated | Open requests filtered & paginated cleanly (`public.test.js`) | **Pass** |
| **TC-17** | Admin hospital verification (approve / reject) | Pending hospital ID + rejection without reason vs valid reject + approve | Empty reason `400`; valid reject & approve `200` atomically with notification + audit log | Reason check `400`; atomic reject/approve `200` + audit log (`admin.test.js`) | **Pass** |
| **TC-18** | Admin user management & immediate block/unblock | Search/filter/sort/paginate users; admin self-block; block target user | Passwords stripped `200`; self-block `409`; blocked user receives immediate `403` | Self-block `409`, immediate session block `403`, clean DTO (`admin.test.js`) | **Pass** |
| **TC-19** | Admin cities CRUD & system settings validation | Create/update/delete unused & in-use cities; valid/invalid `settings` payload | In-use city delete `409`; unused city CRUD `200`/`201`; settings validation `200`/`400` | Cities CRUD + FK conflict `409` + settings validation verified (`admin.test.js`) | **Pass** |
| **TC-20** | Admin audit logs explorer & safe CSV streaming export | Filter logs by action/entity/date; export CSV with `=`, `+`, `-`, `@` payloads | Paginated filtered logs `200`; CSV prefixes formula cells to prevent Excel injection | Logs filtered `200`; CSV cells escaped & streamed safely (`admin.test.js`) | **Pass** |
| **TC-21** | Data-driven ABO/Rh compatibility Map | `canDonate(donorGroup, recipientGroup)` & `compatibleDonorGroups(recipientGroup)` | Exact ABO/Rh matrix matches `blood_compatibility` Map with zero hardcoded `if/else` | Full ABO/Rh compatibility matrix verified (`matching.test.js`) | **Pass** |
| **TC-22** | Clinical eligibility filtering via `v_eligible_donors` | Candidate pool containing underage, `<50kg`, unavailable, and cooldown donors | View excludes all ineligible donors cleanly | Only clinically eligible donors returned (`matching.test.js`) | **Pass** |
| **TC-23** | Deterministic weighted score & explainable breakdown | Fixed donor fixture attributes (group match, city, days since last donation, response rate) | Exact composite score and breakdown (`exactGroupBonus`, `sameCityBonus`, `recencyScore`, `responseScore`) | Exact deterministic breakdown matched (`matching.test.js`) | **Pass** |
| **TC-24** | Configurable weights & donor availability toggle | Updated `settings` scoring weights/Top-N + `PATCH /api/donor/availability` | Scoring reads dynamic `settings`; donor availability persists `false` -> `true` | Dynamic settings used (`matching.test.js`); toggle persisted (`donor.test.js`) | **Pass** |
| **TC-25** | Fairness fatigue penalties & donor match coordination | Donors notified `<24h` / recent decline; `GET /matches`, `POST /decline`, `POST /accept` | Penalties reduce donor score; decline stores reason; accept returns `200` + reveals hospital contact | Fatigue penalties verified (`matching.test.js`); match actions `200` (`donor.test.js`) | **Pass** |
| **TC-26** | Top-N match selection & donor history/badges | Ranked candidates on request creation; verified donations count (`1`, `5`, `10`) | Top-N inserted as `notified` with notifications; donor milestone badges computed accurately | Top-N matches & notifications verified (`matching.test.js`); history/badges `200` (`donor.test.js`) | **Pass** |
| **TC-27** | Critical request widens candidate pool & increases N | `critical` urgency vs `normal` request with limited local exact-match donors | Critical widens to compatible blood groups & outside cities and increases N | Expanded pool & higher N verified (`matching.test.js`) | **Pass** |
| **TC-28** | Next-batch escalation on decline / `no_response` | Initial notified donors decline / time out on open request | Uncontacted eligible next batch promoted to `notified`, notified & audited | Next batch notified & audit logged (`matching.test.js`) | **Pass** |
| **TC-29** | Concurrent accept stress test (`Promise.all`) | `10` simultaneous donors call `acceptMatch` for a `3`-unit request | Exactly `3` succeed, `7` fail cleanly (`409`); `units_fulfilled = 3`, zero over-allocation | `3` accepted, `7` rejected `409`, exact invariant preserved (`allocation.test.js`) | **Pass** |
| **TC-30** | Transaction rollback on mid-transaction failure | Fault injected at audit step inside `AllocationService.acceptMatch` | Entire transaction rolls back (`match=notified`, `units_fulfilled` unchanged, no notification) | Full atomic `ROLLBACK` verified (`allocation.test.js`) | **Pass** |
| **TC-31** | `ExpiryJob` & `NotificationService` cron safety | Overdue `required_by`; stale `notified` matches (`30m` critical window); concurrent job runs | Marks requests `expired`, closes matches `no_response`, updates `response_rate`, escalates next batch, advisory lock prevents overlap | Idempotent expiry, advisory lock mutex, next-batch escalation passed (`expiryAndNotifications.test.js`) | **Pass** |
| **TC-32** | Phone masking DTO & `CONTACT_REVEALED` log | Hospital views matched donors before vs after accept; DTO serializer unit checks | Pre-accept phone masked (`03XX-XXX-**89`) & CNIC/email/DOB hidden; reveal writes `CONTACT_REVEALED` | Masking DTO & reveal audit verified (`allocation.test.js`, `auditAndPrivacy.test.js`) | **Pass** |
| **TC-33** | Append-only `audit_logs` DB immutability | Direct SQL `UPDATE` and `DELETE` against `audit_logs` row | PostgreSQL trigger raises exception (`SQLSTATE 42501`), row unaltered | `UPDATE` and `DELETE` both blocked with `SQLSTATE 42501` (`auditAndPrivacy.test.js`) | **Pass** |
| **TC-34** | PostgreSQL check constraints, `v_eligible_donors` & triggers | Sub-30kg donor, `<=0` units, `units_fulfilled > units_needed`, eligible view & donation triggers | Invalid inserts rejected by constraints; triggers update cooldown, units & audit logs | Constraints, view, triggers & `queries.sql` passed (`dbSchema.test.js`) | **Pass** |
| **TC-35** | Wrong login credentials user enumeration guard | Non-existent email vs wrong password for valid email | Identical generic `401 Invalid email or password` response | Identical generic `401` message returned (`auth.test.js`) | **Pass** |
| **TC-36** | Upload hardening, magic bytes & private licence route | Spoofed PNG/PDF magic bytes; unauthenticated `/uploads/licenses/*` request | Spoofed file rejected `400`; static `/uploads` blocked; authorized route enforces RBAC | Magic-byte check & authorized download enforced (`owaspSecurity.test.js`) | **Pass** |
| **TC-37** | Login brute-force rate limit (`5` attempts / `15` min) | `6`+ consecutive login attempts from same IP | HTTP `429 Too Many Requests` after 5th attempt | Rate limiter triggered `429` (`auth.test.js`) | **Pass** |
| **TC-38** | Blocked user login & session revocation | Blocked user attempts `POST /api/auth/login` | HTTP `403 Forbidden` | Blocked user rejected with `403` (`auth.test.js`) | **Pass** |
| **TC-39** | CSRF protection across all state-changing endpoints | `POST`/`PUT`/`PATCH` JSON and multipart uploads without or with invalid `X-CSRF-Token` | HTTP `403 Forbidden` before business logic or Multer writes to disk | Missing/invalid CSRF rejected `403` before Multer write (`auth.test.js`, `hospital.test.js`, `owaspSecurity.test.js`) | **Pass** |
| **TC-40** | Authenticated session check (`GET /api/auth/me`) | Valid session cookie vs unauthenticated request | Authenticated `200` with safe user profile; unauthenticated `401` | Exact `200`/`401` responses (`auth.test.js`) | **Pass** |
| **TC-41** | Helmet CSP, strict CORS, Zod params & XSS sanitization | Untrusted `Origin`, invalid UUID param, HTML `<script>` in `ward_notes` | CSP headers set, bad origin blocked, invalid param `400`, HTML stripped | Helmet CSP, CORS, Zod & sanitization verified (`owaspSecurity.test.js`) | **Pass** |
| **TC-42** | Logout destroys session (`POST /api/auth/logout`) | Authenticated user logs out then calls `GET /api/auth/me` | Logout returns `200`, subsequent `/me` returns `401` | Session invalidated cleanly (`auth.test.js`) | **Pass** |
| **TC-43** | Session ID regeneration & cookie flags | Two logins + cookie inspection + duplicate conflict error messages | Session ID rotates on login; `httpOnly` + `SameSite=Lax`; generic conflict message | Session rotation, flags & non-enumeration verified (`owaspSecurity.test.js`) | **Pass** |
| **TC-44** | Cross-hospital IDOR isolation | Hospital B requests/modifies Hospital A's blood request ID & `X-Forwarded-For` IP logging | HTTP `404 Not Found` across all routes; real client IP logged via trust proxy | Cross-hospital `404` & trust-proxy IP verified (`hospital.test.js`, `auditAndPrivacy.test.js`) | **Pass** |
| **TC-45** | Semantic HTML5 landmarks, focus trap & responsive CSS | Rendered `Layout`, `AccessibleModal` `Tab`/`Shift+Tab`/`Escape`, CSS breakpoints | Landmarks (`header`, `nav`, `main`, `footer`), skip-link, `aria-current="page"`, modal trap + `320/768/1024px` CSS | All landmarks, focus trapping & responsive rules passed (`rankedDonorsAndAccessibility.test.jsx`) | **Pass** |
| **TC-46** | Public platform metrics (`GET /api/public/stats`) | Unauthenticated GET request | HTTP `200` with live aggregated donor, hospital, and unit counts | Accurate aggregated public stats returned (`public.test.js`) | **Pass** |
| **TC-47** | Public endpoint zero-PII guarantee | `GET /api/public/emergencies?limit=20` JSON keys & values inspection | No patient names, hospital names, `ward_notes`, CNIC, or phone numbers leaked | Zero PII keys or values present (`public.test.js`) | **Pass** |
| **TC-48** | Form inline validation, `role="alert"` & Urdu toggle | Empty `Login` submit (EN & `ur`), invalid `RegisterDonor` & `CreateBloodRequest` fields | Inline errors announced with `role="alert"`, `aria-invalid="true"`, Urdu translations | English & Urdu inline errors verified (`forms.test.jsx`) | **Pass** |
| **TC-49** | Ranked donor list masking, `LiveCountdown`, lazy routes & `useDebounce` | Mocked `RequestDetail` matches (masked vs accepted), ticking countdown, `App.jsx` lazy chunks | Masked phone icon pre-accept, revealed phone post-accept; countdown expires cleanly; `useDebounce` delays query | Ranked donor masking, `LiveCountdown` (`100%` cov), & `useDebounce` passed (`countdown.test.jsx`, `rankedDonorsAndAccessibility.test.jsx`) | **Pass** |
| **TC-50** | End-to-End clinical lifecycle in Chrome (Playwright) | Donor registers -> Admin approves hospital -> Critical AB- request -> Donor accepts -> Donation verified -> Admin dashboard & audit log | Full workflow completes without UI or API errors; `RECORD_DONATION`, `ACCEPT_MATCH`, `CREATE_BLOOD_REQUEST` visible in Admin Audit Logs | Full 7-step lifecycle completed in `12.0s` (total Playwright run `20.0s`) (`e2e/fullLifecycle.spec.js`) | **Pass** |
