# Complete Academic MERN Topic Mapping — TechNova (CS1237)

> **Note:** The instructor topic list referenced from `https://github.com/gauravraj11` reflects course topic areas rather than a verified file-by-file lecture syllabus. This mapping documents what is actually implemented in **TechNova** (`fullstack_project/`) and clearly marks concepts that are deferred (`Redis`) or unused (`Redux Toolkit`, `TypeScript`).

---

## 1. HTML and CSS
- **HTML5 SPA Shell (`client/index.html`, L1–18):** Declares viewport meta, loads Google Fonts (`Bebas Neue`, `DM Sans`, `Space Mono`), and mounts React on `<div id="root">`. *Status: Complete and verified.*
- **CSS Custom Properties, Flexbox & Grid (`client/src/style.css`, L1–27, L128–425):** Uses `:root` variables for the retro palette, Flexbox for `.app-shell` / `.topbar` / `.pagination-bar`, and CSS Grid for `.stats-grid`, `.two-col-grid`, `.split-grid`, `.form-grid`, and `.detail-grid`. *Status: Complete and verified.*
- **Responsive Design & Print CSS (`client/src/style.css`, L865–939):** Media queries at `1100px` and `768px` convert the sidebar into a slide-out mobile drawer; `@media print` isolates `.printable-payslip` for browser PDF export. *Status: Complete and verified.*

## 2. JavaScript
- **ES6+ Modules, Scope, Destructuring & Spread (`client/src/`, `server/`):** Client uses ES Modules (`import`/`export`), destructuring, optional chaining (`?.`), and spread (`...`); backend uses CommonJS (`require`/`module.exports`). *Status: Complete and verified.*
- **Higher-Order Functions & Array Methods (`map`, `filter`, `reduce`):**
  - `AdminPayroll.jsx` (`resetPreview`, L114–120; `filteredEmployees` via `.filter()`, L96–104; `pageSummary` via `.reduce()`, L107–113).
  - `EmployeePayslips.jsx` (`totals` via `.reduce()`, L31–38).
  - `attendanceController.js` (`records.map(formatAttendanceRecord)`, L115). *Status: Complete and verified.*
- **Timezone-Safe Dates & Regex Escaping (`server/utils/dateUtils.js`, L2–58; `server/utils/regexUtils.js`, L1–4):** `getKolkataDateString()` uses `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' })`; `calculateInclusiveDays()` uses `Date.UTC`; `escapeRegex()` prevents regex injection. *Status: Complete and verified.*

## 3. Asynchronous JavaScript
- **Promises, `async`/`await`, `try`/`catch`/`finally` (`client/src/pages/*.jsx`, `server/controllers/*.js`):** Used across all controllers and React data loaders; `server.js` (L14–18) chains `connectDB().then(() => httpServer.listen(...))`. *Status: Complete and verified.*
- **`Promise.all()` Concurrent Requests (`AdminDashboard.jsx:23`, `AdminPayroll.jsx:80`, `EmployeeDashboard.jsx:19`, `EmployeeAttendance.jsx:19`, `EmployeeLeaves.jsx:33`):** Fires independent API calls in parallel to reduce initial load latency. *Status: Complete and verified.*

## 4. React Components
- **Functional Components & JSX (`client/src/components/*.jsx`, `client/src/pages/*.jsx`):** All UI elements are functional React components returning JSX (`Layout`, `ProtectedRoute`, `ConfirmModal`, `PayslipModal`, `Pagination`, `StatusBadge`, `NotificationBanner`, and 11 pages). *Status: Complete and verified.*

## 5. Props and State
- **Props & Component Composition (`Layout.jsx:20`, `ConfirmModal.jsx:1`, `PayslipModal.jsx:5`, `Pagination.jsx:3`, `StatusBadge.jsx:7`):** Parent pages pass data (`payslip`, `page`, `totalPages`) and callbacks (`onConfirm`, `onClose`, `onPageChange`) cleanly. *Status: Complete and verified.*
- **Controlled Forms (`Login.jsx`, `Register.jsx`, `AdminEmployees.jsx`, `EmployeeLeaves.jsx`, `AdminPayroll.jsx`):** Every form binds input values to React `useState` and validates before submitting. *Status: Complete and verified.*

