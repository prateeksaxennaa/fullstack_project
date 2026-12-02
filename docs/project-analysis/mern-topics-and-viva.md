# Complete MERN Academic Syllabus & Viva Preparation Guide

This supplementary document maps **TechNova Payroll & HR Management System** directly to Full Stack Application Development (MERN) exam topics and provides project-specific viva questions and answers.

---

## Part A: Complete MERN Topics & Subtopics Covered (21 Categories)

Classification legend:
- **Fully implemented**: Built, wired end-to-end, and verified in source code.
- **Partially implemented**: Present in part or missing common edge-case/completeness pieces.
- **Dependency installed but not used**: Package present in `package.json` without active usage.
- **Not implemented**: Absent from the codebase.
- **Not applicable**: Outside the scope of this architecture (e.g., SQL in a MongoDB app).

### 1. HTML and CSS

| Concept | Theoretical Explanation | Practical Usage in This Project | Source File | Function / Selector | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Semantic HTML5 Shell | Root HTML document providing viewport, title, font preconnects, and SPA mount target | Loads Google Fonts (`Bebas Neue`, `DM Sans`, `Space Mono`) and mounts `#root` | `client/index.html` | `<div id="root">`, `<script type="module">` | Fully implemented |
| CSS Custom Properties (Variables) | Reusable `--var` tokens declared on `:root` for consistent theming | Defines retro palette (`--bold-yellow`, `--bold-coral`, `--bold-teal`), typography, and borders | `client/src/style.css` | `:root` (L1–27) | Fully implemented |
| Flexbox & CSS Grid Layouts | Modern 1D/2D layout models for alignment and multi-column cards/forms | Sidebar + main shell (`flex`), 4-card stats grid, 2-col dashboard, split forms, detail grids | `client/src/style.css` | `.app-shell`, `.stats-grid`, `.two-col-grid`, `.split-grid`, `.form-grid` | Fully implemented |
| Responsive Design (`@media` Queries) | Breakpoint rules adapting layout to tablet and mobile viewports | Collapses 4-col grid to 2-col (`<=1100px`), slides sidebar off-canvas with backdrop (`<=768px`), single-col forms | `client/src/style.css` | `@media (max-width: 1100px)`, `@media (max-width: 768px)` (L830–873) | Fully implemented |
| Print Stylesheets (`@media print`) | CSS rules tailored for browser printing / PDF export | Hides modal chrome and page shell; isolates `.printable-payslip` for clean PDF export | `client/src/style.css`, `client/src/components/PayslipModal.jsx` | `@media print` (L876–904), `handlePrint()` | Fully implemented |
| CSS Utility Frameworks (Tailwind / Bootstrap) | Pre-built utility/component CSS libraries | Not used; application uses custom plain CSS (`style.css`) | — | — | Not implemented |

### 2. JavaScript Fundamentals

| Concept | Theoretical Explanation | Practical Usage in This Project | Source File | Function / Symbol | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `const` / `let` Block Scoping | Lexical scoping and immutability of bindings | Used consistently across all client ES modules and server CommonJS modules | All `.js` / `.jsx` files | Throughout | Fully implemented |
| Template Literals & String Formatting | Backtick interpolation and padding for readable strings | Employee codes (`EMP001`), cache keys, month/year labels, currency (`₹`) formatting | `server/controllers/employeeController.js`, `client/src/components/PayslipModal.jsx` | `generateEmployeeId()`, `formatCurrency()` | Fully implemented |
| Array Methods (`map`, `filter`, `slice`) | Functional array transformations without mutation | Rendering table rows/options, counting pending leaves, slicing recent records | `client/src/pages/AdminDashboard.jsx`, `client/src/pages/EmployeeDashboard.jsx` | `loadOverview()`, `loadDashboard()` | Fully implemented |
| Regular Expressions | Pattern matching for validation and safe search escaping | Email regex, `EMP(\d+)` extraction, `YYYY-MM-DD` validation, `escapeRegex()` | `server/controllers/employeeController.js`, `server/controllers/leaveController.js`, `client/src/pages/Login.jsx` | `escapeRegex()`, `isValidDateString()`, `generateEmployeeId()` | Fully implemented |
| Date & Timezone Handling (`Intl.DateTimeFormat`, `Date.UTC`) | Avoiding UTC/local drift when calculating calendar dates | `Asia/Kolkata` date strings (`en-CA`) and UTC midnight math for inclusive leave days | `server/controllers/attendanceController.js`, `server/controllers/leaveController.js` | `getKolkataDateString()`, `calculateInclusiveDays()` | Fully implemented |

### 3. Advanced JavaScript

