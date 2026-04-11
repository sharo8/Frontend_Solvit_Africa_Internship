import { useLocation } from 'react-router-dom';

const TITLES: Record<string, string> = {
  analytics: 'Analytics',
  supervisors: 'Supervisors',
  attendance: 'Attendance Management',
  tasks: 'Tasks & Projects',
  evaluations: 'Evaluations',
  messages: 'Messages',
  notifications: 'Notifications',
  'learning-paths': 'Learning Paths',
  feedback: 'Feedback',
  settings: 'System Settings',
  profile: 'My Profile',
};

export default function PlaceholderPage() {
  const location = useLocation();
  const pathKey = location.pathname.replace('/app/', '').split('/')[0] ?? '';
  const title = TITLES[pathKey] ?? (pathKey.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') || 'Page');
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-800">{title}</h1>
      <p className="text-slate-500">This section is under development. Use the sidebar to navigate.</p>
    </div>
  );
}
