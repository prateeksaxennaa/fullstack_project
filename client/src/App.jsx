import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import AdminDashboard from './pages/AdminDashboard';
import AdminEmployees from './pages/AdminEmployees';
import AdminEmployeeDetail from './pages/AdminEmployeeDetail';
import AdminAttendance from './pages/AdminAttendance';
import AdminLeaves from './pages/AdminLeaves';
import AdminPayroll from './pages/AdminPayroll';
import EmployeeDashboard from './pages/EmployeeDashboard';
import EmployeeAttendance from './pages/EmployeeAttendance';
import EmployeeLeaves from './pages/EmployeeLeaves';
import EmployeePayslips from './pages/EmployeePayslips';

export default function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="login-wrapper">
        <div className="loading-state">Loading application...</div>
      </div>
    );
  }

  const homePath = user ? (user.role === 'admin' ? '/admin' : '/employee') : '/login';

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={user ? <Navigate to={homePath} replace /> : <Login />}
        />
        <Route
          path="/register"
          element={user ? <Navigate to={homePath} replace /> : <Register />}
        />

        {/* Admin Routes */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRole="admin">
              <Layout pageTitle="Admin Overview">
                <AdminDashboard />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/employees"
          element={
            <ProtectedRoute allowedRole="admin">
              <Layout pageTitle="Employees">
                <AdminEmployees />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/employees/:id"
          element={
            <ProtectedRoute allowedRole="admin">
              <Layout pageTitle="Employee Profile">
                <AdminEmployeeDetail />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/attendance"
          element={
            <ProtectedRoute allowedRole="admin">
              <Layout pageTitle="Attendance">
                <AdminAttendance />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/leaves"
          element={
            <ProtectedRoute allowedRole="admin">
              <Layout pageTitle="Leave Requests">
                <AdminLeaves />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/payroll"
          element={
            <ProtectedRoute allowedRole="admin">
              <Layout pageTitle="Payroll">
                <AdminPayroll />
              </Layout>
            </ProtectedRoute>
          }
        />

        {/* Employee Routes */}
        <Route
          path="/employee"
          element={
            <ProtectedRoute allowedRole="employee">
              <Layout pageTitle="Employee Overview">
                <EmployeeDashboard />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/employee/attendance"
          element={
            <ProtectedRoute allowedRole="employee">
              <Layout pageTitle="My Attendance">
                <EmployeeAttendance />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/employee/leaves"
          element={
            <ProtectedRoute allowedRole="employee">
              <Layout pageTitle="My Leaves">
                <EmployeeLeaves />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/employee/payslips"
          element={
            <ProtectedRoute allowedRole="employee">
              <Layout pageTitle="My Payslips">
                <EmployeePayslips />
              </Layout>
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to={homePath} replace />} />
      </Routes>
    </BrowserRouter>
  );
}
