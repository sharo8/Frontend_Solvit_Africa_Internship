import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, KeyRound, Mail } from 'lucide-react';
import { authApi } from '../../api/endpoints';
import { EMAIL_REGEX } from '../../utils/validation';

const inputBase =
  'w-full h-[42px] border-[1.5px] border-[#cfe0f5] rounded-xl px-3.5 text-sm text-[#0c3d6e] bg-[rgba(230,241,251,0.35)] outline-none transition-[border-color,background,box-shadow] duration-200 focus:border-[#1a6fc4] focus:bg-white focus:shadow-[0_0_0_3px_rgba(26,111,196,0.08)] placeholder:text-[#aabdd6]';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!EMAIL_REGEX.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    setLoading(true);
    try {
      await authApi.forgotPassword(email.trim());
      setSent(true);
    } catch {
      setSent(true);
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <div className="auth-card relative z-10 w-full max-w-[400px] rounded-[22px] bg-[rgba(255,255,255,0.98)] p-6 sm:p-8 shadow-[0_28px_80px_rgba(0,0,0,0.42),0_0_0_1px_rgba(255,255,255,0.08)]">
        <div className="mb-5 flex flex-col items-center text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-50 to-[#d4f0e8] shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
            <CheckCircle2 className="h-7 w-7 text-emerald-600" strokeWidth={1.75} aria-hidden />
          </div>
          <h2 className="font-['Playfair_Display',serif] text-2xl font-semibold text-[#0c3d6e]">Check your email</h2>
          <p className="mt-3 max-w-[320px] text-[13px] leading-relaxed text-[#7aaad4]">
            If an account exists for{' '}
            <span className="font-medium text-[#0c3d6e]">{email.trim() || 'that address'}</span>, you will receive a link to reset your password shortly.
          </p>
          <p className="mt-2 text-[12px] text-[#9ab9d8]">Didn&apos;t see it? Check spam or request another link from the form.</p>
        </div>

        <div className="auth-divider flex items-center gap-2.5 my-5 text-[11px] text-[#9ab9d8]">
          <span className="flex-1 h-px bg-[#deedf8]" />
          or
          <span className="flex-1 h-px bg-[#deedf8]" />
        </div>

        <Link
          to="/login"
          className="flex items-center justify-center gap-2 text-[13px] font-medium text-[#1a6fc4] transition-colors hover:text-[#0c3d6e]"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden />
          Back to login
        </Link>
      </div>
    );
  }

  return (
    <div className="auth-card relative z-10 w-full max-w-[400px] rounded-[22px] bg-[rgba(255,255,255,0.98)] p-6 sm:p-8 shadow-[0_28px_80px_rgba(0,0,0,0.42),0_0_0_1px_rgba(255,255,255,0.08)]">
      <div className="mb-5 flex flex-col items-center text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#e6f1fb] to-[#d4e8f8] shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]">
          <KeyRound className="h-7 w-7 text-[#1a6fc4]" strokeWidth={1.75} aria-hidden />
        </div>
        <h2 className="font-['Playfair_Display',serif] text-2xl font-semibold text-[#0c3d6e]">Forgot password?</h2>
        <p className="mt-2 flex items-start justify-center gap-2 text-[13px] leading-snug text-[#7aaad4]">
          <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#1a6fc4]/80" aria-hidden />
          <span>Enter your work email and we&apos;ll send you a <strong className="font-semibold text-[#4a7aab]">secure reset link</strong>.</span>
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="forgot-email" className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-[#4a7aab]">
            Email
          </label>
          <input
            id="forgot-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            className={inputBase}
            autoComplete="email"
            required
          />
        </div>
        {error && (
          <div className="rounded-xl border border-[#f8d7da] bg-[#fef0f0] px-3.5 py-2.5 text-sm text-[#c0392b]" role="alert">
            {error}
          </div>
        )}
        <button
          type="submit"
          disabled={loading}
          className="auth-btn-login w-full h-11 rounded-xl bg-gradient-to-br from-[#1a6fc4] to-[#2a9df4] text-white text-sm font-medium tracking-wide transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(26,111,196,0.38)] active:translate-y-0 disabled:bg-[#aac8e8] disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none"
        >
          {loading ? 'Sending…' : 'Send reset link'}
        </button>
      </form>

      <div className="auth-divider flex items-center gap-2.5 my-5 text-[11px] text-[#9ab9d8]">
        <span className="flex-1 h-px bg-[#deedf8]" />
        or
        <span className="flex-1 h-px bg-[#deedf8]" />
      </div>

      <Link
        to="/login"
        className="flex items-center justify-center gap-2 text-[13px] font-medium text-[#1a6fc4] transition-colors hover:text-[#0c3d6e]"
      >
        <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden />
        Back to login
      </Link>
    </div>
  );
}
