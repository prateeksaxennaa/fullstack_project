# 10–12 Minute Presentation & Live Demo Script — TechNova (CS1237)

## Timing Breakdown (11–12 Minutes Total)
| Segment | Duration | Speaker | Focus |
| :--- | :--- | :--- | :--- |
| 1. Problem, Roles & Architecture | 2.5 mins | Member 1 | Spreadsheet problems, Admin vs Employee roles, 3-tier diagram |
| 2. Auth, CSRF, Employee CRUD & Caching | 3.0 mins | Member 2 | Pending activation, `HttpOnly` cookies, `EMPxxx` atomic counter, `node-cache` HIT/MISS |
| 3. Attendance, Leaves, Socket.IO & Payroll | 3.5 mins | Member 3 | Two-session Socket.IO demo, unpaid leave payroll calc, PDF payslip print, `429` rate limit |
| 4. Testing Summary & Faculty Q&A | 2.5 mins | All | Jest/Supertest (`12/12` passing, `76.89%` coverage) + Viva Q&A |

---

## Step-by-Step Live Demo Sequence

### Setup Before Presenting
- Terminal 1 (`server/`): `npm run seed` (idempotent) then `npm run dev` (`http://localhost:5001`).
- Terminal 2 (`client/`): `npm run dev` (`http://localhost:5173`).
- Open **Browser Window A (Normal)** for Admin and **Browser Window B (Incognito)** for Employee (`rahul@technova.com`).

### Step 1 — Registration & Admin Activation (1.5 mins)
1. In **Window B**, open `/register` and register a synthetic employee (e.g., `Meera Iyer`, `meera@technova.com`). Show the message: *"pending Admin activation"* (cannot log in yet).
2. In **Window A**, log in as **Admin** (`admin@technova.com` — password in `server/seed.js`).
3. Open DevTools -> **Application -> Cookies** to prove `token` and `csrfSecret` are `HttpOnly` and `localStorage` is empty.
4. Go to **Employees** -> filter **Account Status: Inactive / Pending** -> click **Activate** on `Meera Iyer`.

### Step 2 — `node-cache` (`HIT` / `MISS`) & `useParams` Profile (1.5 mins)
1. Switch **Account Status** back to **Active Only** and inspect the footer: **`Cache: MISS`** (or `X-Cache: MISS` in Network tab).
2. Click Next/Previous or re-select filter -> show **`Cache: HIT`**.
3. Click **Edit** on any employee and save -> next load shows **`Cache: MISS`** (cache automatically invalidated).
4. Click **View** -> show `/admin/employees/:id` route powered by React Router `useParams` & `useNavigate`.

### Step 3 — Two-Session Socket.IO Real-Time Demo (2.5 mins)
1. In **Window B (Incognito)**, log in as **Rahul Sharma** (`rahul@technova.com`).
2. On **Employee Overview** / **My Attendance**, click **Check In** -> show IST timestamp; click **Check Out** -> show `0h 0m` / `Completed`.
3. Open **My Leaves** -> submit a **1-day Unpaid Leave** for tomorrow -> **Window A (Admin)** immediately shows the `New Unpaid Leave request submitted by Rahul Sharma` banner!
4. In **Window A**, open **Leave Requests** -> click **Approve**.
5. Point to **Window B** without refreshing: Rahul receives the live **`Your Unpaid Leave request (...) was approved`** banner and his leave status updates automatically.

### Step 4 — Payroll Calculation, Snapshot & Printable Payslip (2.0 mins)
1. In **Window A**, open **Payroll** -> select **Rahul Sharma** and the month of the approved unpaid leave -> click **Calculate Preview**.
2. Point out automatic detection of **Unpaid Leave Days**, **Unpaid Leave Deduction**, and **Net Salary**, then click **Generate Payroll**.
3. Point to **Window B**: Rahul immediately receives **`A new payslip has been generated...`**.
4. In **Window B**, open **My Payslips** -> click **View & Print Payslip** -> click **Print / Save as PDF** (`@media print` hides sidebar/buttons).

### Step 5 — Live Control Panel (`LiveFooter`), Rate Limiting & Automated Tests (1.5 mins)
1. Point out the 3D keycap **Live Control Panel** at the bottom of the portal (`TECHNOVA.`, live IST clock & date, role badge, `API: OK · DB: CONNECTED`, `LIVE: CONNECTED`, and active keycap highlighting). Click the red-orange **Esc** keycap to show the Sign Out confirmation modal and securely sign out.
2. Submit 6 invalid login attempts -> 6th attempt shows **`Too many login attempts. Please try again later.`** (`HTTP 429`).
3. Show terminal output of `cd server && npm test`: **3 suites, 12 tests passed, 76.89% statement coverage**.

### Step 6 — Q&A (2.5 mins)
Refer to `docs/project-analysis/mern-topics-and-viva.md` for crisp answers on `HttpOnly` cookies, HMAC CSRF, atomic `Counter`, `Payroll` snapshots, `node-cache` invalidation, and Socket.IO private rooms.
