import { useState, useEffect, useCallback } from 'react';
import { Outlet, useNavigate, useLocation, NavLink, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useViewMode } from '../context/ViewModeContext';
import {
  LayoutDashboard,
  User,
  UserCheck,
  UserCog,
  LogIn,
  Calendar,
  ListTodo,
  FileText,
  Users,
  ClipboardCheck,
  Inbox,
  BarChart3,
  Shield,
  Megaphone,
  Bell,
  ChevronDown,
  PanelLeft,
  BookOpen,
  Settings,
  PieChart,
  Briefcase,
  ClipboardList,
  UsersRound,
  Sparkles,
  Brain,
  Grid3X3,
  List,
  Columns,
  Sun,
  Moon,
  LogOut,
  QrCode,
  KeyRound,
} from 'lucide-react';
import NotificationPanel from '../components/NotificationPanel';
import { sidebarApi, notificationsApi, feedbackApi, tasksApi } from '../api/endpoints';

type NavItem = {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeKey?: 'pendingLeave' | 'unreadMessages' | 'unreadNotifications' | 'newFeedback' | 'overdueTasks';
  end?: boolean;
};
type NavGroup = { title: string; icon: React.ComponentType<{ className?: string }>; items: NavItem[] };

/** ADMIN: full system. HR: people & ops oversight — no unified analytics, audit, system settings, or AI admin tools. */
function getStaffNavGroups(role: 'ADMIN' | 'HR'): NavGroup[] {
  const peopleItems: NavItem[] = [
    { to: '/app/users', label: 'Users', icon: Users },
    { to: '/app/interns', label: 'Interns', icon: Briefcase },
    { to: '/app/supervisors', label: 'Supervisors', icon: User },
    { to: '/app/hr', label: 'HR workspace', icon: UserCheck },
  ];
  if (role === 'HR') {
    peopleItems.push({ to: '/app/hrameleiore', label: 'HR toolkit', icon: Sparkles });
  }
  if (role === 'ADMIN') {
    peopleItems.push({ to: '/app/admins', label: 'Administrators', icon: Shield });
  }

  const groups: NavGroup[] = [
    {
      title: 'Overview',
      icon: PieChart,
      items: [{ to: '/app/dashboard', label: 'Dashboard', icon: LayoutDashboard }],
    },
  ];

  if (role === 'ADMIN') {
    groups.push({
      title: 'Analytics & Reports',
      icon: BarChart3,
      items: [{ to: '/app/analytics', label: 'Unified Analytics Dashboard', icon: BarChart3 }],
    });
  }

  groups.push({
    title: 'People Management',
    icon: Users,
    items: peopleItems,
  });

  groups.push({
    title: 'Internship Ops',
    icon: ClipboardCheck,
    items: [
      { to: '/app/attendance', label: 'Attendance', icon: LogIn, end: true },
      ...(role === 'ADMIN' ? [{ to: '/app/attendance/scan-qr', label: 'Scan intern QR', icon: QrCode }] : []),
      { to: '/app/tasks', label: 'Tasks & Projects', icon: ListTodo },
      { to: '/app/groups', label: 'Cohorts', icon: UsersRound },
      { to: '/app/leave-requests', label: 'Leave Requests', icon: Calendar, badgeKey: 'pendingLeave' },
    ],
  });

  const perfItems: NavItem[] = [
    { to: '/app/evaluations', label: 'Evaluations', icon: ClipboardList },
    { to: '/app/learning-paths', label: 'Learning paths', icon: BookOpen },
  ];
  if (role === 'ADMIN') {
    perfItems.unshift({ to: '/app/ai-insights', label: 'AI insights', icon: Brain });
    perfItems.unshift({ to: '/app/ai-evaluation-v1', label: 'AI evaluation v1', icon: Brain });
  }
  groups.push({ title: 'Performance & Learning', icon: Sparkles, items: perfItems });

  groups.push({
    title: 'Communication',
    icon: Megaphone,
    items: [
      { to: '/app/announcements', label: 'Announcements', icon: Megaphone },
      { to: '/app/notifications', label: 'Notifications', icon: Bell, badgeKey: 'unreadNotifications' },
    ],
  });

  const reportItems: NavItem[] = [];
  if (role === 'ADMIN') {
    reportItems.push({ to: '/app/reports', label: 'Reports', icon: BarChart3 });
    reportItems.push({ to: '/app/audit', label: 'Audit Log', icon: Shield });
  }
  if (reportItems.length) {
    groups.push({ title: 'Reports & Data', icon: BarChart3, items: reportItems });
  }

  const settingsItems: NavItem[] = [{ to: '/app/profile', label: 'My Profile', icon: User }];
  if (role === 'ADMIN') {
    settingsItems.unshift({ to: '/app/settings', label: 'System Settings', icon: Settings });
  }
  groups.push({ title: 'Settings', icon: Settings, items: settingsItems });

  return groups;
}

