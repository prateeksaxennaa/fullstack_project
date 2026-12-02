# CLAUDE.md — TechNova Payroll & HR Management System

> **For AI Coding Assistants:** Read this file before modifying any code. All facts below are verified against the actual codebase (`fullstack_project/`). Supplementary deep-dives live in `docs/`.

---

## 1. Project Overview & Current Development Status

**TechNova Payroll & HR Management System** is a third-year B.Tech (CS1237) MERN stack web application for centralizing **Employee Management**, **Daily Attendance**, **Leave Management**, **Monthly Payroll**, and **Printable Payslips** with **HTTP-only JWT cookie authentication**, **Role-Based Access Control (RBAC)** (`admin` and `employee`), **HMAC CSRF protection**, **Socket.IO real-time notifications**, **API caching (`node-cache`)**, **rate limiting (`express-rate-limit`)**, and the **TechNova Live Control Panel (`LiveFooter`)**.

- **Verified Backend Endpoints:** **29 REST endpoints** across `/api/health`, `/api/auth`, `/api/employees`, `/api/attendance`, `/api/leaves`, and `/api/payroll`, plus authenticated Socket.IO events.
- **Verified MongoDB Collections:** **5 collections** (`users`, `attendances`, `leaves`, `payrolls`, `counters`).
- **Verification Status:**
  - Backend Jest + Supertest + Socket.IO suite: **3 suites, 12 tests passed (`76.89%` stmt / `77.28%` line coverage)** against isolated `payroll_hr_test` DB.
  - Frontend Vite production build: **`npm run build` passed (`146` modules, `469ms`)**.
  - Live browser automation: Chrome DevTools MCP could not attach (`DevToolsActivePort` missing); manual browser walkthrough pending in `docs/final-checklist.md`.
  - Live cloud deployment (Vercel, Render, MongoDB Atlas, Managed Redis) & presentation slides PDF: **Pending user action / external accounts**.
  - Local Redis (`redis-server`) is not installed and no `REDIS_URL` is configured, so **the verified `node-cache` implementation is intentionally preserved**.

---

## 2. Complete Technology Stack

- **Frontend:** React `18.3.1`, Vite `^5.4.11` (`5.4.21`), React Router DOM `^6.28.0` (`6.30.6`: `BrowserRouter`, `NavLink`, `Link`, `useParams`, `useNavigate`, `useLocation`), Axios `^1.7.7` (`1.21.1` with `withCredentials: true` + `X-CSRF-Token` interceptor), `socket.io-client` `4.8.4`, React Context API (`AuthContext`, `SocketContext`), Plain CSS (Flexbox, Grid, 3D mechanical keycaps, responsive mobile drawer, `@media print`).
- **Backend:** Node.js (`>=20.0.0`, tested on `v26.11.1`), Express `^4.21.1` (`4.22.3`), `socket.io` `4.8.4`, `express-validator` `^7.3.2`, `dotenv` `^16.4.5` (`16.6.1`), `nodemon` `^3.1.7` (`3.1.14`).
- **Database:** MongoDB + Mongoose `^8.8.1` (`8.24.11`) (`users`, `attendances`, `leaves`, `payrolls`, `counters`).
- **Auth & Security:** `bcrypt` `5.1.1`, `jsonwebtoken` `^9.0.2` (`9.0.3`, HTTP-only cookies), `cookie-parser` `1.4.7`, `helmet` `8.3.0`, `cors` `^2.8.5` (`2.8.6`), custom HMAC CSRF (`server/middleware/csrf.js`), NoSQL key sanitizer (`server/middleware/sanitize.js`), `express-rate-limit` `8.7.5`.
- **Advanced Features:** `node-cache` `5.1.2`, `Socket.IO`, `express-rate-limit`, Jest (`30.5.2`) + Supertest (`7.3.2`).

---

## 3. Directory Structure

