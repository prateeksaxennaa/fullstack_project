# File-by-File Inventory & Technical Reference

This supplementary document provides an exhaustive file-by-file breakdown of **TechNova Payroll & HR Management System** (`fullstack_project/`), excluding `node_modules/`, `.git/`, and build output directories.

---

## 1. Root & Documentation Files

| Relative Path | Purpose & Responsibilities | Key Contents / Exports | Relationships | Status |
| :--- | :--- | :--- | :--- | :--- |
| `.gitignore` | Prevents committing secrets, dependencies, build artifacts, and macOS metadata | Ignores `node_modules/`, `.env`, `client/dist/`, `server/.env`, `client/.env`, `.DS_Store` | Governs Git tracking across root, `server/`, and `client/` | Complete |
| `README.md` | Primary project overview, API summary, setup guide, deployment steps | Problem statement, roles, 5 modules, stack, endpoints, Mermaid diagrams, Render/Vercel guide | References `docs/*.md`, `server/.env.example`, `client/.env.example` | Complete (note: still lists port `5000` and placeholder team names at lines 249–253) |
| `docs/architecture.md` | High-level 3-tier MERN architecture documentation | Mermaid flowchart (`Client` -> `Server` -> `DB`) and 6-step request lifecycle | Summarizes `client/src/`, `server/server.js`, middleware, and controllers | Complete |
| `docs/database.md` | Database schema & integrity documentation | Mermaid ERD for 4 collections, index notes (`email`, `employeeId`, `{employeeId, date}`, `{employeeId, month, year}`) | Documents `server/models/*.js` | Complete |
| `docs/presentation-outline.md` | 3-member university viva & live demo script (CS1237) | 6-step demo walkthrough + 5 quick viva answers | Guides faculty presentation across all 5 modules | Complete |

---

## 2. Backend (`server/`)

### 2.1 Entry Point, Seeding, Package & Environment

| Relative Path | Purpose & Responsibilities | Key Functions / Symbols (Line Refs) | Inputs / Outputs | Dependencies & Relationships | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `server/package.json` | Backend manifest & scripts | Scripts: `start` (`node server.js`), `dev` (`nodemon server.js`), `seed` (`node seed.js`) | Defines 11 runtime deps + `nodemon` devDep | Used by `npm` in `server/` | Complete |
| `server/.env.example` | Backend environment variable template | `PORT`, `NODE_ENV`, `CLIENT_URL`, `MONGO_URI`, `JWT_SECRET`, `LOGIN_RATE_LIMIT_WINDOW_MS`, `LOGIN_RATE_LIMIT_MAX`, `EMPLOYEE_CACHE_TTL` | Template copied to `server/.env` | Read by `dotenv` in `server.js` and `seed.js` | Complete (modified to `PORT=5001` in local working tree) |
| `server/server.js` | Express app initialization, middleware stack, route mounting, DB startup | `dotenv.config()` (L16), `helmet()` (L21), `cors()` (L22–28), `express.json()` (L29), `cookieParser()` (L30), `/api/health` (L33), route mounts (L36–40), `notFound` & `errorHandler` (L43–44), `connectDB().then(app.listen)` (L46–52) | HTTP requests -> JSON responses | Imports `config/db`, `healthController`, `errorHandler`, and all 5 route files | Complete (modified to default `PORT \|\| 5001` in working tree) |
| `server/seed.js` | Idempotent CLI script to create demo Admin & Employee accounts | `seedAccounts()` (L9–61) | Reads `MONGO_URI`; writes up to 2 `User` documents (`EMP001`, `EMP002`) | Uses `dotenv`, `bcrypt`, `mongoose`, `config/db`, `models/User` | Complete |

### 2.2 Configuration (`server/config/`)

