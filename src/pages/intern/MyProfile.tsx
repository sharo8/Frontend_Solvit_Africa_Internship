import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { usersApi, internProfileApi } from '../../api/endpoints';
import type { InternProfile } from '../../types';

export default function MyProfile() {
  const { user, refreshUser } = useAuth();
  const [profile, setProfile] = useState<InternProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [form, setForm] = useState({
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
    internProfileApi.getMe().then((r) => {
      const p = r.data;
      setProfile(p);
      setForm({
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
    }).catch(() => setProfile(null)).finally(() => setLoading(false));
  }, []);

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
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await internProfileApi.updateMe({
        ...form,
        skills: form.skills.split(',').map((s) => s.trim()).filter(Boolean),
        learningObjectives: form.learningObjectives.split('\n').map((s) => s.trim()).filter(Boolean),
        internshipStartDate: form.internshipStartDate || undefined,
        internshipEndDate: form.internshipEndDate || undefined,
      });
      await internProfileApi.getMe().then((r) => setProfile(r.data));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="text-slate-500">Loading profile...</p>;

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">My profile</h1>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold text-slate-800">Profile photo</h2>
        <div className="mt-4 flex items-center gap-4">
          <div className="h-24 w-24 overflow-hidden rounded-full bg-slate-200">
            {user?.profilePhotoUrl ? (
              <img src={user.profilePhotoUrl.startsWith('http') ? user.profilePhotoUrl : `${import.meta.env.VITE_API_URL || ''}${user.profilePhotoUrl}`} alt="" className="h-full w-full object-cover" />
            ) : (
              <span className="flex h-full w-full items-center justify-center text-2xl font-semibold text-slate-500">
                {user?.firstName?.charAt(0)}
                {user?.lastName?.charAt(0)}
              </span>
            )}
          </div>
          <div>
            <input type="file" accept="image/*" onChange={handlePhotoChange} className="text-sm" />
            {photoFile && (
              <button type="button" onClick={uploadPhoto} disabled={saving} className="mt-2 rounded bg-solvit-blue px-3 py-1 text-sm text-white hover:bg-solvit-blue/90 disabled:opacity-50">
                Upload
              </button>
            )}
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <label className="block text-sm font-medium text-slate-700">Bio</label>
          <textarea value={form.bio} onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))} rows={3} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-solvit-blue focus:outline-none focus:ring-1 focus:ring-solvit-blue" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">Institution</label>
          <input value={form.institution} onChange={(e) => setForm((f) => ({ ...f, institution: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-solvit-blue focus:outline-none focus:ring-1 focus:ring-solvit-blue" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">Academic background</label>
          <textarea value={form.academicBackground} onChange={(e) => setForm((f) => ({ ...f, academicBackground: e.target.value }))} rows={2} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-solvit-blue focus:outline-none focus:ring-1 focus:ring-solvit-blue" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">Career goals</label>
          <textarea value={form.careerGoals} onChange={(e) => setForm((f) => ({ ...f, careerGoals: e.target.value }))} rows={2} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-solvit-blue focus:outline-none focus:ring-1 focus:ring-solvit-blue" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">Company / placement</label>
          <input value={form.companyName} onChange={(e) => setForm((f) => ({ ...f, companyName: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-solvit-blue focus:outline-none focus:ring-1 focus:ring-solvit-blue" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700">Internship start</label>
            <input type="date" value={form.internshipStartDate} onChange={(e) => setForm((f) => ({ ...f, internshipStartDate: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-solvit-blue focus:outline-none focus:ring-1 focus:ring-solvit-blue" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Internship end</label>
            <input type="date" value={form.internshipEndDate} onChange={(e) => setForm((f) => ({ ...f, internshipEndDate: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-solvit-blue focus:outline-none focus:ring-1 focus:ring-solvit-blue" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">Skills (comma-separated)</label>
          <input value={form.skills} onChange={(e) => setForm((f) => ({ ...f, skills: e.target.value }))} placeholder="e.g. Java, React, SQL" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-solvit-blue focus:outline-none focus:ring-1 focus:ring-solvit-blue" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">Learning objectives (one per line)</label>
          <textarea value={form.learningObjectives} onChange={(e) => setForm((f) => ({ ...f, learningObjectives: e.target.value }))} rows={3} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-solvit-blue focus:outline-none focus:ring-1 focus:ring-solvit-blue" />
        </div>
        {profile?.profileCompletenessPercent != null && (
          <p className="text-sm text-slate-500">Profile completeness: {profile.profileCompletenessPercent}%</p>
        )}
        <button type="submit" disabled={saving} className="rounded-lg bg-solvit-blue px-4 py-2 font-medium text-white hover:bg-solvit-blue/90 disabled:opacity-50">Save profile</button>
      </form>
    </div>
  );
}
