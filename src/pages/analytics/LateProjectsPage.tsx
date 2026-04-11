import DataTable from '../../components/analytics/DataTable';
import StatusBadge from '../../components/analytics/StatusBadge';
import { useAnalyticsDataset } from './useAnalyticsDataset';

export default function LateProjectsPage() {
  const { projects } = useAnalyticsDataset();
  const today = new Date();
  const rows = projects
    .filter((p) => p.endDate && p.endDate.slice(0, 10) < today.toISOString().slice(0, 10) && p.status !== 'COMPLETED')
    .map((p) => {
      const days = Math.max(1, Math.ceil((today.getTime() - new Date(p.endDate as string).getTime()) / 86400000));
      return {
        projet: p.title,
        deadline: p.endDate,
        retard: days,
        responsable: p.groupName ?? 'Intern individuel',
        superviseur: p.supervisorName ?? '-',
      };
    });
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-800">Projets terminés en retard</h1>
      <DataTable
        rows={rows}
        columns={[
          { key: 'projet', label: 'Projet' },
          { key: 'deadline', label: 'Deadline' },
          { key: 'retard', label: 'Retard (jours)', render: (r) => <StatusBadge label={`${r.retard}j`} variant={Number(r.retard) > 7 ? 'danger' : 'warning'} /> },
          { key: 'responsable', label: 'Groupe/Intern' },
          { key: 'superviseur', label: 'Superviseur' },
        ]}
      />
    </div>
  );
}
