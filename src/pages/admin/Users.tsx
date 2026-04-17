import { useEffect, useState } from 'react';
import * as usersApi from '../../api/usersApi';
import type { UserResponseDTO } from '../../types/users';
import { format } from 'date-fns';

/** Legacy/simple users table; prefer {@link UsersPage} for full admin UX. Uses the same search API as the main users screen. */
export default function Users() {
  const [users, setUsers] = useState<UserResponseDTO[]>([]);

  useEffect(() => {
    usersApi
      .searchUsers(undefined, undefined, undefined, undefined, 0, 200)
      .then((r) => setUsers(r.data.content ?? []))
      .catch(() => setUsers([]));
  }, []);

  if (users.length === 0) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-slate-800">Users</h1>
        <p className="text-slate-500">No users loaded (check permissions or sign in as ADMIN/HR).</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">Users</h1>

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-600">Name</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-600">Email</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-600">Role</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-600">Last login</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3 font-medium text-slate-800">
                  {u.firstName} {u.lastName}
                </td>
                <td className="px-4 py-3 text-sm text-slate-600">{u.email}</td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium">{u.role}</span>
                </td>
                <td className="px-4 py-3 text-sm text-slate-500">
                  {u.lastLoginAt ? format(new Date(u.lastLoginAt), 'd MMM yyyy HH:mm') : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
