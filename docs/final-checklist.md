# CS1237 Final Submission Checklist — TechNova

Use this checklist to complete the remaining manual, deployment, and team steps before final university submission.

---

## 1. Local Code & Verification (Completed)
- [x] **29 REST API endpoints** verified across 5 resource modules + `/api/health`
- [x] **5 MongoDB collections** (`users`, `attendances`, `leaves`, `payrolls`, `counters`) with unique indexes
- [x] **Security**: `bcrypt` hashing, `HttpOnly` JWT cookies, RBAC (`protect`, `adminOnly`), HMAC `X-CSRF-Token` verification, `helmet`, `cors`, `sanitizeInput`, `loginLimiter` + `registerLimiter`, startup env validation, Socket.IO disconnect on deactivation/logout
- [x] **Advanced Features**: `node-cache` (`X-Cache: HIT/MISS` + invalidation), Socket.IO cookie-authenticated private rooms, `express-rate-limit`, Jest + Supertest (`12/12` tests passing, `76.89%` statements / `77.28%` lines)
- [x] **Frontend Build & UI Polish**: `cd client && npm run build` passes (`146` modules); includes `LiveFooter` 3D keycap control panel (`LiveFooter.jsx`, `LiveFooter.css`)
- [ ] **Live Browser Visual Walkthrough**: Manually inspect Admin & Employee dashboards, `LiveFooter` responsiveness (`320px`–`1440px`), `Esc` logout modal, and `@media print` payslip export in Chrome (Chrome DevTools MCP could not attach in automated pass).
- [x] **Synthetic Demo Data**: `cd server && npm run seed` seeds 4 demo accounts (`EMP001`–`EMP004`), attendance, pending & approved leaves, and a payroll snapshot idempotently

---

## 2. GitHub & Team Contributions (Requires Team Action)
- [ ] Replace placeholder rows in `README.md` (Section 14) with all 3 students' real names, roll numbers, and GitHub handles.
- [ ] Ensure `.env`, `node_modules/`, `client/dist/`, and `server/coverage/` remain untracked (verified in `.gitignore`).
- [ ] Review all staged/unstaged changes locally, then let each team member commit their genuine contributions from their own GitHub account (`git log` currently shows 2 commits by 1 contributor).
- [ ] Confirm the GitHub repository visibility is **Public** (or shared with faculty evaluator).

---

## 3. Cloud Deployment (Requires User Accounts & Credentials)

### A. MongoDB Atlas
- [ ] Create a free M0 cluster on MongoDB Atlas and create a database user (strong password, never committed to Git).
- [ ] Allow Render outbound IP access (or `0.0.0.0/0` temporarily for academic evaluation).
- [ ] Copy the Atlas `mongodb+srv://...` connection string.
- [ ] Run `MONGO_URI="<atlas-uri>" JWT_SECRET="<strong-secret>" node seed.js` once inside `server/` to seed the demo Admin & synthetic accounts.

### B. Render (Backend Web Service)
- [ ] Create a new **Web Service** linked to your GitHub repo.
- [ ] **Root Directory:** `server`
- [ ] **Build Command:** `npm install`
- [ ] **Start Command:** `npm start`
- [ ] **Node Version:** `>=20.0.0` (configured via `engines` in `server/package.json`)
- [ ] **Environment Variables:**
  - `NODE_ENV=production`
  - `PORT=5001` (or Render default `$PORT`)
  - `CLIENT_URL=https://<your-vercel-app>.vercel.app` (exact origin, no trailing slash)
  - `MONGO_URI=<your-mongodb-atlas-uri>`
  - `JWT_SECRET=<random-secret-at-least-16-chars>`
  - `LOGIN_RATE_LIMIT_WINDOW_MS=60000`
  - `LOGIN_RATE_LIMIT_MAX=5`
  - `REGISTER_RATE_LIMIT_WINDOW_MS=900000`
  - `REGISTER_RATE_LIMIT_MAX=10`
  - `EMPLOYEE_CACHE_TTL=60`
- [ ] **Verify:** Visit `https://<your-render-app>.onrender.com/api/health` -> expect `{"status":"ok","message":"Payroll & HR API is running","database":"connected"}`.

### C. Vercel (Frontend SPA)
- [ ] Import the GitHub repo on Vercel.
- [ ] **Root Directory:** `client`
- [ ] **Framework Preset:** `Vite`
- [ ] **Build Command:** `npm run build`
- [ ] **Output Directory:** `dist` (`client/vercel.json` handles SPA route refresh rewrites)
- [ ] **Environment Variable:** `VITE_API_URL=https://<your-render-app>.onrender.com/api`
- [ ] **Cross-Site Cookie Check:** Test login & page reload in Chrome and Safari on the deployed Vercel URL. If strict browser settings block `sameSite: 'none'` cookies from `.onrender.com`:
  - Update `client/vercel.json` to rewrite `/api/:path*` -> `https://<your-render-app>.onrender.com/api/:path*` and `/socket.io/:path*` -> `https://<your-render-app>.onrender.com/socket.io/:path*`
  - Set `VITE_API_URL=/api` on Vercel and redeploy (keeps cookies first-party/same-origin without moving JWTs to `localStorage`).
- [ ] Add live Frontend & Backend URLs to `README.md`.

---

## 4. Optional Redis Migration Plan (Only After Approval & Redis Credentials)
1. Provision a managed Redis service (e.g., Upstash / Redis Cloud) and obtain `REDIS_URL`.
2. Install `redis` (`npm install redis` in `server/`).
3. Replace `node-cache` in `server/config/cache.js` with a `createClient({ url: process.env.REDIS_URL })` wrapper using `SETEX` (60s TTL), `GET`, and prefix-based `SCAN` + `DEL` on `employees:*` keys (never `FLUSHALL`), keeping MongoDB fallback if Redis disconnects.
4. Remove `node-cache` from `server/package.json` and test `MISS -> HIT -> mutation -> MISS`.

---

## 5. Presentation & Academic Deliverables
- [ ] Export your 10–12 minute slide deck as a PDF inside `docs/` (e.g., `docs/TechNova-CS1237-Presentation.pdf`).
- [ ] Rehearse the walkthrough in `docs/demo-script.md` and review `docs/mern-topics.md` + `docs/project-analysis/mern-topics-and-viva.md`.
- [ ] Confirm `npm audit` advisory status is understood (transitive `tar` in `@mapbox/node-pre-gyp` and `react-router` / `ws` advisories documented; do not run `--force` breaking upgrades before testing).
