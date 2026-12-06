# DonorNexa — Known Limitations & Future Roadmap

This document candidly outlines current system boundaries in this release and prioritized enhancements for nationwide production deployment in Pakistan.

---

## 1. Current Technical & Operational Limitations

1. **In-App Notifications Only (No SMS / WhatsApp Gateway Yet)**:
   - Emergency match alerts and expiry notices are persisted in PostgreSQL (`notifications` table) and surfaced via the web portal (`NotificationBell.jsx` polling every `30` seconds). Real Pakistani telecom SMS (e.g., Jazz/Telenor/Zong aggregators, Twilio) or WhatsApp Business API push notifications are not wired yet, so offline donors on low-connectivity phones are not alerted out-of-band.
2. **City-Level Geographic Matching Rather Than GPS Coordinates**:
   - Proximity scoring uses discrete relational keys (`cities.id` for same-city bonus `+25`, `cities.province` for critical same-province backup bonus `+10`). Within mega-cities like Karachi or Lahore, intra-city travel time or Haversine distance between union councils/hospitals is not yet modeled.
3. **Partial Urdu Localization (`LocaleContext`)**:
   - A clean bilingual infrastructure (`LocaleProvider`, `useLocale`, and language switcher in `Layout.jsx`) is implemented and demonstrated on navigation and authentication (`Login.jsx`, verified in `TC-48`). However, the Hospital, Donor, and Admin inner management views remain primarily in English and use left-to-right (`LTR`) directional layout.
4. **Polling Instead of Real-Time Push (`30s` Interval)**:
   - Unread notification counts refresh on a `30`-second interval (`NotificationBell.jsx`) rather than WebSockets or Server-Sent Events (SSE), introducing up to 30 seconds of UI latency for open browser tabs during `critical` dispatches.
5. **Local Disk Upload Storage (`server/uploads/`)**:
   - Hospital licences and donor profile photos are saved to the local filesystem (`server/uploads/licenses`, `server/uploads/photos`) with strict magic-byte validation and access-controlled routing. In multi-instance horizontal scaling behind a load balancer, local disk is non-shared.
6. **Frontend RTL Coverage Concentrated on Critical Flows**:
   - Vitest + React Testing Library covers key components (`LiveCountdown.jsx` `100%`, `useDebounce.js` `100%`, `AccessibleModal.jsx` `90.69%` lines, `RegisterDonor.jsx`, `CreateBloodRequest.jsx`, `Login.jsx`, `RequestDetail.jsx`), while Admin Recharts views and Donor sub-pages are covered via Playwright E2E and live build checks rather than isolated RTL unit specs (repo-wide client coverage `19.93%`).
7. **ESLint JSX Config Warning Noise**:
   - `client/npm run lint` passes with `0 errors`, but flat ESLint reports `no-unused-vars` warnings for JSX tag identifiers where `eslint-plugin-react` / JSX-uses-vars is not enabled.

---

## 2. Future Roadmap

| Priority | Enhancement | Implementation Approach |
| :---: | :--- | :--- |
| **P1** | **SMS & WhatsApp Emergency Dispatch** | Add an asynchronous queue worker (BullMQ + Redis or `pg-boss`) triggered alongside `NotificationRepository.createNotification` to send two-way SMS / WhatsApp interactive reply links (`ACCEPT` / `DECLINE`) in English & Urdu. |
| **P1** | **Full Urdu Translation & RTL Mode (`dir="rtl"`)** | Expand `LocaleContext.jsx` dictionaries to all Donor, Hospital, and Admin pages, load a Noto Nastaliq / Noto Sans Arabic webfont subset, and dynamically toggle `document.documentElement.dir = 'rtl'` with CSS logical properties (`margin-inline`, `padding-inline`). |
| **P2** | **PostGIS Geolocation & Radius Matching** | Store optional anonymized coordinates (`GEOGRAPHY(Point, 4326)`) on `hospitals` and donor city-zones; update `MatchingService` to compute true distance decay (`ST_Distance`) and traffic-aware radius bands (`5 km`, `15 km`, `30 km`). |
| **P2** | **WebSockets / Server-Sent Events (SSE)** | Stream live match acceptances and critical dispatches directly to `HospitalDashboard`, `RequestDetail`, and `NotificationBell` without `30s` polling. |
| **P2** | **S3-Compatible Object Storage & Antivirus Scan** | Offload private PDF licences and donor photos to encrypted S3/MinIO buckets served via short-lived presigned URLs after ClamAV scanning. |
| **P3** | **Full Frontend Component Test Coverage + Clean ESLint JSX Rules** | Add Vitest + RTL suites for `AdminDashboard`, `DonorMatches`, `HospitalInventory`, and enable `eslint-plugin-react` JSX tracking. |