| Concept | Theoretical Explanation | Practical Usage in This Project | Source File | Function / Symbol | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| ES Modules vs CommonJS | `import`/`export` in Vite React vs `require`/`module.exports` in Node/Express | Client uses ESM (`"type": "module"`); server uses CommonJS | `client/package.json`, `server/server.js` | `import`, `export default`, `require`, `module.exports` | Fully implemented |
| Destructuring, Spread & Rest | Extracting object/array properties and cloning objects safely | Extracting `req.body`/`req.query`, building `...calc` payloads, immutable `formData` updates | `server/controllers/payrollController.js`, `client/src/pages/AdminEmployees.jsx` | `previewPayroll()`, `handleFieldChange()` | Fully implemented |
| Higher-Order Functions & Currying | Functions returning functions to reuse state/event handlers | Curried setter wrapper that resets payroll preview on any input change | `client/src/pages/AdminPayroll.jsx` | `resetPreview(setter)` (L100–106) | Fully implemented |
| Optional Chaining (`?.`) & Nullish Coalescing (`??`) | Safe property access on potentially null/undefined values | Reading `req.cookies?.token`, `err.response?.data?.message`, `balances['Casual Leave']?.remaining ?? 0` | `server/middleware/auth.js`, `client/src/pages/EmployeeDashboard.jsx` | `protect()`, `EmployeeDashboard` | Fully implemented |
| Closures | Inner functions retaining access to outer scope variables | `useEffect` async loader functions and modal action handlers | `client/src/pages/AdminLeaves.jsx` | `confirmStatusUpdate()` | Fully implemented |

### 4. Asynchronous JavaScript

| Concept | Theoretical Explanation | Practical Usage in This Project | Source File | Function / Symbol | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `async` / `await` & `try/catch/finally` | Sequential asynchronous flow with deterministic cleanup | Loading spinners (`setLoading(false)` in `finally`) and Express controller error forwarding (`next(error)`) | `client/src/pages/EmployeePayslips.jsx`, `server/controllers/authController.js` | `loadPayslips()`, `loginUser()` | Fully implemented |
| `Promise.all()` Concurrent Execution | Running independent async I/O operations in parallel | Fetching multiple dashboard stats or employee + payroll lists simultaneously | `client/src/pages/AdminDashboard.jsx`, `client/src/pages/AdminPayroll.jsx`, `client/src/pages/EmployeeDashboard.jsx` | `loadOverview()`, `init()`, `loadDashboard()` | Fully implemented |
| Promise Chaining (`.then()`) | Attaching fulfillment callbacks to Promises | Waiting for MongoDB connection before calling `app.listen(PORT)` | `server/server.js` | `connectDB().then(...)` (L48–52) | Fully implemented |

### 5. React.js

| Concept | Theoretical Explanation | Practical Usage in This Project | Source File | Component | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Functional Components & JSX | UI expressed as functions returning declarative JSX trees | Every page and component is a React functional component | `client/src/App.jsx`, `client/src/pages/*.jsx` | `App`, `Login`, `AdminPayroll`, etc. | Fully implemented |
| Props & Component Composition | Passing data/callbacks down component trees and composing `children` | `Layout` receives `pageTitle` & `children`; `ConfirmModal` & `PayslipModal` take data & callbacks | `client/src/components/Layout.jsx`, `ConfirmModal.jsx`, `PayslipModal.jsx` | `Layout`, `ConfirmModal`, `PayslipModal` | Fully implemented |
| Conditional Rendering | Rendering loading, empty, error, role, or modal UI dynamically | Loading indicators, empty table states, status badges, conditional Check-In/Check-Out buttons | `client/src/pages/EmployeeAttendance.jsx`, `AdminEmployees.jsx` | `EmployeeAttendance`, `AdminEmployees` | Fully implemented |
| Controlled Form Components | Binding `<input>`, `<select>`, `<textarea>` values to React state | All login, register, employee modal, leave application, and payroll forms | `client/src/pages/Register.jsx`, `EmployeeLeaves.jsx`, `AdminEmployees.jsx` | `handleFieldChange()`, `handleSubmit()` | Fully implemented |
| Lists & `key` Reconciliation | Stable `key` props on mapped elements for efficient DOM diffing | Using MongoDB `_id` for table rows and option values for dropdowns | `client/src/pages/AdminLeaves.jsx`, `AdminEmployees.jsx` | `leaves.map((leave) => <tr key={leave._id}>)` | Fully implemented |
| React StrictMode | Development-only wrapper highlighting unsafe lifecycles/side effects | Wraps `<AuthProvider><App /></AuthProvider>` at app root | `client/src/main.jsx` | `<React.StrictMode>` (L8) | Fully implemented |

### 6. React Hooks

