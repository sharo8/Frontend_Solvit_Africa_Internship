import { useAuth } from '../../context/AuthContext';
import AdminDashboardPage from '../admin/AdminDashboardPage';
import HrDashboardPage from '../admin/HrDashboardPage';

export default function AdminDashboard() {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex min-h-[40vh] items-center justify-center text-slate-500">Loading…</div>;
  if (user?.role === 'HR') return <HrDashboardPage />;
  return <AdminDashboardPage />;
}