## 6. React Hooks
- **`useState` & `useEffect` (`AuthContext.jsx:6–23`, `AdminEmployees.jsx:22–88`, `SocketContext.jsx:17–69`):** Manage form inputs, pagination, API data loading on mount/filter change, and Socket.IO lifecycle cleanup. *Status: Complete and verified.*
- **`useContext` (`AuthContext.jsx:55–61`, `SocketContext.jsx:79–85`):** Exposed through custom hooks `useAuth()` and `useSocket()` with provider-boundary checks. *Status: Complete and verified.*

## 7. React Router
- **`BrowserRouter`, `Routes`, `Route`, `Navigate`, `NavLink`, `Link` (`App.jsx:28–150`, `Layout.jsx:49–58`, `ProtectedRoute.jsx:4–25`, `LiveFooter.jsx:153–183`):** Client-side SPA routing with role-guarded routes, active navigation styling, and accessible keycap `<Link>` elements (`aria-current="page"`). *Status: Complete and verified.*
- **`useParams` & `useNavigate` (`AdminEmployeeDetail.jsx:8–9`, `AdminEmployees.jsx:50`, `Layout.jsx:24`, `LiveFooter.jsx:47`):** `AdminEmployeeDetail` reads `:id` via `useParams()`; `Layout` and `LiveFooter` use `useNavigate()` to redirect after logout. *Status: Complete and verified.*
- **`useLocation` (`LiveFooter.jsx:46, 126, 174`):** Reads `location.pathname` so the matching role keycap stays highlighted across nested routes (for example, `/admin/employees/:id` keeps the `Employees` keycap active). *Status: Complete and verified.*

## 8. Context API (vs Redux Toolkit)
- **Context API (`client/src/context/AuthContext.jsx`, `SocketContext.jsx`):** Eliminates props drilling for authenticated user session (`user`, `role`, `loading`) and real-time notifications (`notification`, `leaveUpdateTick`, `payrollUpdateTick`). *Status: Complete and verified.*
- **Redux Toolkit:** *Not implemented* (Context API is sufficient for auth and socket state; Redux is retained only as a theoretical comparison concept).

## 9. React Optimization
- **`useMemo` (`AdminPayroll.jsx:96–113`, `EmployeePayslips.jsx:31–38`):** Memoizes filtered employee options and reduced gross/net totals from already-fetched arrays. *Status: Complete and verified.*
- **`useCallback` & `React.memo` (`Pagination.jsx:3`, `StatusBadge.jsx:7`, `AdminEmployees.jsx:52,102`, `AdminLeaves.jsx:27,63`):** Stabilizes pagination/loader callbacks passed into `React.memo` child components and `useEffect` dependencies. *Status: Complete and verified.*

## 10. Node.js
- **HTTP Server & Runtime (`server/server.js:1–18`, `server/seed.js`):** Wraps Express with `http.createServer(app)` so REST and Socket.IO share port `5001`; `dotenv` loads environment config; `crypto` powers HMAC CSRF verification. *Status: Complete and verified.*

## 11. Express.js
- **Modular App & Router (`server/app.js:1–52`, `server/routes/*.js`):** Separates `app` creation from `.listen()` for Supertest testing, mounts 5 `express.Router()` modules, and configures trust proxy + body size limits (`50kb`). *Status: Complete and verified.*

## 12. Middleware
- **Middleware Chain (`server/app.js:19–50`, `server/middleware/*.js`):** Executes `helmet()` -> `cors()` -> `express.json()` -> `cookieParser()` -> `sanitizeInput` -> `verifyCsrf` -> `loginLimiter`/`registerLimiter` -> `protect` -> `adminOnly` -> `express-validator` -> `notFound` -> `errorHandler`. *Status: Complete and verified.*

## 13. REST APIs
- **29 Endpoints (`server/routes/*.js`, `server/app.js:35`):** Resource-oriented URLs using `GET`, `POST`, `PUT`, `DELETE`, `express-validator`, query pagination/search/filtering, and semantic status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `429`, `500`). *Status: Complete and verified.*

## 14. CRUD
- **Employees (`employeeController.js`):** Full Create, Read (list + single `:id`), Update, and Soft Delete (`isActive: false`) + Activate (`isActive: true`). *Status: Complete and verified.*
- **Attendance, Leaves & Payroll:** Intentionally domain-restricted (e.g., pending leave cancellation `DELETE /api/leaves/:id`, immutable `Payroll` snapshots, no arbitrary deletion of attendance/payroll logs). *Status: Complete and verified.*

