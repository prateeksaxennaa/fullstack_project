# Security Audit, Code Quality Review, Compliance & Roadmap

This supplementary document contains the full security audit, code-quality findings, provisional semester project compliance audit, and phased completion roadmap for **TechNova Payroll & HR Management System**.

---

## 1. Security Audit (Verified Controls & Gaps)

### 1.1 Implemented Security Controls (Verified in Source)
- **Password Hashing**: `bcrypt.hash(password, 10)` in `server/controllers/authController.js` (L80), `server/controllers/employeeController.js` (L142, L222), and `server/seed.js` (L15, L37); verified via `bcrypt.compare()` on login (`authController.js:133`).
- **HTTP-Only JWT Cookies**: `sendTokenCookie()` (`authController.js:37–44`) signs `{ id, role }` with `JWT_SECRET` (`expiresIn: '7d'`) and sets `httpOnly: true`, `secure: isProduction`, `sameSite: isProduction ? 'none' : 'lax'`.
- **RBAC & Account Status Enforcement**: `protect` (`server/middleware/auth.js:5–31`) validates JWT signature/expiry, strips `password`, and rejects `isActive: false` with `403`. `adminOnly` (`auth.js:34–39`) enforces `role === 'admin'`.
- **Privilege Escalation Prevention**: `registerUser()` (`authController.js:84–97`) ignores any client-provided `role` or salary fields and forces `role: 'employee'` and `0` salary.
- **Object-Level Authorization (IDOR Guard)**: `GET /api/payroll/:id` (`payrollController.js:303–312`) checks `ownerId === req.user._id.toString()` for non-admin users. `/my` endpoints derive `req.user._id` exclusively from the verified JWT.
- **Security Headers & CORS**: `helmet()` (`server.js:21`) and `cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true, exposedHeaders: ['X-Cache'] })` (`server.js:22–28`).
- **Rate Limiting**: `loginLimiter` (`server/middleware/rateLimiter.js`) caps `POST /api/auth/login` at 5 requests per 60s per IP (`429`).
- **Input Validation & ReDoS Mitigation**: `express-validator` chains on routes + `escapeRegex()` (`employeeController.js:7–9`, `attendanceController.js:15–17`) + `mongoose.Types.ObjectId.isValid()` checks.

### 1.2 Security Vulnerabilities & Missing Measures

| Severity | Issue | Location | Explanation & Impact | Recommended Fix |
| :--- | :--- | :--- | :--- | :--- |
| **High** | No CSRF protection on cookie-authenticated endpoints | `server/server.js`, `server/controllers/authController.js:26–34` | Production uses `sameSite: 'none'` + `secure: true` across Vercel & Render with no CSRF token or strict Origin check. Malicious third-party sites could trigger state-changing requests (`POST /api/leaves`, `POST /api/payroll/generate`) if the user has an active session cookie. | Add double-submit CSRF token / custom header (`X-Requested-With` + strict `Origin` middleware) or switch to same-site custom domain / short-lived Bearer + refresh cookie pattern. |
| **Medium** | Missing `app.set('trust proxy', 1)` for Render | `server/server.js`, `server/middleware/rateLimiter.js` | Behind Render's reverse proxy, `express-rate-limit` reads the proxy IP instead of client IP (sharing one 5/min bucket across all users, or throwing `ERR_ERL_UNEXPECTED_X_FORWARDED_FOR` in `express-rate-limit` v8). | Set `app.set('trust proxy', 1)` in `server.js` when running behind Render/reverse proxies. |
| **Medium** | No startup validation for `JWT_SECRET` / `MONGO_URI` | `server/server.js`, `server/controllers/authController.js:40` | If `JWT_SECRET` is omitted from `.env`, the server boots normally and crashes at runtime (`500`) only when someone logs in or registers. `.env.example` also ships a weak placeholder string. | Validate required env vars (`MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`) at startup and fail fast if missing or trivially weak in `production`. |
| **Medium** | Public `POST /api/auth/register` lacks rate limiting | `server/routes/auth.js:15–25` | Unlike `/login`, `/register` has no rate limiter, enabling automated spam employee account creation and cache thrashing (`clearEmployeeCache()`). | Apply a registration rate limiter (e.g., 5–10 signups per IP per hour). |
| **Medium** | No self-service password change & weak password policy (`min: 6`) | `server/routes/auth.js:20`, `server/routes/employees.js:44`, `server/controllers/authController.js` | Users cannot change their own password, passwords only enforce length `>= 6`, and there is no token revocation (`tokenVersion`) when an Admin resets an employee's password. | Add `PUT /api/auth/password`, stronger password rules, and a `tokenVersion` claim checked in `protect`. |
| **Low** | No `express-mongo-sanitize` or explicit body size limit | `server/server.js:29` | While current controllers destructure specific fields and `express-validator` checks types, adding `express-mongo-sanitize` and `express.json({ limit: '50kb' })` adds defense-in-depth against `$` operator injection and oversized payloads. | Add `express.json({ limit: '50kb' })` and sanitize query/body keys starting with `$` or `.`. |
| **Low** | Predictable seeded credentials & visible demo box | `server/seed.js`, `client/src/pages/Login.jsx:95–102` | Acceptable for academic viva demo, but unsafe if left enabled in a real production deployment. | Guard `seed.js` / demo box behind `NODE_ENV !== 'production'` or env-configured passwords for production. |

