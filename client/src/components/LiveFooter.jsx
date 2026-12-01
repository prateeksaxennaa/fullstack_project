import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';

function getKolkataClock() {
  const now = new Date();
  const dateStr = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
    .format(now)
    .toUpperCase();

  const timeStr = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(now);

  return { dateStr, timeStr };
}

export default function LiveFooter() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [clock, setClock] = useState(getKolkataClock);
  const [health, setHealth] = useState({ status: 'checking', database: 'checking' });

  useEffect(() => {
    const timer = setInterval(() => {
      setClock(getKolkataClock());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let mounted = true;
    api
      .get('/health')
      .then((res) => {
        if (mounted) {
          setHealth({
            status: res.data?.status || 'ok',
            database: res.data?.database || 'connected',
          });
        }
      })
      .catch(() => {
        if (mounted) {
          setHealth({ status: 'offline', database: 'disconnected' });
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  async function handleEscLogout() {
    await logout();
    navigate('/login');
  }

  const isAdmin = user?.role === 'admin';

  const rowTwoKeys = isAdmin
    ? [
        { label: 'Staff', to: '/admin/employees', color: 'key-green' },
        { label: 'Log', to: '/admin/attendance', color: 'key-yellow' },
        { label: 'Leave', to: '/admin/leaves', color: 'key-cream' },
        { label: 'Pay', to: '/admin/payroll', color: 'key-blue' },
      ]
    : [
        { label: 'Attend', to: '/employee/attendance', color: 'key-green' },
        { label: 'Leaves', to: '/employee/leaves', color: 'key-yellow' },
        { label: 'Slips', to: '/employee/payslips', color: 'key-cream' },
      ];

  const homePath = isAdmin ? '/admin' : '/employee';

  return (
    <footer className="live-footer no-print">
      <div className="footer-poster-frame">
        {/* Top Poster Metadata Bar */}
        <div className="footer-meta-top">
          <div className="footer-brand-tag">TechNova HR</div>
          <div className="footer-meta-center">
            PAYROLL &amp; HR MANAGEMENT · CS1237 MERN STACK
          </div>
          <div className="footer-meta-right">
            <span>DATE: {clock.dateStr}</span>
          </div>
        </div>

        {/* Center 3D Tactile Keycap Cluster */}
        <div className="footer-main-row">
          <div className="footer-side-meta">
            <div className="footer-side-title">LIVE CLOCK (IST)</div>
            <div className="footer-live-clock">{clock.timeStr}</div>
            <div className="footer-side-sub">
              ROLE: {isAdmin ? 'ADMIN' : 'EMPLOYEE'}
            </div>
          </div>

          <div className="keycap-cluster" aria-label="Quick navigation keycaps">
            <div className="keycap-row">
              <button
                type="button"
                className={`keycap key-blue key-wide ${
                  location.pathname === homePath ? 'is-active' : ''
                }`}
                onClick={() => navigate(homePath)}
              >
                Overview
              </button>
              <button
                type="button"
                className="keycap key-red"
                onClick={handleEscLogout}
                title="Sign Out"
              >
                Esc
              </button>
            </div>

            <div className="keycap-row">
              {rowTwoKeys.map((item) => (
                <button
                  key={item.to}
                  type="button"
                  className={`keycap ${item.color} ${
                    location.pathname === item.to ? 'is-active' : ''
                  }`}
                  onClick={() => navigate(item.to)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="footer-side-meta footer-side-right">
            <div className="footer-side-title">SYSTEM STATUS</div>
            <div className="footer-status-pill">
              <span
                className={`status-dot ${
                  health.database === 'connected' ? 'online' : 'offline'
                }`}
              />
              <span>
                API: {health.status.toUpperCase()} · DB: {health.database.toUpperCase()}
              </span>
            </div>
            <div className="footer-side-sub">
              {user?.name} ({user?.employeeId})
            </div>
          </div>
        </div>

        {/* Bottom Poster Metadata Bar */}
        <div className="footer-meta-bottom">
          <span>TECHNOVA PORTAL // CLICK A KEYCAP TO JUMP OR ESC TO SIGN OUT</span>
          <span>MERN STACK · JWT COOKIES · NODE-CACHE</span>
        </div>
      </div>
    </footer>
  );
}