const internNav = [
  { to: '/app/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/app/profile', label: 'My Profile', icon: User },
  { to: '/app/attendance', label: 'Attendance', icon: LogIn },
  { to: '/app/intern/my-qr', label: 'My QR', icon: QrCode },
  { to: '/app/tasks', label: 'My Tasks', icon: ListTodo, badgeKey: 'overdueTasks' },
  { to: '/app/evaluations', label: 'My evaluations', icon: ClipboardList },
  { to: '/app/leave', label: 'Leave', icon: Calendar },
  { to: '/app/feedback', label: 'Feedback', icon: FileText, badgeKey: 'newFeedback' },
  { to: '/app/intern/messages', label: 'Messages', icon: Inbox },
  { to: '/app/intern/my-report', label: 'My Report', icon: BarChart3 },
  { to: '/app/announcements', label: 'Announcements', icon: Megaphone },
];

const supervisorNav = [
  { to: '/app/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/app/profile', label: 'My Profile', icon: User },
  { to: '/app/my-interns', label: 'My Interns', icon: Users },
  { to: '/app/attendance', label: 'Attendance', icon: LogIn },
  { to: '/app/attendance/scan-qr', label: 'Scan intern QR', icon: QrCode },
  { to: '/app/supervisor/qr-access', label: 'QR access requests', icon: KeyRound },
  { to: '/app/validate-attendance', label: 'Validate Attendance', icon: ClipboardCheck },
  { to: '/app/tasks', label: 'Tasks & Projects', icon: ListTodo, badgeKey: 'overdueTasks' },
  { to: '/app/assign-tasks', label: 'Assign Tasks', icon: ClipboardList },
  { to: '/app/evaluations', label: 'Evaluations', icon: ClipboardList },
  { to: '/app/ai-evaluation-v1', label: 'AI evaluation v1', icon: Brain },
  { to: '/app/supervisor/feedback/new', label: 'Give Feedback', icon: FileText },
  { to: '/app/supervisor/feedback/history', label: 'Feedback History', icon: FileText },
  { to: '/app/feedback-center', label: 'Feedback Center', icon: FileText, badgeKey: 'newFeedback' },
  { to: '/app/supervisor/messages', label: 'Messages', icon: Inbox },
  { to: '/app/groups', label: 'Cohorts', icon: UsersRound },
  { to: '/app/leave-approvals', label: 'Leave Approvals', icon: Inbox },
  { to: '/app/reports', label: 'Reports', icon: BarChart3 },
  { to: '/app/announcements', label: 'Announcements', icon: Megaphone },
];

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const { toggleTheme } = useTheme();
  const { viewMode, setViewMode } = useViewMode();
  const navigate = useNavigate();
  const location = useLocation();
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifRefreshKey, setNotifRefreshKey] = useState(0);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [adminBadges, setAdminBadges] = useState<{ pendingLeave: number; unreadMessages: number; unreadNotifications: number }>({
    pendingLeave: 0,
    unreadMessages: 0,
    unreadNotifications: 0,
  });
  const [roleBadges, setRoleBadges] = useState<{ newFeedback: number; overdueTasks: number }>({
    newFeedback: 0,
    overdueTasks: 0,
  });
  const [notifCount, setNotifCount] = useState(0);
  const [analyticsOpen, setAnalyticsOpen] = useState(true);

  const refreshBadges = useCallback(() => {
    if (user?.role === 'ADMIN' || user?.role === 'HR') {
      sidebarApi.badges().then((r) => setAdminBadges(r.data)).catch(() => {});
    } else {
      Promise.all([
        notificationsApi.unreadCount().then((r) => r.data?.count ?? 0).catch(() => 0),
        user?.role === 'INTERN'
          ? feedbackApi.listMe(0).then((r) => (r.data.content ?? []).filter((f) => !f.acknowledged).length).catch(() => 0)
          : feedbackApi.listSent(0).then((r) => (r.data.content ?? []).filter((f) => !f.acknowledged).length).catch(() => 0),
        user?.role === 'INTERN'
          ? tasksApi.listMe(0, 100).then((r) => (r.data.content ?? []).filter((t) => t.status === 'OVERDUE').length).catch(() => 0)
          : tasksApi.list({ status: 'OVERDUE', page: 0, size: 300 }).then((r) => (r.data.content ?? []).length).catch(() => 0),
      ]).then(([notif, newFeedback, overdueTasks]) => {
        setNotifCount(notif);
        setRoleBadges({ newFeedback, overdueTasks });
      });
    }
  }, [user?.role]);

  useEffect(() => {
    refreshBadges();
  }, [refreshBadges]);

  useEffect(() => {
    document.documentElement.style.setProperty('--sidebar-offset', sidebarOpen ? 'var(--sidebar-w)' : '72px');
    return () => {
      document.documentElement.style.removeProperty('--sidebar-offset');
    };
  }, [sidebarOpen]);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (notifOpen && !target.closest('#npanel') && !target.closest('#nbtn')) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, [notifOpen]);

  const breadcrumbPath = location.pathname.replace('/app/', '') || 'dashboard';
  const breadcrumbLabel = breadcrumbPath.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  const unreadCount = user?.role === 'ADMIN' || user?.role === 'HR' ? (adminBadges.unreadNotifications ?? 0) : notifCount;

  const getBadgeCount = (key: 'pendingLeave' | 'unreadMessages' | 'unreadNotifications') =>
    adminBadges[key] ?? 0;
  const getRoleBadgeCount = (key: 'newFeedback' | 'overdueTasks') => roleBadges[key] ?? 0;

  const isAdmin = user?.role === 'ADMIN' || user?.role === 'HR';
  const staffNavGroups = user?.role === 'ADMIN' || user?.role === 'HR' ? getStaffNavGroups(user.role as 'ADMIN' | 'HR') : [];
  const navItems = user?.role === 'INTERN' ? internNav : supervisorNav;

  const initials = user
    ? `${user.firstName?.charAt(0) || ''}${user.lastName?.charAt(0) || ''}`.toUpperCase() || 'U'
    : 'U';

  const avatarUrl = user?.profilePhotoUrl
    ? user.profilePhotoUrl.startsWith('http')
      ? user.profilePhotoUrl
      : `${import.meta.env.VITE_API_URL || ''}${user.profilePhotoUrl}`
    : null;

  const toggleSidebar = () => setSidebarOpen((o) => !o);

  const AvatarBlock = ({ className }: { className?: string }) => (
    <div className={className} style={{ overflow: 'hidden' }}>
      {avatarUrl ? (
        <img src={avatarUrl} alt="" className="h-full w-full object-cover" style={{ borderRadius: 'inherit' }} />
      ) : (
        initials
      )}
    </div>
  );

  return (
    <div className="dash-shell">
      {/* SIDEBAR */}
      <aside className={`sidebar ${!sidebarOpen ? 'collapsed' : ''}`}>
        <div className="s-brand">
          <Link to="/app/dashboard" className="flex items-center gap-2.5 shrink-0">
            <div className="b-logo">
              <span className="b-logo-placeholder">SA</span>
              <img src="/logo.png" alt="SOLVIT" className="b-logo-img" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
            </div>
            <div className="b-name">
              SOLVIT AFRICA
              <small>Management System</small>
            </div>
          </Link>
        </div>

        <nav className="nav" aria-label="Main navigation">
          {isAdmin ? (
            <>
              {staffNavGroups.map((group) => (
                <div key={group.title}>
                  {group.title === 'Analytics & Reports' ? (
                    <button
                      type="button"
                      onClick={() => setAnalyticsOpen((v) => !v)}
                      className="nav-sec flex w-full items-center justify-between text-left"
                    >
                      <span>{group.title}</span>
                      <ChevronDown className={`h-4 w-4 transition-transform ${analyticsOpen ? 'rotate-180' : ''}`} />
                    </button>
                  ) : (
                    <div className="nav-sec">{group.title}</div>
                  )}
                  {(group.title !== 'Analytics & Reports' || analyticsOpen) && group.items.map((item) => {
                    const Icon = item.icon;
                    const count =
                      item.badgeKey === 'pendingLeave' || item.badgeKey === 'unreadMessages' || item.badgeKey === 'unreadNotifications'
                        ? getBadgeCount(item.badgeKey)
                        : 0;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.end}
                        className={({ isActive }) => `nav-lnk ${isActive ? 'active' : ''}`}
                      >
                        <Icon />
                        <span className="flex-1">{item.label}</span>
                        {count > 0 && <span className="n-pill">{count > 99 ? '99+' : count}</span>}
                      </NavLink>
                    );
                  })}
                </div>
              ))}
              {user?.role === 'ADMIN' && (
                <>
                  <div className="nav-sec">Attendance</div>
                  <NavLink
                    to="/app/attendance/active-roster"
                    className={({ isActive }) => `nav-lnk ${isActive ? 'active' : ''}`}
                  >
                    <UserCog />
                    <span className="flex-1">Active roster</span>
                  </NavLink>
                </>
              )}
            </>
          ) : (
            <>
              <div className="nav-sec">Menu</div>
              {navItems.map((item) => {
                const Icon = item.icon;
                const count =
                  item.badgeKey === 'newFeedback' || item.badgeKey === 'overdueTasks'
                    ? getRoleBadgeCount(item.badgeKey)
                    : 0;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) => `nav-lnk ${isActive ? 'active' : ''}`}
                  >
                    <Icon />
                    <span className="flex-1">{item.label}</span>
                    {count > 0 && <span className="n-pill">{count > 99 ? '99+' : count}</span>}
                  </NavLink>
                );
              })}
            </>
          )}
        </nav>

        <div className="s-foot">
          <AvatarBlock className="s-av" />
          <div className="s-info">
            <div className="s-name">
              {user?.firstName} {user?.lastName}
            </div>
            <div className="s-role">{user?.role}</div>
          </div>
          <button
            type="button"
            className="s-out"
            title="Sign out"
            onClick={() => {
              logout();
              navigate('/login');
            }}
          >
            <LogOut size={14} />
          </button>
        </div>
      </aside>

      {/* NOTIFICATION PANEL - fixed overlay */}
      <div className={`npanel ${notifOpen ? 'open' : ''}`} id="npanel">
        <div className="np-h">
          <div className="np-t">
            Notifications
            {unreadCount > 0 && <span className="np-badge" id="npCount">{unreadCount > 99 ? '99+' : unreadCount}</span>}
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {unreadCount > 0 && (
              <span
                className="np-clr"
                style={{ cursor: 'pointer' }}
                onClick={async () => {
                  try {
                    await notificationsApi.markAllRead();
                    refreshBadges();
                    setNotifRefreshKey((k) => k + 1);
                  } catch { /* ignore */ }
                }}
              >
                Mark all read
              </span>
            )}
            <span className="np-clr" onClick={() => setNotifOpen(false)}>Close</span>
          </div>
        </div>
        <NotificationPanel
          key={notifRefreshKey}
          onClose={() => setNotifOpen(false)}
          embedded
          unreadOnly
          onNotificationRead={refreshBadges}
        />
      </div>

      {/* MAIN */}
      <div className={`main ${!sidebarOpen ? 'sidebar-collapsed' : ''}`}>
        <header className="topbar">
          <button
            type="button"
            onClick={toggleSidebar}
            className="vbtn"
            title={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
            style={{ marginRight: 4 }}
          >
            <PanelLeft size={14} />
          </button>
          <div className="bc">
            <Link to="/app/dashboard">Home</Link>
            <span className="bc-sep">/</span>
            <span className="bc-cur">{breadcrumbLabel}</span>
          </div>

          {/* View Bar - in topbar */}
          <div className="vbar">
            <button
              type="button"
              className={`vbtn ${viewMode === 'grid' ? 'active' : ''}`}
              onClick={() => setViewMode('grid')}
              title="Grid view"
            >
              <Grid3X3 size={14} />
            </button>
            <button
              type="button"
              className={`vbtn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
              title="List view"
            >
              <List size={14} />
            </button>
            <button
              type="button"
              className={`vbtn ${viewMode === 'cols' ? 'active' : ''}`}
              onClick={() => setViewMode('cols')}
              title="Columns view"
            >
              <Columns size={14} />
            </button>
          </div>

          <div className="tsep" />

          {/* Theme Toggle */}
          <div className="twrap">
            <span className="tico">
              <Sun size={14} />
            </span>
            <button type="button" className="ttrack" onClick={toggleTheme} title="Toggle theme">
              <div className="tthumb" />
            </button>
            <span className="tico">
              <Moon size={14} />
            </span>
          </div>

          <div className="tsep" />

          <button
            type="button"
            className="nbtn"
            onClick={() => setNotifOpen(!notifOpen)}
            id="nbtn"
          >
            <Bell size={16} />
            {unreadCount > 0 && (
              <span className="nbadge" id="ndot" title={`${unreadCount} unread`}>
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className="upill"
              onClick={() => setUserMenuOpen(!userMenuOpen)}
            >
              <AvatarBlock className="uav" />
              <span className="uname">{user?.firstName || 'User'}</span>
              <div className="uchev">
                <ChevronDown size={13} />
              </div>
            </button>

            {userMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setUserMenuOpen(false)}
                aria-hidden
              />
              <div
                className="absolute right-6 top-full z-20 mt-1 w-48 rounded-xl border py-1 shadow-lg"
                style={{
                  background: 'var(--surface)',
                  borderColor: 'var(--border)',
                  boxShadow: 'var(--sh2)',
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    navigate('/app/profile');
                    setUserMenuOpen(false);
                  }}
                  className="w-full px-4 py-2 text-left text-sm transition-colors hover:bg-[var(--surface2)]"
                  style={{ color: 'var(--text-b)' }}
                >
                  Profile
                </button>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setUserMenuOpen(false);
                    navigate('/login');
                  }}
                  className="w-full px-4 py-2 text-left text-sm transition-colors hover:bg-red-500/10"
                  style={{ color: 'var(--red)' }}
                >
                  Sign out
                </button>
              </div>
            </>
            )}
          </div>
        </header>

        <main className={`content solvit-page-animate vm-${viewMode}`}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
