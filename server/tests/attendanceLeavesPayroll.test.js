const {
  connectTestDB,
  clearTestDB,
  closeTestDB,
  createSeedUser,
  createAuthenticatedAgent,
} = require('./testHelper');

let app;

beforeAll(async () => {
  await connectTestDB();
  app = require('../app');
});

beforeEach(async () => {
  await clearTestDB();
});

afterAll(async () => {
  await closeTestDB();
});

function getFutureDateString(offsetDays) {
  const date = new Date(Date.now() + offsetDays * 24 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

describe('Attendance, Leaves & Payroll Business Rules', () => {
  test('attendance prevents check-out before check-in, duplicate check-in, and concurrent double check-out', async () => {
    await createSeedUser({
      name: 'Emp One',
      email: 'emp1@technova.com',
      password: 'Password@123',
      employeeId: 'EMP002',
    });

    const { agent, csrfToken } = await createAuthenticatedAgent(
      app,
      'emp1@technova.com',
      'Password@123'
    );

    // Check-out before check-in -> 400
    await agent
      .post('/api/attendance/check-out')
      .set('X-CSRF-Token', csrfToken)
      .expect(400);

    // Check-in -> 201
    await agent
      .post('/api/attendance/check-in')
      .set('X-CSRF-Token', csrfToken)
      .expect(201);

    // Duplicate check-in -> 409
    await agent
      .post('/api/attendance/check-in')
      .set('X-CSRF-Token', csrfToken)
      .expect(409);

    // Concurrent check-out -> exactly one 200 and one 409
    const [co1, co2] = await Promise.all([
      agent.post('/api/attendance/check-out').set('X-CSRF-Token', csrfToken),
      agent.post('/api/attendance/check-out').set('X-CSRF-Token', csrfToken),
    ]);
    const statuses = [co1.status, co2.status].sort();
    expect(statuses).toEqual([200, 409]);
  });

  test('leave validates dates/overlaps, reserves pending balance, supports cancel, and prevents double review', async () => {
    await createSeedUser({
      name: 'Admin',
      email: 'admin@technova.com',
      password: 'Password@123',
      role: 'admin',
      employeeId: 'EMP001',
    });
    await createSeedUser({
      name: 'Emp One',
      email: 'emp1@technova.com',
      password: 'Password@123',
      employeeId: 'EMP002',
    });

    const { agent: empAgent, csrfToken: empCsrf } = await createAuthenticatedAgent(
      app,
      'emp1@technova.com',
      'Password@123'
    );
    const { agent: adminAgent, csrfToken: adminCsrf } = await createAuthenticatedAgent(
      app,
      'admin@technova.com',
      'Password@123'
    );

    const start = getFutureDateString(1);
    const end = getFutureDateString(4); // 4 days

    // Past date -> 400
    await empAgent
      .post('/api/leaves')
      .set('X-CSRF-Token', empCsrf)
      .send({
        leaveType: 'Sick Leave',
        startDate: '2020-01-01',
        endDate: '2020-01-02',
        reason: 'Old date',
      })
      .expect(400);

    // Valid Sick Leave (4 days out of 6) -> 201
    const leave1 = await empAgent
      .post('/api/leaves')
      .set('X-CSRF-Token', empCsrf)
      .send({
        leaveType: 'Sick Leave',
        startDate: start,
        endDate: end,
        reason: 'Medical rest',
      })
      .expect(201);

    // Overlapping request -> 409
    await empAgent
      .post('/api/leaves')
      .set('X-CSRF-Token', empCsrf)
      .send({
        leaveType: 'Casual Leave',
        startDate: start,
        endDate: end,
        reason: 'Overlap check',
      })
      .expect(409);

    // Pending balance reservation: only 2 Sick Leave days remain while leave1 is pending
    const start2 = getFutureDateString(10);
    const end2 = getFutureDateString(12); // 3 days > 2 remaining
    await empAgent
      .post('/api/leaves')
      .set('X-CSRF-Token', empCsrf)
      .send({
        leaveType: 'Sick Leave',
        startDate: start2,
        endDate: end2,
        reason: 'Exceeds pending-reserved balance',
      })
      .expect(400);

    // Admin approves leave1 -> 200
    await adminAgent
      .put(`/api/leaves/${leave1.body._id}/status`)
      .set('X-CSRF-Token', adminCsrf)
      .send({ status: 'approved' })
      .expect(200);

    // Double review -> 409
    await adminAgent
      .put(`/api/leaves/${leave1.body._id}/status`)
      .set('X-CSRF-Token', adminCsrf)
      .send({ status: 'rejected' })
      .expect(409);

    // Apply another pending Casual Leave and cancel it -> frees balance back
    const leave2 = await empAgent
      .post('/api/leaves')
      .set('X-CSRF-Token', empCsrf)
      .send({
        leaveType: 'Casual Leave',
        startDate: start2,
        endDate: end2,
        reason: 'Personal trip',
      })
      .expect(201);

    await empAgent
      .delete(`/api/leaves/${leave2.body._id}`)
      .set('X-CSRF-Token', empCsrf)
      .expect(200);

    const balanceRes = await empAgent.get('/api/leaves/my/balance').expect(200);
    expect(balanceRes.body.balances['Sick Leave'].used).toBe(4);
    expect(balanceRes.body.balances['Sick Leave'].remaining).toBe(2);
    expect(balanceRes.body.balances['Casual Leave'].remaining).toBe(12);

    // Rejected leave must NOT consume annual allowance
    const rejectCandidate = await empAgent
      .post('/api/leaves')
      .set('X-CSRF-Token', empCsrf)
      .send({
        leaveType: 'Casual Leave',
        startDate: getFutureDateString(20),
        endDate: getFutureDateString(22),
        reason: 'Trip that gets rejected',
      })
      .expect(201);

    await adminAgent
      .put(`/api/leaves/${rejectCandidate.body._id}/status`)
      .set('X-CSRF-Token', adminCsrf)
      .send({ status: 'rejected' })
      .expect(200);

    const balanceAfterReject = await empAgent.get('/api/leaves/my/balance').expect(200);
    expect(balanceAfterReject.body.balances['Casual Leave'].used).toBe(0);
    expect(balanceAfterReject.body.balances['Casual Leave'].pending).toBe(0);
    expect(balanceAfterReject.body.balances['Casual Leave'].remaining).toBe(12);

    // Year-boundary leave (Dec 29..Jan 2) checks each year's Sick Leave balance (2 left in current year)
    const currentYear = balanceRes.body.year;
    const nextYear = currentYear + 1;
    // 3 days in current year (Dec 29, 30, 31) > 2 Sick Leave remaining -> 400
    await empAgent
      .post('/api/leaves')
      .set('X-CSRF-Token', empCsrf)
      .send({
        leaveType: 'Sick Leave',
        startDate: `${currentYear}-12-29`,
        endDate: `${nextYear}-01-02`,
        reason: 'Year boundary exceeding current year remainder',
      })
      .expect(400);

    // 2 days in current year (Dec 30, 31) + 2 days in next year (Jan 1, 2) -> 201
    await empAgent
      .post('/api/leaves')
      .set('X-CSRF-Token', empCsrf)
      .send({
        leaveType: 'Sick Leave',
        startDate: `${currentYear}-12-30`,
        endDate: `${nextYear}-01-02`,
        reason: 'Valid year boundary leave',
      })
      .expect(201);
  });

  test('payroll calculates unpaid leave deductions, prevents duplicates (409), preserves snapshots, and isolates payslips', async () => {
    await createSeedUser({
      name: 'Admin',
      email: 'admin@technova.com',
      password: 'Password@123',
      role: 'admin',
      employeeId: 'EMP001',
    });
    const emp1 = await createSeedUser({
      name: 'Rahul Sharma',
      email: 'rahul@technova.com',
      password: 'Password@123',
      employeeId: 'EMP002',
      basicSalary: 40000,
      hra: 12000,
      otherAllowance: 8000,
    });
    const emp2 = await createSeedUser({
      name: 'Other Employee',
      email: 'other@technova.com',
      password: 'Password@123',
      employeeId: 'EMP003',
    });

    const { agent: adminAgent, csrfToken: adminCsrf } = await createAuthenticatedAgent(
      app,
      'admin@technova.com',
      'Password@123'
    );
    const { agent: emp1Agent, csrfToken: emp1Csrf } = await createAuthenticatedAgent(
      app,
      'rahul@technova.com',
      'Password@123'
    );
    const { agent: emp2Agent } = await createAuthenticatedAgent(
      app,
      'other@technova.com',
      'Password@123'
    );

    // Create and approve 3-day Unpaid Leave next year (January 2027)
    const unpaidLeave = await emp1Agent
      .post('/api/leaves')
      .set('X-CSRF-Token', emp1Csrf)
      .send({
        leaveType: 'Unpaid Leave',
        startDate: '2027-01-10',
        endDate: '2027-01-12',
        reason: 'Extended vacation',
      })
      .expect(201);

    await adminAgent
      .put(`/api/leaves/${unpaidLeave.body._id}/status`)
      .set('X-CSRF-Token', adminCsrf)
      .send({ status: 'approved' })
      .expect(200);

    // Working days exceeding Feb length -> 400
    await adminAgent
      .post('/api/payroll/preview')
      .set('X-CSRF-Token', adminCsrf)
      .send({
        employeeId: emp1._id,
        month: 2,
        year: 2027,
        workingDays: 30,
      })
      .expect(400);

    // Preview Jan 2027: gross = 60000, workingDays = 30, unpaidDays = 3 -> deduction = 6000, net = 54000
    const previewRes = await adminAgent
      .post('/api/payroll/preview')
      .set('X-CSRF-Token', adminCsrf)
      .send({
        employeeId: emp1._id,
        month: 1,
        year: 2027,
        workingDays: 30,
        bonus: 0,
        otherDeductions: 0,
      })
      .expect(200);

    expect(previewRes.body.grossSalary).toBe(60000);
    expect(previewRes.body.dailySalary).toBe(2000);
    expect(previewRes.body.unpaidLeaveDays).toBe(3);
    expect(previewRes.body.unpaidLeaveDeduction).toBe(6000);
    expect(previewRes.body.netSalary).toBe(54000);

    // Generate -> 201
    const genRes = await adminAgent
      .post('/api/payroll/generate')
      .set('X-CSRF-Token', adminCsrf)
      .send({
        employeeId: emp1._id,
        month: 1,
        year: 2027,
        workingDays: 30,
      })
      .expect(201);

    // Duplicate payroll -> 409
    await adminAgent
      .post('/api/payroll/generate')
      .set('X-CSRF-Token', adminCsrf)
      .send({
        employeeId: emp1._id,
        month: 1,
        year: 2027,
        workingDays: 30,
      })
      .expect(409);

    // Updating employee salary must NOT alter historical payroll snapshot
    await adminAgent
      .put(`/api/employees/${emp1._id}`)
      .set('X-CSRF-Token', adminCsrf)
      .send({
        name: 'Rahul Promoted',
        email: 'rahul@technova.com',
        department: 'Platform',
        designation: 'Lead Developer',
        joiningDate: '2025-01-01',
        basicSalary: 90000,
        hra: 25000,
        otherAllowance: 10000,
      })
      .expect(200);

    // Emp1 owns payslip -> 200 and snapshot remains 40000 basic / 54000 net
    const ownPayslip = await emp1Agent.get(`/api/payroll/${genRes.body._id}`).expect(200);
    expect(ownPayslip.body.basicSalary).toBe(40000);
    expect(ownPayslip.body.netSalary).toBe(54000);

    // Emp2 requesting Emp1's payslip -> 403
    expect(emp2._id).not.toEqual(emp1._id);
    await emp2Agent.get(`/api/payroll/${genRes.body._id}`).expect(403);
  });
});
