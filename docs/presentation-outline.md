# Faculty Presentation & Viva Outline — CS1237 MERN Project

## Suggested 3-Member Presentation Split
- **Student 1**: Problem Statement, Architecture, HTTP-Only Cookie Authentication, RBAC & Rate Limiting.
- **Student 2**: Employee Management (CRUD, Search, Filter, Pagination, `node-cache`) & Attendance Management (`Asia/Kolkata` dates, working hours).
- **Student 3**: Leave Management (Balances, Overlap Check, Approval) & Payroll/Payslips (Snapshots, Unpaid Leave Deductions, PDF Print).

---

## Live Demo Walkthrough (5–7 Minutes)
1. **Login & Auth Cookie**:
   - Sign in as Admin (`admin@technova.com` / `Admin@123`).
   - Show browser DevTools -> Application -> Cookies (`token` is `HttpOnly`, nothing in `localStorage`).
2. **Employee Directory + Caching (`node-cache`)**:
   - Open **Employees** -> notice `Cache: MISS` (`X-Cache: MISS` in Network tab).
   - Refresh / switch back -> notice `Cache: HIT` (`X-Cache: HIT`).
   - Add a new employee or edit an existing one -> next fetch shows `Cache: MISS` (cache invalidated).
   - Demonstrate search, department filter, and pagination.
3. **Employee Portal (Attendance & Leaves)**:
   - Sign out and sign in as the newly created employee (or `rahul@technova.com` / `Rahul@123`).
   - Click **Check In**, then **Check Out** on **My Attendance** -> show backend timestamps and working hours.
   - Open **My Leaves** -> show annual leave balances, apply for an **Unpaid Leave** (or Casual Leave), and show overlap/past-date validation.
4. **Admin Approval & Payroll Generation**:
   - Sign in as Admin -> open **Leave Requests** -> approve the employee's leave.
   - Open **Payroll** -> select the employee and month -> click **Calculate Preview** to show automatic Unpaid Leave day detection and Net Salary preview -> click **Generate Payroll**.
   - Try generating the same month again -> show duplicate payroll prevention.
5. **Employee Payslip & Print**:
   - Sign back in as the employee -> open **My Payslips** -> click **View & Print Payslip** -> click **Print / Save as PDF**.
6. **Rate Limiting Demo**:
   - Sign out and submit 5 rapid login attempts -> on the 6th attempt, show HTTP `429` ("Too many login attempts. Please try again later.").

---

## Quick Viva Cheat Sheet
- **Why HTTP-only cookies instead of `localStorage`?** Browser JavaScript cannot read `HttpOnly` cookies, protecting JWT tokens from XSS theft.
- **Why soft-delete employees?** Setting `isActive: false` blocks login while preserving attendance, leave, and payroll history.
- **Why snapshot fields in `Payroll`?** So past payslips keep the exact salary, department, and designation from the month they were issued even if the employee gets promoted later.
- **How does `node-cache` stay fresh?** Every write (`register`, `createEmployee`, `updateEmployee`, `deactivateEmployee`) calls `clearEmployeeCache()`.
- **How are employee records isolated?** `/my` routes read `req.user._id` from the verified JWT cookie, and `GET /api/payroll/:id` rejects employees requesting another employee's payslip with `403`.
