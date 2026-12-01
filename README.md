# TechNova Payroll & HR Management System

## 1. Project Description
A minimal, beginner-friendly MERN Stack (MongoDB, Express.js, React.js, Node.js) web application built for CS1237 Full Stack MERN academic evaluation. It enables a company (**TechNova**) to manage employees, daily attendance, leave applications, monthly payroll calculations, and printable payslips from one centralized platform.

---

## 2. Problem Statement
Small organizations often track employee profiles, daily attendance logs, leave balances, and monthly salary calculations across disconnected spreadsheets. This leads to calculation errors, accidental duplicate payroll runs, difficulty checking leave balances before approval, and lack of role-based privacy for salary records. This project centralizes those five core HR workflows into a secure, role-based web application.

---

## 3. User Roles
1. **Admin**: Manages employee directory (add, view, edit, soft-deactivate), monitors company-wide attendance, approves/rejects leave requests, previews and generates monthly payroll, and views company overview statistics.
2. **Employee**: Registers or logs in to view personal profile/salary structure, check in and check out daily, view attendance history and working hours, apply for leave and track leave balances, and view/print personal payslips.

---

## 4. Main Modules
1. **Employee Management**: Sequential `EMPxxx` ID generation, CRUD with soft deactivation (`isActive: false`), search (name/email/ID), department filtering, and pagination.
2. **Attendance Management**: Once-per-day backend-timestamped Check-In & Check-Out (`Asia/Kolkata` calendar day), working hours calculation (`Xh Ym` / `In Progress`), personal history, and Admin date/search/paginated overview.
3. **Leave Management**: Four leave categories (`Casual Leave`, `Sick Leave`, `Paid Leave`, `Unpaid Leave`) using demo annual policy allowances (`server/config/leavePolicy.js`), inclusive day calculation, overlap prevention, dynamic balance calculation, and Admin approve/reject workflow.
4. **Payroll Management**: Backend calculation preview (`POST /api/payroll/preview`) and immutable snapshot generation (`POST /api/payroll/generate`), automatic deduction of approved Unpaid Leave days falling within the selected month, and duplicate prevention.
5. **Payslip Management**: Employee-isolated payslip history (`GET /api/payroll/my`, `GET /api/payroll/:id`) and printable payslip view (`window.print()` with `@media print` CSS for PDF export).

---

## 5. Technology Stack
- **Frontend**: React 18 (Vite), React Router DOM, Axios (`withCredentials: true`), React Context API, Plain CSS
- **Backend**: Node.js, Express.js, Mongoose, JSON Web Tokens (HTTP-only cookies), `bcrypt`, `express-validator`, `helmet`, `cookie-parser`, `cors`
- **Database**: MongoDB / MongoDB Atlas
- **Advanced Features**: `express-rate-limit` (login rate limiting), `node-cache` (employee listing caching)

---

## 6. Installation & Run Commands

### Prerequisites
- Node.js (v18+)
- MongoDB running locally on `127.0.0.1:27017` or a MongoDB Atlas connection string

### Backend Setup & Run
```bash
cd server
npm install
# Copy .env.example to .env and fill in values
npm run seed
npm run dev
```
The Express server runs at `http://localhost:5000`.

### Frontend Setup & Run
Open a second terminal:
```bash
cd client
npm install
npm run dev
```
The Vite React app runs at `http://localhost:5173`.

---

## 7. Environment Variables

### Backend (`server/.env.example`)
| Variable | Purpose |
| :--- | :--- |
| `PORT` | Backend server port (`5000`) |
| `NODE_ENV` | `development` locally, `production` on Render |
| `CLIENT_URL` | Frontend origin allowed by CORS (`http://localhost:5173` or Vercel URL) |
| `MONGO_URI` | Local MongoDB or MongoDB Atlas URI |
| `JWT_SECRET` | Secret key used to sign/verify JWT cookies |
| `LOGIN_RATE_LIMIT_WINDOW_MS` | Rate-limit window in milliseconds (`60000`) |
| `LOGIN_RATE_LIMIT_MAX` | Max login attempts per IP per window (`5`) |
| `EMPLOYEE_CACHE_TTL` | Cache expiration in seconds (`60`) |

### Frontend (`client/.env.example`)
| Variable | Purpose |
| :--- | :--- |
| `VITE_API_URL` | Backend API base URL (optional locally due to Vite proxy; set to Render `/api` URL in production) |

---

## 8. Demo Credentials
Run `npm run seed` inside `server/` (safe to run multiple times; skips existing accounts):
- **Admin**: `admin@technova.com` / `Admin@123`
- **Sample Employee**: `rahul@technova.com` / `Rahul@123`

