const http = require('http');
const { io: Client } = require('socket.io-client');
const { initSocket } = require('../config/socket');
const {
  connectTestDB,
  clearTestDB,
  closeTestDB,
  createSeedUser,
  createAuthenticatedAgent,
} = require('./testHelper');

let app;
let httpServer;
let serverUrl;

function extractTokenCookie(agent) {
  return new Promise((resolve) => {
    const cookie = agent.jar.getCookie('token', {
      domain: '127.0.0.1',
      path: '/',
      script: false,
      secure: false,
    });
    if (cookie) {
      resolve(`token=${cookie.value}`);
      return;
    }
    const allCookies = agent.jar.getCookies({ path: '/' });
    const tokenCookie = allCookies.find((c) => c.name === 'token');
    resolve(tokenCookie ? `token=${tokenCookie.value}` : '');
  });
}

function connectSocketClient(cookieHeader) {
  return new Promise((resolve, reject) => {
    const socket = Client(serverUrl, {
      transports: ['websocket'],
      extraHeaders: cookieHeader ? { Cookie: cookieHeader } : {},
    });
    socket.on('connect', () => resolve(socket));
    socket.on('connect_error', (err) => reject(err));
  });
}

beforeAll(async () => {
  await connectTestDB();
  app = require('../app');
  httpServer = http.createServer(app);
  initSocket(httpServer);
  await new Promise((resolve) => {
    httpServer.listen(0, '127.0.0.1', () => {
      const { port } = httpServer.address();
      serverUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

beforeEach(async () => {
  await clearTestDB();
});

afterAll(async () => {
  await new Promise((resolve) => httpServer.close(resolve));
  await closeTestDB();
});

describe('Socket.IO Private Authenticated Notifications', () => {
  test('rejects unauthenticated socket connections', async () => {
    await expect(connectSocketClient('')).rejects.toThrow(/not authorized/i);
  });

  test('delivers leave:updated and payroll:generated only to the target employee private room', async () => {
    await createSeedUser({
      name: 'Admin',
      email: 'admin@technova.com',
      password: 'Password@123',
      role: 'admin',
      employeeId: 'EMP001',
    });
    const emp1 = await createSeedUser({
      name: 'Emp One',
      email: 'emp1@technova.com',
      password: 'Password@123',
      employeeId: 'EMP002',
    });
    await createSeedUser({
      name: 'Emp Two',
      email: 'emp2@technova.com',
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
      'emp1@technova.com',
      'Password@123'
    );
    const { agent: emp2Agent } = await createAuthenticatedAgent(
      app,
      'emp2@technova.com',
      'Password@123'
    );

    const emp1Cookie = await extractTokenCookie(emp1Agent);
    const emp2Cookie = await extractTokenCookie(emp2Agent);

    const emp1Socket = await connectSocketClient(emp1Cookie);
    const emp2Socket = await connectSocketClient(emp2Cookie);

    const emp2Events = [];
    emp2Socket.on('leave:updated', (data) => emp2Events.push(data));
    emp2Socket.on('payroll:generated', (data) => emp2Events.push(data));

    const leaveUpdatedPromise = new Promise((resolve) => {
      emp1Socket.once('leave:updated', resolve);
    });
    const payrollGeneratedPromise = new Promise((resolve) => {
      emp1Socket.once('payroll:generated', resolve);
    });

    const leaveRes = await emp1Agent
      .post('/api/leaves')
      .set('X-CSRF-Token', emp1Csrf)
      .send({
        leaveType: 'Casual Leave',
        startDate: '2027-02-10',
        endDate: '2027-02-11',
        reason: 'Family event',
      })
      .expect(201);

    await adminAgent
      .put(`/api/leaves/${leaveRes.body._id}/status`)
      .set('X-CSRF-Token', adminCsrf)
      .send({ status: 'approved' })
      .expect(200);

    const leaveEvent = await leaveUpdatedPromise;
    expect(leaveEvent.status).toBe('approved');
    expect(leaveEvent.leaveType).toBe('Casual Leave');

    await adminAgent
      .post('/api/payroll/generate')
      .set('X-CSRF-Token', adminCsrf)
      .send({
        employeeId: emp1._id,
        month: 2,
        year: 2027,
        workingDays: 28,
      })
      .expect(201);

    const payrollEvent = await payrollGeneratedPromise;
    expect(payrollEvent.month).toBe(2);
    expect(payrollEvent.year).toBe(2027);
    // Ensure sensitive salary figures are never leaked over socket event
    expect(payrollEvent.netSalary).toBeUndefined();
    expect(payrollEvent.grossSalary).toBeUndefined();

    // Give a brief tick to verify emp2 did not receive emp1's private notifications
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(emp2Events).toHaveLength(0);

    // Deactivating emp1 must disconnect their active socket immediately
    const emp1Disconnected = new Promise((resolve) => {
      emp1Socket.once('disconnect', resolve);
    });
    await adminAgent
      .delete(`/api/employees/${emp1._id}`)
      .set('X-CSRF-Token', adminCsrf)
      .expect(200);
    await emp1Disconnected;
    expect(emp1Socket.connected).toBe(false);

    // Logging out emp2 must disconnect their active socket immediately
    const emp2Disconnected = new Promise((resolve) => {
      emp2Socket.once('disconnect', resolve);
    });
    const emp2Csrf = await emp2Agent.get('/api/auth/csrf-token');
    await emp2Agent
      .post('/api/auth/logout')
      .set('X-CSRF-Token', emp2Csrf.body.csrfToken)
      .expect(200);
    await emp2Disconnected;
    expect(emp2Socket.connected).toBe(false);
  });
});
