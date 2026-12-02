# Automated Testing & Verification Guide — TechNova

## 1. Test Stack & Safety Isolation
- **Test Runner:** Jest (`server/jest.config.js`)
- **HTTP Assertions:** Supertest (`request(app)` / `request.agent(app)`)
- **WebSocket Assertions:** `socket.io-client`
- **Database Isolation:** `server/tests/testHelper.js` connects strictly to `MONGO_TEST_URI || 'mongodb://127.0.0.1:27017/payroll_hr_test'` and calls `assertSafeTestDatabase()` to refuse running if the database name does not end with `_test`. Development (`payroll_hr_db`) and production databases are never touched.

---

## 2. Test Suites (`server/tests/`)
1. **`server/tests/authAndEmployees.test.js`**
   - `GET /api/health` readiness check
   - CSRF token enforcement (`403` when `X-CSRF-Token` missing)
   - Public registration (`isActive: false`, admin role/salary injection ignored, Admin activation flow)
   - Login validation (`401` wrong password), `401` unauthenticated `/me` & `/employees`, `403` employee accessing Admin route
   - Concurrent employee creation atomic `EMPxxx` uniqueness (`Promise.all`)
   - Duplicate email conflict (`409`), `node-cache` `X-Cache: MISS -> HIT -> update -> MISS` invalidation
   - Soft deactivation blocking subsequent login (`403`)
   - Centralized `errorHandler` (`404` unknown route, `400` invalid ObjectId)
   - `loginLimiter` HTTP `429` enforcement
2. **`server/tests/attendanceLeavesPayroll.test.js`**
   - Check-out before check-in (`400`), check-in (`201`), duplicate check-in (`409`), concurrent double check-out (`200` + `409`)
   - Leave past-date rejection (`400`), overlapping leave (`409`), pending balance reservation, Admin approval (`200`), double-review conflict (`409`), employee cancel (`DELETE /api/leaves/:id`) restoring balance
   - Payroll `workingDays > daysInMonth` validation (`400`), unpaid leave deduction math, duplicate payroll (`409`), immutable salary snapshot after employee promotion, `403` cross-employee payslip access block
3. **`server/tests/socketNotifications.test.js`**
   - Rejects unauthenticated Socket.IO handshakes
   - Verifies `leave:updated` and `payroll:generated` arrive only in the target employee's private `user:<id>` room (and exclude sensitive salary numbers), while other connected employees receive zero cross-user events

---

## 3. Running Tests & Coverage
```bash
cd server
npm test
```

### Verified Latest Execution Output
- **Test Suites:** `3 passed, 3 total`
- **Tests:** `12 passed, 12 total`
- **Coverage (`All files`):** `76.03% Statements | 56.63% Branches | 76.05% Functions | 76.45% Lines`
- **Frontend Production Build (`cd client && npm run build`):** `144 modules transformed`, exited `0`.
