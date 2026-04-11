import DataTable from '../../components/analytics/DataTable';
import StatusBadge from '../../components/analytics/StatusBadge';
import { useAnalyticsDataset } from './useAnalyticsDataset';

export default function SupervisorsTopProjectsPage() {
  const { supervisors, projects } = useAnalyticsDataset();
  const rows = supervisors
    .map((s) => {
      const p = projects.filter((x) => x.supervisorId === s.id);
      const success = p.length ? Math.round((p.filter((x) => x.status === 'COMPLETED').length / p.length) * 100) : 0;
      return {
        superviseur: `${s.firstName} ${s.lastName}`,
        projets: p.length,
        interns: s.assignedInternsCount ?? 0,
        reussite: `${success}%`,
        _rate: success,
      };
    })
    .sort((a, b) => b.projets - a.projets);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-800">Superviseurs avec le plus de projets</h1>
      <DataTable
        rows={rows}
        columns={[
          { key: 'superviseur', label: 'Superviseur' },
          { key: 'projets', label: 'Projets' },
          { key: 'interns', label: "Nombre d'interns" },
          {
            key: 'reussite',
            label: 'Taux de réussite',
            render: (r) => <StatusBadge label={String(r.reussite)} variant={Number(r._rate) >= 70 ? 'success' : 'warning'} />,
          },
        ]}
      />
    </div>
  );
}