```text
fullstack_project/
├── .gitignore
├── CLAUDE.md                           # Central AI context (this file)
├── README.md                           # Setup, APIs, architecture, deployment & team guide
├── docs/
│   ├── architecture.md                 # 3-tier REST + Socket.IO Mermaid diagram
│   ├── database.md                     # 5-collection ERD & index integrity notes
│   ├── mern-topics.md                  # 26-category academic MERN mapping + LiveFooter viva Q&A
│   ├── testing.md                      # Jest + Supertest + Socket.IO test guide
│   ├── demo-script.md                  # 10–12 min 3-student live demo sequence
│   ├── final-checklist.md              # Remaining submission, deployment & Redis migration tasks
│   ├── presentation-outline.md         # Presentation split & walkthrough notes
│   └── project-analysis/               # Initial repository audit snapshots
├── server/
│   ├── .env.example                    # PORT=5001, JWT_SECRET, rate limits, cache TTL
│   ├── app.js                          # Express app + middleware pipeline (testable without listen)
│   ├── server.js                       # Env validation, http.createServer(app), initSocket(), DB boot
│   ├── seed.js                         # Idempotent demo seeder (4 users, attendance, leaves, payroll)
│   ├── jest.config.js                  # Jest test & coverage config
│   ├── config/                         # cache.js, db.js, env.js, leavePolicy.js, socket.js
│   ├── controllers/                    # auth, employee, attendance, leave, payroll, health
│   ├── middleware/                     # auth.js, csrf.js, errorHandler.js, rateLimiter.js, sanitize.js
│   ├── models/                         # User.js, Attendance.js, Leave.js, Payroll.js, Counter.js
│   ├── routes/                         # auth.js, employees.js, attendance.js, leaves.js, payroll.js
│   ├── utils/                          # dateUtils.js, idGenerator.js, regexUtils.js
│   └── tests/                          # testHelper.js + 3 Supertest/Socket.IO integration suites
└── client/
    ├── .env.example                    # VITE_API_URL=http://localhost:5001/api
    ├── vercel.json                     # SPA route refresh rewrite
    ├── vite.config.js                  # Port 5173 + /api proxy -> localhost:5001
    └── src/
        ├── App.jsx / main.jsx / api.js / style.css
        ├── context/                    # AuthContext.jsx, SocketContext.jsx (exposes socketConnected)
        ├── utils/                      # formatters.js
        ├── components/                 # ConfirmModal, Layout, LiveFooter (+ LiveFooter.css), NotificationBanner, Pagination, PayslipModal, ProtectedRoute, StatusBadge
        └── pages/                      # Login, Register, 6 Admin pages (incl. AdminEmployeeDetail), 4 Employee pages
```

---

## 4. Key Component & Module Highlights

- **`client/src/components/LiveFooter.jsx` & `LiveFooter.css`:**
  - Rendered once inside `Layout.jsx` (absent on `/login` and `/register`, hidden on `@media print`).
  - **Left:** Live IST `HH:MM:SS` clock (`setInterval` 1000ms isolated inside `LiveFooter` with `clearInterval` cleanup, `tabular-nums`, `aria-hidden="true"`) + `ROLE: ADMIN` / `ROLE: EMPLOYEE`.
  - **Center:** Two-row Swiss neo-brutalist 3D mechanical keycaps (`Overview` + `Esc` `ConfirmModal` logout in Row 1; role-specific `<Link>` keycaps in Row 2 with `useLocation()` `aria-current="page"` highlighting across nested routes like `/admin/employees/:id`). Physical `Escape` key is intentionally not bound to logout.
  - **Right:** `/api/health` status pill polled every 60s when tab is visible (with `AbortController` + overlap guard), `user.name · user.employeeId` (no sensitive IDs/secrets), and `LIVE: CONNECTED / DISCONNECTED` reusing `useSocket().socketConnected`.
- **`server/config/socket.js` & `client/src/context/SocketContext.jsx`:**
  - Cookie-authenticated private `user:<id>` and `role:admin` rooms (`transports: ['polling', 'websocket']` on client for proxy compatibility), `disconnectUserSockets()` called on employee deactivation and logout, emitting `leave:updated`, `payroll:generated`, and `leave:created`.
- **Core Backend Guards (`app.js`, `idGenerator.js`, `errorHandler.js`, `csrf.js`, `controllers/*.js`):**
  - Atomic `Counter` (`EMPxxx`), HMAC `X-CSRF-Token` verification, `sanitizeInput`, `loginLimiter` + `registerLimiter`, `node-cache` (`X-Cache: HIT/MISS` + invalidation), pending activation on `/register` (`isActive: false`), atomic check-out & leave review, year-boundary leave checks, `workingDays <= daysInMonth`, and immutable `Payroll` snapshots.

---

## 5. API Summary (29 Endpoints)

| Group | Endpoints |
| :--- | :--- |
| **Health** | `GET /api/health` |
| **Auth** | `GET /api/auth/csrf-token`, `POST /api/auth/register` (`registerLimiter`), `POST /api/auth/login` (`loginLimiter`), `POST /api/auth/logout`, `GET /api/auth/me` (`protect`) |
| **Employees (Admin)** | `GET /api/employees/options`, `GET /api/employees`, `GET /api/employees/:id`, `POST /api/employees`, `PUT /api/employees/:id/activate`, `PUT /api/employees/:id`, `DELETE /api/employees/:id` |
| **Attendance** | `POST /api/attendance/check-in`, `POST /api/attendance/check-out`, `GET /api/attendance/my`, `GET /api/attendance/my/today`, `GET /api/attendance` (Admin) |
| **Leaves** | `POST /api/leaves`, `GET /api/leaves/my`, `GET /api/leaves/my/balance`, `DELETE /api/leaves/:id`, `GET /api/leaves` (Admin), `PUT /api/leaves/:id/status` (Admin) |
| **Payroll** | `POST /api/payroll/preview` (Admin), `POST /api/payroll/generate` (Admin), `GET /api/payroll/my`, `GET /api/payroll` (Admin), `GET /api/payroll/:id` (Admin or owner) |

