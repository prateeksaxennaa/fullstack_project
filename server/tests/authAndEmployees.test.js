const jwt = require('jsonwebtoken');
const request = require('supertest');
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

describe('Authentication, Authorization, CSRF, Employee CRUD & Caching', () => {
  test('GET /api/health returns ok and connected status', async () => {
    const res = await request(app).get('/api/health').expect(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.database).toBe('connected');
  });

  test('blocks mutating requests without CSRF token', async () => {
    await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@technova.com', password: 'Password123' })
      .expect(403);
  });

  test('public registration creates inactive pending employee without admin escalation and activates via Admin', async () => {
    await createSeedUser({
      name: 'HR Admin',
      email: 'admin@technova.com',
      password: 'AdminPassword@1',
      role: 'admin',
      employeeId: 'EMP001',
    });

    const publicAgent = request.agent(app);
    const csrfRes = await publicAgent.get('/api/auth/csrf-token').expect(200);

    // Attempt to pass role: 'admin' and basicSalary: 999999 -> must be ignored
    const regRes = await publicAgent
      .post('/api/auth/register')
      .set('X-CSRF-Token', csrfRes.body.csrfToken)
      .send({
        name: 'New Staff',
        email: 'newstaff@technova.com',
        password: 'Password@123',
        role: 'admin',
        basicSalary: 999999,
      })
      .expect(201);

    expect(regRes.body.pendingApproval).toBe(true);
    expect(regRes.body.user.role).toBe('employee');
    expect(regRes.body.user.basicSalary).toBe(0);
    expect(regRes.body.user.isActive).toBe(false);
    expect(regRes.body.user.password).toBeUndefined();
    expect(regRes.headers['set-cookie']).toBeUndefined();

    // Unapproved employee cannot log in yet
    const blockedLogin = await publicAgent
      .post('/api/auth/login')
      .set('X-CSRF-Token', csrfRes.body.csrfToken)
      .send({ email: 'newstaff@technova.com', password: 'Password@123' })
      .expect(403);
    expect(blockedLogin.body.message).toMatch(/inactive|pending/i);

    // Admin logs in, finds user under inactive filter, and activates account
    const { agent: adminAgent, csrfToken: adminCsrf } = await createAuthenticatedAgent(
      app,
      'admin@technova.com',
      'AdminPassword@1'
    );

    const inactiveList = await adminAgent
      .get('/api/employees?status=inactive')
      .expect(200);
    expect(inactiveList.body.employees).toHaveLength(1);
    expect(inactiveList.body.employees[0].email).toBe('newstaff@technova.com');

    await adminAgent
      .put(`/api/employees/${regRes.body.user._id}/activate`)
      .set('X-CSRF-Token', adminCsrf)
      .expect(200);

    // Now the activated employee can log in
    const loginRes = await publicAgent
      .post('/api/auth/login')
      .set('X-CSRF-Token', csrfRes.body.csrfToken)
      .send({ email: 'newstaff@technova.com', password: 'Password@123' })
      .expect(200);
    expect(loginRes.body.user.isActive).toBe(true);
  });

  test('login fails with wrong password and protected routes enforce auth and RBAC', async () => {
    await createSeedUser({
      name: 'Employee One',
      email: 'emp1@technova.com',
      password: 'EmpPassword@1',
      role: 'employee',
      employeeId: 'EMP002',
    });

    // Unauthenticated access -> 401
    await request(app).get('/api/auth/me').expect(401);
    await request(app).get('/api/employees').expect(401);

    const empAgent = request.agent(app);
    const csrfRes = await empAgent.get('/api/auth/csrf-token');

    // Wrong password -> 401
    await empAgent
      .post('/api/auth/login')
      .set('X-CSRF-Token', csrfRes.body.csrfToken)
      .send({ email: 'emp1@technova.com', password: 'WrongPassword' })
      .expect(401);

    // Correct login -> 200
    await empAgent
      .post('/api/auth/login')
      .set('X-CSRF-Token', csrfRes.body.csrfToken)
      .send({ email: 'emp1@technova.com', password: 'EmpPassword@1' })
      .expect(200);

    // Employee accessing admin-only route -> 403
    await empAgent.get('/api/employees').expect(403);

    // Logout clears session cookie -> subsequent /me returns 401
    await empAgent
      .post('/api/auth/logout')
      .set('X-CSRF-Token', csrfRes.body.csrfToken)
      .expect(200);
    await empAgent.get('/api/auth/me').expect(401);

    // Expired JWT token -> 401
    const empRecord = await require('../models/User').findOne({ email: 'emp1@technova.com' });
    const expiredToken = jwt.sign(
      { id: empRecord._id, role: empRecord.role },
      process.env.JWT_SECRET,
      { expiresIn: '-1s' }
    );
    await request(app)
      .get('/api/auth/me')
      .set('Cookie', `token=${expiredToken}`)
      .expect(401);
  });

  test('Admin Employee CRUD, duplicate email 409, concurrent atomic IDs, and node-cache HIT/MISS/invalidation', async () => {
    await createSeedUser({
      name: 'HR Admin',
      email: 'admin@technova.com',
      password: 'AdminPassword@1',
      role: 'admin',
      employeeId: 'EMP001',
    });

    const { agent: adminAgent, csrfToken } = await createAuthenticatedAgent(
      app,
      'admin@technova.com',
      'AdminPassword@1'
    );

    // Concurrent employee creation must yield unique sequential EMP002 & EMP003 without collision
    const [createA, createB] = await Promise.all([
      adminAgent
        .post('/api/employees')
        .set('X-CSRF-Token', csrfToken)
        .send({
          name: 'Alice One',
          email: 'alice@technova.com',
          password: 'Password@123',
          department: 'Engineering',
          designation: 'Engineer',
          joiningDate: '2025-02-01',
          basicSalary: 50000,
          hra: 15000,
          otherAllowance: 5000,
        }),
      adminAgent
        .post('/api/employees')
        .set('X-CSRF-Token', csrfToken)
        .send({
          name: 'Bob Two',
          email: 'bob@technova.com',
          password: 'Password@123',
          department: 'Finance',
          designation: 'Analyst',
          joiningDate: '2025-02-02',
          basicSalary: 45000,
          hra: 12000,
          otherAllowance: 4000,
        }),
    ]);

    expect(createA.status).toBe(201);
    expect(createB.status).toBe(201);
    expect(new Set([createA.body.employeeId, createB.body.employeeId]).size).toBe(2);
    expect(createA.body.password).toBeUndefined();

    // Duplicate email -> 409
    await adminAgent
      .post('/api/employees')
      .set('X-CSRF-Token', csrfToken)
      .send({
        name: 'Alice Dup',
        email: 'alice@technova.com',
        password: 'Password@123',
        department: 'Engineering',
        designation: 'Engineer',
        joiningDate: '2025-02-01',
        basicSalary: 50000,
        hra: 15000,
        otherAllowance: 5000,
      })
      .expect(409);

    // First GET /api/employees -> X-Cache: MISS
    const firstList = await adminAgent.get('/api/employees').expect(200);
    expect(firstList.headers['x-cache']).toBe('MISS');
    expect(firstList.body.total).toBe(2);

    // Repeated identical GET -> X-Cache: HIT
    const secondList = await adminAgent.get('/api/employees').expect(200);
    expect(secondList.headers['x-cache']).toBe('HIT');

    // Update employee -> invalidates cache -> next GET is MISS with updated data
    await adminAgent
      .put(`/api/employees/${createA.body._id}`)
      .set('X-CSRF-Token', csrfToken)
      .send({
        name: 'Alice Updated',
        email: 'alice@technova.com',
        department: 'Engineering',
        designation: 'Senior Engineer',
        joiningDate: '2025-02-01',
        basicSalary: 60000,
        hra: 18000,
        otherAllowance: 6000,
      })
      .expect(200);

    const afterUpdateList = await adminAgent.get('/api/employees').expect(200);
    expect(afterUpdateList.headers['x-cache']).toBe('MISS');
    const updatedAlice = afterUpdateList.body.employees.find((e) => e._id === createA.body._id);
    expect(updatedAlice.name).toBe('Alice Updated');

    // Soft-deactivate employee -> blocked from login
    await adminAgent
      .delete(`/api/employees/${createB.body._id}`)
      .set('X-CSRF-Token', csrfToken)
      .expect(200);

    const bobAgent = request.agent(app);
    const bobCsrf = await bobAgent.get('/api/auth/csrf-token');
    await bobAgent
      .post('/api/auth/login')
      .set('X-CSRF-Token', bobCsrf.body.csrfToken)
      .send({ email: 'bob@technova.com', password: 'Password@123' })
      .expect(403);
  });

  test('errorHandler handles unknown routes (404) and invalid ObjectIds (400)', async () => {
    await createSeedUser({
      name: 'HR Admin',
      email: 'admin@technova.com',
      password: 'AdminPassword@1',
      role: 'admin',
      employeeId: 'EMP001',
    });

    const { agent: adminAgent } = await createAuthenticatedAgent(
      app,
      'admin@technova.com',
      'AdminPassword@1'
    );

    await adminAgent.get('/api/unknown-endpoint').expect(404);
    await adminAgent.get('/api/employees/not-an-object-id').expect(400);
  });

  test('login rate limiter returns HTTP 429 after exceeding max attempts', async () => {
    const agent = request.agent(app);
    const csrfRes = await agent.get('/api/auth/csrf-token');

    // Keep hitting login until rate limiter triggers 429 (max configured to 12 in testHelper)
    let hit429 = false;
    for (let i = 0; i < 15; i += 1) {
      const res = await agent
        .post('/api/auth/login')
        .set('X-CSRF-Token', csrfRes.body.csrfToken)
        .send({ email: 'nonexistent-rate@technova.com', password: 'WrongPassword' });
      if (res.status === 429) {
        expect(res.body.message).toMatch(/too many login attempts/i);
        hit429 = true;
        break;
      }
      expect(res.status).toBe(401);
    }

    expect(hit429).toBe(true);
  });
});
