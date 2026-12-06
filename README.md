# 🩸 DonorHub

**A Smart Emergency Blood-Donor Coordination Portal for Pakistan**
*"Connecting Donors. Bridging Lives. Saving Hope."*

DonorHub is a full-stack **PERN** (PostgreSQL, Express, React, Node.js) platform that connects verified hospitals with eligible blood donors during emergencies. It replaces scattered WhatsApp appeals and phone trees with automated donor matching, protected donor privacy, and race-condition-free allocation.

![Node](https://img.shields.io/badge/Node.js-24-green)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-18-blue)
![React](https://img.shields.io/badge/React-18.3-61dafb)
![Express](https://img.shields.io/badge/Express-4.22-lightgrey)
![Tests](https://img.shields.io/badge/server%20tests-106%20passing-brightgreen)
![Vulnerabilities](https://img.shields.io/badge/npm%20audit-0%20vulnerabilities-brightgreen)

---

## ✨ Features

- **Verified hospital gateway:** hospitals upload a PDF licence and must be approved by an admin before they can broadcast requests.
- **Smart donor matching:** 27-rule ABO/Rh compatibility matrix with weighted scoring (blood group, city, recency, response rate) and fairness penalties to avoid donor fatigue.
- **Critical emergency widening:** critical requests expand to nearby cities and notify a larger batch of donors.
- **Concurrency-safe allocation:** pessimistic row-level locking (`SELECT ... FOR UPDATE`) guarantees no over-allocation when many donors accept at once.
- **Donor privacy by default:** phone numbers are masked (`03XX-XXX-**XX`) and CNIC/email/DOB are hidden until a donor accepts or an audited contact reveal is made.
- **Clinical eligibility rules:** age 18 to 60, weight of at least 50 kg, and a configurable 90-day cooldown.
- **Automatic expiry and escalation:** a cron job runs every minute (Asia/Karachi) to expire overdue requests and notify the next batch of donors.
- **Immutable audit trail:** append-only `audit_logs` table enforced by a PostgreSQL trigger.
- **Admin analytics:** Recharts dashboard, user/city/settings management, and formula-safe CSV exports.
- **Accessible UI:** WCAG 2.1 AA, semantic landmarks, focus-trapped modals, English/Urdu toggle, and route-level code splitting.

## 👥 User Roles

| Role | What they can do |
|---|---|
| **Guest** | View public stats and anonymized active emergencies, register as donor or hospital |
| **Donor** | Manage profile, toggle availability, view eligibility, accept or decline matched requests, see history and badges |
| **Hospital** | Create blood requests (max 3 open Critical), view ranked masked donors, verify donations, manage inventory |
| **Admin** | Approve or reject hospitals, block users, manage cities and matching weights, view analytics and audit logs |

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18.3, Vite, React Router 7, Axios, Recharts, Lucide Icons, custom CSS |
| Backend | Node.js 24, Express 4.22, Zod, express-session, connect-pg-simple |
| Database | PostgreSQL 18 (3NF, 14 tables, 7 ENUMs, 1 view, 3 triggers, 10 indexes) |
| Security | bcrypt (cost 12), Helmet CSP, CORS allow-list, timing-safe CSRF, rate limiting, file-type magic-byte checks |
| Jobs / Logging | node-cron, Winston |
| Testing | Vitest, Supertest, React Testing Library, Playwright |

## 🏗️ Architecture

```
React SPA  →  Express (Routes → Controllers → Services → Repositories)  →  PostgreSQL 18
                                   ↑
                        ExpiryJob (node-cron + advisory lock)
```

## 📁 Project Structure

```
DonorHub/
├── client/            # React + Vite frontend
│   └── src/ (pages, components, hooks, api, styles)
├── server/            # Express backend
│   ├── config/        # db.js, env.js (Zod validation)
│   ├── src/           # routes, controllers, services, repositories, middleware, jobs, utils
│   └── tests/         # Vitest + Supertest suites
├── sql/               # schema.sql, seed.sql, views.sql, triggers.sql, queries.sql
├── e2e/               # Playwright end-to-end tests
├── docs/              # Test report and documentation
└── SECURITY.md
```

## 🚀 Getting Started

### Prerequisites
- Node.js v20 or higher (tested on v24)
- PostgreSQL 18
- npm 10 or higher

### 1. Clone and install
```bash
git clone https://github.com/muhammadachar435/DonorHub.git
cd DonorHub
npm install
```

### 2. Create the database
```bash
createdb -U postgres donornexa
psql -U postgres -d donornexa -f sql/schema.sql
psql -U postgres -d donornexa -f sql/seed.sql
```

### 3. Configure environment variables
Create `server/.env`:
```env
NODE_ENV=development
PORT=5000
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/donornexa
SESSION_SECRET=replace_with_a_long_random_string_16plus_chars
CLIENT_URL=http://localhost:5173
TZ=Asia/Karachi
```

> The server refuses to start if `DATABASE_URL` is missing or `SESSION_SECRET` is shorter than 16 characters.

### 4. Run the app
```bash
# Terminal 1: backend (http://localhost:5000)
npm --prefix server run dev

# Terminal 2: frontend (http://localhost:5173)
npm run dev:client
```

Health check: `GET http://localhost:5000/api/health`

## 🔑 Demo Accounts

All seeded accounts use the password `Password@123` (development only, never use in production).

| Role | Email |
|---|---|
| Admin | `admin@donornexa.pk` |
| Verified Hospital (Karachi) | `emergency@akuh.edu.pk` |
| Verified Hospital (Lahore) | `bloodbank@skm.org.pk` |
| Pending Hospital (Quetta) | `emergency@sandeman.gob.pk` |
| Donor (O+) | `ali.o_pos@gmail.com` |
| Donor (O-) | `zainab.o_neg@gmail.com` |
| Blocked Donor | `adeel.ab_neg@gmail.com` |

## 🧪 Testing

Server tests run against a separate `donornexa_test` database that is reset automatically.

```bash
# Backend: 14 files, 106 tests
cd server && npm test

# Frontend component tests
cd client && npm test

# End-to-end (Playwright)
npx playwright test

# Lint and security audit
npm run lint --prefix server
npm audit
```

## 🔒 Security Highlights (OWASP Top 10 2021)

- Parameterised SQL everywhere, with whitelisted `ORDER BY` columns
- CSRF check runs **before** Multer writes any file to disk
- Session regeneration on login, HttpOnly + SameSite cookies, remember-me tokens stored as SHA-256 hashes
- Login limited to 5 attempts per 15 minutes per IP
- Private licence PDFs stored outside the web root, served only to authorized roles
- Constant-time login responses to prevent email enumeration
- Tenant-scoped queries returning 404 to prevent cross-hospital IDOR

See [`SECURITY.md`](SECURITY.md) for the full control mapping.

## 🗺️ Roadmap

- SMS / WhatsApp alerts for critical requests
- PostGIS distance-based matching instead of city/province granularity
- S3/MinIO object storage and WebSocket/SSE notifications
- Full Urdu RTL layout across all portals

## ⚠️ Known Limitations

- Matching uses city/province granularity, not GPS distance
- Notifications are in-app only (polled every 30 seconds)
- Uploads are stored on local disk
- Urdu translation covers public navigation and login flows only

## 📄 Academic Context

Built as a Web Engineering **Complex Engineering Problem (CEP)** capstone for the Department of Computer Science & Software Engineering, Pakistan (Session 2026).

## 👤 Author

**Muhammad Aachar**
GitHub: [@muhammadachar435](https://github.com/muhammadachar435)

## 📜 License

This project is for academic and educational purposes. Add a license of your choice (for example MIT) before public reuse.
