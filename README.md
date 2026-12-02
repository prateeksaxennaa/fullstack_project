# TechNova Payroll & HR Management System

## 1. Project Description & Objective
A full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) web application developed for the **CS1237 Full Stack Application Development** semester project. Its objective is to give a company (**TechNova**) a centralized, role-isolated platform for managing employees, daily attendance, leave requests, monthly payroll calculations, real-time notifications, and printable payslips.

---

## 2. Problem Statement
Small organizations often track employee profiles, daily attendance logs, leave balances, and monthly salary calculations across disconnected spreadsheets. This leads to formula mistakes, accidental duplicate payroll runs, missing leave-balance checks prior to approval, and weak privacy for salary data. TechNova centralizes all five HR workflows with server-side validation, MongoDB unique indexes, HTTP-only cookie authentication, and WebSocket notifications.

---

## 3. User Roles
1. **Admin (`admin`)**: Manages employee directory (create, view profile, edit, search, filter active/inactive, soft-deactivate, activate/reactivate), monitors company-wide attendance, searches/approves/rejects leave requests, previews and generates immutable monthly payrolls, and views overview statistics.
2. **Employee (`employee`)**: Submits self-registration (pending Admin activation) or logs in, checks in and checks out daily (`Asia/Kolkata`), views attendance history and working hours, tracks annual leave balances, applies for or cancels pending leave requests, receives real-time Socket.IO notifications, and views/prints personal payslips.

---

## 4. Main Modules & Live Control Panel
1. **Employee Management**: Atomic `EMPxxx` ID generation via MongoDB `Counter` (`findOneAndUpdate` + `$inc`), CRUD with soft deactivation (`isActive: false`) and activation (`PUT /api/employees/:id/activate`), search, department & status filtering, pagination, dedicated `/admin/employees/:id` profile route, and `node-cache` directory caching.
2. **Attendance Management**: Once-per-day backend-timestamped Check-In & atomic Check-Out (`Asia/Kolkata` calendar day), working hours (`Xh Ym` / `In Progress`), personal history, and Admin searchable/date-filtered paginated overview.
3. **Leave Management**: Four leave types (`Casual Leave`, `Sick Leave`, `Paid Leave`, `Unpaid Leave`) using calendar days (`server/config/leavePolicy.js`), past-date & overlap prevention, pending quota reservation, multi-year split validation, employee cancellation (`DELETE /api/leaves/:id`), and atomic Admin approve/reject review.
4. **Payroll Management**: Backend calculation preview (`POST /api/payroll/preview`) and immutable snapshot generation (`POST /api/payroll/generate`), automatic deduction of approved `Unpaid Leave` days falling within the selected month (`grossSalary / workingDays * unpaidLeaveDays`), working-days validation against month length, searchable employee selector, and `409 Conflict` duplicate prevention.
5. **Payslip Management**: Employee-isolated payslip history (`GET /api/payroll/my`, `GET /api/payroll/:id` with ownership check) and printable payslip modal (`window.print()` with `@media print` CSS for PDF export).
6. **TechNova Live Control Panel (`LiveFooter`)**: A Swiss neo-brutalist 3D mechanical keycap footer rendered inside authenticated `Layout.jsx` (`client/src/components/LiveFooter.jsx` + `LiveFooter.css`) featuring:
   - Live IST (`Asia/Kolkata`) clock and calendar date (`tabular-nums`, cleaned-up `setInterval`)
   - Role-based 3D CSS mechanical keycaps (`Overview`, `Esc` secure logout confirmation, and Admin/Employee navigation links with `useLocation` active highlighting)
   - Live `/api/health` monitoring (every 60s while visible, with `AbortController` cleanup) and reused `SocketContext` connection status (`LIVE: CONNECTED / DISCONNECTED`)
   - Hidden automatically on `@media print` so printable payslips stay clean

---

## 5. Technology Stack
- **Frontend**: React 18 (Vite), React Router DOM (`useParams`, `useNavigate`, `useLocation`, `NavLink`), Axios (`withCredentials: true` + CSRF interceptor), React Context API (`AuthContext`, `SocketContext`), Plain CSS (Flexbox & Grid, 3D tactile keycaps, responsive drawer, `@media print`)
- **Backend**: Node.js (`>=20.0.0`), Express.js, Mongoose, `socket.io`, `jsonwebtoken` (HTTP-only cookies), `bcrypt`, `express-validator`, `helmet`, `cookie-parser`, `cors`, custom HMAC CSRF middleware, input key sanitization
- **Database**: MongoDB / MongoDB Atlas (`users`, `attendances`, `leaves`, `payrolls`, `counters`)
- **Advanced Features**:
  1. `express-rate-limit` (login + registration brute-force rate limiting)
  2. `node-cache` (employee directory caching with `X-Cache: HIT/MISS` and write invalidation; Redis migration plan documented in `docs/final-checklist.md`)
  3. `Socket.IO` (cookie-authenticated private room notifications for `leave:updated`, `payroll:generated`, `leave:created`, plus disconnect on deactivation/logout)