| Relative Path | Purpose & Responsibilities | Key Functions / Symbols (Line Refs) | Inputs / Outputs | Relationships | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `server/config/db.js` | Connects Mongoose to MongoDB | `connectDB()` (L3–11) | Reads `process.env.MONGO_URI`; exits process (`process.exit(1)`) on connection failure | Called by `server.js` and `seed.js` | Complete |
| `server/config/cache.js` | In-memory cache instance for employee directory | `employeeCache` (`NodeCache` instance, L3–6), `clearEmployeeCache()` (L8–10) | Reads `EMPLOYEE_CACHE_TTL` (default `60s`, `checkperiod: 120s`) | Used by `employeeController.js` and `authController.js` | Complete |
| `server/config/leavePolicy.js` | Central demo annual leave quota configuration | `DEMO_LEAVE_ALLOWANCE` (L3–8), `ALLOWED_LEAVE_TYPES` (L10) | Exports `{ 'Casual Leave': 12, 'Sick Leave': 6, 'Paid Leave': 12, 'Unpaid Leave': null }` | Used by `models/Leave.js`, `routes/leaves.js`, `controllers/leaveController.js` | Complete |

### 2.3 Middleware (`server/middleware/`)

| Relative Path | Purpose & Responsibilities | Key Functions / Symbols (Line Refs) | Inputs / Outputs | Relationships | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `server/middleware/auth.js` | JWT cookie authentication & Admin RBAC guard | `protect(req, res, next)` (L5–31), `adminOnly(req, res, next)` (L34–39) | Reads `req.cookies.token`; verifies with `JWT_SECRET`; queries `User` excluding `-password`; rejects inactive accounts (`403`) and non-admins (`403`) | Mounted on protected routes across `auth.js`, `employees.js`, `attendance.js`, `leaves.js`, `payroll.js` | Complete |
| `server/middleware/rateLimiter.js` | Brute-force protection on login endpoint | `loginLimiter` (L3–11) | Reads `LOGIN_RATE_LIMIT_WINDOW_MS` (default `60000`) & `LOGIN_RATE_LIMIT_MAX` (default `5`); returns `429` JSON on overflow | Mounted only on `POST /api/auth/login` in `routes/auth.js` | Complete |
| `server/middleware/errorHandler.js` | 404 catch-all & centralized Express error response formatter | `notFound(req, res, next)` (L2–6), `errorHandler(err, req, res, next)` (L9–15) | Converts unhandled routes/errors to `{ message, stack? }` JSON (`stack` only in `development`) | Mounted last in `server.js` | Complete (basic status fallback) |

### 2.4 Mongoose Models (`server/models/`)

| Relative Path | Collection | Purpose & Responsibilities | Key Fields & Constraints | Indexes | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `server/models/User.js` | `users` | Stores Admin and Employee accounts, job metadata, salary structure, and active flag | `name`, `email` (unique, lowercase), `password`, `role` (`admin \| employee`), `employeeId` (unique), `department`, `designation`, `joiningDate`, `basicSalary`, `hra`, `otherAllowance` (`min: 0`), `isActive` (`default: true`), `timestamps` | Unique on `email`, unique on `employeeId` | Complete |
| `server/models/Attendance.js` | `attendances` | Stores one daily check-in/check-out record per employee | `employeeId` (ObjectId ref `User`), `date` (`YYYY-MM-DD` string), `checkIn` (Date), `checkOut` (Date, default `null`), `timestamps` | Unique compound `{ employeeId: 1, date: 1 }` (L28) | Complete |
| `server/models/Leave.js` | `leaves` | Stores employee leave applications and admin review metadata | `employeeId` (ObjectId ref `User`), `leaveType` (enum `ALLOWED_LEAVE_TYPES`), `startDate`, `endDate` (`YYYY-MM-DD` strings), `days` (`min: 1`), `reason`, `status` (`pending \| approved \| rejected`), `reviewedBy` (ref `User`), `reviewedAt`, `timestamps` | Default `_id` only | Complete |
| `server/models/Payroll.js` | `payrolls` | Stores immutable monthly salary calculation snapshots | `employeeId` (ref `User`), snapshot strings (`employeeName`, `employeeDepartment`, `employeeDesignation`), `month` (`1..12`), `year`, `basicSalary`, `hra`, `otherAllowance`, `bonus`, `workingDays` (`min: 1`), `unpaidLeaveDays`, `unpaidLeaveDeduction`, `otherDeductions`, `grossSalary`, `netSalary`, `createdBy` (ref `User`), `timestamps` | Unique compound `{ employeeId: 1, month: 1, year: 1 }` (L94) | Complete |

### 2.5 Routes (`server/routes/`)

