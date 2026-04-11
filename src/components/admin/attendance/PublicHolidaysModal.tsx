import { useCallback, useEffect, useState } from 'react';
import { format, parseISO } from 'date-fns';
import toast from 'react-hot-toast';
import { CalendarOff, Plus, Trash2, X } from 'lucide-react';
import * as adminAttendanceApi from '../../../api/adminAttendanceApi';
import MainAreaModalFrame from '../shared/MainAreaModalFrame';

type Props = {
  open: boolean;
  onClose: () => void;
  /** YYYY-MM-DD — default year for the list */
  anchorDateIso: string;
  canEdit: boolean;
  onChanged?: () => void;
};

export default function PublicHolidaysModal({ open, onClose, anchorDateIso, canEdit, onChanged }: Props) {
  const year = Number(anchorDateIso.slice(0, 4)) || new Date().getFullYear();
  const [list, setList] = useState<adminAttendanceApi.PublicHolidayDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [newDate, setNewDate] = useState('');
  const [newName, setNewName] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    adminAttendanceApi
      .listPublicHolidays(year)
      .then((r) => setList(r.data ?? []))
      .catch(() => {
        setList([]);
        toast.error('Could not load public holidays');
      })
      .finally(() => setLoading(false));
  }, [year]);

  useEffect(() => {
    if (open) load();
  }, [open, load]);

  const add = async () => {
    if (!newDate) {
      toast.error('Please select a date');
      return;
    }
    setSaving(true);
    try {
      await adminAttendanceApi.createPublicHoliday({
        date: newDate,
        name: newName.trim() || null,
      });
      toast.success('Public holiday added');
      setNewDate('');
      setNewName('');
      load();
      onChanged?.();
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg ?? 'Could not add holiday');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: number) => {
    try {
      await adminAttendanceApi.deletePublicHoliday(id);
      toast.success('Removed');
      load();
      onChanged?.();
    } catch {
      toast.error('Could not remove holiday');
    }
  };

  if (!open) return null;

  return (
    <MainAreaModalFrame onBackdropClick={onClose} zClass="z-[445]">
      <div className="relative z-10 w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-[var(--border)] dark:bg-[var(--surface)]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <CalendarOff className="h-6 w-6 text-amber-600 dark:text-amber-400" />
            <div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-[var(--text-h)]">Public holidays</h3>
              <p className="text-sm text-slate-600 dark:text-[var(--text-m)]">
                Year {year} — no automatic check-in/absent marking on these dates.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-gray-800"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {canEdit && (
          <div className="mt-5 space-y-3 rounded-lg border border-slate-200 bg-slate-50/80 p-4 dark:border-[var(--border)] dark:bg-[var(--surface2)]">
            <div className="grid gap-2 sm:grid-cols-2">
              <div>
                <label className="text-xs font-medium text-slate-600 dark:text-[var(--text-m)]">Date</label>
                <input
                  type="date"
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[var(--border)] dark:bg-[var(--surface)] dark:text-[var(--text-b)]"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 dark:text-[var(--text-m)]">Label (optional)</label>
                <input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. National holiday"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[var(--border)] dark:bg-[var(--surface)] dark:text-[var(--text-b)]"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() => void add()}
              disabled={saving}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-50 sm:w-auto"
            >
              <Plus className="h-4 w-4" /> Add
            </button>
          </div>
        )}

        <div className="mt-5 max-h-64 overflow-y-auto">
          {loading ? (
            <p className="text-sm text-slate-500 dark:text-[var(--text-m)]">Loading…</p>
          ) : list.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-[var(--text-m)]">No public holidays for {year}.</p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-gray-800">
              {list.map((h) => (
                <li key={h.id} className="flex items-center justify-between gap-2 py-2.5">
                  <div>
                    <div className="font-medium text-slate-800 dark:text-[var(--text-h)]">
                      {format(parseISO(h.date), 'EEEE d MMM yyyy')}
                    </div>
                    {h.name ? <div className="text-xs text-slate-500 dark:text-[var(--text-m)]">{h.name}</div> : null}
                  </div>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => void remove(h.id)}
                      className="rounded-lg p-2 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </MainAreaModalFrame>
  );
}
