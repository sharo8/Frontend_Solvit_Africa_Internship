import { useState } from 'react';
import { CheckCircle, Key } from 'lucide-react';

interface FirstLoginModalProps {
  onKnowPassword: () => Promise<void>;
  onSetPassword: (newPassword: string, confirmPassword: string) => Promise<void>;
}

export default function FirstLoginModal({ onKnowPassword, onSetPassword }: FirstLoginModalProps) {
  const [mode, setMode] = useState<'choose' | 'set'>('choose');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleKnowPassword = async () => {
    setError('');
    setLoading(true);
    try {
      await onKnowPassword();
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    setLoading(true);
    try {
      await onSetPassword(newPassword, confirmPassword);
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to set password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" aria-hidden />
      <div
        className="relative w-full max-w-md rounded-2xl shadow-2xl p-6"
        style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}
      >
        <h3 className="text-xl font-bold mb-2" style={{ color: 'var(--text-h)' }}>
          Welcome! This is your first login.
        </h3>
        <p className="text-sm mb-6" style={{ color: 'var(--text-m)' }}>
          Your account was created by an administrator. Do you already have a password?
        </p>

        {mode === 'choose' ? (
          <div className="space-y-3">
            <button
              type="button"
              onClick={handleKnowPassword}
              disabled={loading}
              className="w-full flex items-center justify-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-all border-2 hover:border-[var(--accent)]"
              style={{ borderColor: 'var(--accent)', color: 'var(--accent)', background: 'var(--accent-bg)' }}
            >
              <CheckCircle size={20} />
              Yes, I know my password
            </button>
            <button
              type="button"
              onClick={() => setMode('set')}
              className="w-full flex items-center justify-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-all border-2"
              style={{ borderColor: 'var(--border)', color: 'var(--text-b)', background: 'var(--surface2)' }}
            >
              <Key size={20} />
              No, set a new password
            </button>
          </div>
        ) : (
          <form onSubmit={handleSetPasswordSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-m)' }}>
                New Password (min 8 characters)
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                minLength={8}
                className="w-full rounded-xl border px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-m)' }}>
                Confirm Password
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full rounded-xl border px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}
              />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => { setMode('choose'); setError(''); setNewPassword(''); setConfirmPassword(''); }}
                className="rounded-xl px-4 py-2.5 text-sm font-semibold"
                style={{ background: 'var(--surface2)', color: 'var(--text-m)' }}
              >
                Back
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 rounded-xl px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                style={{ background: 'var(--accent)' }}
              >
                {loading ? 'Setting...' : 'Set Password'}
              </button>
            </div>
          </form>
        )}

        {mode === 'choose' && error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      </div>
    </div>
  );
}