- **Testing**: Jest + Supertest + `socket.io-client` against isolated `payroll_hr_test` database (`12/12` tests passing, `76.89%` statement / `77.28%` line coverage)

---

## 6. Local Installation & Run Commands

### Prerequisites
- Node.js `v20+` (verified locally on `v26.11.1`)
- MongoDB running locally on `127.0.0.1:27017` (`mongod`) or a MongoDB Atlas connection string

### 1. Backend Setup & Run (`http://localhost:5001`)
*(Port `5001` is used by default to avoid macOS Control Center / AirPlay Receiver port `5000` conflicts.)*
```bash
cd server
npm install
cp -n .env.example .env
npm run seed
npm run dev
```

### 2. Frontend Setup & Run (`http://localhost:5173`)
Open a second terminal:
```bash
cd client
npm install
cp -n .env.example .env
npm run dev
```

### 3. Testing & Production Build Commands
```bash
# Backend Jest + Supertest + Socket.IO test suite with coverage (uses isolated payroll_hr_test DB)
cd server && npm test

# Frontend production build verification
cd client && npm run build
```

---

## 7. Environment Variables

### Backend (`server/.env.example`)
| Variable | Purpose |
| :--- | :--- |
| `PORT` | Backend server port (`5001`) |
| `NODE_ENV` | `development` locally, `production` on Render, `test` for Jest |
| `CLIENT_URL` | Frontend origin allowed by CORS & Socket.IO (`http://localhost:5173` or Vercel URL) |
| `MONGO_URI` | Local MongoDB or MongoDB Atlas URI |
| `JWT_SECRET` | Secret key used to sign/verify JWTs and HMAC CSRF tokens (min 16 chars in production) |
| `LOGIN_RATE_LIMIT_WINDOW_MS` | Login rate-limit window in ms (`60000`) |
| `LOGIN_RATE_LIMIT_MAX` | Max login attempts per IP per window (`5`) |
| `REGISTER_RATE_LIMIT_WINDOW_MS` | Registration rate-limit window in ms (`900000`) |
| `REGISTER_RATE_LIMIT_MAX` | Max registrations per IP per window (`10`) |
| `EMPLOYEE_CACHE_TTL` | Cache expiration in seconds (`60`) |

### Frontend (`client/.env.example`)
| Variable | Purpose |
| :--- | :--- |
| `VITE_API_URL` | Backend `/api` base URL (`http://localhost:5001/api` locally, or `https://<render-app>.onrender.com/api` in production) |

---

