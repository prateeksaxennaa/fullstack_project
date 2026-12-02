import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { formatMonthYear } from '../utils/formatters';

const SocketContext = createContext(null);

function getSocketUrl() {
  const apiUrl = import.meta.env.VITE_API_URL;
  if (apiUrl && /^https?:\/\//i.test(apiUrl)) {
    return apiUrl.replace(/\/api\/?$/, '');
  }
  return window.location.origin;
}

export function SocketProvider({ children }) {
  const { user } = useAuth();
  const [notification, setNotification] = useState(null);
  const [socketConnected, setSocketConnected] = useState(false);
  const [leaveUpdateTick, setLeaveUpdateTick] = useState(0);
  const [payrollUpdateTick, setPayrollUpdateTick] = useState(0);

  const dismissNotification = useCallback(() => {
    setNotification(null);
  }, []);

  useEffect(() => {
    if (!user) {
      setNotification(null);
      setSocketConnected(false);
      return undefined;
    }

    const socket = io(getSocketUrl(), {
      withCredentials: true,
      transports: ['polling', 'websocket'],
    });

    socket.on('connect', () => {
      setSocketConnected(true);
    });

    socket.on('disconnect', () => {
      setSocketConnected(false);
    });

    socket.on('connect_error', () => {
      setSocketConnected(false);
    });

    socket.on('leave:updated', (payload) => {
      setLeaveUpdateTick((prev) => prev + 1);
      setNotification({
        id: Date.now(),
        type: payload.status === 'approved' ? 'success' : 'info',
        text: `Your ${payload.leaveType} request (${payload.startDate} to ${payload.endDate}) was ${payload.status}.`,
      });
    });

    socket.on('payroll:generated', (payload) => {
      setPayrollUpdateTick((prev) => prev + 1);
      setNotification({
        id: Date.now(),
        type: 'success',
        text: `A new payslip has been generated for ${formatMonthYear(payload.month, payload.year)}.`,
      });
    });

    socket.on('leave:created', (payload) => {
      setLeaveUpdateTick((prev) => prev + 1);
      setNotification({
        id: Date.now(),
        type: 'info',
        text: `New ${payload.leaveType} request submitted by ${payload.employeeName} (${payload.days} day${payload.days === 1 ? '' : 's'}).`,
      });
    });

    return () => {
      setSocketConnected(false);
      socket.disconnect();
    };
  }, [user?._id]);

  return (
    <SocketContext.Provider
      value={{
        notification,
        dismissNotification,
        socketConnected,
        leaveUpdateTick,
        payrollUpdateTick,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used inside a SocketProvider');
  }
  return context;
}
