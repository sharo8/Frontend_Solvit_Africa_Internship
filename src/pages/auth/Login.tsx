import { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Check, Home } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAuthLayoutExtras } from '../../context/AuthLayoutExtrasContext';

function emailLooksValid(email: string) {
  const t = email.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t);
}

type LoginLocationState = { registered?: boolean; pendingApproval?: boolean };

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const regState = (location.state as LoginLocationState | null) || null;
  const { login } = useAuth();
  const { setLoginEmail } = useAuthLayoutExtras();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoginEmail(email);
  }, [email, setLoginEmail]);

  const showRolePill = emailLooksValid(email);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Email and password are required.');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    setLoading(true);
    try {
      const result = await login(email.trim(), password);
      if (result.requiresOtp) {
        navigate('/verify-otp', { state: { email: result.email } });
      }
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-card relative z-10 w-full rounded-[22px] bg-[rgba(255,255,255,0.98)] px-[2.4rem] py-[2.2rem] shadow-[0_28px_80px_rgba(0,0,0,0.42),0_0_0_1px_rgba(255,255,255,0.08)]">
      <div className="mb-5 flex items-start justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-[11px] border border-[#cfe0f5] bg-[#f0f7ff] px-3 py-2 text-[13px] font-semibold text-[#1a6fc4] transition-colors hover:border-[#1a6fc4]/40 hover:bg-white no-underline"
        >
          <Home className="h-4 w-4 shrink-0" strokeWidth={2} />
          Home
        </Link>
      </div>
      <h2 className="font-['Playfair_Display',serif] text-2xl text-[#0c3d6e] mb-1">Welcome back</h2>
      <p className="text-[12.5px] text-[#7aaad4] mb-6">Enter your credentials to continue</p>

      {regState?.registered && regState?.pendingApproval && (
        <div className="mb-4 rounded-[11px] border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[12.5px] leading-snug text-amber-950">
          Registration received. Your account is <strong>pending approval</strong> by HR or an administrator. You will be able to sign in only after approval.
        </div>
      )}
      {regState?.registered && !regState?.pendingApproval && (
        <div className="mb-4 rounded-[11px] border border-green-200 bg-green-50 px-3.5 py-2.5 text-[12.5px] leading-snug text-green-900">
          Account created. You can sign in with your email and password.
        </div>
      )}

      <form onSubmit={handleSubmit} className="block">
        <div className="mb-[1.1rem]">
          <label htmlFor="email" className="block text-[11px] font-medium text-[#4a7aab] uppercase tracking-[0.9px] mb-1.5">
            Email address
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            className="w-full h-[42px] border-[1.5px] border-[#cfe0f5] rounded-[11px] px-3.5 text-sm text-[#0c3d6e] font-['DM_Sans',sans-serif] bg-[rgba(230,241,251,0.35)] outline-none transition-[border-color,background,box-shadow] duration-200 focus:border-[#1a6fc4] focus:bg-white focus:shadow-[0_0_0_3px_rgba(26,111,196,0.08)] placeholder:text-[#aabdd6]"
            autoComplete="email"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                document.getElementById('password')?.focus();
              }
            }}
          />
        </div>

        <div className="min-h-[40px] mb-4">
          {showRolePill && (
            <div
              className="flex items-center gap-2.5 bg-[#f0f7ff] border-[1.5px] border-[#b5d4f4] rounded-[11px] py-2 px-3.5 animate-[authRoleSlide_0.25s_ease]"
            >
              <div className="w-[26px] h-[26px] rounded-[7px] flex items-center justify-center shrink-0 bg-[#e6f1fb] text-[#1a6fc4]">
                <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
              </div>
              <span className="text-[12.5px] font-medium text-[#1a6fc4]">Valid email format</span>
              <span className="text-[10.5px] text-[#7aaad4] ml-auto text-right">Use your registered address</span>
            </div>
          )}
        </div>

        <div className="mb-[1.1rem]">
          <label htmlFor="password" className="block text-[11px] font-medium text-[#4a7aab] uppercase tracking-[0.9px] mb-1.5">
            Password
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full h-[42px] border-[1.5px] border-[#cfe0f5] rounded-[11px] px-3.5 text-sm text-[#0c3d6e] font-['DM_Sans',sans-serif] bg-[rgba(230,241,251,0.35)] outline-none transition-[border-color,background,box-shadow] duration-200 focus:border-[#1a6fc4] focus:bg-white focus:shadow-[0_0_0_3px_rgba(26,111,196,0.08)] placeholder:text-[#aabdd6]"
            autoComplete="current-password"
          />
        </div>

        {error && (
          <div className="text-xs mt-2 mb-2 py-2 px-3 rounded-[9px] leading-snug bg-[#fef0f0] text-[#c0392b] border border-[#f8d7da]">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full h-11 rounded-xl bg-gradient-to-br from-[#1a6fc4] to-[#2a9df4] text-white text-[14.5px] font-medium font-['DM_Sans',sans-serif] tracking-wide transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(26,111,196,0.38)] active:translate-y-0 disabled:bg-[#aac8e8] disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none"
        >
          {loading ? 'Signing in…' : 'Sign In'}
        </button>
      </form>

      <div className="flex items-center gap-2.5 my-[1.1rem] text-[11px] text-[#9ab9d8]">
        <span className="flex-1 h-px bg-[#deedf8]" />
        or
        <span className="flex-1 h-px bg-[#deedf8]" />
      </div>

      <Link
        to="/forgot-password"
        className="block text-center text-[12.5px] text-[#7aaad4] hover:text-[#1a6fc4] transition-colors no-underline"
      >
        Forgot your password?
      </Link>

      <p className="text-center text-[12.5px] text-[#7aaad4] mt-5">
        Don&apos;t have an account?{' '}
        <Link to="/register" className="font-medium text-[#1a6fc4] hover:underline">
          Apply for Internship
        </Link>
      </p>
    </div>
  );
}