---

## 2. Code Quality & Project Audit (Do Not Fix Yet)

### Critical Priority
*(None — core CRUD, auth, and payroll flows execute cleanly once port `5001` is used.)*

### High Priority

1. **Non-atomic `generateEmployeeId()` race condition & full-collection scan**
   - **Location**: `server/controllers/authController.js:47–62`, `server/controllers/employeeController.js:18–33`
   - **Explanation**: Both files duplicate `User.find({}, 'employeeId')` to compute `maxNumber + 1` in JS. Two concurrent signups/creations read the same `maxNumber`, attempt to insert the same `EMPxxx`, and one crashes with MongoDB `E11000` (not caught in `registerUser` or `createEmployee`, returning `500`).
   - **Impact**: Fails under concurrent requests and degrades as `users` grows.
   - **Recommended Solution**: Extract a shared helper using an atomic `Counter` collection (`findOneAndUpdate(..., { $inc: { seq: 1 } }, { upsert: true, new: true })`).

2. **`errorHandler.js` returns HTTP `500` for Mongoose `CastError` / `ValidationError` / duplicate keys**
   - **Location**: `server/middleware/errorHandler.js:9–15`
   - **Explanation**: Checks only `res.statusCode !== 200`; unhandled Mongoose errors hit `errorHandler` with `res.statusCode === 200`, producing `500` with raw Mongoose internals.
   - **Impact**: Poor API error semantics and noisy 500s on edge cases.
   - **Recommended Solution**: Explicitly map `err.name === 'ValidationError'` (`400`), `err.name === 'CastError'` (`400`), and `err.code === 11000` (`409`) inside `errorHandler`.

3. **Default port `5000` conflicts with macOS Control Center (AirPlay Receiver)**
   - **Location**: `README.md:50, 68, 268` (while working tree of `server/server.js`, `server/.env.example`, `client/vite.config.js`, `client/.env.example` was updated locally to `5001`)
   - **Explanation**: On macOS, AirPlay Receiver binds `*:5000`, crashing `nodemon` (`EADDRINUSE`) and intercepting login requests.
   - **Impact**: Immediate local startup failure on macOS and mismatch between `README.md` (`5000`) and working tree (`5001`).
   - **Recommended Solution**: Standardize on `5001` across `README.md` (or add a port conflict note) and commit the port update cleanly when ready.

### Medium Priority

