const { Server } = require('socket.io');
const { parseCookieHeader, authenticateToken } = require('../middleware/auth');

let ioInstance = null;

function initSocket(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      credentials: true,
    },
  });

  // Authenticate every socket handshake via the same HTTP-only JWT cookie
  ioInstance.use(async (socket, next) => {
    try {
      const cookies = parseCookieHeader(socket.handshake.headers.cookie || '');
      const result = await authenticateToken(cookies.token);

      if (result.error) {
        return next(new Error(result.error));
      }

      socket.user = result.user;
      return next();
    } catch (error) {
      return next(new Error('Socket authentication failed.'));
    }
  });

  ioInstance.on('connection', (socket) => {
    const userId = socket.user._id.toString();
    socket.join(`user:${userId}`);

    if (socket.user.role === 'admin') {
      socket.join('role:admin');
    }
  });

  return ioInstance;
}

function emitToUser(userId, eventName, payload) {
  if (!ioInstance || !userId) return;
  try {
    ioInstance.to(`user:${String(userId)}`).emit(eventName, payload);
  } catch (error) {
    // Real-time notification failure must never break REST API persistence
  }
}

function emitToAdmins(eventName, payload) {
  if (!ioInstance) return;
  try {
    ioInstance.to('role:admin').emit(eventName, payload);
  } catch (error) {
    // Real-time notification failure must never break REST API persistence
  }
}

// Force-disconnect active sockets when a user is deactivated or logs out
function disconnectUserSockets(userId) {
  if (!ioInstance || !userId) return;
  try {
    ioInstance.in(`user:${String(userId)}`).disconnectSockets(true);
  } catch (error) {
    // Socket cleanup failure must not fail REST requests
  }
}

module.exports = {
  initSocket,
  emitToUser,
  emitToAdmins,
  disconnectUserSockets,
};
