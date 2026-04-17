import { Route, Navigate, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useAuth } from './context/AuthContext';
import AuthLayout from './layouts/AuthLayout';
import DashboardLayout from './layouts/DashboardLayout';

import Home from './pages/Home';

import Login from './pages/auth/Login';
import VerifyOtp from './pages/auth/VerifyOtp';
import Register from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';

import InternDashboard from './pages/dashboard/InternDashboard';
import SupervisorDashboard from './pages/dashboard/SupervisorDashboard';
import AdminDashboard from './pages/dashboard/AdminDashboard';

import ProfilePage from './pages/ProfilePage';
import Attendance from './pages/intern/Attendance';
import MyTasks from './pages/intern/MyTasks';
import MyLeave from './pages/intern/MyLeave';
import MyFeedback from './pages/intern/MyFeedback';
import InternMessagesPage from './pages/intern/InternMessagesPage';
import InternPerformanceReportPage from './pages/intern/InternPerformanceReportPage';
import MyQrCodePage from './pages/intern/MyQrCodePage';
import QrScannerPage from './pages/attendance/QrScannerPage';

import MyInterns from './pages/supervisor/MyInterns';
import SupervisorInternDetailPage from './pages/supervisor/SupervisorInternDetailPage';
import ValidateAttendance from './pages/supervisor/ValidateAttendance';
import AssignTasks from './pages/supervisor/AssignTasks';
import LeaveApprovals from './pages/supervisor/LeaveApprovals';
import SupervisorFeedbackPage from './pages/supervisor/SupervisorFeedbackPage';
import SupervisorGiveFeedbackPage from './pages/supervisor/SupervisorGiveFeedbackPage';
import SupervisorFeedbackHistoryPage from './pages/supervisor/SupervisorFeedbackHistoryPage';
import SupervisorMessagesPage from './pages/supervisor/SupervisorMessagesPage';
import SupervisorQrAccessPage from './pages/supervisor/SupervisorQrAccessPage';

import UsersPage from './pages/admin/UsersPage';
import ReportsPage from './pages/admin/ReportsPage';
import Audit from './pages/admin/Audit';
import Announcements from './pages/Announcements';
import InternsPage from './pages/admin/InternsPage';
import SupervisorsPage from './pages/admin/SupervisorsPage';
import AttendancePage from './pages/admin/AttendancePage';
import ActiveInternsRosterPage from './pages/admin/ActiveInternsRosterPage';
import LeaveRequestsPage from './pages/admin/LeaveRequestsPage';
import PlaceholderPage from './pages/admin/PlaceholderPage';
import SystemSettingsPage from './pages/admin/SystemSettingsPage';
import TasksPage from './pages/admin/TasksPage';
import GroupsManagementPage from './pages/admin/GroupsManagementPage';
import AiInsightsPage from './pages/admin/AiInsightsPage';
import AiEvaluationV1Page from './pages/admin/AiEvaluationV1Page';
import LearningPathsPage from './pages/admin/LearningPathsPage';
import EvaluationsPage from './pages/admin/EvaluationsPage';
import MyEvaluationsPage from './pages/intern/MyEvaluationsPage';
import UnifiedAnalyticsPage from './pages/analytics/UnifiedAnalyticsPage';
import NotificationsPage from './pages/admin/NotificationsPage';
import HrWorkspacePage from './pages/admin/HrWorkspacePage';
import HrToolkitPage from './pages/admin/HrToolkitPage';

