import type { Role } from '../../../types/users';

const ROLE_STYLES: Record<Role, string> = {
  INTERN: 'bg-blue-100 text-blue-700',
  SUPERVISOR: 'bg-green-100 text-green-700',
  HR: 'bg-amber-100 text-amber-800',
  ADMIN: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200',
};

interface RoleBadgeProps {
  role: Role;
  className?: string;
}

export default function RoleBadge({ role, className = '' }: RoleBadgeProps) {
  const style = ROLE_STYLES[role] ?? 'bg-slate-100 text-slate-700';
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${style} ${className}`}
    >
      {role}
    </span>
  );
}