4. **Pending leave applications bypass annual balance cap until Admin approval**
   - **Location**: `server/controllers/leaveController.js:36–73, 114–123`
   - **Explanation**: `calculateEmployeeLeaveBalances()` only counts `status: 'approved'`. An employee with 12 Casual Leave days can submit multiple non-overlapping `pending` requests summing to >12 days.
   - **Impact**: Employees can flood Admin with requests that fail at approval time.
   - **Recommended Solution**: Track `pending` days separately or enforce `used + pending + requested <= allowance` on `applyLeave`.

5. **Multi-year leave requests check only `startDate` year's balance**
   - **Location**: `server/controllers/leaveController.js:115–123`
   - **Explanation**: A leave from `2026-12-30` to `2027-01-02` (`4` days) checks all `4` days solely against `2026` balance instead of splitting `2` days in `2026` and `2` days in `2027`.
   - **Impact**: Incorrect balance rejection/approval for year-boundary leaves.
   - **Recommended Solution**: Split year-spanning ranges per calendar year (matching the clamping already done in `calculateEmployeeLeaveBalances`).

6. **Admin cannot view or reactivate deactivated employees**
   - **Location**: `server/controllers/employeeController.js:52, 168–231`, `client/src/pages/AdminEmployees.jsx`
   - **Explanation**: `getEmployees()` hardcodes `isActive: true`, and `updateEmployee()` ignores `isActive`. Deactivating an employee hides them from the UI permanently with no reactivation path.
   - **Impact**: Accidental deactivation requires direct MongoDB intervention to undo.
   - **Recommended Solution**: Add `?status=active|inactive|all` filter on `GET /api/employees` and a `PUT /api/employees/:id/reactivate` (or status toggle) endpoint.

7. **Payroll employee dropdown capped at 100 & `workingDays` defaults to `30`**
   - **Location**: `client/src/pages/AdminPayroll.jsx:31, 50`
   - **Explanation**: `loadEmployees()` fetches `/employees?limit=100` (truncating organizations >100 employees) and hardcodes `workingDays: '30'` regardless of month length (`28`/`29`/`30`/`31`) or actual `Attendance` logs.
   - **Impact**: Missing employees above 100 and manual working-days adjustment required for February/31-day months.
   - **Recommended Solution**: Add a dedicated lightweight `GET /api/employees/options` (or paginate/search selector) and auto-compute calendar days for the selected `month`/`year`.

8. **Browser timezone vs IST mismatch in `AdminDashboard` & `EmployeeLeaves`**
   - **Location**: `client/src/pages/AdminDashboard.jsx:38–40`, `client/src/pages/EmployeeLeaves.jsx:23`
   - **Explanation**: `currentMonth`/`currentYear` and initial `balanceYear` use browser local `new Date()` instead of `Asia/Kolkata`, while `today` uses `getKolkataDateString()`.
   - **Impact**: Near midnight on month/year boundaries outside IST, dashboard queries wrong month/year.
   - **Recommended Solution**: Derive month/year from `getKolkataDateString()`.

9. **Extensive utility and UI duplication across backend and frontend**
   - **Locations**:
     - `generateEmployeeId` (`authController.js`, `employeeController.js`)
     - `getKolkataDateString` (5 files: `attendanceController.js`, `leaveController.js`, `AdminDashboard.jsx`, `EmployeeAttendance.jsx`, `EmployeeLeaves.jsx`)
     - `calculateInclusiveDays` (`leaveController.js`, `payrollController.js`)
     - `escapeRegex` (`employeeController.js`, `attendanceController.js`)
     - `formatTime` (4 pages), `getWorkingHoursLabel` (2 pages), `formatStatusLabel` (2 pages), pagination bar JSX (4 admin pages).
   - **Impact**: Maintenance drift if timezone, formatting, or pagination logic changes.
   - **Recommended Solution**: Create `server/utils/dateUtils.js`, `server/utils/idGenerator.js`, `client/src/utils/formatters.js`, and `client/src/components/Pagination.jsx`.

10. **Zero automated tests (`server/` and `client/`)**
    - **Location**: `server/package.json`, `client/package.json`
    - **Explanation**: No unit, integration, or UI tests exist.
    - **Impact**: Regressions in payroll math, unpaid leave clamping, RBAC, or overlap checks can go undetected.
    - **Recommended Solution**: Add Jest + Supertest + `mongodb-memory-server` for backend APIs and Vitest + React Testing Library for frontend components.