## 15. MongoDB
- **5 Collections (`users`, `attendances`, `leaves`, `payrolls`, `counters`):** Uses unique indexes (`email`, `employeeId`, `{ employeeId, date }`, `{ employeeId, month, year }`), query indexes on `Leave`, `$or`/`$in`/`$lte`/`$gte` queries, and atomic `$inc` counters (`Counter.js`, `idGenerator.js`). *Status: Complete and verified.*

## 16. Mongoose
- **Schemas, Validation & `.populate()` (`server/models/*.js`, `server/controllers/*.js`):** Enforces `required`, `enum`, `min`, `max`, `trim`, `lowercase`, `timestamps: true`, `ObjectId` references, and `.populate('employeeId', ...)`. *Status: Complete and verified.*

## 17. Authentication
- **JWT + `bcrypt` + `HttpOnly` Cookies (`authController.js:1–150`, `middleware/auth.js:1–53`):** Hashes passwords (`bcrypt`, 10 rounds), issues 7-day `HttpOnly` `token` cookie on login, verifies on `GET /api/auth/me` and every protected call, and requires Admin activation for public signups (`isActive: false`). *Status: Complete and verified.*

## 18. Authorization
- **RBAC & Resource Ownership (`middleware/auth.js:42–60`, `payrollController.js:338–350`, `leaveController.js:140–145`, `ProtectedRoute.jsx`):** Admin routes enforce `adminOnly`; `/my` routes read `req.user._id`; `GET /api/payroll/:id` and `DELETE /api/leaves/:id` verify record ownership. *Status: Complete and verified.*

## 19. Security
- **Defense-in-Depth (`app.js`, `csrf.js`, `sanitize.js`, `rateLimiter.js`, `env.js`):** `helmet()`, strict `CLIENT_URL` CORS, HMAC-signed `X-CSRF-Token` verification against `HttpOnly` `csrfSecret` cookie, NoSQL `$`/`.` key stripping, `escapeRegex()`, startup env validation, and login/register rate limiting. *Status: Complete and verified.*