| Relative Path | Base Mount | Endpoints & Middleware | Controller Target | Status |
| :--- | :--- | :--- | :--- | :--- |
| `server/routes/auth.js` | `/api/auth` | `POST /register` (validator), `POST /login` (`loginLimiter` + validator), `POST /logout`, `GET /me` (`protect`) | `authController.js` | Complete |
| `server/routes/employees.js` | `/api/employees` | `router.use(protect, adminOnly)` (L36); `GET /`, `GET /:id`, `POST /` (`employeeBaseValidation` + `password`), `PUT /:id` (`employeeBaseValidation`), `DELETE /:id` | `employeeController.js` | Complete |
| `server/routes/attendance.js` | `/api/attendance` | `POST /check-in`, `POST /check-out`, `GET /my`, `GET /my/today` (`protect`); `GET /` (`protect`, `adminOnly`, `query('date')` regex validator) | `attendanceController.js` | Complete |
| `server/routes/leaves.js` | `/api/leaves` | `POST /` (`protect` + validator), `GET /my`, `GET /my/balance` (`protect`); `GET /` (`protect`, `adminOnly`), `PUT /:id/status` (`protect`, `adminOnly` + status enum validator) | `leaveController.js` | Complete |
| `server/routes/payroll.js` | `/api/payroll` | `POST /preview` & `POST /generate` (`protect`, `adminOnly`, `payrollValidation`), `GET /my` (`protect`, registered before `/:id`), `GET /` (`protect`, `adminOnly`), `GET /:id` (`protect`) | `payrollController.js` | Complete |

### 2.6 Controllers (`server/controllers/`)

| Relative Path | Responsibilities | Key Functions (Line Refs) | Cross-Module Interactions | Status |
| :--- | :--- | :--- | :--- | :--- |
| `server/controllers/healthController.js` | Reports API + Mongoose connection readiness | `getHealthStatus` (L3–10) | Reads `mongoose.connection.readyState` | Complete |
| `server/controllers/authController.js` | Public employee registration, login, cookie issuance/clearing, `/me` | `formatSafeUser` (L8–23), `getCookieOptions` (L26–34), `sendTokenCookie` (L37–44), `generateEmployeeId` (L47–62), `registerUser` (L65–109), `loginUser` (L112–148), `logoutUser` (L151–159), `getCurrentUser` (L162–164) | Uses `User`, `bcrypt`, `jsonwebtoken`, `clearEmployeeCache()` | Complete |
| `server/controllers/employeeController.js` | Admin CRUD, search/department filter, pagination, `node-cache` management, soft deactivation | `escapeRegex` (L7–9), `formatSafeEmployee` (L11–15), `generateEmployeeId` (L18–33), `getEmployees` (L36–93), `getEmployeeById` (L96–114), `createEmployee` (L117–165), `updateEmployee` (L168–231), `deactivateEmployee` (L234–256) | Uses `User`, `bcrypt`, `employeeCache`, `clearEmployeeCache()` | Complete |
| `server/controllers/attendanceController.js` | Kolkata-day Check-In/Out, working hours computation, personal history, admin overview | `getKolkataDateString` (L6–13), `escapeRegex` (L15–17), `formatWorkingHours` (L19–28), `formatAttendanceRecord` (L30–37), `checkIn` (L40–72), `checkOut` (L75–102), `getMyAttendance` (L105–116), `getMyTodayAttendance` (L119–134), `getAllAttendance` (L137–185) | Uses `Attendance`, `User` | Complete |
| `server/controllers/leaveController.js` | Leave application validation, overlap detection, annual balance calc, admin approval/rejection | `getKolkataDateString` (L6–13), `isValidDateString` (L15–24), `calculateInclusiveDays` (L27–33), `calculateEmployeeLeaveBalances` (L36–73), `applyLeave` (L76–139), `getMyLeaves` (L142–149), `getMyLeaveBalance` (L152–164), `getAllLeaves` (L167–199), `updateLeaveStatus` (L202–251) | Uses `Leave`, `config/leavePolicy` | Complete |
| `server/controllers/payrollController.js` | Unpaid leave month-overlap calculation, payroll preview, immutable snapshot creation, payslip access control | `calculateInclusiveDays` (L8–14), `getApprovedUnpaidLeaveDaysForMonth` (L17–41), `buildPayrollCalculation` (L44–81), `previewPayroll` (L84–150), `generatePayroll` (L153–235), `getAllPayrolls` (L238–273), `getMyPayrolls` (L276–285), `getPayrollById` (L288–318) | Uses `Payroll`, `User`, `Leave` | Complete |