### Low Priority

11. **Unused `client/src/context/.gitkeep` file**: Leftover scaffolding file can be removed.
12. **`EmployeeDashboard` receives `user` via prop instead of `useAuth()`** (`App.jsx:100`, `EmployeeDashboard.jsx:20`), inconsistent with `Layout.jsx`.
13. **Missing database index on `Leave` queries** (`server/models/Leave.js` has no index on `{ employeeId: 1, status: 1 }` or `{ status: 1, createdAt: -1 }`).
14. **Unbounded `/my` endpoints** (`GET /api/attendance/my`, `GET /api/leaves/my`, `GET /api/payroll/my` return all records without pagination; `AdminDashboard` & `EmployeeDashboard` fetch extra payloads just for counts).
15. **`README.md` contains placeholder team rows** (`README.md:249–253`) and `git log` shows only one contributor (`prateeksaxena1`) across 2 commits.
16. **Inconsistent `client/.env` vs Vite proxy**: Local `client/.env` sets `VITE_API_URL=http://localhost:5001/api`, bypassing Vite's `/api` proxy (`vite.config.js`). Works on `http://localhost:5173`, but fails CORS if accessed via `http://127.0.0.1:5173`.
17. **Missing `Payroll.netSalary` schema `min: 0`** (`Payroll.js:80–83` omits `min: 0`, relying solely on controller validation).

---

## 3. Semester Project Requirement Audit (Provisional Checklist)

> **Note**: No official university assignment/rubric PDF or document was found in the workspace (`docs/` contains only `architecture.md`, `database.md`, and `presentation-outline.md`). Therefore, the checklist below is audited against the **user-provided provisional requirements**.