## 20. Caching (`node-cache` vs Redis)
- **`node-cache` Cache-Aside Implementation (`server/config/cache.js`, `employeeController.js:20–85`):** Caches paginated/filtered `GET /api/employees` responses for 60s, returns `X-Cache: HIT/MISS`, and invalidates on employee writes (`create`, `update`, `deactivate`, `activate`, `register`). *Status: Complete and verified.*
- **Redis Caching:** *Not implemented* (deferred per Section 14 because neither local `redis-server` nor managed `REDIS_URL` credentials are configured; `node-cache` was preserved so working caching isn't broken by an untested replacement).

## 21. Socket.IO
- **Authenticated Real-Time Rooms (`server/config/socket.js:6–66`, `client/src/context/SocketContext.jsx:14–77`):** Authenticates WebSocket handshakes using the `HttpOnly` `token` cookie, joins verified `user:<id>` and `role:admin` rooms, disconnects active user sockets immediately on deactivation/logout (`disconnectUserSockets`), and emits `leave:updated`, `payroll:generated`, and `leave:created` after DB commits. *Status: Complete and verified.*

## 22. Rate Limiting
- **Brute-Force Protection (`server/middleware/rateLimiter.js:1–25`, `routes/auth.js`):** `loginLimiter` (5 req / 60s) and `registerLimiter` (10 req / 15m), env-configurable, returning HTTP `429` (`trust proxy: 1` enabled in production). *Status: Complete and verified.*

## 23. Testing
- **Jest + Supertest + `socket.io-client` (`server/tests/*.test.js`, `server/jest.config.js`):** 12 automated integration tests across 3 suites against isolated `payroll_hr_test` DB with **76.89% statement / 77.28% line coverage**. *Status: Complete and verified.*

## 24. Git and GitHub
- **Repository Hygiene (`.gitignore`, `.git/`):** Ignores `.env`, `node_modules/`, `client/dist/`. Currently 2 initial commits by 1 contributor (`prateeksaxena1`); pending genuine commits from the other 2 team members. *Status: Partially implemented.*

## 25. Deployment
- **Render + Vercel + Atlas Readiness (`server/package.json`, `client/package.json`, `client/vercel.json`, `README.md`):** Node `>=20.0.0` `engines`, `vercel.json` SPA rewrites, `npm run build` verified (`462ms`), `trust proxy` enabled. Live cloud URLs pending user account setup/deployment. *Status: Partially implemented (requires user action).*

## 26. System Design
- **3-Tier Decoupled Architecture & Concurrency Safety (`docs/architecture.md`, `server/`):** Separates React SPA, Express + Socket.IO API, and MongoDB; prevents race conditions via unique indexes (`{employeeId, date}`, `{employeeId, month, year}`), atomic `Counter` `$inc`, atomic `checkOut: null` update, and atomic `leave` pending claim. *Status: Complete and verified.*

---

## 27. LiveFooter Implementation & Viva Questions

### Component & CSS Summary
- **Files:** `client/src/components/LiveFooter.jsx`, `client/src/components/LiveFooter.css`, rendered once inside `client/src/components/Layout.jsx`.
- **Accessibility & Print:** Uses `<Link>` with `aria-current="page"` for routes, `<button>` + `ConfirmModal` for `Esc` logout (without hijacking the physical Escape key), `aria-hidden="true"` on the ticking clock, `prefers-reduced-motion` support, and `@media print { .technova-live-footer { display: none !important; } }`.

### 10 LiveFooter Viva Questions & Answers
1. **How does the live clock work?**
   - `LiveFooter.jsx` stores `now` in `useState(() => new Date())` and updates it every `1000ms` via `setInterval` inside `useEffect`, formatting `HH:MM:SS` and `DD MMM YYYY` using `Intl.DateTimeFormat` with `timeZone: 'Asia/Kolkata'` and `tabular-nums` CSS so digits never shift width.
2. **Why do we use `useEffect` in `LiveFooter.jsx`?**
   - One `useEffect` manages the 1-second clock `setInterval`, and a second independent `useEffect` fetches `/api/health` on mount, polls every `60000ms` while visible, and listens for `online` and `visibilitychange` events.
3. **Why is interval cleanup necessary?**
   - Returning `() => clearInterval(...)` (plus removing event listeners and calling `activeController.abort()`) prevents memory leaks, duplicate timers, and React state updates on unmounted components when the user signs out.
4. **What is the purpose of `useLocation`?**
   - `useLocation()` provides `location.pathname` so `LiveFooter` highlights the active keycap with `aria-current="page"`—including nested paths such as `/admin/employees/:id`, where `location.pathname.startsWith('/admin/employees')` keeps `Employees` active.
5. **How does Context API determine the current role?**
   - `LiveFooter` calls `useAuth()` from `AuthContext.jsx`, checks `user.role === 'admin'`, displays `ROLE: ADMIN` or `ROLE: EMPLOYEE`, sets the `Overview` target (`/admin` vs `/employee`), and renders only that role's navigation keycaps.
6. **How does the footer communicate with the backend?**
   - It imports the shared Axios instance `api` (`client/src/api.js`, configured with `VITE_API_URL || '/api'` and `withCredentials: true`) and calls `api.get('/health', { timeout: 5000, signal })`, mapping `status` and `database` to `API: OK · DB: CONNECTED`, `API: OK · DB: UNAVAILABLE`, or `API: UNREACHABLE`.
7. **Why is health polling performed every 60 seconds rather than every second?**
   - Polling every second would flood Express and MongoDB with unnecessary HTTP requests and exhaust Render/Atlas free-tier limits; keeping the 1-second clock purely client-side and polling `/api/health` every 60 seconds (only when the tab is visible) keeps server load minimal.
8. **How does the 3D mechanical keycap effect work using CSS?**
   - `.tlf-keycap` (`LiveFooter.css`) uses thicker bottom (`7px`) and right (`5px`) borders plus a hard offset `box-shadow: 2px 3px 0 #181818`. On `:hover` and `:active`/`.is-active`, the borders step down (`5px`/`4px` -> `3px`/`3px`), the shadow collapses, and `transform: translate(2px, 4px)` depresses the keycap while fixed `height` keeps neighboring keycaps from shifting.
9. **How is the footer hidden when printing a payslip?**
   - `LiveFooter.css` defines `@media print { .technova-live-footer { display: none !important; } }`, so `window.print()` in `PayslipModal.jsx` prints only the payslip document.
10. **Why is `SocketContext` reused instead of opening a new socket inside `LiveFooter`?**
    - Opening another `io(...)` inside `LiveFooter` would create a duplicate WebSocket connection and extra handshake auth load; reading `socketConnected` from `useSocket()` reuses the single authenticated session socket already managed by `SocketProvider`.
