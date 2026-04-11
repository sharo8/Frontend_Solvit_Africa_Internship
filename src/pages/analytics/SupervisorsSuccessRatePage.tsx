import DataTable from '../../components/analytics/DataTable';
import { useAnalyticsDataset } from './useAnalyticsDataset';

export default function SupervisorsSuccessRatePage() {
  const { supervisors, projects } = useAnalyticsDataset();
  const rows = supervisors
    .map((s, idx) => {
      const mine = projects.filter((p) => p.supervisorId === s.id);
      const ok = mine.filter((p) => p.status === 'COMPLETED').length;
      const ko = mine.length - ok;
      const rate = mine.length ? Math.round((ok / mine.length) * 100) : 0;
      return {
        rang: idx + 1,
        superviseur: `${s.firstName} ${s.lastName}`,
        equipes: s.assignedInternsCount ?? 0,
        reussis: ok,
        echoues: ko,
        taux: `${rate}%`,
        _rate: rate,
      };
    })
    .sort((a, b) => b._rate - a._rate)
    .map((r, i) => ({ ...r, rang: i + 1 }));
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-800">Superviseurs avec plus de réussite</h1>
      <DataTable rows={rows} columns={[{ key: 'rang', label: 'Rang' }, { key: 'superviseur', label: 'Superviseur' }, { key: 'equipes', label: 'Interns/Groupes' }, { key: 'reussis', label: 'Réussis' }, { key: 'echoues', label: 'Échoués' }, { key: 'taux', label: 'Taux' }]} />
    </div>
  );
}
