import { useLocation } from 'react-router-dom';
import { Check, Lock, Zap, TrendingUp } from 'lucide-react';
import { AuthLayoutExtrasProvider, useAuthLayoutExtras } from '../context/AuthLayoutExtrasContext';
import AuthSplitGraphic from '../components/auth/AuthSplitGraphic';

const features = [
  { icon: Check, text: 'Automatic role recognition by email' },
  { icon: Lock, text: 'Role-based access control (RBAC)' },
  { icon: Zap, text: 'AI-powered analytics & insights' },
  { icon: TrendingUp, text: 'Real-time performance tracking' },
];

function emailLooksValid(email: string) {
  const t = email.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t);
}

function AuthLayoutInner({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const isLogin = location.pathname === '/login';
  const isVerifyOtp = location.pathname === '/verify-otp';
  const isForgotPassword = location.pathname === '/forgot-password';
  const { loginEmail } = useAuthLayoutExtras();
  const showLoginBadge = isLogin && emailLooksValid(loginEmail);

  return (
    <div className="auth-scene auth-split relative min-h-screen min-h-[100dvh] overflow-x-hidden font-['DM_Sans',sans-serif]">
      {/* Layer 0: split backgrounds (column on mobile, row on lg) */}
      <div        className="pointer-events-none absolute inset-0 z-0 flex min-h-screen flex-col lg:flex-row"
        aria-hidden
      >
        <div
          className="min-h-[48vh] w-full shrink-0 lg:min-h-0 lg:h-full lg:w-[60%]"
          style={{
            background: 'linear-gradient(180deg, #f2f6fc 0%, #e4edf7 45%, #dde8f3 100%)',
          }}
        />
        <div className="min-h-[52vh] w-full flex-1 bg-[#0b1320] lg:min-h-0 lg:h-full lg:w-[40%] lg:flex-none" />
      </div>

      {/* Layer 5: ribbon graphic (above fills, under copy) */}
      <div className="pointer-events-none absolute inset-0 z-[5] min-h-screen">
        <AuthSplitGraphic />
      </div>

      {/* Layer 10: content row */}
      <div className="relative z-10 flex min-h-screen flex-col lg:flex-row">
        <div className="flex w-full shrink-0 flex-col justify-center lg:w-[60%]">
          <div className="px-8 py-12 sm:px-12 lg:px-14 lg:pl-16 lg:pr-10 xl:pl-20">
            <div className="auth-brand mb-10 flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl">
                <img
                  src="/logo.png"
                  alt=""
                  className="h-full w-full object-contain"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
              </div>
              <div className="min-w-0 pt-0.5">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#0c3d6e]">SOLVIT AFRICA</p>
                <h1 className="font-['Playfair_Display',serif] text-xl font-semibold leading-tight text-[#0c3d6e] sm:text-[22px]">
                  Enterprise Portal
                </h1>
                <p className="mt-1 text-[10px] font-medium uppercase tracking-[0.22em] text-[#5a8abf]">
                  Internship Management
                </p>
              </div>
            </div>

            <div className="auth-tagline mb-3 font-['Playfair_Display',serif] text-2xl font-normal leading-[1.25] text-[#0c3d6e] sm:text-[clamp(1.75rem,3.2vw,2.15rem)]">
              Smart access for
              <br />
              every <span className="text-[#1a6fc4]">role</span> &amp; team
            </div>
            <p className="mb-6 max-w-[400px] text-[13.5px] font-light leading-[1.7] text-[#4a7aab]">
              {isLogin
                ? 'Our system automatically identifies your account type — Intern, Supervisor, or Admin — based on your registered email address.'
                : isVerifyOtp
                  ? 'For your security, we confirm it’s really you with a one-time code sent to your inbox. Codes expire after a short time.'
                  : isForgotPassword
                    ? 'Reset links are sent only to registered addresses and expire for your security. If you don’t see an email, check spam or contact your administrator.'
                    : 'Create your account to join the internship program. Choose your role and start your journey.'}
            </p>

            {isLogin && showLoginBadge && (
              <div className="mb-4 inline-flex animate-[authRoleSlide_0.25s_ease] items-center gap-2 rounded-full border border-[rgba(26,111,196,0.2)] bg-[rgba(26,111,196,0.1)] px-3.5 py-1.5 text-xs font-medium text-[#1a6fc4]">
                <span className="h-2 w-2 shrink-0 rounded-full bg-[#1a6fc4]" />
                <span>Organization email format detected</span>
              </div>
            )}

            <div className="flex flex-col gap-3.5">
              {features.map((f, i) => (
                <div key={i} className="flex items-center gap-3 text-[13px] font-light text-[#3a6a9b]">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[rgba(26,111,196,0.12)]">
                    <f.icon className="h-3.5 w-3.5 text-[#1a6fc4]" strokeWidth={2} />
                  </div>
                  {f.text}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex w-full shrink-0 flex-col justify-center px-6 py-12 sm:px-10 lg:w-[40%] lg:py-16">
          <div className="mx-auto flex w-full max-w-[370px] justify-center">{children}</div>
        </div>
      </div>
    </div>
  );
}

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthLayoutExtrasProvider>
      <AuthLayoutInner>{children}</AuthLayoutInner>
    </AuthLayoutExtrasProvider>
  );
}
