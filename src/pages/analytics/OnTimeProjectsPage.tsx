import DataTable from '../../components/analytics/DataTable';
import StatusBadge from '../../components/analytics/StatusBadge';
import { useAnalyticsDataset } from './useAnalyticsDataset';

export default function OnTimeProjectsPage() {
  const { projects } = useAnalyticsDataset();
  const today = new Date().toISOString().slice(0, 10);
  const rows = projects
    .filter((p) => p.status === 'COMPLETED' && (!!p.endDate ? p.endDate.slice(0, 10) >= today : true))
    .map((p) => ({
      projet: p.title,
      deadline: p.endDate ?? '-',
      statut: p.endDate && p.endDate.slice(0, 10) > today ? 'Ahead of schedule' : 'On time',
      responsable: p.groupName ?? 'Intern individuel',
      superviseur: p.supervisorName ?? '-',
    }));
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-800">Projets terminés dans les délais</h1>
      <DataTable
        rows={rows}
        columns={[
          { key: 'projet', label: 'Projet' },
          { key: 'deadline', label: 'Deadline' },
          { key: 'statut', label: 'Statut', render: (r) => <StatusBadge label={String(r.statut)} variant="success" /> },
          { key: 'responsable', label: 'Groupe/Intern' },
          { key: 'superviseur', label: 'Superviseur' },
        ]}
      />
    </div>
  );
}
