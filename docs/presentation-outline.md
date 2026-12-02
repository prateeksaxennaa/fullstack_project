# Faculty Presentation & Viva Outline — CS1237 MERN Project (10–12 Minutes)

> **Note:** Final presentation slides PDF inside `docs/` is **pending** creation by the team before final submission.

## 1. Suggested 3-Member Presentation Split (10–12 Minutes Total)
- **Member 1 (3.5 mins) — Frontend, UI & State Management:** Problem statement, React SPA, React Router (`ProtectedRoute`, `useParams`, `useNavigate`), `AuthContext`, `SocketContext`, responsive retro neo-brutalist CSS, and client-side validation.
- **Member 2 (3.5 mins) — Backend, Security & Core HR Logic:** Express architecture, REST endpoints, `HttpOnly` JWT cookies, HMAC CSRF protection, RBAC (`protect`, `adminOnly`), MongoDB models & atomic `EMPxxx` `Counter`, Attendance IST logic, Leave balance reservation, and Payroll immutable snapshots.
- **Member 3 (3.5 mins) — Advanced Features, Testing & Deployment:** `node-cache` (`X-Cache: HIT/MISS`), Socket.IO real-time private rooms, `express-rate-limit`, Jest + Supertest (`76%+` backend coverage), and Atlas/Render/Vercel deployment plan.
- **Q&A Buffer (1.5 mins):** Viva questions covering architecture, security, and formulas.

---

## 2. Live Demo Walkthrough
1. **Authentication & Pending Activation:**
   - Register a new employee on `/register` -> show `isActive: false` pending notice.
   - Sign in as Admin (`admin@technova.com`) -> DevTools -> Application -> Cookies (`token` & `csrfSecret` are `HttpOnly`, nothing in `localStorage`).
2. **Employee Directory + `node-cache` + `useParams`:**
   - Open **Employees** -> filter **Inactive / Pending** -> click **Activate** -> switch to **Active Only**.
   - Demonstrate `Cache: MISS` -> reload `Cache: HIT` -> edit employee -> `Cache: MISS`.
   - Click **View** -> navigate to `/admin/employees/:id` (`useParams` + `useNavigate`).
3. **Two-Session Real-Time Socket.IO Demo (Admin + Employee):**
   - Open Employee (`rahul@technova.com`) in an incognito window.
   - Employee checks in (`My Attendance`) and submits an **Unpaid Leave** (`My Leaves`).
   - Admin sees live notification banner -> opens **Leave Requests** -> clicks **Approve** -> Employee sees live `leave:updated` banner without refreshing!
4. **Payroll Generation & Printable Payslip:**
   - Admin opens **Payroll** -> selects Rahul -> clicks **Calculate Preview** (shows automatic Unpaid Leave deduction) -> clicks **Generate Payroll**.
   - Employee immediately receives `payroll:generated` banner -> opens **My Payslips** -> **View & Print Payslip** -> **Print / Save as PDF**.
5. **Rate Limiting Demo:**
   - Sign out and submit 6 rapid login attempts -> 6th returns HTTP `429`.
