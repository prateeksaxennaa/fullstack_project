import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import ConfirmModal from './ConfirmModal';
import './LiveFooter.css';

const HEALTH_POLL_INTERVAL_MS = 60000;

const ADMIN_ROW_TWO_KEYS = [
  { to: '/admin/employees', label: 'Employees', color: 'green' },
  { to: '/admin/attendance', label: 'Attendance', color: 'yellow' },
  { to: '/admin/leaves', label: 'Leaves', color: 'cream' },
  { to: '/admin/payroll', label: 'Payroll', color: 'blue' },
];

const EMPLOYEE_ROW_TWO_KEYS = [
  { to: '/employee/attendance', label: 'Attendance', color: 'green' },
  { to: '/employee/leaves', label: 'Leaves', color: 'yellow' },
  { to: '/employee/payslips', label: 'Payslips', color: 'cream' },
];

function formatIstTime(date) {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date);
}

function formatIstDate(date) {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
    .format(date)
    .toUpperCase();
}

export default function LiveFooter() {
  const { user, logout } = useAuth();
  const { socketConnected } = useSocket();
  const location = useLocation();
  const navigate = useNavigate();

  const [now, setNow] = useState(() => new Date());
  const [healthState, setHealthState] = useState({
    tone: 'checking',
    label: 'CHECKING...',
  });
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  const healthInFlightRef = useRef(false);

  // Live IST clock updating once per second from current Date
  useEffect(() => {
    const clockTimer = setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => {
      clearInterval(clockTimer);
    };
  }, []);

  // Backend health polling on mount, every 60s while visible, and on reconnect/visibility
  useEffect(() => {
    let isMounted = true;
    let activeController = null;

    async function checkBackendHealth() {
      if (healthInFlightRef.current) return;
      if (document.visibilityState === 'hidden') return;

      healthInFlightRef.current = true;
      activeController = new AbortController();

      try {
        const response = await api.get('/health', {
          timeout: 5000,
          signal: activeController.signal,
        });

        if (!isMounted) return;
        const data = response.data || {};
        if (data.status === 'ok' && data.database === 'connected') {
          setHealthState({ tone: 'healthy', label: 'API: OK · DB: CONNECTED' });
        } else if (data.status === 'ok') {
          setHealthState({ tone: 'degraded', label: 'API: OK · DB: UNAVAILABLE' });
        } else {
          setHealthState({ tone: 'offline', label: 'API: UNREACHABLE' });
        }
      } catch (error) {
        if (!isMounted || error?.code === 'ERR_CANCELED') return;
        setHealthState({ tone: 'offline', label: 'API: UNREACHABLE' });
      } finally {
        healthInFlightRef.current = false;
      }
    }

    checkBackendHealth();

    const pollTimer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        checkBackendHealth();
      }
    }, HEALTH_POLL_INTERVAL_MS);

    function handleVisibilityOrOnline() {
      if (document.visibilityState === 'visible' && navigator.onLine !== false) {
        checkBackendHealth();
      }
    }

    window.addEventListener('online', handleVisibilityOrOnline);
    document.addEventListener('visibilitychange', handleVisibilityOrOnline);

    return () => {
      isMounted = false;
      clearInterval(pollTimer);
      window.removeEventListener('online', handleVisibilityOrOnline);
      document.removeEventListener('visibilitychange', handleVisibilityOrOnline);
      if (activeController) {
        activeController.abort();
      }
      healthInFlightRef.current = false;
    };
  }, []);

  if (!user) return null;

  const isAdmin = user.role === 'admin';
  const overviewPath = isAdmin ? '/admin' : '/employee';
  const isOverviewActive = location.pathname === overviewPath;
  const rowTwoKeys = isAdmin ? ADMIN_ROW_TWO_KEYS : EMPLOYEE_ROW_TWO_KEYS;

  async function handleConfirmLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    setLogoutError('');

    try {
      await logout();
      setShowLogoutConfirm(false);
      navigate('/login');
    } catch (error) {
      setLogoutError(error?.response?.data?.message || 'Unable to sign out. Please try again.');
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <footer className="technova-live-footer" aria-label="TechNova Live Control Panel">
      <div className="tlf-poster">
        {/* Top Metadata Bar */}
        <div className="tlf-meta-top">
          <span className="tlf-brand">TECHNOVA.</span>
          <span className="tlf-tagline">HR &amp; PAYROLL PORTAL · V1.0</span>
          <span className="tlf-date">DATE: {formatIstDate(now)}</span>
        </div>

        {/* Center 3-Column Row */}
        <div className="tlf-main-grid">
          {/* Left: Live Clock */}
          <div className="tlf-clock-block">
            <div className="tlf-label">LIVE CLOCK (IST)</div>
            <div className="tlf-clock-time" aria-hidden="true">
              {formatIstTime(now)}
            </div>
            <div className="tlf-role-tag">ROLE: {isAdmin ? 'ADMIN' : 'EMPLOYEE'}</div>
          </div>

          {/* Center: 3D Mechanical Keycaps */}
          <nav className="tlf-keypad" aria-label="Quick portal navigation">
            <div className="tlf-keycap-row">
              <Link
                to={overviewPath}
                aria-current={isOverviewActive ? 'page' : undefined}
                className={`tlf-keycap tlf-keycap-wide tlf-keycap-blue ${
                  isOverviewActive ? 'is-active' : ''
                }`}
              >
                Overview
              </Link>

              <button
                type="button"
                onClick={() => {
                  setLogoutError('');
                  setShowLogoutConfirm(true);
                }}
                disabled={loggingOut}
                className="tlf-keycap tlf-keycap-red"
                title="Sign Out"
                aria-label="Sign out of TechNova"
              >
                Esc
              </button>
            </div>

            <div className="tlf-keycap-row">
              {rowTwoKeys.map((item) => {
                const isActive = location.pathname.startsWith(item.to);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    aria-current={isActive ? 'page' : undefined}
                    className={`tlf-keycap tlf-keycap-${item.color} ${
                      isActive ? 'is-active' : ''
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </nav>

          {/* Right: System Status */}
          <div className="tlf-status-block">
            <div className="tlf-label">SYSTEM STATUS</div>
            <div className={`tlf-status-pill tlf-status-${healthState.tone}`} role="status">
              <span className="tlf-status-dot" aria-hidden="true" />
              <span>{healthState.label}</span>
            </div>
            <div className="tlf-user-line">
              {user.name} · {user.employeeId}
            </div>
            <div className="tlf-socket-line">
              LIVE: {socketConnected ? 'CONNECTED' : 'DISCONNECTED'}
            </div>
          </div>
        </div>

        {/* Bottom Metadata Bar */}
        <div className="tlf-meta-bottom">
          <span>CLICK A KEYCAP TO JUMP · ESC TO SIGN OUT</span>
          <span>MERN · SOCKET.IO · REST API</span>
        </div>

        {logoutError && (
          <div className="tlf-logout-error" role="alert">
            {logoutError}
          </div>
        )}
      </div>

      {showLogoutConfirm && (
        <ConfirmModal
          title="Sign Out"
          message={`Sign out from ${user.name} (${user.employeeId})?`}
          confirmLabel="Sign Out"
          onConfirm={handleConfirmLogout}
          onCancel={() => {
            if (!loggingOut) {
              setShowLogoutConfirm(false);
            }
          }}
          loading={loggingOut}
        />
      )}
    </footer>
  );
}