---

## 3. Frontend (`client/`)

### 3.1 Configuration, Entry & Core Infrastructure

| Relative Path | Purpose & Responsibilities | Key Functions / Symbols (Line Refs) | Relationships | Status |
| :--- | :--- | :--- | :--- | :--- |
| `client/package.json` | Frontend manifest & Vite scripts | Scripts: `dev` (`vite`), `build` (`vite build`), `preview` (`vite preview`); React `18.3.1`, `react-router-dom` `^6.28.0`, `axios` `^1.7.7` | Used by `npm` in `client/` | Complete |
| `client/.env.example` | Frontend API URL template | `VITE_API_URL=http://localhost:5001/api` (modified from `5000` in working tree) | Read by `import.meta.env.VITE_API_URL` in `src/api.js` | Complete |
| `client/vite.config.js` | Vite dev server & `/api` proxy configuration | Port `5173`, proxy `/api` -> `http://localhost:5001`, `@vitejs/plugin-react` | Proxies relative `/api` calls when `VITE_API_URL` is unset | Complete |
| `client/index.html` | SPA HTML shell & Google Fonts links | Loads `Bebas Neue`, `DM Sans`, `Space Mono`; mounts `#root` -> `/src/main.jsx` | Entry HTML served by Vite | Complete |
| `client/src/main.jsx` | React 18 root render wrapped in `AuthProvider` | `ReactDOM.createRoot(...).render(...)` (L7–12) | Imports `App`, `AuthProvider`, `style.css` | Complete |
| `client/src/api.js` | Pre-configured Axios client with cookie credentials | `api = axios.create({ baseURL: import.meta.env.VITE_API_URL \|\| '/api', withCredentials: true })` (L3–6) | Imported by `AuthContext` and all page components | Complete |
| `client/src/context/AuthContext.jsx` | Global auth session state & auth actions | `AuthProvider` (L6–60), `verifySession` (L10–19), `login` (L25–29), `register` (L31–35), `logout` (L37–43), `useAuth` (L62–68) | Calls `/auth/me`, `/auth/login`, `/auth/register`, `/auth/logout` | Complete |
| `client/src/context/.gitkeep` | Empty placeholder file from initial scaffolding | 1 line | Unused leftover artifact | Dead / unused |
| `client/src/App.jsx` | Client-side route table & role-based home redirect | `App()` (L17–140), `homePath` (L28), routes for `/login`, `/register`, `/admin/*`, `/employee/*`, wildcard `*` | Wraps protected pages with `ProtectedRoute` and `Layout` | Complete |
| `client/src/style.css` | Complete retro neo-brutalist design system, responsive breakpoints, and `@media print` payslip rules | CSS variables (`:root`, L1–27), layout/cards/tables/forms/modals (L29–827), `@media (max-width: 1100px)` & `(max-width: 768px)` (L830–873), `@media print` (L876–904) | Imported globally in `main.jsx` | Complete |

### 3.2 Reusable Components (`client/src/components/`)

| Relative Path | Purpose & Responsibilities | Key Exports / Props (Line Refs) | Used By | Status |
| :--- | :--- | :--- | :--- | :--- |
| `client/src/components/Layout.jsx` | Persistent sidebar + sticky topbar shell with mobile drawer | `Layout({ pageTitle, children })` (L20–98), `ADMIN_NAV` (L5–11), `EMPLOYEE_NAV` (L13–18), `handleLogoutClick` (L27–30) | `App.jsx` (all authenticated routes) | Complete |
| `client/src/components/ProtectedRoute.jsx` | Session loading gate and role-based route guard | `ProtectedRoute({ allowedRole, children })` (L4–25) | `App.jsx` | Complete |
| `client/src/components/ConfirmModal.jsx` | Generic destructive/review confirmation dialog | `ConfirmModal({ title, message, confirmLabel, onConfirm, onCancel, loading })` (L1–37) | `AdminEmployees.jsx`, `AdminLeaves.jsx` | Complete |
| `client/src/components/PayslipModal.jsx` | Printable monthly payslip viewer modal + currency/date formatters | `formatMonthYear` (L16–19), `formatCurrency` (L21–26), `PayslipModal({ payslip, onClose })` (L28–148), `handlePrint` (L38–40) | `AdminPayroll.jsx`, `EmployeePayslips.jsx` (helpers also imported by `AdminEmployees.jsx`, `EmployeeDashboard.jsx`) | Complete |

