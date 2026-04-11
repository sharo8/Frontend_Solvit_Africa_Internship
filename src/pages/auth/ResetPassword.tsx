import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { authApi } from '../../api/endpoints';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    if (!token) {
      setError('Invalid or missing reset link.');
      return;
    }
    setLoading(true);
    try {
      await authApi.resetPassword(token, newPassword);
      setSuccess(true);
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Reset failed.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="rounded-xl bg-white p-8 shadow-sm">
        <h2 className="text-2xl font-bold text-slate-800">Password reset</h2>
        <p className="mt-2 text-sm text-slate-600">Your password has been updated. You can now sign in.</p>
        <Link to="/login" className="mt-6 inline-block rounded-lg bg-solvit-blue px-4 py-2 text-white hover:bg-solvit-blue/90">Sign In</Link>
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-white p-8 shadow-sm">
      <h2 className="text-2xl font-bold text-slate-800">Set new password</h2>
      <p className="mt-1 text-sm text-slate-500">Enter your new password below.</p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700">New password</label>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            minLength={6}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-solvit-blue focus:outline-none focus:ring-1 focus:ring-solvit-blue"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">Confirm password</label>
          <input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-solvit-blue focus:outline-none focus:ring-1 focus:ring-solvit-blue"
            required
          />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-solvit-blue px-4 py-2.5 font-medium text-white hover:bg-solvit-blue/90 disabled:opacity-50"
        >
          {loading ? 'Updating...' : 'Reset password'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        <Link to="/login" className="text-solvit-blue hover:underline">Back to login</Link>
      </p>
    </div>
  );
}