---

## 9. API Overview

### Auth (`/api/auth`)
- `POST /api/auth/register` — Public Employee registration (sets HTTP-only cookie, forces `role: 'employee'`)
- `POST /api/auth/login` — Rate-limited login (`5` requests / `60s`), sets HTTP-only JWT cookie
- `POST /api/auth/logout` — Clears auth cookie
- `GET /api/auth/me` — Returns current authenticated user

### Employees (`/api/employees`, Admin Only)
- `GET /api/employees` — Paginated active employees with `?search=`, `?department=`, `?page=`, `?limit=` (`node-cache` + `X-Cache: HIT/MISS`)
- `GET /api/employees/:id` — Single employee details
- `POST /api/employees` — Add employee with auto-generated `EMPxxx` ID and `bcrypt` hash
- `PUT /api/employees/:id` — Edit employee details & salary structure
- `DELETE /api/employees/:id` — Soft-deactivate employee (`isActive: false`)

### Attendance (`/api/attendance`)
- `POST /api/attendance/check-in` — Employee check-in (once per `Asia/Kolkata` day)
- `POST /api/attendance/check-out` — Employee check-out
- `GET /api/attendance/my` — Employee's own attendance history
- `GET /api/attendance/my/today` — Today's attendance record
- `GET /api/attendance` — Admin overview with `?date=`, `?search=`, `?page=`, `?limit=`

### Leaves (`/api/leaves`)
- `POST /api/leaves` — Employee leave application (overlap & balance validated)
- `GET /api/leaves/my` — Employee's own leave history
- `GET /api/leaves/my/balance` — Current year's remaining leave balances
- `GET /api/leaves` — Admin list with `?status=` filter & pagination
- `PUT /api/leaves/:id/status` — Admin approves or rejects a pending request

### Payroll (`/api/payroll`)
- `POST /api/payroll/preview` — Admin-only salary & unpaid leave calculation preview
- `POST /api/payroll/generate` — Admin-only payroll snapshot creation (unique per employee/month/year)
- `GET /api/payroll` — Admin-only payroll history with `?month=`, `?year=`, pagination
- `GET /api/payroll/my` — Employee's own payslips
- `GET /api/payroll/:id` — Admin (any) or Employee (own only) payslip details

---

## 10. Database Collections (MongoDB)
1. **Users** (`users`): Admin and Employee accounts, `employeeId`, department, designation, joining date, salary structure (`basicSalary`, `hra`, `otherAllowance`), `isActive`.
2. **Attendance** (`attendances`): Daily `checkIn` and `checkOut` linked to `User`, unique index on `{ employeeId, date }`.
3. **Leaves** (`leaves`): Leave applications (`leaveType`, `startDate`, `endDate`, `days`, `reason`, `status`, `reviewedBy`, `reviewedAt`).
4. **Payroll** (`payrolls`): Monthly salary snapshots (`employeeName`, `employeeDepartment`, `employeeDesignation`, `basicSalary`, `hra`, `otherAllowance`, `bonus`, `workingDays`, `unpaidLeaveDays`, `unpaidLeaveDeduction`, `otherDeductions`, `grossSalary`, `netSalary`, `createdBy`), unique index on `{ employeeId, month, year }`.

---

## 11. Architecture Diagram

```mermaid
flowchart LR
    Browser["React SPA (Vite)\nContext API + Axios (withCredentials)"]
    API["Express.js Server\nHelmet + CORS + Cookie Parser"]
    Limiter["Rate Limiter\n(express-rate-limit)"]
    Cache["In-Memory Cache\n(node-cache)"]
    Auth["JWT Cookie Auth & RBAC\n(protect / adminOnly)"]
    Controllers["Controllers & Validation\n(express-validator)"]
    Mongo["MongoDB Atlas\n(Users, Attendance, Leaves, Payroll)"]

    Browser -- "HTTP + HTTP-Only Cookie" --> API
    API --> Limiter
    API --> Auth
    Auth --> Controllers
    Controllers <--> Cache
    Controllers <--> Mongo
```

See [docs/architecture.md](docs/architecture.md) for a detailed breakdown.

---