| Concept | Theoretical Explanation | Practical Usage in This Project | Source File | Hook Usage | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `useState` | Managing local component UI, form, pagination, and modal state | Every page and `Layout`/`AuthProvider` uses `useState` | `client/src/pages/AdminPayroll.jsx`, `AdminEmployees.jsx` | `useState` | Fully implemented |
| `useEffect` | Running side effects (initial session check, API data fetching on filter/page change) | Verifies auth cookie on mount; reloads paginated tables when `[page, search, ...]` change | `client/src/context/AuthContext.jsx`, `client/src/pages/AdminEmployees.jsx` | `useEffect(..., [])`, `useEffect(..., [page, search, departmentFilter])` | Fully implemented |
| `useContext` (via Custom Hook `useAuth`) | Consuming context values cleanly with a missing-provider guard | Exposes `user`, `role`, `loading`, `login`, `register`, `logout`, `verifySession` | `client/src/context/AuthContext.jsx` | `useAuth()` (L62–68) | Fully implemented |
| `useMemo` / `useCallback` / `useRef` | Memoization and imperative DOM references | Not used anywhere in `client/src/` | — | — | Not implemented |

### 7. React Router

| Concept | Theoretical Explanation | Practical Usage in This Project | Source File | Component / Hook | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `BrowserRouter`, `Routes`, `Route` | Declarative client-side URL routing without full-page reloads | Maps `/login`, `/register`, 5 `/admin/*` routes, and 4 `/employee/*` routes | `client/src/App.jsx` | `App()` (L31–138) | Fully implemented |
| `Navigate` & Fallback Redirects | Declarative redirection for unauthorized/unknown routes | Redirects authenticated users away from `/login`/`/register` and unknown `*` paths to `homePath` | `client/src/App.jsx`, `client/src/components/ProtectedRoute.jsx` | `<Navigate to={homePath} replace />` | Fully implemented |
| `NavLink` Active Styling & `Link` | Navigation links aware of active route state | Sidebar highlights active route with `.active`; dashboard cards link to detail views | `client/src/components/Layout.jsx`, `EmployeeDashboard.jsx` | `<NavLink end={item.end}>`, `<Link>` | Fully implemented |
| `useNavigate` | Programmatic navigation after async auth actions | Redirects after login, registration, and sign-out | `client/src/pages/Login.jsx`, `Register.jsx`, `Layout.jsx` | `navigate(...)` | Fully implemented |
| Nested `<Outlet />` Routes / URL Params | Route nesting with `<Outlet>` or `:id` params | Flat `<Routes>` wrapping `<Layout>` directly; modals used instead of `/employees/:id` routes | `client/src/App.jsx` | — | Not implemented |

### 8. State Management

| Concept | Theoretical Explanation | Practical Usage in This Project | Source File | Implementation | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| React Context API | Built-in global state sharing without prop drilling | `AuthContext` holds global `user`, `role`, `loading`, and auth functions | `client/src/context/AuthContext.jsx` | `AuthContext`, `AuthProvider`, `useAuth` | Fully implemented |
| Local Component State Lifting | Sharing state via parent-child props | `AdminPayroll` & `EmployeePayslips` pass `selectedPayslip` down to `PayslipModal` | `client/src/pages/AdminPayroll.jsx`, `EmployeePayslips.jsx` | `selectedPayslip` state | Fully implemented |
| Redux Toolkit / Zustand / React Query | External state/cache libraries | Not installed or used | — | — | Not implemented |

### 9. Node.js

