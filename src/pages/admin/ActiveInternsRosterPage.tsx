import { Link } from 'react-router-dom';
import { ArrowLeft, UserCog } from 'lucide-react';
import ActiveInternsManagementModal from '../../components/admin/attendance/ActiveInternsManagementModal';

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

export default function ActiveInternsRosterPage() {
  const anchor = todayIsoDate();

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-blue-200/70 bg-gradient-to-br from-white via-blue-50/35 to-white p-6 shadow-sm ring-1 ring-blue-950/[0.04] sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-[#1a56db] p-2.5 text-white shadow-sm">
            <UserCog className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Active internship roster</h1>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-slate-600">
              Interns with an open contract. Manage periods, extend or close early, and set attendance using the clipboard
              action (reference date defaults to today unless you change it in the form).
            </p>
          </div>
        </div>
        <Link
          to="/app/attendance"
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#1a56db] shadow-sm transition hover:bg-blue-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to attendance
        </Link>
      </div>

      <ActiveInternsManagementModal
        variant="page"
        open
        onClose={() => {}}
        supervisorId={undefined}
        attendanceAnchorDate={anchor}
        onAttendanceSaved={() => {}}
      />
    </div>
  );
}
