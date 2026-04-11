import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi } from '../../api/endpoints';
import { EMAIL_REGEX, getPasswordPolicyErrors, NAME_REGEX } from '../../utils/validation';

export default function Register() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [universityId, setUniversityId] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!EMAIL_REGEX.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    const pwdErrs = getPasswordPolicyErrors(password);
    if (pwdErrs.length > 0) {
      setError(pwdErrs[0]);
      return;
    }
    if (!NAME_REGEX.test(firstName.trim()) || !NAME_REGEX.test(lastName.trim())) {
      setError('First/last name must have at least 2 letters and no digits.');
      return;
    }
    setLoading(true);
    try {
      const reg = await authApi.register({
        email: email.trim(),
        password,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        role: 'INTERN',
        universityId: universityId.trim() || undefined,
      });
      const pending = Boolean(reg.data?.pendingApproval);
      navigate('/login', { state: { registered: true, pendingApproval: pending } });
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const inputBase =
    'w-full h-[42px] border-[1.5px] border-[#cfe0f5] rounded-xl px-3.5 text-sm text-[#0c3d6e] bg-[rgba(230,241,251,0.35)] outline-none transition-[border-color,background,box-shadow] duration-200 focus:border-[#1a6fc4] focus:bg-white focus:shadow-[0_0_0_3px_rgba(26,111,196,0.08)] placeholder:text-[#aabdd6]';

  return (
    <div className="auth-card relative z-10 w-full max-w-[400px] rounded-[22px] bg-[rgba(255,255,255,0.98)] p-6 sm:p-8 shadow-[0_28px_80px_rgba(0,0,0,0.42),0_0_0_1px_rgba(255,255,255,0.08)]">
      <h2 className="auth-card-title mb-1 font-['Playfair_Display',serif] text-2xl font-semibold text-[#0c3d6e]">
        Apply for Internship
      </h2>
      <p className="auth-card-sub mb-6 text-[12.5px] text-[#7aaad4]">Create your account to get started</p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-medium text-[#4a7aab] uppercase tracking-wider mb-1.5">
              First name
            </label>
            <input type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} className={inputBase} required />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#4a7aab] uppercase tracking-wider mb-1.5">
              Last name
            </label>
            <input type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} className={inputBase} required />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-[#4a7aab] uppercase tracking-wider mb-1.5">Email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputBase} placeholder="you@company.com" required />
        </div>

        <div>
          <label className="block text-[11px] font-medium text-[#4a7aab] uppercase tracking-wider mb-1.5">
            Password (10+ chars, upper, lower, number, special)
          </label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputBase} placeholder="••••••••" required />
        </div>

        <div>
          <label className="block text-[11px] font-medium text-[#4a7aab] uppercase tracking-wider mb-1.5">
            University ID (optional)
          </label>
          <input type="text" value={universityId} onChange={(e) => setUniversityId(e.target.value)} className={inputBase} placeholder="Optional" />
        </div>

        {error && (
          <div className="text-sm py-2 px-3 rounded-lg bg-[#fef0f0] text-[#c0392b] border border-[#f8d7da]">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="auth-btn-login w-full h-11 rounded-xl bg-gradient-to-br from-[#1a6fc4] to-[#2a9df4] text-white text-sm font-medium tracking-wide transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(26,111,196,0.38)] active:translate-y-0 disabled:bg-[#aac8e8] disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none"
        >
          {loading ? 'Creating account…' : 'Create account'}
        </button>
      </form>

      <div className="auth-divider flex items-center gap-2.5 my-4 text-[11px] text-[#9ab9d8]">
        <span className="flex-1 h-px bg-[#deedf8]" />
        or
        <span className="flex-1 h-px bg-[#deedf8]" />
      </div>

      <p className="text-center text-[12.5px] text-[#7aaad4]">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-[#1a6fc4] hover:underline">
          Sign In
        </Link>
      </p>
    </div>
  );
}
