import DataTable from '../../components/analytics/DataTable';
import StatusBadge from '../../components/analytics/StatusBadge';
import { useAnalyticsDataset } from './useAnalyticsDataset';

export default function AttendanceAnalyticsPage() {
  const { interns, attendanceByIntern } = useAnalyticsDataset();
  const rows = interns.map((i) => {
    const rate = Math.round(attendanceByIntern[i.id] ?? 0);
    return {
      nom: i.lastName,
      prenom: i.firstName,
      tauxPresence: rate,
      tauxAbsence: 100 - rate,
    };
  });
  const present = [...rows].sort((a, b) => b.tauxPresence - a.tauxPresence).slice(0, 20);
  const absent = [...rows].sort((a, b) => b.tauxAbsence - a.tauxAbsence).slice(0, 20);
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">Présences - Plus présents et plus absents</h1>
      <div>
        <h2 className="mb-2 text-lg font-semibold text-slate-700">Les plus présents</h2>
        <DataTable
          rows={present}
          columns={[
            { key: 'nom', label: 'Nom' },
            { key: 'prenom', label: 'Prénom' },
            { key: 'tauxPresence', label: 'Taux présence', render: (r) => <StatusBadge label={`${r.tauxPresence}%`} variant={Number(r.tauxPresence) > 90 ? 'success' : 'info'} /> },
          ]}
        />
      </div>
      <div>
        <h2 className="mb-2 text-lg font-semibold text-slate-700">Les plus absents</h2>
        <DataTable
          rows={absent}
          columns={[
            { key: 'nom', label: 'Nom' },
            { key: 'prenom', label: 'Prénom' },
            { key: 'tauxAbsence', label: "Taux d'absence", render: (r) => <StatusBadge label={`${r.tauxAbsence}%`} variant={Number(r.tauxAbsence) > 30 ? 'danger' : 'warning'} /> },
          ]}
        />
      </div>
    </div>
  );
}
