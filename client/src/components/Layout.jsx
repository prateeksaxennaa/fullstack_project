import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LiveFooter from './LiveFooter';
import NotificationBanner from './NotificationBanner';

const ADMIN_NAV = [
  { to: '/admin', label: 'Overview', end: true },
  { to: '/admin/employees', label: 'Employees' },
  { to: '/admin/attendance', label: 'Attendance' },
  { to: '/admin/leaves', label: 'Leave Requests' },
  { to: '/admin/payroll', label: 'Payroll' },
];

const EMPLOYEE_NAV = [
  { to: '/employee', label: 'Overview', end: true },
  { to: '/employee/attendance', label: 'My Attendance' },
  { to: '/employee/leaves', label: 'My Leaves' },
  { to: '/employee/payslips', label: 'My Payslips' },
];

export default function Layout({ pageTitle, children }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const navItems = user.role === 'admin' ? ADMIN_NAV : EMPLOYEE_NAV;

  async function handleLogoutClick() {
    await logout();
    navigate('/login');
  }

  return (
    <div className="app-shell">
      <div
        className={`sidebar-backdrop ${menuOpen ? 'open' : ''}`}
        onClick={() => setMenuOpen(false)}
      />

      <aside className={`sidebar ${menuOpen ? 'open' : ''}`}>
        <div>
          <div className="sidebar-brand">
            <div className="sidebar-brand-name">TechNova HR</div>
            <div className="sidebar-brand-role">
              {user.role === 'admin' ? 'Admin Portal' : 'Employee Portal'}
            </div>
          </div>

          <nav className="sidebar-nav">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="sidebar-footer">
          <button
            type="button"
            className="btn btn-secondary btn-block"
            onClick={handleLogoutClick}
          >
            Sign Out
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              Menu
            </button>
            <span className="topbar-title">{pageTitle}</span>
          </div>

          <div className="topbar-user">
            <span>
              <strong>{user.name}</strong> ({user.employeeId})
            </span>
          </div>
        </header>

        <main className="content">
          <NotificationBanner />
          {children}
        </main>

        <LiveFooter />
      </div>
    </div>
  );
}