## 12. Database Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ ATTENDANCE : "records daily"
    USERS ||--o{ LEAVES : "applies for"
    USERS ||--o{ LEAVES : "reviews (Admin)"
    USERS ||--o{ PAYROLL : "receives monthly"
    USERS ||--o{ PAYROLL : "generates (Admin)"

    USERS {
        ObjectId _id PK
        string name
        string email UK
        string password
        string role
        string employeeId UK
        string department
        string designation
        date joiningDate
        number basicSalary
        number hra
        number otherAllowance
        boolean isActive
    }
    ATTENDANCE {
        ObjectId _id PK
        ObjectId employeeId FK
        string date
        date checkIn
        date checkOut
    }
    LEAVES {
        ObjectId _id PK
        ObjectId employeeId FK
        string leaveType
        string startDate
        string endDate
        number days
        string reason
        string status
        ObjectId reviewedBy FK
        date reviewedAt
    }
    PAYROLL {
        ObjectId _id PK
        ObjectId employeeId FK
        string employeeName
        string employeeDepartment
        string employeeDesignation
        number month
        number year
        number basicSalary
        number hra
        number otherAllowance
        number bonus
        number workingDays
        number unpaidLeaveDays
        number unpaidLeaveDeduction
        number otherDeductions
        number grossSalary
        number netSalary
        ObjectId createdBy FK
    }
```

See [docs/database.md](docs/database.md) for schema and index notes.

---

## 13. Advanced Features

### Advanced Feature 1: Login Rate Limiting (`express-rate-limit`)
- Applied in `server/middleware/rateLimiter.js` and mounted before the validation/controller on `POST /api/auth/login`.
- Allows up to `5` login requests per IP per `60` seconds, returning HTTP `429` with `"Too many login attempts. Please try again later."` and standard `RateLimit-*` headers when exceeded.
- Protects against brute-force password guessing without slowing down normal API endpoints.

### Advanced Feature 2: API Caching (`node-cache`)
- Implemented in `server/config/cache.js` and `server/controllers/employeeController.js` for `GET /api/employees`.
- Keys are scoped by search, department, page, and limit (`employees:<search>:<department>:<page>:<limit>`) with a `60`-second TTL.
- Sets the `X-Cache: MISS` header on database fetches and `X-Cache: HIT` on cached responses (exposed via CORS `exposedHeaders: ['X-Cache']`).
- Automatically invalidates (`clearEmployeeCache()`) whenever an employee is registered, added, edited, or deactivated so stale data is never served.

---

## 14. Team Members & Contributions
*(Fill in your team's names and roll numbers before final submission)*

| Team Member | Role / Responsibilities |
| :--- | :--- |
| Member 1 (Placeholder) | Project setup, Authentication & Authorization, Rate Limiting, Security Middleware |
| Member 2 (Placeholder) | Employee Management (CRUD, Search/Filter, Pagination, `node-cache`), Attendance Management |
| Member 3 (Placeholder) | Leave Management (Balances, Approval Workflow), Payroll & Payslips, UI Styling & Docs |

---

## 15. Deployment Instructions (MongoDB Atlas + Render + Vercel)

### Step 1: Database (MongoDB Atlas)
1. Create a free MongoDB Atlas cluster and database user.
2. Allow network access (or Render outbound IPs) and copy the connection string (`mongodb+srv://...`).

### Step 2: Backend (Render)
1. Create a new **Web Service** on Render pointing to the `server` root directory.
2. Build Command: `npm install`
3. Start Command: `npm start`
4. Set Environment Variables on Render:
   - `PORT=5000` (or Render default)
   - `NODE_ENV=production`
   - `MONGO_URI=<your MongoDB Atlas URI>`
   - `JWT_SECRET=<strong random secret>`
   - `CLIENT_URL=<your Vercel frontend URL, e.g. https://your-app.vercel.app>`
   - `LOGIN_RATE_LIMIT_WINDOW_MS=60000`
   - `LOGIN_RATE_LIMIT_MAX=5`
   - `EMPLOYEE_CACHE_TTL=60`
5. Run the seed script once (`npm run seed`) using Render Shell or locally against Atlas `MONGO_URI` to create the Admin account.

### Step 3: Frontend (Vercel)
1. Import the repository on Vercel with Root Directory set to `client`.
2. Framework Preset: **Vite** (`npm run build`, output directory `dist`).
3. Set Environment Variable:
   - `VITE_API_URL=https://<your-render-backend-url>/api`
4. Deploy and verify `CLIENT_URL` on Render matches the exact deployed Vercel origin (without trailing slash) so HTTP-only cross-site cookies (`sameSite: 'none'`, `secure: true`) work over HTTPS.

---

## 16. Presentation Preparation
See [docs/presentation-outline.md](docs/presentation-outline.md) for a step-by-step live demo and viva guide.
