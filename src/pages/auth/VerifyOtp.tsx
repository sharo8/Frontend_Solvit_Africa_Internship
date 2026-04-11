import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Mail, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { authApi } from '../../api/endpoints';
import FirstLoginModal from '../../components/FirstLoginModal';

const CELL =
  'flex h-12 w-10 sm:h-[52px] sm:w-11 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-[#cfe0f5] bg-[rgba(230,241,251,0.35)] text-center text-lg font-semibold tracking-tight text-[#0c3d6e] outline-none transition-[border-color,background,box-shadow] duration-200 focus:border-[#1a6fc4] focus:bg-white focus:shadow-[0_0_0_3px_rgba(26,111,196,0.12)]';

export default function VerifyOtp() {
  const location = useLocation();
  const navigate = useNavigate();
  const { verifyOtp, refreshUser } = useAuth();
  const email = (location.state as { email?: string })?.email || '';
  const [cells, setCells] = useState<string[]>(['', '', '', '', '', '']);
  const [error, setError] = useState('');
  const [resentOk, setResentOk] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showFirstLoginModal, setShowFirstLoginModal] = useState(false);
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);

  const otp = cells.join('');

  useEffect(() => {
    if (!email) {
      navigate('/login', { replace: true });
    }
  }, [email, navigate]);

  useEffect(() => {
    if (!email) return;
    const t = window.setTimeout(() => inputsRef.current[0]?.focus(), 150);
    return () => clearTimeout(t);
  }, [email]);

  const setDigit = useCallback((index: number, raw: string) => {
    const d = raw.replace(/\D/g, '').slice(-1);
    setCells((prev) => {
      const next = [...prev];
      next[index] = d;
      return next;
    });
    if (d && index < 5) {
      inputsRef.current[index + 1]?.focus();
    }
  }, []);

  const handlePaste = useCallback((e: React.ClipboardEvent) => {
    e.preventDefault();
    const text = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!text) return;
    const next = text.split('');
    while (next.length < 6) next.push('');
    setCells(next.slice(0, 6) as string[]);
    const focusIdx = Math.min(text.length, 5);
    inputsRef.current[focusIdx]?.focus();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResentOk(false);
    if (otp.length !== 6) {
      setError('Enter the full 6-digit code from your email.');
      return;
    }
    setLoading(true);
    try {
      const data = await verifyOtp(email, otp);
      if (data.requiresFirstLoginSetup) {
        setShowFirstLoginModal(true);
      } else {
        navigate('/app/dashboard', { replace: true });
      }
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Invalid or expired code.');
    } finally {
      setLoading(false);
    }
  };

  const handleFirstLoginComplete = async () => {
    await refreshUser();
    setShowFirstLoginModal(false);
    navigate('/app/dashboard', { replace: true });
  };

  const resend = async () => {
    setError('');
    setResentOk(false);
    try {
      await authApi.resendOtp(email);
      setResentOk(true);
      setCells(['', '', '', '', '', '']);
      inputsRef.current[0]?.focus();
    } catch {
      setError('Failed to resend code.');
    }
  };

  return (
    <>
      {showFirstLoginModal && (
        <FirstLoginModal
          onKnowPassword={async () => {
            await authApi.confirmFirstLoginKnowPassword();
            handleFirstLoginComplete();
          }}
          onSetPassword={async (newPassword, confirmPassword) => {
            await authApi.setPasswordFirstLogin(newPassword, confirmPassword);
            handleFirstLoginComplete();
          }}
        />
      )}
      <div className="auth-card relative z-10 w-full max-w-[400px] rounded-[22px] bg-[rgba(255,255,255,0.98)] p-6 sm:p-8 shadow-[0_28px_80px_rgba(0,0,0,0.42),0_0_0_1px_rgba(255,255,255,0.08)]">
        <div className="mb-5 flex flex-col items-center text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#e6f1fb] to-[#d4e8f8] shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]">
            <ShieldCheck className="h-7 w-7 text-[#1a6fc4]" strokeWidth={1.75} aria-hidden />
          </div>
          <h2 className="font-['Playfair_Display',serif] text-2xl font-semibold text-[#0c3d6e]">Verify your email</h2>
          <p className="mt-2 flex items-start justify-center gap-2 text-[13px] leading-snug text-[#7aaad4]">
            <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#1a6fc4]/80" aria-hidden />
            <span>
              We sent a <strong className="font-semibold text-[#4a7aab]">6-digit code</strong> to{' '}
              <span className="font-medium text-[#0c3d6e]">{email || 'your inbox'}</span>
            </span>
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <p className="mb-3 text-center text-[11px] font-medium uppercase tracking-wider text-[#4a7aab]">Verification code</p>
            <div className="flex justify-center gap-2 sm:gap-2.5" onPaste={handlePaste}>
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <input
                  key={i}
                  ref={(el) => {
                    inputsRef.current[i] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  autoComplete={i === 0 ? 'one-time-code' : 'off'}
                  maxLength={1}
                  value={cells[i]}
                  onChange={(e) => setDigit(i, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Backspace') {
                      if (cells[i]) {
                        setCells((prev) => {
                          const next = [...prev];
                          next[i] = '';
                          return next;
                        });
                      } else if (i > 0) {
                        inputsRef.current[i - 1]?.focus();
                        setCells((prev) => {
                          const next = [...prev];
                          next[i - 1] = '';
                          return next;
                        });
                      }
                      e.preventDefault();
                    }
                  }}
                  className={CELL}
                  aria-label={`Digit ${i + 1} of 6`}
                />
              ))}
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-[#f8d7da] bg-[#fef0f0] px-3.5 py-2.5 text-sm text-[#c0392b]" role="alert">
              {error}
            </div>
          )}
          {resentOk && !error && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-900">
              A new code was sent. Check your email.
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="auth-btn-login w-full h-11 rounded-xl bg-gradient-to-br from-[#1a6fc4] to-[#2a9df4] text-white text-sm font-medium tracking-wide transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(26,111,196,0.38)] active:translate-y-0 disabled:bg-[#aac8e8] disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none"
          >
            {loading ? 'Verifying…' : 'Verify & continue'}
          </button>

          <button
            type="button"
            onClick={resend}
            className="w-full text-center text-[13px] font-medium text-[#1a6fc4] transition-colors hover:text-[#0c3d6e] hover:underline"
          >
            Resend code
          </button>
        </form>

        <div className="auth-divider flex items-center gap-2.5 my-5 text-[11px] text-[#9ab9d8]">
          <span className="flex-1 h-px bg-[#deedf8]" />
          or
          <span className="flex-1 h-px bg-[#deedf8]" />
        </div>

        <p className="text-center text-[12.5px] text-[#7aaad4]">
          <Link to="/login" className="font-medium text-[#1a6fc4] hover:underline">
            Back to login
          </Link>
        </p>
      </div>
    </>
  );
}