| Requirement | Status | Evidence | Relevant File(s) | Missing Work | Priority |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Complete MERN stack application | **Met** | MongoDB, Express, React 18, Node.js fully wired | `server/server.js`, `client/src/App.jsx` | None | — |
| React single-page application | **Met** | Vite + React 18 SPA mounted on `#root` | `client/index.html`, `client/src/main.jsx` | None | — |
| Reusable React components | **Met** | `Layout`, `ProtectedRoute`, `ConfirmModal`, `PayslipModal` | `client/src/components/*.jsx` | Could extract `Pagination` & `StatusBadge` | Low |
| React Router & protected routes | **Met** | `BrowserRouter`, `Routes`, `ProtectedRoute` with role checks | `client/src/App.jsx`, `ProtectedRoute.jsx` | None | — |
| Context API, Redux Toolkit or Zustand | **Met** | `AuthContext` (`AuthProvider` + `useAuth`) | `client/src/context/AuthContext.jsx` | None | — |
| Client-side validation | **Met** | Custom JS validation on Login, Register, Employee form, Leaves, Payroll | `Login.jsx`, `Register.jsx`, `AdminEmployees.jsx`, `EmployeeLeaves.jsx`, `AdminPayroll.jsx` | None | — |
| Responsive UI | **Met** | Breakpoints at `1100px` and `768px`, mobile drawer, `.table-wrap` | `client/src/style.css:830–873` | None | — |
| Loading, empty & error states | **Met** | `.loading-state`, `.empty-state`, `.alert-error`, `.alert-success` across all pages | `client/src/pages/*.jsx` | None | — |
| Node.js & Express.js backend | **Met** | Modular Express 4 app on Node.js | `server/server.js` | None | — |
| RESTful APIs | **Met** | 21 resource endpoints across auth, employees, attendance, leaves, payroll | `server/routes/*.js` | None | — |
| Correct HTTP methods & status codes | **Met** | `GET/POST/PUT/DELETE` + `200/201/400/401/403/404/429/500` | `server/controllers/*.js` | Improve Mongoose error mapping in `errorHandler.js` | Medium |
| Organized routes, controllers, models & middleware | **Met** | Clean separation into `routes/`, `controllers/`, `models/`, `middleware/`, `config/` | `server/*` | Extract shared `utils/` | Low |
| Server-side validation | **Met** | `express-validator` chains + controller date/ObjectId/business checks | `server/routes/*.js`, `server/controllers/*.js` | None | — |
| Centralized error handling | **Met** | `notFound` and `errorHandler` mounted last in `server.js` | `server/middleware/errorHandler.js` | Handle `CastError`/`ValidationError`/`11000` | Medium |
| MongoDB & Mongoose | **Met** | Mongoose 8 schemas, indexes, `.populate()` | `server/config/db.js`, `server/models/*.js` | Add indexes on `Leave` | Low |
| Minimum 3 related collections | **Met** | 4 related collections (`users`, `attendances`, `leaves`, `payrolls`) | `server/models/*.js` | None | — |
| Complete CRUD operations | **Met** | Employee full CRUD (soft delete) + Create/Read/Update across Attendance, Leaves, Payroll | `employeeController.js`, `leaveController.js`, etc. | Optional leave cancel / employee reactivate | Low |
| Pagination, searching & filtering | **Met** | Pagination on all 4 admin tables; search on Employees & Attendance; filters on Dept/Date/Status/Month/Year | `employeeController.js`, `attendanceController.js`, `leaveController.js`, `payrollController.js` | Search on AdminLeaves/AdminPayroll | Low |
| Minimum 2 user roles | **Met** | `admin` and `employee` roles with separate portals | `User.js`, `auth.js`, `App.jsx` | None | — |
| bcrypt password hashing | **Met** | `bcrypt.hash(..., 10)` and `bcrypt.compare` | `authController.js`, `employeeController.js`, `seed.js` | None | — |
| JWT authentication | **Met** | `jsonwebtoken` signed & verified via HTTP-only cookies | `authController.js`, `middleware/auth.js` | None | — |
| Role-based access control | **Met** | `protect`, `adminOnly`, `getPayrollById` ownership check, `ProtectedRoute` | `server/middleware/auth.js`, `ProtectedRoute.jsx` | None | — |
| Secure environment variables | **Partial** | `.env` gitignored; `.env.example` provided | `.gitignore`, `server/.env.example`, `client/.env.example` | Add startup validation for `JWT_SECRET`/`MONGO_URI`; align port `5001` in README | Medium |
| CORS & Helmet | **Met** | `helmet()` + credentialed `cors()` with `exposedHeaders: ['X-Cache']` | `server/server.js:21–28` | Add `trust proxy` & CSRF mitigation for prod | High |
| Minimum 2 meaningful advanced features | **Met** | (1) `express-rate-limit` on login (`rateLimiter.js`), (2) `node-cache` + `X-Cache` + invalidation (`cache.js`) | `rateLimiter.js`, `cache.js`, `employeeController.js` | Add `trust proxy` before Render deploy | Medium |
| Frontend deployment | **Not Verified** | Vite build script & Vercel instructions exist in README | `README.md:278–283`, `client/package.json` | Deploy to Vercel and record live URL | High |
| Backend deployment | **Not Verified** | `npm start` & Render instructions exist in README | `README.md:263–276`, `server/package.json` | Deploy to Render and verify cookie auth over HTTPS | High |
| MongoDB Atlas | **Not Verified** | Local MongoDB used currently; Atlas URI documented in README | `README.md:259–262` | Provision Atlas cluster & seed Admin account | High |
| Proper README documentation | **Partial** | Detailed 288-line README with diagrams & API docs | `README.md` | Update team member placeholders (L249–253) & port notes | Medium |
| GitHub repository & meaningful team contributions | **Partial** | Git repo with `origin` remote exists, but only 2 commits from 1 author (`prateeksaxena1`) | `.git` history | Team members should contribute/commit their modules & update `README.md` | High |

---

## 4. Practical Project Completion Roadmap