---

## 6. Dependency Audit Status & Known Limitations

- **Server (`npm audit --omit=dev`):** `tar <= 8.0.1` (`high`/`critical`, transitive via `@mapbox/node-pre-gyp` in `bcrypt@5.1.1`) — install-time tarball extraction only, zero HTTP runtime exposure (`bcrypt@6` is a major upgrade). Dev-only `nodemon`, `jest`, `glob`, `minimatch`, and test-only `socket.io-client` (`ws`) advisories do not ship to production.
- **Client (`npm audit`):** `react-router-dom@6.30.6` (`react-router` SSR/open-redirect/ReDoS advisories — requires SemVer major `v7`, SSR is unused and routes are hardcoded), `ws` via `socket.io-client@4.8.4` (browser uses native `WebSocket`), and dev-only `vite@5.4.21` / `esbuild` (`vite@8` major upgrade).
- **Redis & Rate Limit:** `node-cache` stays active until managed Redis (`REDIS_URL`) is provisioned; `express-rate-limit` is single-instance in-memory.

---

## 7. CS1237 University Compliance Status

| Requirement | Status | Notes |
| :--- | :--- | :--- |
| React SPA, Router, Protected Routes, Context API, Reusable Components, Validation, States, Responsive UI | **Complete and verified** | Includes `LiveFooter`, `useParams`, `useNavigate`, `useLocation`, `React.memo`, `useMemo`, `useCallback` |
| Node/Express REST APIs, Methods/Status Codes, Organized Folders, Server Validation, Error Handler | **Complete and verified** | 29 endpoints; `400/401/403/404/409/429/500` handled cleanly |
| >=3 Related MongoDB Collections, Mongoose Validation, CRUD, Pagination/Search/Filter | **Complete and verified** | 5 collections (`users`, `attendances`, `leaves`, `payrolls`, `counters`) |
| `bcrypt`, JWT, >=2 Roles, RBAC, Env Security, CORS, Helmet, CSRF | **Complete and verified** | Startup env validation, `HttpOnly` cookies, HMAC CSRF, key sanitizer |
| >=2 Meaningful Advanced Features | **Complete and verified** | `express-rate-limit`, `node-cache`, `Socket.IO`, Jest/Supertest (`76.89%` stmt coverage); Redis optional/deferred |
| README, Architecture, Database & Topic Docs | **Complete and verified** | `README.md`, `CLAUDE.md`, `docs/architecture.md`, `docs/database.md`, `docs/mern-topics.md`, `docs/testing.md`, `docs/demo-script.md`, `docs/final-checklist.md` |
| Deployed Frontend (Vercel), Backend (Render), MongoDB Atlas | **Requires user action** | Build/config ready (`vercel.json`, `engines`); requires user hosting accounts |
| Presentation PDF inside `docs/` | **Missing** | Demo script & outline ready; slides PDF not yet exported |
| Meaningful Contributions from All 3 Team Members | **Partially implemented** | Git history currently shows 2 commits by 1 contributor |

---

## 8. Commands & Instructions for Future AI Assistants

```bash
# Seed synthetic demo accounts, attendance, leaves & payroll
cd server && npm run seed

# Run backend (http://localhost:5001) and frontend (http://localhost:5173)
cd server && npm run dev
cd client && npm run dev

# Run backend Jest + Supertest + Socket.IO suite (isolated payroll_hr_test DB)
cd server && npm test

# Build frontend production bundle
cd client && npm run build
```

### Rules for Future AI Assistants
1. **Read `CLAUDE.md` and `docs/` first** before modifying code.
2. **Keep conventions:** CommonJS in `server/`, ESM in `client/`, `api.js` (`withCredentials: true` + CSRF) for all frontend requests, `Asia/Kolkata` strings for calendar dates, scoped `.tlf-*` classes inside `LiveFooter.css`.
3. **Security & Data Integrity:** Never store JWTs in `localStorage`, never expose `.env` secrets, never weaken CSRF/RBAC/`isActive` checks, never alter `Payroll` snapshots, never bind physical `Escape` to logout, and register static Express routes (`/options`, `/my`) before `/:id`.
4. **Verify after edits:** Run `cd server && npm test` and `cd client && npm run build` after changes.