| Concept | Theoretical Explanation | Practical Usage in This Project | Source File | Feature / API | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| CommonJS Module System | Splitting code into reusable config, model, middleware, route, and controller files | Modular backend layout under `server/` | `server/server.js` & submodules | `require()` / `module.exports` | Fully implemented |
| Environment Variables (`dotenv` + `process.env`) | Separating config/secrets from code | Loads `.env` at startup for `PORT`, `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, cache/rate limits | `server/server.js`, `server/seed.js`, `server/config/*.js` | `dotenv.config()`, `process.env.*` | Fully implemented |
| Process Exit & CLI Scripting | Running standalone database initialization scripts via `npm run seed` | Exits cleanly after seeding or calls `process.exit(1)` on DB connection error | `server/seed.js`, `server/config/db.js` | `process.exit(1)`, `mongoose.connection.close()` | Fully implemented |
| Native Addons (`bcrypt`) | C++ / prebuilt binary bindings for CPU-intensive hashing | Password hashing & comparison across auth, employee creation/update, and seeding | `server/controllers/authController.js`, `employeeController.js`, `seed.js` | `bcrypt.hash()`, `bcrypt.compare()` | Fully implemented |

### 10. Express.js

| Concept | Theoretical Explanation | Practical Usage in This Project | Source File | Implementation | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| App Initialization & Middleware Pipeline | Ordered request processing pipeline (`app.use`) | Runs `helmet`, `cors`, `express.json`, `cookieParser`, routes, `notFound`, `errorHandler` | `server/server.js` | `app.use(...)` (L21–44) | Fully implemented |
| `express.Router()` Modularization | Grouping endpoints by resource with shared router-level middleware | 5 route modules; `employees.js` applies `router.use(protect, adminOnly)` | `server/routes/*.js` | `express.Router()` | Fully implemented |
| Custom Middleware (`req`, `res`, `next`) | Intercepting requests for auth, role checks, and errors | `protect`, `adminOnly`, `notFound`, `errorHandler` | `server/middleware/auth.js`, `errorHandler.js` | `(req, res, next)` functions | Fully implemented |
| Route Ordering Precedence | Registering static routes before parameterized `/:id` routes | `/api/payroll/my` mounted before `/api/payroll/:id` to prevent `"my"` matching `:id` | `server/routes/payroll.js` | L40–42 | Fully implemented |

### 11. REST APIs

| Concept | Theoretical Explanation | Practical Usage in This Project | Source File | Implementation | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Resource-Oriented Endpoints & HTTP Verbs | `GET`, `POST`, `PUT`, `DELETE` mapped to CRUD & workflow actions | Employees CRUD (`GET/POST/PUT/DELETE`), Attendance/Leaves/Payroll endpoints | `server/routes/*.js` | 21 total endpoints | Fully implemented |
| Semantic HTTP Status Codes | `200`, `201`, `400`, `401`, `403`, `404`, `429`, `500` | Used consistently across auth, validation, RBAC, duplicate detection, and rate limiting | `server/controllers/*.js`, `middleware/*.js` | `res.status(code).json(...)` | Fully implemented |
| Server-Side Pagination, Search & Filtering | Query params (`?page=`, `?limit=`, `?search=`, `?department=`, `?date=`, `?status=`, `?month=`, `?year=`) | Implemented on Employee, Attendance, Leave, and Payroll admin endpoints | `employeeController.js`, `attendanceController.js`, `leaveController.js`, `payrollController.js` | `.skip()`, `.limit()`, `countDocuments()` | Fully implemented |
| Input Validation (`express-validator`) | Declarative validation chains checking body & query inputs | Validates auth, employee payloads, attendance date query, leave fields, payroll numbers | `server/routes/*.js` | `body(...)`, `query(...)`, `validationResult(req)` | Fully implemented |

### 12. MongoDB

| Concept | Theoretical Explanation | Practical Usage in This Project | Source File | Implementation | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Document Model & Collections | JSON-like BSON documents grouped into collections | 4 collections: `users`, `attendances`, `leaves`, `payrolls` | `server/models/*.js` | Mongoose models | Fully implemented |
| Compound & Unique Indexes | Enforcing uniqueness and speeding lookups at database level | Unique `email` & `employeeId`; unique `{employeeId, date}` & `{employeeId, month, year}` | `server/models/User.js`, `Attendance.js`, `Payroll.js` | `unique: true`, `.index(..., { unique: true })` | Fully implemented |
| Query Operators (`$or`, `$ne`, `$in`, `$lte`, `$gte`) | Expressive filtering for search, duplicate email check, and date-range overlaps | Case-insensitive search, email uniqueness excluding self, leave overlap & month-overlap queries | `employeeController.js`, `leaveController.js`, `payrollController.js` | `User.find`, `Leave.find`, `Leave.findOne` | Fully implemented |
| MongoDB Aggregation Pipeline | Multi-stage server-side data processing (`$match`, `$group`) | Not used; calculations & counts are done via `countDocuments()` + JS loops | — | — | Not implemented |

### 13. Mongoose

| Concept | Theoretical Explanation | Practical Usage in This Project | Source File | Implementation | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Schema Definitions, Types, `enum`, `min`, `default`, `timestamps` | Enforcing structure, constraints, and automatic `createdAt`/`updatedAt` | All 4 models use schema types, `trim`, `lowercase`, `enum`, `min`, `default`, `timestamps: true` | `server/models/*.js` | `new mongoose.Schema(...)` | Fully implemented |
| References (`ObjectId`) & `.populate()` | Relational-style linking between documents and resolving referenced fields | `Attendance.employeeId`, `Leave.employeeId/reviewedBy`, `Payroll.employeeId/createdBy` | `attendanceController.js`, `leaveController.js`, `payrollController.js` | `.populate('employeeId', '...')` | Fully implemented |
| `ObjectId` Format Validation | Preventing Mongoose `CastError` crashes on malformed route/body IDs | Checks `mongoose.Types.ObjectId.isValid(id)` before querying | `employeeController.js`, `leaveController.js`, `payrollController.js` | `mongoose.Types.ObjectId.isValid(...)` | Fully implemented |
| Mongoose Middleware Hooks / Virtuals | `pre('save')` hooks or virtual computed fields | Not used; password hashing & `workingHours` formatting are done in controllers | — | — | Not implemented |

### 14. Authentication

| Concept | Theoretical Explanation | Practical Usage in This Project | Source File | Implementation | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Password Hashing (`bcrypt`) | Salted adaptive hashing so plain passwords are never stored | `bcrypt.hash(password, 10)` on signup/seed/create/update; `bcrypt.compare` on login | `authController.js`, `employeeController.js`, `seed.js` | `bcrypt.hash`, `bcrypt.compare` | Fully implemented |
| JWT Issuance & Verification | Signed stateless tokens carrying `{ id, role }` with 7-day expiry | `jwt.sign` in `sendTokenCookie`, `jwt.verify` in `protect` | `authController.js`, `middleware/auth.js` | `jwt.sign`, `jwt.verify` | Fully implemented |
| HTTP-Only Cookie Session Transport | Storing JWT in `HttpOnly` cookie sent automatically via `withCredentials: true` | Prevents JS access via `document.cookie`; clears cookie on logout | `authController.js`, `client/src/api.js` | `res.cookie('token', ...)`, `res.clearCookie('token', ...)` | Fully implemented |
| Session Persistence on Reload | Verifying active cookie session when SPA boots | `AuthProvider` calls `GET /api/auth/me` inside `useEffect` | `client/src/context/AuthContext.jsx` | `verifySession()` | Fully implemented |
| Refresh Tokens / Email Verification / Password Reset | Short-lived access + rotating refresh tokens, OTP/email reset links | Single 7-day JWT cookie; no refresh token or self-service password reset | — | — | Not implemented |

### 15. Authorization

| Concept | Theoretical Explanation | Practical Usage in This Project | Source File | Implementation | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Role-Based Access Control (RBAC) | Restricting endpoints and UI routes by user role (`admin` vs `employee`) | Backend `adminOnly` middleware + frontend `<ProtectedRoute allowedRole="...">` | `server/middleware/auth.js`, `client/src/components/ProtectedRoute.jsx` | `adminOnly`, `ProtectedRoute` | Fully implemented |
| Resource Ownership / Data Isolation | Ensuring employees can only read/mutate their own records | `/my` routes derive `req.user._id`; `GET /api/payroll/:id` checks `ownerId === req.user._id` | `attendanceController.js`, `leaveController.js`, `payrollController.js` | `getPayrollById()` (L303–312) | Fully implemented |
| Privilege Escalation Prevention | Ignoring client-supplied role/salary on public registration | `registerUser` hardcodes `role: 'employee'` and `0` salary defaults | `server/controllers/authController.js` | `registerUser()` (L84–97) | Fully implemented |
| Active Account Enforcement | Blocking deactivated users immediately even with a valid token | `protect` and `loginUser` reject `isActive: false` with HTTP `403` | `server/middleware/auth.js`, `authController.js` | `if (!user.isActive)` | Fully implemented |

### 16. Security

| Concept | Theoretical Explanation | Practical Usage in This Project | Source File | Implementation | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Security Headers (`helmet`) | Sets CSP, X-Frame-Options, nosniff, Referrer-Policy, etc. | Mounted globally at top of middleware chain | `server/server.js` | `app.use(helmet())` (L21) | Fully implemented |
| CORS with Credentials | Restricts cross-origin browser access while allowing cookies and custom headers | Allows `CLIENT_URL`, sets `credentials: true`, exposes `X-Cache` header | `server/server.js` | `cors({ origin, credentials: true, exposedHeaders: ['X-Cache'] })` (L22–28) | Fully implemented |
| Login Rate Limiting (`express-rate-limit`) | Throttles repeated login attempts per IP to mitigate brute-force attacks | Allows 5 requests per 60s window on `POST /api/auth/login` | `server/middleware/rateLimiter.js`, `routes/auth.js` | `loginLimiter` | Fully implemented |
| ReDoS Mitigation (`escapeRegex`) | Escaping regex metacharacters in user search strings | Protects `RegExp` construction in employee and attendance searches | `employeeController.js`, `attendanceController.js` | `escapeRegex()` | Fully implemented |
| CSRF Protection & Reverse Proxy Trust | Anti-CSRF tokens for cookie auth; `app.set('trust proxy', 1)` behind Render | Not configured in `server.js` (important when `sameSite: 'none'` in production) | `server/server.js` | — | Not implemented |

### 17. Advanced MERN Concepts

| Concept | Theoretical Explanation | Practical Usage in This Project | Source File | Implementation | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| In-Memory API Caching (`node-cache`) | Caching read-heavy responses with TTL and explicit write invalidation | Caches paginated `GET /api/employees` responses; sets `X-Cache: HIT/MISS`; invalidates on writes | `server/config/cache.js`, `employeeController.js`, `authController.js`, `AdminEmployees.jsx` | `employeeCache`, `clearEmployeeCache()` | Fully implemented |
| Audit-Safe Immutable Snapshots | Preserving point-in-time historical business data despite future master record edits | `Payroll` stores employee name/dept/designation/salary components at generation time | `server/models/Payroll.js`, `payrollController.js` | `generatePayroll()` | Fully implemented |
| Soft Deletion | Marking records inactive (`isActive: false`) instead of `deleteOne` to preserve FK integrity | Deactivating employees blocks login while keeping attendance, leaves, and payslips intact | `server/controllers/employeeController.js` | `deactivateEmployee()` | Fully implemented |
| Redis / WebSockets / Cron / File Uploads / Payments | External cache, real-time events, scheduled jobs, S3/Multer, Stripe | None of these packages are installed or used | — | — | Not implemented |

### 18. Testing

| Concept | Theoretical Explanation | Practical Usage in This Project | Source File | Implementation | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Unit / Integration / E2E Testing (Jest, Vitest, Supertest, Playwright) | Automated test suites verifying controllers, routes, and UI flows | No test runner, test scripts, or test files exist in `server/` or `client/` | `server/package.json`, `client/package.json` | — | Not implemented |
| Health Endpoint Smoke Check | Lightweight endpoint verifying server and DB readiness | `GET /api/health` returns `{ status, message, database }` | `server/controllers/healthController.js` | `getHealthStatus()` | Partially implemented (manual smoke endpoint) |

### 19. Git and GitHub

| Concept | Theoretical Explanation | Practical Usage in This Project | Source File | Implementation | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `.gitignore` Hygiene | Excluding `node_modules/`, `.env`, `dist/`, `.DS_Store` from version control | Properly configured at repository root | `.gitignore` | L1–6 | Fully implemented |
| Commit History & Team Workflow | Meaningful incremental commits and individual contributor history | 2 commits total by a single Git author (`71e22ab`, `a491ffa`); `README.md` still has team placeholders | `README.md` (L246–254), `.git/` | — | Partially implemented |

### 20. Deployment

| Concept | Theoretical Explanation | Practical Usage in This Project | Source File | Implementation | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Production Build (`vite build`) | Bundling and minifying React SPA into `client/dist/` | Configured in `client/package.json` | `client/package.json` | `"build": "vite build"` | Fully implemented (script configured; deployment docs written) |
| Cloud Hosting Config (Render + Vercel + Atlas) | Environment-aware CORS/cookie settings (`NODE_ENV=production`, `CLIENT_URL`, `VITE_API_URL`) | Documented in `README.md` and coded in `authController.js` (`sameSite: 'none'`, `secure: true`) | `README.md` (L257–284), `authController.js` (L26–34) | `getCookieOptions()` | Partially implemented (code & docs ready; live deployment not verifiable locally) |
| Docker / CI/CD Pipelines | Containerization (`Dockerfile`, `docker-compose.yml`) & GitHub Actions | Not present in repository | — | — | Not implemented |

### 21. System Design

| Concept | Theoretical Explanation | Practical Usage in This Project | Source File | Implementation | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Decoupled 3-Tier Architecture | Separation of Presentation (React SPA), Application (Express REST API), and Data (MongoDB) layers | Clean separation between `client/` and `server/` communicating via JSON + cookies | `docs/architecture.md`, `client/`, `server/` | End-to-end | Fully implemented |
| Separation of Concerns (MVC-style Backend) | Isolating routing, validation, auth middleware, business logic, and data models | `routes/`, `middleware/`, `controllers/`, `models/`, `config/` | `server/*` | Modular backend | Fully implemented |
| Concurrency & Idempotency Guards | Preventing duplicate records via DB unique constraints | Unique compound indexes `{ employeeId, date }` and `{ employeeId, month, year }` + `11000` handling | `models/Attendance.js`, `models/Payroll.js`, `attendanceController.js`, `payrollController.js` | Unique indexes + `11000` checks (note: `generateEmployeeId` lacks race guard) | Partially implemented |

---

## Part B: Project-Specific Viva Questions & Answers

### Objective & Domain
1. **Q: What real-world problem does TechNova solve, and why not just use spreadsheets?**
   - **A:** Small organizations tracking employees, attendance, leaves, and salaries in separate spreadsheets face manual formula errors, duplicate monthly payroll runs, difficulty checking leave balances before approval, and poor salary privacy. TechNova centralizes all five workflows with database unique indexes (preventing duplicate check-ins and duplicate monthly payrolls), automatic unpaid leave deduction calculation, and role-based access control (`Admin` vs `Employee`).

2. **Q: Why did you choose MongoDB/Mongoose and React Context API instead of PostgreSQL and Redux Toolkit?**
   - **A:** MongoDB maps cleanly to JSON payloads in Express and React, and Mongoose schemas still give us strict types, enums, `ObjectId` references, and compound unique indexes (`{ employeeId, date }`, `{ employeeId, month, year }`). On the frontend, our only truly global cross-page state is the authenticated user session (`user`, `role`, `loading`), so React Context API (`AuthContext` in `client/src/context/AuthContext.jsx`) avoids Redux boilerplate while page-specific lists/forms remain cleanly encapsulated in local `useState`.

### Architecture & Request Flow
3. **Q: Walk through what happens internally when an Admin clicks "Save Changes" on an employee in `AdminEmployees.jsx`.**
   - **A:** `handleFormSubmit` validates required fields, email format, optional password length, and non-negative salary fields on the client. It calls `api.put('/employees/' + id, payload)` via Axios (`withCredentials: true`), sending the HTTP-only `token` cookie. Express runs `helmet`, `cors`, `express.json`, and `cookieParser`. The `/api/employees` router executes `protect` (verifies JWT, loads `req.user`, checks `isActive`) and `adminOnly` (ensures `role === 'admin'`). `employeeBaseValidation` (`express-validator`) checks the body, then `updateEmployee` validates the `ObjectId`, checks email uniqueness (`_id: { $ne: employee._id }`), optionally hashes a new password, saves to MongoDB, calls `clearEmployeeCache()` so stale cached listings are evicted, and returns the sanitized user object (`formatSafeEmployee`).

4. **Q: Why is `router.get('/my', protect, getMyPayrolls)` registered before `router.get('/:id', protect, getPayrollById)` in `server/routes/payroll.js`?**
   - **A:** Express evaluates routes in registration order. If `/:id` came first, a `GET /api/payroll/my` request would match `/:id` with `req.params.id = "my"`, fail `mongoose.Types.ObjectId.isValid('my')`, and return HTTP `400 Invalid payroll ID`. Putting `/my` on line 40 before `/:id` on line 42 ensures `/my` routes correctly.

### Authentication & Security
5. **Q: Why do you store the JWT in an HTTP-only cookie instead of `localStorage`?**
   - **A:** JavaScript running in the browser cannot read `HttpOnly` cookies via `document.cookie`, which protects the JWT from being stolen if an XSS vulnerability ever occurred. In `client/src/api.js`, Axios sets `withCredentials: true` so the browser attaches the cookie automatically, and on page reload `AuthContext` calls `GET /api/auth/me` to restore `user` state.

6. **Q: How do you prevent a user from registering themselves as an Admin via `POST /api/auth/register`?**
   - **A:** In `server/controllers/authController.js` (`registerUser`, lines 84–97), the server ignores any `role` or salary fields in `req.body` and explicitly hardcodes `role: 'employee'`, `basicSalary: 0`, `hra: 0`, `otherAllowance: 0`, and `isActive: true`.

7. **Q: What happens if an Admin deactivates an employee who is currently logged in with a valid 7-day JWT?**
   - **A:** `protect` (`server/middleware/auth.js`, lines 14–24) queries `User.findById(decoded.id).select('-password')` on every protected request and checks `if (!user.isActive)`. Even though the JWT signature is still valid, the backend immediately blocks the user with HTTP `403` ("Account is deactivated. Please contact Admin.").

8. **Q: Why did `cors()` in `server/server.js` need `exposedHeaders: ['X-Cache']`?**
   - **A:** By default, browsers only expose a small set of CORS-safelisted response headers to frontend JavaScript (`Axios`). Without `exposedHeaders: ['X-Cache']`, `response.headers['x-cache']` in `AdminEmployees.jsx` line 66 would be `undefined` when client and server run on different ports/origins, hiding the `Cache: HIT/MISS` indicator.

9. **Q: How does `loginLimiter` work and what happens when someone exceeds the limit?**
   - **A:** Mounted before validation on `POST /api/auth/login` (`server/routes/auth.js:30`), `loginLimiter` (`server/middleware/rateLimiter.js`) uses `express-rate-limit` allowing `5` requests per IP per `60000ms` (configurable via `.env`). On the 6th attempt within 60s, Express short-circuits with HTTP `429` JSON `{ message: 'Too many login attempts. Please try again later.' }` and standard `RateLimit-*` headers.

### Database & Business Logic
10. **Q: Why are `Attendance.date`, `Leave.startDate`, and `Leave.endDate` stored as `YYYY-MM-DD` strings instead of `Date` objects, and why do you use `Asia/Kolkata`?**
    - **A:** Storing calendar dates as `Date` objects introduces UTC midnight vs local timezone off-by-one-day bugs (e.g., `2026-12-01T00:00:00+05:30` becoming `2026-11-30T18:30:00Z`). Storing `YYYY-MM-DD` strings lets lexicographical comparisons (`startDate <= endDate`) and unique per-day indexes (`{ employeeId, date }`) behave deterministically. `getKolkataDateString()` uses `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' })` so "today" is always IST regardless of whether the server runs in UTC on Render.

11. **Q: How does `payrollController.js` calculate unpaid leave deductions when a leave spans across two months?**
    - **A:** `getApprovedUnpaidLeaveDaysForMonth()` (`server/controllers/payrollController.js:17–41`) builds `monthStart` (`YYYY-MM-01`) and `monthEnd` (`YYYY-MM-<daysInMonth>`) and queries `Leave` for `leaveType: 'Unpaid Leave'`, `status: 'approved'`, `startDate <= monthEnd`, `endDate >= monthStart`. It then clamps each leave's interval (`effectiveStart = max(startDate, monthStart)`, `effectiveEnd = min(endDate, monthEnd)`) and sums `calculateInclusiveDays(effectiveStart, effectiveEnd)` so only the days falling inside the selected payroll month are deducted.

12. **Q: Why does the `Payroll` schema duplicate `employeeName`, `employeeDepartment`, `employeeDesignation`, and salary components instead of only referencing `User`?**
    - **A:** Those are immutable point-in-time snapshot fields (`server/models/Payroll.js:10–21, 32–46`). If an employee receives a raise or moves departments six months later, historical payslips must still show the exact salary and job title from the month that payroll was generated.

13. **Q: Why do you soft-deactivate employees (`isActive: false`) instead of deleting them from MongoDB?**
    - **A:** `Attendance`, `Leave`, and `Payroll` all reference `User` via `employeeId`. Hard-deleting a `User` would break `.populate('employeeId')` queries and orphan historical payslips and attendance logs.

14. **Q: What is the difference between `POST /api/payroll/preview` and `POST /api/payroll/generate`?**
    - **A:** `previewPayroll` runs `buildPayrollCalculation()` and checks if a payroll record already exists (`alreadyGenerated` flag) without modifying MongoDB, allowing the Admin to inspect gross, unpaid leave deduction, and net pay first. `generatePayroll` never trusts client-calculated totals—it independently re-runs `buildPayrollCalculation()` on the backend, enforces duplicate prevention (both via `findOne` and the unique index `{ employeeId, month, year }`), and persists the snapshot.

15. **Q: Explain how `node-cache` works in `employeeController.js` and how stale data is avoided.**
    - **A:** `getEmployees` constructs a composite cache key `employees:<search>:<department>:<page>:<limit>`. On a cache hit (`employeeCache.get(cacheKey)`), it sets `X-Cache: HIT` and returns immediately without querying MongoDB. On a miss, it queries MongoDB, stores the payload with a 60s TTL (`EMPLOYEE_CACHE_TTL`), and sets `X-Cache: MISS`. Every write operation that affects the employee list (`registerUser`, `createEmployee`, `updateEmployee`, `deactivateEmployee`) calls `clearEmployeeCache()` (`employeeCache.flushAll()`) so stale data is never served.

16. **Q: How are employees prevented from viewing another employee's payslip?**
    - **A:** `GET /api/payroll/my` strictly filters by `{ employeeId: req.user._id }` from the verified JWT. `GET /api/payroll/:id` (`server/controllers/payrollController.js:303–312`) checks `if (req.user.role !== 'admin' && ownerId !== req.user._id.toString())` and returns HTTP `403`.

### Technical Challenges & Honest Limitations
17. **Q: What bugs or technical limitations currently exist in the codebase that you plan to fix next?**
    - **A:** Key verified findings include:
      1. **Port `5000` macOS conflict**: AirPlay Receiver occupies port `5000` on macOS, causing `EADDRINUSE` (addressed locally by switching to `5001`, still pending in `README.md`).
      2. **`generateEmployeeId()` race condition**: Both `authController.js` and `employeeController.js` duplicate `User.find({}, 'employeeId')` and compute `maxNumber + 1` in JS, which can collide under concurrent requests.
      3. **Pending leave over-application**: `calculateEmployeeLeaveBalances()` only counts `approved` leaves, allowing an employee to submit multiple overlapping-quota `pending` requests until Admin approval rejects them.
      4. **Reverse-proxy & CSRF gaps for production**: `app.set('trust proxy', 1)` is missing for Render (needed by `express-rate-limit`), and cross-site cookie auth (`sameSite: 'none'`) lacks CSRF token protection.
      5. **Zero automated tests**: Neither `server/` nor `client/` has Jest/Vitest/Supertest tests yet.