function ProtectedRoute({ children, roles }: { children: React.ReactNode; roles: string[] }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex min-h-screen items-center justify-center">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles.length && !roles.includes(user.role)) return <Navigate to="/app/dashboard" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: 'var(--surface)',
            color: 'var(--text-b)',
            border: '1px solid var(--border)',
            boxShadow: 'var(--sh2)',
          },
        }}
      />
      <Routes>
      {/* Public landing page */}
      <Route path="/" element={<Home />} />

      <Route path="/login" element={<AuthLayout><Login /></AuthLayout>} />
      <Route path="/verify-otp" element={<AuthLayout><VerifyOtp /></AuthLayout>} />
      <Route path="/register" element={<AuthLayout><Register /></AuthLayout>} />
      <Route path="/forgot-password" element={<AuthLayout><ForgotPassword /></AuthLayout>} />
      <Route path="/reset-password" element={<AuthLayout><ResetPassword /></AuthLayout>} />

      {/* Authenticated application (role-based dashboards) */}
      <Route path="/app" element={<ProtectedRoute roles={[]}><DashboardLayout /></ProtectedRoute>}>
        <Route index element={<Navigate to="/app/dashboard" replace />} />
        <Route path="dashboard" element={
          <ProtectedRoute roles={['INTERN', 'SUPERVISOR', 'ADMIN', 'HR']}>
            <RoleDashboard />
          </ProtectedRoute>
        } />
        {/* Intern */}
        <Route path="profile" element={<ProtectedRoute roles={['INTERN', 'ADMIN', 'SUPERVISOR', 'HR']}><ProfilePage /></ProtectedRoute>} />
        <Route
          path="attendance/active-roster"
          element={
            <ProtectedRoute roles={['ADMIN', 'HR']}>
              <ActiveInternsRosterPage />
            </ProtectedRoute>
          }
        />
        <Route path="attendance" element={<ProtectedRoute roles={['INTERN', 'ADMIN', 'HR', 'SUPERVISOR']}><RoleAttendance /></ProtectedRoute>} />
        <Route path="intern/my-qr" element={<ProtectedRoute roles={['INTERN']}><MyQrCodePage /></ProtectedRoute>} />
        <Route path="attendance/scan-qr" element={<ProtectedRoute roles={['SUPERVISOR', 'ADMIN']}><QrScannerPage /></ProtectedRoute>} />
        <Route
          path="supervisor/qr-access"
          element={
            <ProtectedRoute roles={['SUPERVISOR', 'ADMIN']}>
              <SupervisorQrAccessPage />
            </ProtectedRoute>
          }
        />
        <Route path="leave" element={<ProtectedRoute roles={['INTERN']}><MyLeave /></ProtectedRoute>} />
        <Route path="feedback" element={<ProtectedRoute roles={['INTERN']}><MyFeedback /></ProtectedRoute>} />
        <Route path="intern/messages" element={<ProtectedRoute roles={['INTERN']}><InternMessagesPage /></ProtectedRoute>} />
        <Route path="intern/my-report" element={<ProtectedRoute roles={['INTERN']}><InternPerformanceReportPage /></ProtectedRoute>} />
        <Route path="tasks" element={<ProtectedRoute roles={['INTERN', 'SUPERVISOR', 'ADMIN', 'HR']}><RoleTasks /></ProtectedRoute>} />
        <Route path="groups" element={<ProtectedRoute roles={['ADMIN', 'HR', 'SUPERVISOR']}><GroupsManagementPage /></ProtectedRoute>} />
        {/* Supervisor */}
        <Route path="my-interns" element={<ProtectedRoute roles={['SUPERVISOR', 'ADMIN']}><MyInterns /></ProtectedRoute>} />
        <Route
          path="supervisor/intern/:internId"
          element={
            <ProtectedRoute roles={['SUPERVISOR']}>
              <SupervisorInternDetailPage />
            </ProtectedRoute>
          }
        />
        <Route path="validate-attendance" element={<ProtectedRoute roles={['SUPERVISOR', 'ADMIN']}><ValidateAttendance /></ProtectedRoute>} />
        <Route path="assign-tasks" element={<ProtectedRoute roles={['SUPERVISOR', 'ADMIN']}><AssignTasks /></ProtectedRoute>} />
        <Route path="leave-approvals" element={<ProtectedRoute roles={['SUPERVISOR', 'ADMIN']}><LeaveApprovals /></ProtectedRoute>} />
        {/* Admin & HR */}
        <Route path="users" element={<ProtectedRoute roles={['ADMIN', 'HR']}><UsersPage /></ProtectedRoute>} />
        <Route path="hr" element={<ProtectedRoute roles={['ADMIN', 'HR']}><HrWorkspacePage /></ProtectedRoute>} />
        <Route path="hrameleiore" element={<ProtectedRoute roles={['HR']}><HrToolkitPage /></ProtectedRoute>} />
        <Route path="admins" element={<ProtectedRoute roles={['ADMIN']}><UsersPage lockedRole="ADMIN" /></ProtectedRoute>} />
        <Route path="reports" element={<ProtectedRoute roles={['ADMIN', 'SUPERVISOR']}><ReportsPage /></ProtectedRoute>} />
        <Route path="audit" element={<ProtectedRoute roles={['ADMIN']}><Audit /></ProtectedRoute>} />
        <Route path="announcements" element={<ProtectedRoute roles={['INTERN', 'SUPERVISOR', 'ADMIN', 'HR']}><Announcements /></ProtectedRoute>} />
        <Route path="analytics" element={<ProtectedRoute roles={['ADMIN', 'HR']}><UnifiedAnalyticsPage /></ProtectedRoute>} />
        <Route path="interns" element={<ProtectedRoute roles={['ADMIN', 'HR']}><InternsPage /></ProtectedRoute>} />
        <Route path="supervisors" element={<ProtectedRoute roles={['ADMIN', 'HR']}><SupervisorsPage /></ProtectedRoute>} />
        <Route path="leave-requests" element={<ProtectedRoute roles={['ADMIN', 'HR']}><LeaveRequestsPage /></ProtectedRoute>} />
        <Route path="evaluations" element={<ProtectedRoute roles={['INTERN', 'SUPERVISOR', 'ADMIN', 'HR']}><RoleEvaluations /></ProtectedRoute>} />
        <Route path="feedback-center" element={<ProtectedRoute roles={['SUPERVISOR', 'ADMIN']}><SupervisorFeedbackPage /></ProtectedRoute>} />
        <Route path="supervisor/feedback/new" element={<ProtectedRoute roles={['SUPERVISOR', 'ADMIN']}><SupervisorGiveFeedbackPage /></ProtectedRoute>} />
        <Route path="supervisor/feedback/history" element={<ProtectedRoute roles={['SUPERVISOR', 'ADMIN']}><SupervisorFeedbackHistoryPage /></ProtectedRoute>} />
        <Route path="supervisor/messages" element={<ProtectedRoute roles={['SUPERVISOR', 'ADMIN']}><SupervisorMessagesPage /></ProtectedRoute>} />
        <Route path="messages" element={<ProtectedRoute roles={['INTERN', 'SUPERVISOR', 'ADMIN', 'HR']}><RoleMessages /></ProtectedRoute>} />
        <Route path="notifications" element={<ProtectedRoute roles={['ADMIN', 'HR']}><NotificationsPage /></ProtectedRoute>} />
        <Route path="learning-paths" element={<ProtectedRoute roles={['ADMIN', 'HR']}><LearningPathsPage /></ProtectedRoute>} />
        <Route path="ai-insights" element={<ProtectedRoute roles={['ADMIN', 'HR']}><AiInsightsPage /></ProtectedRoute>} />
        <Route path="ai-evaluation-v1" element={<ProtectedRoute roles={['ADMIN', 'HR', 'SUPERVISOR']}><AiEvaluationV1Page /></ProtectedRoute>} />
        <Route path="settings" element={<ProtectedRoute roles={['ADMIN']}><SystemSettingsPage /></ProtectedRoute>} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </>
  );
}

function RoleDashboard() {
  const { user } = useAuth();
  if (user?.role === 'INTERN') return <InternDashboard />;
  if (user?.role === 'SUPERVISOR') return <SupervisorDashboard />;
  if (user?.role === 'ADMIN' || user?.role === 'HR') return <AdminDashboard />;
  return <InternDashboard />;
}

function RoleAttendance() {
  const { user } = useAuth();
  if (user?.role === 'ADMIN' || user?.role === 'HR' || user?.role === 'SUPERVISOR') return <AttendancePage />;
  return <Attendance />;
}

function RoleTasks() {
  const { user } = useAuth();
  if (user?.role === 'INTERN') return <MyTasks />;
  return <TasksPage />;
}

function RoleEvaluations() {
  const { user } = useAuth();
  if (user?.role === 'INTERN') return <MyEvaluationsPage />;
  return <EvaluationsPage />;
}

function RoleMessages() {
  const { user } = useAuth();
  if (user?.role === 'INTERN') return <InternMessagesPage />;
  if (user?.role === 'SUPERVISOR') return <SupervisorMessagesPage />;
  return <PlaceholderPage />;
}

