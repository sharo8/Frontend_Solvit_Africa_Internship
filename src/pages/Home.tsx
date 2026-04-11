import { Link } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Users,
  Clock,
  FileText,
  Zap,
  FolderOpen,
  ShieldCheck,
  User,
  GraduationCap,
  Check,
  Play,
  Sparkles,
  LineChart,
} from 'lucide-react';

function Reveal({
  children,
  className = '',
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setOn(true);
        });
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.08 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:opacity-100 motion-reduce:translate-y-0 ${
        on ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
      } ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

export default function Home() {
  return (
    <div className="landing min-h-screen bg-white text-slate-900 overflow-x-hidden font-['Plus_Jakarta_Sans',sans-serif]">
      {/* NAVBAR */}
      <nav className="fixed top-0 left-0 right-0 z-[999] h-[70px] flex items-center justify-between px-[5%] md:px-[7%] bg-white/90 backdrop-blur-[20px] border-b border-blue-500/10 animate-[navDown_0.5s_ease_both]">
        <Link to="/" className="flex items-center gap-2.5 no-underline font-extrabold text-lg text-slate-900">
          <div
            className="w-[38px] h-[38px] shrink-0 bg-center bg-no-repeat bg-contain land-logo-box"
            style={{ backgroundImage: "url('/logo.png')" }}
            role="img"
            aria-label="InternPro logo"
          />
          Intern<span className="text-sky-500">Pro</span>
        </Link>
        <ul className="hidden md:flex items-center gap-8 list-none m-0 p-0">
          <li>
            <a href="#" className="text-sm font-medium text-slate-500 hover:text-blue-600 transition-colors no-underline">
              Home
            </a>
          </li>
          <li>
            <a href="#about" className="text-sm font-medium text-slate-500 hover:text-blue-600 transition-colors no-underline">
              About Us
            </a>
          </li>
          <li>
            <a href="#features" className="text-sm font-medium text-slate-500 hover:text-blue-600 transition-colors no-underline">
              Features
            </a>
          </li>
          <li>
            <a href="#contact" className="text-sm font-medium text-slate-500 hover:text-blue-600 transition-colors no-underline">
              Contact Us
            </a>
          </li>
        </ul>
        <div className="flex items-center gap-3">
          <Link
            to="/login"
            className="hidden sm:inline text-sm font-semibold text-slate-700 px-4 py-2 rounded-lg hover:bg-slate-100 transition-colors no-underline"
          >
            Log In
          </Link>
          <Link
            to="/register"
            className="inline-flex items-center text-sm font-bold text-white bg-gradient-to-br from-sky-500 to-blue-700 px-5 py-2.5 rounded-full shadow-[0_4px_14px_rgba(37,99,235,.35)] hover:shadow-[0_8px_22px_rgba(37,99,235,.45)] hover:-translate-y-px transition-all no-underline"
          >
            Get Started
          </Link>
        </div>
      </nav>

      {/* HERO */}
      <section className="relative min-h-screen pt-[130px] pb-20 px-[5%] md:px-[7%] grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] items-center gap-14 lg:gap-16 overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center bg-fixed land-hero-photo"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1497215728101-856f4ea42174?w=1400&auto=format&q=85')",
          }}
        />
        <div className="absolute inset-0 bg-black/50 z-[1] pointer-events-none" />

        <div className="relative z-[2] text-center lg:text-left">
          <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur-md border border-white/30 text-white text-[0.78rem] font-bold py-1.5 px-4 rounded-full uppercase tracking-wider mb-7 animate-[landUp_0.55s_ease_0.15s_both]">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-[pillBlink_1.8s_ease_infinite]" />
            Enterprise Platform &nbsp;·&nbsp; AI-Powered Management
          </div>
          <h1 className="font-extrabold text-[clamp(2.4rem,4.8vw,4rem)] leading-[1.08] text-white mb-2.5 animate-[landUp_0.55s_ease_0.25s_both]">
            INTERN &amp;
            <br />
            <em className="not-italic bg-gradient-to-r from-sky-400 to-blue-400 bg-clip-text text-transparent">SUPERVISION</em>
            <br />
            MANAGEMENT
          </h1>
          <p className="font-['Instrument_Serif',serif] italic text-[clamp(1.1rem,2vw,1.4rem)] text-white/80 mb-5 animate-[landUp_0.55s_ease_0.35s_both]">
            Intelligent Tracking System
          </p>
          <p className="text-[0.97rem] leading-[1.78] text-white/70 max-w-[490px] mx-auto lg:mx-0 mb-10 animate-[landUp_0.55s_ease_0.45s_both]">
            Manage your interns, supervisors, and placements from a single platform. Real-time tracking, AI-driven
            analytics, and automated enterprise-grade reporting.
          </p>
          <div className="flex items-center justify-center lg:justify-start gap-3.5 flex-wrap mb-12 animate-[landUp_0.55s_ease_0.55s_both]">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 bg-gradient-to-br from-sky-500 to-blue-700 text-white py-4 px-7 rounded-full font-bold text-[0.92rem] shadow-[0_8px_24px_rgba(37,99,235,.35)] hover:-translate-y-0.5 hover:shadow-[0_14px_32px_rgba(37,99,235,.45)] transition-all no-underline tracking-wide"
            >
              Get Started Free
              <ArrowRight className="w-4 h-4" strokeWidth={2.5} />
            </Link>
            <a
              href="#features"
              className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md text-white border-[1.5px] border-white/40 py-3.5 px-7 rounded-full font-semibold text-[0.92rem] hover:border-white hover:bg-white/20 hover:-translate-y-0.5 transition-all no-underline"
            >
              <Play className="w-4 h-4 fill-current" />
              Watch Demo
            </a>
          </div>
          <div className="flex items-center justify-center lg:justify-start gap-4 animate-[landUp_0.55s_ease_0.65s_both]">
            <div className="flex -space-x-2.5">
              {[
                'from-[#0ea5e9] to-[#2563eb]',
                'from-[#38bdf8] to-[#0ea5e9]',
                'from-[#60a5fa] to-[#3b82f6]',
                'from-[#93c5fd] to-[#60a5fa]',
              ].map((grad, i) => (
                <span
                  key={i}
                  className={`w-[34px] h-[34px] rounded-full border-[2.5px] border-white flex items-center justify-center text-[0.7rem] font-bold text-white bg-gradient-to-br ${grad} first:ml-0 -ml-2.5`}
                >
                  {i === 3 ? '+' : ['AM', 'KD', 'SL'][i]}
                </span>
              ))}
            </div>
            <div className="text-left text-[0.82rem] text-white/70">
              <strong className="text-white block">500+ Companies Trust InternPro</strong>
              12,000+ interns successfully managed
            </div>
          </div>
        </div>

        {/* HERO RIGHT — decorative (dashboard card removed per design) */}
        <div className="relative z-[2] hidden lg:flex justify-center items-center animate-[landSlideRight_0.8s_ease_0.3s_both]">
          <div className="relative w-full max-w-[460px] min-h-[320px] flex items-center justify-center">
            <div className="absolute w-[340px] h-[340px] rounded-full bg-sky-400/25 blur-[80px] animate-[landPulse_5s_ease-in-out_infinite]" />
            <div className="absolute w-[220px] h-[220px] rounded-full bg-blue-600/20 blur-[60px] animate-[landPulse_5s_ease-in-out_infinite_1s]" />
            <div className="relative flex flex-col gap-4 w-full max-w-[320px] land-float-stack">
              <div className="land-glass-card rounded-2xl border border-white/25 bg-white/10 backdrop-blur-xl p-4 shadow-2xl animate-[landFloat_6s_ease-in-out_infinite]">
                <div className="flex items-center gap-2 text-white/90 text-xs font-semibold mb-2">
                  <LineChart className="w-4 h-4 text-sky-300" />
                  Performance pulse
                </div>
                <div className="h-2 rounded-full bg-white/15 overflow-hidden">
                  <div className="h-full w-[82%] rounded-full bg-gradient-to-r from-sky-400 to-blue-500 land-shimmer" />
                </div>
                <p className="text-white/60 text-[11px] mt-2">Live composite scores across cohorts</p>
              </div>
              <div
                className="land-glass-card rounded-2xl border border-white/25 bg-white/10 backdrop-blur-xl p-4 shadow-2xl self-end max-w-[280px] animate-[landFloat_6s_ease-in-out_infinite_2s]"
              >
                <div className="flex items-center gap-2 text-white/90 text-xs font-semibold mb-1">
                  <Sparkles className="w-4 h-4 text-amber-200" />
                  AI recommendations
                </div>
                <p className="text-white/75 text-[11px] leading-relaxed">
                  Early signals on attendance and tasks — surfaced before they become risks.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ABOUT */}
      <section id="about" className="py-16 px-[7%] bg-slate-50 border-y border-blue-500/10">
        <Reveal>
          <p className="text-center text-xs font-bold uppercase tracking-[0.12em] text-sky-500 mb-3">About InternPro</p>
          <p className="text-center text-slate-600 max-w-2xl mx-auto text-[0.97rem] leading-relaxed">
            InternPro is an enterprise internship management platform built for clarity and scale: one place for
            attendance, tasks, evaluations, AI-assisted insights, and audit-ready exports — so HR and supervisors spend
            less time on admin and more time developing talent.
          </p>
        </Reveal>
      </section>

      {/* STATS BAND */}
      <div
        id="stats"
        className="bg-gradient-to-br from-sky-500 to-blue-700 py-12 md:py-14 px-[7%] grid grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8 text-center text-white"
      >
        {[
          { v: '500+', label: 'Enterprise Clients' },
          { v: '12K+', label: 'Interns Managed' },
          { v: '98%', label: 'Satisfaction Rate' },
          { v: '24/7', label: 'Platform Availability' },
        ].map((item, i) => (
          <Reveal key={i} delay={i * 70}>
            <div className="text-center">
              <div className="font-extrabold text-[2.5rem] tracking-tight leading-none land-band-pop">{item.v}</div>
              <div className="text-[0.85rem] opacity-70 mt-1 font-medium">{item.label}</div>
            </div>
          </Reveal>
        ))}
      </div>

      {/* FEATURES */}
      <section id="features" className="py-24 md:py-[100px] px-[7%] bg-white">
        <Reveal>
          <p className="text-center text-xs font-bold uppercase tracking-[0.12em] text-sky-500 mb-3.5">Core Features</p>
          <h2 className="text-center font-extrabold text-[clamp(1.8rem,3vw,2.75rem)] text-slate-900 mb-4 leading-tight">
            Everything You Need to Run
            <br />
            World-Class Internships
          </h2>
          <p className="text-center text-slate-400 text-[0.97rem] max-w-[540px] mx-auto mb-16 leading-relaxed">
            A complete platform covering every aspect of your internship program — from onboarding to final evaluation —
            with intelligence built in at every step.
          </p>
        </Reveal>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-[26px]">
          {[
            {
              icon: BarChart3,
              title: 'AI-Powered Insights',
              text: 'Detect at-risk interns early, predict performance trends, analyze skill gaps, and get AI recommendations to improve outcomes across your program.',
            },
            {
              icon: Users,
              title: 'Role-Based Access Control',
              text: "A three-tier hierarchy — Admin, Supervisor, and Intern — with precise permissions tailored to each role's responsibilities and security requirements.",
            },
            {
              icon: Clock,
              title: 'Attendance & Timesheets',
              text: 'Geo-verified check-in/out, automated late detection, absence tracking, leave request management, and full supervisor approval workflows.',
            },
            {
              icon: FileText,
              title: 'Enterprise Reporting',
              text: 'Generate attendance, performance, placement, and AI risk reports on demand. Export to PDF, Word, Excel, or CSV with scheduled email delivery.',
            },
            {
              icon: Zap,
              title: 'Performance Evaluation',
              text: 'KPI tracking, 360° feedback, skill-gap radar charts, supervisor ratings, self-evaluations, and personalized improvement plans for every intern.',
            },
            {
              icon: FolderOpen,
              title: 'Document Management',
              text: 'Secure upload and archive of CVs, contracts, and evaluations per profile. Bulk import via Excel and multi-format download at any time.',
            },
          ].map((f, i) => (
            <Reveal key={i} delay={i * 80}>
              <div className="group rounded-[20px] border border-blue-500/10 bg-slate-50 p-8 md:p-8 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_20px_50px_rgba(37,99,235,.11)] hover:border-blue-500/25 land-feat-hover">
                <div className="w-[52px] h-[52px] rounded-[14px] flex items-center justify-center mb-5 bg-gradient-to-br from-blue-100 to-blue-50 border border-blue-500/15 transition-transform duration-300 group-hover:scale-105">
                  <f.icon className="w-6 h-6 text-blue-600" strokeWidth={2} />
                </div>
                <div className="font-bold text-[1.02rem] text-slate-800 mb-2.5">{f.title}</div>
                <div className="text-[0.87rem] text-slate-400 leading-[1.72]">{f.text}</div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ROLES */}
      <section id="roles" className="py-24 md:py-[90px] px-[7%] bg-gradient-to-b from-blue-50 to-blue-100">
        <Reveal>
          <p className="text-center text-xs font-bold uppercase tracking-[0.12em] text-sky-500 mb-3.5">Access Structure</p>
          <h2 className="text-center font-extrabold text-[clamp(1.8rem,3vw,2.75rem)] text-slate-900 mb-4 leading-tight">
            3 Roles. One Unified Platform.
          </h2>
          <p className="text-center text-slate-400 text-[0.97rem] max-w-[540px] mx-auto mb-14 md:mb-16 leading-relaxed">
            Each user accesses only the tools and data relevant to their role, ensuring security, clarity, and maximum
            operational efficiency across your organization.
          </p>
        </Reveal>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-7 mt-8 md:mt-[60px]">
          {[
            {
              badge: '⭐ Administrator',
              badgeClass: 'bg-blue-600/10 text-blue-700',
              iconBg: 'from-blue-600 to-blue-900',
              icon: ShieldCheck,
              name: 'Admin — Full Control',
              desc: 'Full system ownership. Creates and manages all accounts, configures permissions, generates global reports, and accesses the complete audit trail.',
              perms: [
                'Create, edit & delete all users',
                'Assign supervisors to interns',
                'Generate all global reports & exports',
                'View AI risk alerts & audit logs',
                'System settings & security control',
              ],
            },
            {
              badge: '\uD83D\uDC54 Supervisor',
              badgeClass: 'bg-sky-500/10 text-sky-600',
              iconBg: 'from-sky-500 to-blue-600',
              icon: User,
              name: 'Supervisor — Team Manager',
              desc: 'Manages assigned interns only. Approves attendance, evaluates daily performance, submits evaluation reports, and acts on AI-powered suggestions.',
              perms: [
                'View & manage assigned interns',
                'Approve attendance & leave requests',
                'Evaluate & score performance',
                'Submit evaluation reports',
                'Access AI performance suggestions',
              ],
            },
            {
              badge: '🎓 Intern',
              badgeClass: 'bg-blue-400/15 text-blue-600',
              iconBg: 'from-sky-400 to-sky-500',
              icon: GraduationCap,
              name: 'Intern — Personal Workspace',
              desc: 'Limited but focused access. Clocks in/out daily, submits task logs, uploads documents, tracks their own performance, and requests leave easily.',
              perms: [
                'Daily check-in & check-out',
                'Submit daily task journal',
                'Upload personal documents',
                'Request & track leave',
                'View AI recommendations',
              ],
            },
          ].map((r, i) => (
            <Reveal key={i} delay={i * 100}>
              <div className="bg-white rounded-[22px] p-8 md:py-[34px] md:px-7 border border-blue-500/14 shadow-[0_4px_20px_rgba(37,99,235,.06)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_20px_44px_rgba(37,99,235,.13)]">
                <div
                  className={`inline-flex items-center gap-2 text-[0.72rem] font-bold uppercase tracking-[0.08em] py-1.5 px-3.5 rounded-full mb-4 ${r.badgeClass}`}
                >
                  {r.badge}
                </div>
                <div
                  className={`w-[54px] h-[54px] rounded-2xl flex items-center justify-center mb-4 bg-gradient-to-br ${r.iconBg}`}
                >
                  <r.icon className="w-6 h-6 text-white" strokeWidth={2} />
                </div>
                <div className="font-extrabold text-[1.15rem] text-slate-900 mb-2.5">{r.name}</div>
                <div className="text-[0.85rem] text-slate-400 leading-[1.7] mb-5">{r.desc}</div>
                <ul className="flex flex-col gap-2 list-none m-0 p-0">
                  {r.perms.map((p, j) => (
                    <li key={j} className="flex items-start gap-2.5 text-[0.83rem] text-slate-600 leading-snug">
                      <span className="w-[18px] h-[18px] rounded-full shrink-0 mt-px bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center">
                        <Check className="w-2.5 h-2.5 text-white" strokeWidth={3} />
                      </span>
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="py-24 md:py-[90px] px-[7%] bg-white">
        <Reveal>
          <p className="text-center text-xs font-bold uppercase tracking-[0.12em] text-sky-500 mb-3.5">How It Works</p>
          <h2 className="text-center font-extrabold text-[clamp(1.8rem,3vw,2.75rem)] text-slate-900 mb-4 leading-tight">
            Up &amp; Running in Minutes
          </h2>
          <p className="text-center text-slate-400 text-[0.97rem] max-w-[540px] mx-auto mb-14 leading-relaxed">
            From initial setup to full enterprise operation, InternPro is designed to be deployed quickly and scale
            effortlessly across your entire organization.
          </p>
        </Reveal>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-12 md:mt-14 max-w-6xl mx-auto">
          {[
            {
              num: '1',
              title: 'Create Your Account',
              text: "Sign up as Admin and configure your organization's settings, departments, and placement structure.",
            },
            {
              num: '2',
              title: 'Add Your Users',
              text: 'Invite supervisors and interns via email or bulk-import them instantly using an Excel file.',
            },
            {
              num: '3',
              title: 'Assign & Place',
              text: 'Create placements, assign supervisors to departments, and link interns to their respective supervisors.',
            },
            {
              num: '4',
              title: 'Track & Report',
              text: 'Monitor performance live, run AI risk scans, and generate automated reports at any time.',
            },
          ].map((s, i) => (
            <Reveal key={i} delay={i * 90}>
              <div className="land-step land-step-connect text-center py-6 px-4 relative">
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-sky-500 to-blue-700 flex items-center justify-center font-extrabold text-lg text-white mx-auto mb-4 shadow-[0_6px_18px_rgba(37,99,235,.3)] land-step-num">
                  {s.num}
                </div>
                <div className="font-bold text-[0.97rem] text-slate-800 mb-2">{s.title}</div>
                <div className="text-[0.83rem] text-slate-400 leading-relaxed">{s.text}</div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* CTA */}
      <div id="contact" className="px-[4%] md:px-[7%] pb-20 scroll-mt-24">
        <Reveal>
          <div className="relative overflow-hidden rounded-[28px] p-12 md:py-[72px] md:px-[60px] bg-gradient-to-br from-sky-500 to-blue-700 shadow-[0_24px_60px_rgba(37,99,235,.3)] flex flex-col lg:flex-row items-center justify-between gap-10">
            <div className="absolute -top-28 -right-20 w-[420px] h-[420px] rounded-full bg-white/[0.06] pointer-events-none land-cta-orb" />
            <div className="relative z-10 max-w-[520px] text-center lg:text-left">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-white/65 mb-3.5">Ready to Get Started?</p>
              <h2 className="font-extrabold text-[clamp(1.6rem,2.5vw,2.4rem)] text-white mb-3.5 leading-tight">
                Transform the Way You Manage Internships
              </h2>
              <p className="text-white/70 text-[0.97rem] leading-relaxed">
                Join over 500 companies that trust InternPro to run efficient, data-driven internship programs at
                enterprise scale.
              </p>
            </div>
            <div className="relative z-10 flex gap-3.5 flex-wrap justify-center">
              <Link
                to="/register"
                className="bg-white text-blue-700 py-4 px-7 rounded-full font-bold text-[0.92rem] shadow-[0_6px_18px_rgba(0,0,0,.12)] hover:-translate-y-0.5 hover:shadow-[0_12px_26px_rgba(0,0,0,.18)] transition-all whitespace-nowrap no-underline"
              >
                Start for Free
              </Link>
              <a
                href="#contact"
                className="bg-white/12 text-white border-[1.5px] border-white/40 py-4 px-7 rounded-full font-semibold text-[0.92rem] hover:bg-white/20 hover:border-white hover:-translate-y-0.5 transition-all whitespace-nowrap no-underline"
              >
                Schedule a Demo
              </a>
            </div>
          </div>
        </Reveal>
      </div>

      {/* FOOTER */}
      <footer className="bg-slate-900 py-10 px-[7%] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <img
            src="/logo.png"
            alt=""
            className="w-8 h-8 rounded-[9px] object-contain shrink-0"
            onError={(e) => {
              e.currentTarget.src =
                'https://images.unsplash.com/photo-1618005198919-d3d4b5a92ead?w=80&h=80&fit=crop&auto=format&q=80';
            }}
          />
          <span className="font-bold text-base text-white">
            Intern<em className="text-sky-400 not-italic">Pro</em>
          </span>
        </div>
        <div className="flex gap-7 flex-wrap">
          <a href="#" className="text-[0.82rem] text-white/40 hover:text-sky-400 transition-colors no-underline">
            Privacy Policy
          </a>
          <a href="#" className="text-[0.82rem] text-white/40 hover:text-sky-400 transition-colors no-underline">
            Terms of Service
          </a>
          <a href="#features" className="text-[0.82rem] text-white/40 hover:text-sky-400 transition-colors no-underline">
            Documentation
          </a>
          <Link to="/login" className="text-[0.82rem] text-white/40 hover:text-sky-400 transition-colors no-underline">
            Support
          </Link>
        </div>
        <div className="text-[0.78rem] text-white/30 w-full sm:w-auto text-center sm:text-left">
          © {new Date().getFullYear()} InternPro. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