### 3.3 Pages (`client/src/pages/`)

| Relative Path | Route | Purpose & Responsibilities | Key Functions / State (Line Refs) | API Endpoints Called | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `client/src/pages/Login.jsx` | `/login` | Sign-in page with client validation & demo credential box | `handleSubmit` (L14–39) | `POST /auth/login` (via `useAuth().login`) | Complete |
| `client/src/pages/Register.jsx` | `/register` | Public employee self-registration form | `handleSubmit` (L17–56) | `POST /auth/register` (via `useAuth().register`) | Complete |
| `client/src/pages/AdminDashboard.jsx` | `/admin` | Company-wide HR stats & recent leaves/attendance tables | `loadOverview` (L35–96), `getKolkataDateString` (L4–11), `formatTime` (L13–20) | `GET /employees?limit=1`, `GET /attendance?date=...&limit=1`, `GET /attendance?limit=5`, `GET /leaves?status=pending&limit=1`, `GET /leaves?limit=5`, `GET /payroll?month=...&year=...&limit=1` | Complete |
| `client/src/pages/AdminEmployees.jsx` | `/admin/employees` | Employee directory, search, department filter, pagination, cache indicator, add/edit/view/deactivate modals | `loadEmployees` (L46–72), `openAddModal` (L88–93), `openEditModal` (L95–110), `openViewModal` (L112–123), `handleFormSubmit` (L129–204), `confirmDeactivate` (L206–222) | `GET /employees`, `GET /employees/:id`, `POST /employees`, `PUT /employees/:id`, `DELETE /employees/:id` | Complete |
| `client/src/pages/AdminAttendance.jsx` | `/admin/attendance` | Company-wide daily attendance table with search, date filter, pagination | `loadAttendance` (L33–53), `formatTime` (L6–13), `getWorkingHoursLabel` (L15–21) | `GET /attendance` | Complete |
| `client/src/pages/AdminLeaves.jsx` | `/admin/leaves` | Leave request queue with status filter, pagination, approve/reject confirmation | `loadLeaves` (L26–47), `confirmStatusUpdate` (L58–79) | `GET /leaves`, `PUT /leaves/:id/status` | Complete |
| `client/src/pages/AdminPayroll.jsx` | `/admin/payroll` | Payroll calculation preview, generation, filtered history table, payslip modal | `loadEmployees` (L49–59), `loadPayrolls` (L61–77), `handleCalculatePreview` (L108–154), `handleGeneratePayroll` (L156–183) | `GET /employees?limit=100`, `GET /payroll`, `POST /payroll/preview`, `POST /payroll/generate` | Complete |
| `client/src/pages/EmployeeDashboard.jsx` | `/employee` | Employee summary cards (quick Check-In/Out, pending leaves, balances, latest payslip) + profile & salary card | `loadDashboard` (L31–54), `handleCheckIn` (L60–73), `handleCheckOut` (L75–88) | `GET /attendance/my/today`, `GET /leaves/my`, `GET /leaves/my/balance`, `GET /payroll/my`, `POST /attendance/check-in`, `POST /attendance/check-out` | Complete |
| `client/src/pages/EmployeeAttendance.jsx` | `/employee/attendance` | Dedicated check-in/out panel & personal attendance history table | `loadAttendance` (L40–54), `handleCheckIn` (L60–73), `handleCheckOut` (L75–88) | `GET /attendance/my/today`, `GET /attendance/my`, `POST /attendance/check-in`, `POST /attendance/check-out` | Complete |
| `client/src/pages/EmployeeLeaves.jsx` | `/employee/leaves` | Leave balance cards, leave application form, personal leave history | `loadLeaveData` (L35–51), `handleSubmit` (L57–99) | `GET /leaves/my`, `GET /leaves/my/balance`, `POST /leaves` | Complete |
| `client/src/pages/EmployeePayslips.jsx` | `/employee/payslips` | Personal payslip table + printable `PayslipModal` trigger | `loadPayslips` (L13–22), `handleOpenPayslip` (L27–38) | `GET /payroll/my`, `GET /payroll/:id` | Complete |