### Phase 1: Fix Existing Foundation
- Standardize backend port (`5001` on macOS or document AirPlay Receiver port `5000` conflict in `README.md`) and align `server/.env.example`, `client/.env.example`, `server.js`, and `vite.config.js`.
- Replace duplicated `generateEmployeeId()` with an atomic `Counter` collection helper (`server/utils/idGenerator.js`).
- Centralize duplicated helpers (`getKolkataDateString`, `calculateInclusiveDays`, `escapeRegex`, frontend formatters, `Pagination` component).
- Improve `errorHandler.js` to return `400`/`409` on Mongoose `ValidationError`, `CastError`, and duplicate key (`11000`).

### Phase 2: Complete Core Functionality
- Fix pending leave balance over-application and year-boundary balance splitting in `leaveController.js`.
- Add inactive employee filter (`?status=active|inactive|all`) and employee reactivation endpoint (`PUT /api/employees/:id/reactivate`).
- Add employee self-service leave cancellation (`DELETE /api/leaves/:id` while `pending`) and password change (`PUT /api/auth/password`).
- Fix `AdminPayroll.jsx` `employees` dropdown limit (`>100`) and auto-populate `workingDays` from calendar month length.

### Phase 3: Complete Authentication and Security
- Add startup env validation (`MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`) so server fails fast when misconfigured.
- Add `app.set('trust proxy', 1)` in `server.js` for Render rate limiting.
- Add rate limiting to `POST /api/auth/register`.
- Implement CSRF protection (or origin/custom-header validation) for production cross-origin `sameSite: 'none'` cookies.
- Add `express.json({ limit: '50kb' })` and `express-mongo-sanitize`.

### Phase 4: Implement Advanced Features (Domain-Fit)
- *(Already present)* Keep `express-rate-limit` and `node-cache`.
- **Recommended domain-fit additions** (only if needed for rubric/viva):
  - **Bulk Monthly Payroll Run & CSV Export**: Generate payroll for all active employees in one click and export monthly payroll register CSV.
  - **Attendance-to-Payroll Integration / Absentee Report**: Surface absent count alongside approved unpaid leaves during payroll preview.
  - **Audit Logging (`winston` or `morgan`)**: Structured HTTP & payroll generation audit logs.

### Phase 5: Improve UI and User Experience
- Remove unused `client/src/context/.gitkeep`.
- Refactor `EmployeeDashboard` to read `user` from `useAuth()`.
- Add search & date-range filters to `AdminLeaves` and employee search to `AdminPayroll`.
- Add a clean 404 page or toast notifications and sync `getKolkataDateString()` month/year in `AdminDashboard` & `EmployeeLeaves`.

### Phase 6: Testing and Optimization
- Add backend integration tests (Jest + Supertest + `mongodb-memory-server`) covering auth/RBAC, employee cache invalidation, attendance once-per-day constraints, leave overlap/balances, and payroll calculation/immutability.
- Add frontend tests (Vitest + React Testing Library) for `Login`, `ProtectedRoute`, `EmployeeLeaves`, and `AdminPayroll`.
- Add MongoDB indexes on `Leave` (`{ employeeId: 1, status: 1 }`, `{ status: 1, createdAt: -1 }`).

### Phase 7: Deployment
- Provision MongoDB Atlas cluster, configure IP allowlist, and run `npm run seed` against Atlas URI.
- Deploy `server/` to Render (`NODE_ENV=production`, `CLIENT_URL`, `JWT_SECRET`, `MONGO_URI`).
- Deploy `client/` to Vercel (`VITE_API_URL=https://<render-url>/api`).
- Verify end-to-end login, HTTP-only cookie persistence, `X-Cache` headers, and payslip PDF print on live HTTPS URLs.

### Phase 8: Documentation and Presentation Preparation
- Fill in real team member names, roll numbers, and module ownership in `README.md:249–253`.
- Ensure all team members have meaningful commits in the GitHub repository.
- Rehearse the 6-step demo in `docs/presentation-outline.md` and review `docs/project-analysis/mern-topics-and-viva.md`.
