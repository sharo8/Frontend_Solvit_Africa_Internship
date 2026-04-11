import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { usersApi, internProfileApi } from '../api/endpoints';
import type { InternProfile } from '../types';
import toast from 'react-hot-toast';
import {
  SupervisorProfileKpiSidebar,
  SupervisorProfileStatsProvider,
  SupervisorTaskDistributionWide,
} from '../components/supervisor/SupervisorProfileInsights';
import {
  InternProfileKpiSidebar,
  InternProfileStatsProvider,
  InternTaskDistributionWide,
} from '../components/intern/InternProfileInsights';

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [profile, setProfile] = useState<InternProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [userForm, setUserForm] = useState({ firstName: '', lastName: '' });
  const [internForm, setInternForm] = useState({
    bio: '',
    institution: '',
    academicBackground: '',
    careerGoals: '',
    companyName: '',
    internshipStartDate: '',
    internshipEndDate: '',
    skills: '' as string,
    learningObjectives: '' as string,
  });

  useEffect(() => {
    setUserForm({
      firstName: user?.firstName || '',
      lastName: user?.lastName || '',
    });
  }, [user]);

  useEffect(() => {
    if (user?.role === 'INTERN') {
      internProfileApi
        .getMe()
        .then((r) => {
          const p = r.data;
          setProfile(p);
          setInternForm({
            bio: p.bio || '',
            institution: p.institution || '',
            academicBackground: p.academicBackground || '',
            careerGoals: p.careerGoals || '',
            companyName: p.companyName || '',
            internshipStartDate: p.internshipStartDate || '',
            internshipEndDate: p.internshipEndDate || '',
            skills: (p.skills || []).join(', '),
            learningObjectives: (p.learningObjectives || []).join('\n'),
          });
        })
        .catch(() => setProfile(null))
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [user?.role]);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) setPhotoFile(f);
  };

  const uploadPhoto = async () => {
    if (!photoFile) return;
    setSaving(true);
    try {
      await usersApi.uploadProfilePhoto(photoFile);
      await refreshUser();
      setPhotoFile(null);
      toast.success('Profile photo updated');
    } catch {
      toast.error('Failed to upload photo');
    } finally {
      setSaving(false);
    }
  };

  const handleUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await usersApi.updateMe({ firstName: userForm.firstName, lastName: userForm.lastName });
      await refreshUser();
      toast.success('Profile updated');
    } catch {
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleInternSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (user?.role !== 'INTERN') return;
    setSaving(true);
    try {
      await internProfileApi.updateMe({
        ...internForm,
        skills: internForm.skills.split(',').map((s) => s.trim()).filter(Boolean),
        learningObjectives: internForm.learningObjectives.split('\n').map((s) => s.trim()).filter(Boolean),
        internshipStartDate: internForm.internshipStartDate || undefined,
        internshipEndDate: internForm.internshipEndDate || undefined,
      });
      await internProfileApi.getMe().then((r) => setProfile(r.data));
      toast.success('Profile updated');
    } catch {
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const photoUrl = user?.profilePhotoUrl
    ? user.profilePhotoUrl.startsWith('http')
      ? user.profilePhotoUrl
      : `${import.meta.env.VITE_API_URL || ''}${user.profilePhotoUrl}`
    : null;

  if (loading) {
    return (
      <div className="max-w-6xl space-y-4">
        <div className="h-10 w-64 animate-pulse rounded-xl bg-slate-100" />
        <div className="h-40 animate-pulse rounded-2xl bg-slate-100" />
      </div>
    );
  }

  const isSupervisor = user?.role === 'SUPERVISOR';
  const isIntern = user?.role === 'INTERN';

  const profileMainContent = (
    <>
      {isIntern ? (
        <div
          className="overflow-hidden rounded-2xl border p-6 shadow-md"
          style={{
            borderColor: 'color-mix(in srgb, var(--accent) 28%, transparent)',
            background: 'linear-gradient(to bottom right, color-mix(in srgb, var(--accent-bg) 85%, white), white, color-mix(in srgb, var(--accent2) 12%, white))',
          }}
        >
          <div className="flex flex-wrap items-start gap-6">
            <div className="relative shrink-0">
              <div
                className="h-28 w-28 overflow-hidden rounded-2xl ring-4 ring-white shadow-lg"
                style={{ boxShadow: '0 10px 15px -3px color-mix(in srgb, var(--accent) 25%, transparent)' }}
              >
                {photoUrl ? (
                  <img src={photoUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span
                    className="flex h-full w-full items-center justify-center bg-gradient-to-br text-3xl font-bold"
                    style={{
                      background: 'linear-gradient(to bottom right, var(--accent-bg), color-mix(in srgb, var(--accent2) 20%, white))',
                      color: 'var(--accent)',
                    }}
                  >
                    {user?.firstName?.charAt(0)}
                    {user?.lastName?.charAt(0)}
                  </span>
                )}
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-[0.2em]" style={{ color: 'var(--accent)' }}>
                Intern profile
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                {user?.firstName} {user?.lastName}
              </h2>
              {profile?.institution && (
                <p className="mt-1 text-sm font-medium text-slate-600">{profile.institution}</p>
              )}
              {profile?.companyName && (
                <p className="mt-0.5 text-sm text-slate-500">{profile.companyName}</p>
              )}
              {profile?.profileCompletenessPercent != null && (
                <div className="mt-4 max-w-md">
                  <div className="mb-1 flex justify-between text-xs font-medium text-slate-600">
                    <span>Profile strength</span>
                    <span>{profile.profileCompletenessPercent}%</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-slate-200/80">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(100, profile.profileCompletenessPercent)}%`,
                        background: 'linear-gradient(90deg, var(--accent), var(--accent2))',
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
          <div
            className="mt-6 flex flex-wrap items-center gap-3 border-t pt-5"
            style={{ borderColor: 'color-mix(in srgb, var(--accent) 22%, transparent)' }}
          >
            <label
              className="inline-flex cursor-pointer items-center justify-center rounded-xl border bg-white px-4 py-2.5 text-sm font-semibold shadow-sm transition hover:opacity-95"
              style={{ borderColor: 'color-mix(in srgb, var(--accent) 35%, var(--border))', color: 'var(--accent)' }}
            >
              Choose photo
              <input type="file" accept="image/*" onChange={handlePhotoChange} className="sr-only" />
            </label>
            {photoFile && (
              <button
                type="button"
                onClick={uploadPhoto}
                disabled={saving}
                className="rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-90 disabled:opacity-50"
                style={{ background: 'var(--accent)' }}
              >
                Upload selected
              </button>
            )}
          </div>
        </div>
      ) : (
        <div
          className="rounded-xl border p-6 shadow-sm"
          style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          <h2 className="font-semibold" style={{ color: 'var(--text-h)' }}>
            Profile Photo
          </h2>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <div
              className="h-24 w-24 shrink-0 overflow-hidden rounded-full ring-2 ring-slate-200"
              style={{ background: 'var(--surface2)' }}
            >
              {photoUrl ? (
                <img src={photoUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                <span
                  className="flex h-full w-full items-center justify-center text-2xl font-semibold"
                  style={{ color: 'var(--text-m)' }}
                >
                  {user?.firstName?.charAt(0)}
                  {user?.lastName?.charAt(0)}
                </span>
              )}
            </div>
            <div className="flex flex-col gap-2">
              <label className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50">
                Choose photo
                <input type="file" accept="image/*" onChange={handlePhotoChange} className="sr-only" />
              </label>
              {photoFile && (
                <button
                  type="button"
                  onClick={uploadPhoto}
                  disabled={saving}
                  className="rounded-lg px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                  style={{ background: 'var(--accent)' }}
                >
                  Upload selected
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* User info - for all users */}
      <form
        onSubmit={handleUserSubmit}
        className={`space-y-4 rounded-xl border p-6 shadow-sm ${isIntern ? 'rounded-2xl border-slate-200 bg-white shadow-md' : ''}`}
        style={isIntern ? undefined : { background: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <h2 className="font-semibold" style={{ color: 'var(--text-h)' }}>
          Personal Information
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium" style={{ color: 'var(--text-m)' }}>
              First Name
            </label>
            <input
              value={userForm.firstName}
              onChange={(e) => setUserForm((f) => ({ ...f, firstName: e.target.value }))}
              className="mt-1 w-full rounded-lg border px-3 py-2 focus:outline-none focus:ring-1"
              style={{
                borderColor: 'var(--border)',
                background: 'var(--surface)',
                color: 'var(--text-b)',
              }}
            />
          </div>
          <div>
            <label className="block text-sm font-medium" style={{ color: 'var(--text-m)' }}>
              Last Name
            </label>
            <input
              value={userForm.lastName}
              onChange={(e) => setUserForm((f) => ({ ...f, lastName: e.target.value }))}
              className="mt-1 w-full rounded-lg border px-3 py-2 focus:outline-none focus:ring-1"
              style={{
                borderColor: 'var(--border)',
                background: 'var(--surface)',
                color: 'var(--text-b)',
              }}
            />
          </div>
        </div>
        <p className="text-sm" style={{ color: 'var(--text-s)' }}>
          Email: {user?.email} (cannot be changed)
        </p>
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg px-4 py-2 font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
          style={{ background: 'var(--accent)' }}
        >
          Save changes
        </button>
      </form>

      {/* Intern profile - only for INTERN role */}
      {user?.role === 'INTERN' && (
        <form
          onSubmit={handleInternSubmit}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-md"
        >
          <h2 className="font-semibold" style={{ color: 'var(--text-h)' }}>
            Internship Profile
          </h2>
          <div>
            <label className="block text-sm font-medium" style={{ color: 'var(--text-m)' }}>
              Bio
            </label>
            <textarea
              value={internForm.bio}
              onChange={(e) => setInternForm((f) => ({ ...f, bio: e.target.value }))}
              rows={3}
              className="mt-1 w-full rounded-lg border px-3 py-2 focus:outline-none focus:ring-1"
              style={{
                borderColor: 'var(--border)',
                background: 'var(--surface)',
                color: 'var(--text-b)',
              }}
            />
          </div>
          <div>
            <label className="block text-sm font-medium" style={{ color: 'var(--text-m)' }}>
              Institution
            </label>
            <input
              value={internForm.institution}
              onChange={(e) => setInternForm((f) => ({ ...f, institution: e.target.value }))}
              className="mt-1 w-full rounded-lg border px-3 py-2 focus:outline-none focus:ring-1"
              style={{
                borderColor: 'var(--border)',
                background: 'var(--surface)',
                color: 'var(--text-b)',
              }}
            />
          </div>
          <div>
            <label className="block text-sm font-medium" style={{ color: 'var(--text-m)' }}>
              Academic background
            </label>
            <textarea
              value={internForm.academicBackground}
              onChange={(e) => setInternForm((f) => ({ ...f, academicBackground: e.target.value }))}
              rows={2}
              className="mt-1 w-full rounded-lg border px-3 py-2 focus:outline-none focus:ring-1"
              style={{
                borderColor: 'var(--border)',
                background: 'var(--surface)',
                color: 'var(--text-b)',
              }}
            />
          </div>
          <div>
            <label className="block text-sm font-medium" style={{ color: 'var(--text-m)' }}>
              Career goals
            </label>
            <textarea
              value={internForm.careerGoals}
              onChange={(e) => setInternForm((f) => ({ ...f, careerGoals: e.target.value }))}
              rows={2}
              className="mt-1 w-full rounded-lg border px-3 py-2 focus:outline-none focus:ring-1"
              style={{
                borderColor: 'var(--border)',
                background: 'var(--surface)',
                color: 'var(--text-b)',
              }}
            />
          </div>
          <div>
            <label className="block text-sm font-medium" style={{ color: 'var(--text-m)' }}>
              Company / placement
            </label>
            <input
              value={internForm.companyName}
              onChange={(e) => setInternForm((f) => ({ ...f, companyName: e.target.value }))}
              className="mt-1 w-full rounded-lg border px-3 py-2 focus:outline-none focus:ring-1"
              style={{
                borderColor: 'var(--border)',
                background: 'var(--surface)',
                color: 'var(--text-b)',
              }}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium" style={{ color: 'var(--text-m)' }}>
                Internship start
              </label>
              <input
                type="date"
                value={internForm.internshipStartDate}
                onChange={(e) => setInternForm((f) => ({ ...f, internshipStartDate: e.target.value }))}
                className="mt-1 w-full rounded-lg border px-3 py-2 focus:outline-none focus:ring-1"
                style={{
                  borderColor: 'var(--border)',
                  background: 'var(--surface)',
                  color: 'var(--text-b)',
                }}
              />
            </div>
            <div>
              <label className="block text-sm font-medium" style={{ color: 'var(--text-m)' }}>
                Internship end
              </label>
              <input
                type="date"
                value={internForm.internshipEndDate}
                onChange={(e) => setInternForm((f) => ({ ...f, internshipEndDate: e.target.value }))}
                className="mt-1 w-full rounded-lg border px-3 py-2 focus:outline-none focus:ring-1"
                style={{
                  borderColor: 'var(--border)',
                  background: 'var(--surface)',
                  color: 'var(--text-b)',
                }}
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium" style={{ color: 'var(--text-m)' }}>
              Skills (comma-separated)
            </label>
            <input
              value={internForm.skills}
              onChange={(e) => setInternForm((f) => ({ ...f, skills: e.target.value }))}
              placeholder="e.g. Java, React, SQL"
              className="mt-1 w-full rounded-lg border px-3 py-2 focus:outline-none focus:ring-1"
              style={{
                borderColor: 'var(--border)',
                background: 'var(--surface)',
                color: 'var(--text-b)',
              }}
            />
          </div>
          <div>
            <label className="block text-sm font-medium" style={{ color: 'var(--text-m)' }}>
              Learning objectives (one per line)
            </label>
            <textarea
              value={internForm.learningObjectives}
              onChange={(e) => setInternForm((f) => ({ ...f, learningObjectives: e.target.value }))}
              rows={3}
              className="mt-1 w-full rounded-lg border px-3 py-2 focus:outline-none focus:ring-1"
              style={{
                borderColor: 'var(--border)',
                background: 'var(--surface)',
                color: 'var(--text-b)',
              }}
            />
          </div>
          {profile?.profileCompletenessPercent != null && (
            <p className="text-sm" style={{ color: 'var(--text-s)' }}>
              Profile completeness: {profile.profileCompletenessPercent}%
            </p>
          )}
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg px-4 py-2 font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            style={{ background: 'var(--accent)' }}
          >
            Save internship profile
          </button>
        </form>
      )}
    </>
  );

  return (
    <div
      className={`mx-auto space-y-8 ${isSupervisor || isIntern ? 'max-w-6xl' : 'max-w-2xl'}`}
      style={{ animation: 'fadeUp 0.4s ease both' }}
    >
      <div
        className={`overflow-hidden rounded-2xl border shadow-sm ${
          isSupervisor
            ? 'border-slate-200 bg-gradient-to-r from-[#1a1a2e] via-[#1f2a44] to-[#1a56db] p-6 text-white'
            : isIntern
              ? 'border-blue-500/25 bg-gradient-to-r from-slate-900 via-[#152238] to-[#1a56db] p-6 text-white shadow-lg'
              : 'border-transparent bg-transparent p-0 text-[var(--text-h)]'
        }`}
      >
        {isSupervisor ? (
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-blue-100">Account</p>
              <h1 className="mt-1 text-3xl font-bold">My profile</h1>
              <p className="mt-1 text-sm text-blue-100">
                Manage your identity and review your supervision performance at a glance.
              </p>
            </div>
            <span className="rounded-full bg-white/15 px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-white">
              Supervisor
            </span>
          </div>
        ) : isIntern ? (
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-blue-100">My journey</p>
              <h1 className="mt-1 text-3xl font-bold tracking-tight">My profile</h1>
              <p className="mt-1 max-w-xl text-sm text-blue-100/95">
                Your internship identity, progress, and personal analytics in one place.
              </p>
            </div>
            <span className="rounded-full bg-white/15 px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-white">
              Intern
            </span>
          </div>
        ) : (
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-h)' }}>
            My Profile
          </h1>
        )}
      </div>

      {isSupervisor ? (
        <SupervisorProfileStatsProvider>
          <div className="grid gap-8 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">{profileMainContent}</div>
            <aside className="lg:col-span-1">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:sticky lg:top-24">
                <SupervisorProfileKpiSidebar />
              </div>
            </aside>
          </div>
          <SupervisorTaskDistributionWide />
        </SupervisorProfileStatsProvider>
      ) : isIntern ? (
        <InternProfileStatsProvider>
          <div className="grid gap-8 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">{profileMainContent}</div>
            <aside className="lg:col-span-1">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:sticky lg:top-24">
                <InternProfileKpiSidebar />
              </div>
            </aside>
          </div>
          <InternTaskDistributionWide />
        </InternProfileStatsProvider>
      ) : (
        <div className="grid gap-8">
          <div className="space-y-6">{profileMainContent}</div>
        </div>
      )}
    </div>
  );
}