## 8. Demo Credentials (Synthetic Academic Data)
Run `npm run seed` inside `server/` (safe and repeatable; skips existing accounts and populates synthetic employees, yesterday's attendance, pending & approved leaves, and a historical payroll record without resetting existing data):
- **Demo Admin**: `admin@technova.com` (see `server/seed.js` for synthetic password)
- **Demo Employees**: `rahul@technova.com`, `priya@technova.com`, `arjun@technova.com` (see `server/seed.js` for synthetic passwords)
- *(Self-registered accounts created at `/register` start as `isActive: false` and must be activated by Admin under **Employees -> Account Status: Inactive / Pending**.)*

---

## 9. API Summary (29 Endpoints)
- **Health**: `GET /api/health`
- **Auth (`/api/auth`)**: `GET /csrf-token`, `POST /register`, `POST /login`, `POST /logout`, `GET /me`
- **Employees (`/api/employees`, Admin)**: `GET /options`, `GET /`, `GET /:id`, `POST /`, `PUT /:id/activate`, `PUT /:id`, `DELETE /:id`
- **Attendance (`/api/attendance`)**: `POST /check-in`, `POST /check-out`, `GET /my`, `GET /my/today`, `GET /` (Admin)
- **Leaves (`/api/leaves`)**: `POST /`, `GET /my`, `GET /my/balance`, `DELETE /:id`, `GET /` (Admin), `PUT /:id/status` (Admin)
- **Payroll (`/api/payroll`)**: `POST /preview` (Admin), `POST /generate` (Admin), `GET /my`, `GET /` (Admin), `GET /:id` (Admin or owner)

---

## 10. System Architecture & Database Diagrams
- System Architecture: [docs/architecture.md](docs/architecture.md)
- Database ER Diagram & Indexes: [docs/database.md](docs/database.md)
- Academic MERN Topic Mapping & LiveFooter Viva Q&A: [docs/mern-topics.md](docs/mern-topics.md)
- Automated Testing Guide: [docs/testing.md](docs/testing.md)
- Live Demo Script (10–12 mins): [docs/demo-script.md](docs/demo-script.md)
- Final Submission Checklist: [docs/final-checklist.md](docs/final-checklist.md)

```mermaid
flowchart LR
    Browser["React 18 SPA (Vite :5173)\nContext API + Axios + Socket.IO Client + LiveFooter"]
    API["Express + Socket.IO Server (:5001)\nHelmet + CORS + CSRF + Sanitizer"]
    Limiter["Rate Limiters\n(login & register)"]
    Cache["node-cache\n(Employees 60s TTL)"]
    Auth["JWT Cookie Auth & RBAC\n(protect / adminOnly)"]
    Mongo["MongoDB / Atlas\n(users, attendances, leaves, payrolls, counters)"]

    Browser -- "HTTP JSON + HttpOnly Cookie + X-CSRF-Token" --> API
    Browser <-- "WebSocket (Cookie-Auth Rooms)" --> API
    API --> Limiter
    API --> Auth
    Auth <--> Cache
    Auth <--> Mongo
```

---

## 11. Advanced Feature Demo Steps
1. **API Caching (`node-cache`)**: Open **Employees** as Admin (`Cache: MISS`) -> refresh (`Cache: HIT`) -> add/edit/activate an employee -> refresh (`Cache: MISS`).
2. **Real-Time Socket.IO Notifications**: Open two browser sessions (Admin in normal window, Employee in incognito). Admin approves Employee's leave or generates Employee's payroll -> Employee receives a live banner notification and data refreshes automatically; `LiveFooter` shows `LIVE: CONNECTED`.
3. **Rate Limiting**: Submit `>5` invalid login attempts within 60 seconds -> 6th attempt returns HTTP `429`.

---

## 12. Deployment Instructions (MongoDB Atlas + Render + Vercel)

- **Live URLs**:
  - Frontend (Vercel): *Pending deployment*
  - Backend (Render): *Pending deployment*

### Platform Configuration
| Platform | Root Directory | Build Command | Start / Output | Key Configuration |
| :--- | :--- | :--- | :--- | :--- |
| **MongoDB Atlas** | — | — | M0 Cluster | Allow Render access, copy `mongodb+srv://...` URI, run `npm run seed` once against Atlas |
| **Render (Backend)** | `server` | `npm install` | `npm start` | Node `>=20`, `NODE_ENV=production`, `CLIENT_URL`, `MONGO_URI`, `JWT_SECRET` (`>=16` chars), `trust proxy: 1` active |
| **Vercel (Frontend)** | `client` | `npm run build` | `dist` | `client/vercel.json` handles SPA refresh rewrites; set `VITE_API_URL=https://<render-app>.onrender.com/api` |

- **Cross-Origin Cookie & WebSocket Proxy Guidance:**
  - Standard deployment uses `VITE_API_URL=https://<render-app>.onrender.com/api` with `sameSite: 'none'`, `secure: true`, and native Render WebSocket (`wss://`) support.
  - If strict browsers block third-party cookies across `.vercel.app` and `.onrender.com`, you can proxy `/api/:path*` via Vercel rewrites (`VITE_API_URL=/api`), **keeping in mind that standard Vercel HTTP rewrites do not support WebSocket upgrades**—`SocketContext.jsx` uses `transports: ['polling', 'websocket']` so Socket.IO continues working over HTTP long-polling if WebSocket upgrades are unavailable, or you can connect a custom subdomain (`api.yourdomain.com` + `app.yourdomain.com`) for full same-site cookies and WebSockets.
- **Verification:** Check `https://<render-app>.onrender.com/api/health`, log in on the Vercel URL, refresh the page (`GET /api/auth/me` preserves session), and verify `LiveFooter` shows `API: OK · DB: CONNECTED` and `LIVE: CONNECTED`.

---

## 13. Known Limitations
- **Redis Caching:** Uses in-memory `node-cache` locally until managed Redis (`REDIS_URL`) credentials are provisioned.
- **In-Memory Rate Limiting:** Single-instance memory store (`express-rate-limit`).
- **Dependency Audit Advisories:** `npm audit` reports install-time/dev/major-upgrade advisories (`tar` via `bcrypt`'s `@mapbox/node-pre-gyp`, `react-router-dom@6` vs `@7`, `vite@5` vs `@8`, `ws` via `socket.io-client` server-side/dev tests, `jest@30` / `glob` / `minimatch`); kept on compatible non-breaking versions intentionally.
- **Browser Testing:** Automated tests cover backend APIs & Socket.IO (`12/12` passing); frontend production build passes (`146` modules), while live Chrome DevTools automation could not attach (`DevToolsActivePort` missing) and remains for manual browser inspection.

---

## 14. Team Members & Contributions
*(Fill in student names, roll numbers, and GitHub handles before final submission)*

| Team Member | Suggested Ownership |
| :--- | :--- |
| Member 1 (Placeholder) | React Frontend, `LiveFooter` 3D Keycaps & Responsive CSS, React Router (`useParams`, `useNavigate`, `useLocation`), Context API |
| Member 2 (Placeholder) | Express Backend, REST APIs, Auth/CSRF/RBAC, MongoDB Models & HR/Payroll Business Logic |
| Member 3 (Placeholder) | Caching, Socket.IO Real-Time Notifications, Jest/Supertest Suite, Deployment & Documentation |
