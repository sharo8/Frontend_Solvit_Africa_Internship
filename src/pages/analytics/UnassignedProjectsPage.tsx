import DataTable from '../../components/analytics/DataTable';
import StatusBadge from '../../components/analytics/StatusBadge';
import { useAnalyticsDataset } from './useAnalyticsDataset';

export default function UnassignedProjectsPage() {
  const { projects } = useAnalyticsDataset();
  const today = new Date();
  const rows = projects
    .filter((p) => (p.assignedInterns ?? []).length === 0 && !p.groupId)
    .map((p) => {
      const daysLeft = p.endDate ? Math.ceil((new Date(p.endDate).getTime() - today.getTime()) / 86400000) : null;
      return {
        projet: p.title,
        deadline: p.endDate ?? '-',
        superviseur: p.supervisorName ?? '-',
        urgence: daysLeft != null && daysLeft <= 7 ? 'Urgent' : 'Normal',
      };
    });
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-800">Projets non attribués</h1>
      <DataTable
        rows={rows}
        columns={[
          { key: 'projet', label: 'Projet' },
          { key: 'deadline', label: 'Deadline' },
          { key: 'superviseur', label: 'Superviseur' },
          { key: 'urgence', label: 'Urgence', render: (r) => <StatusBadge label={String(r.urgence)} variant={r.urgence === 'Urgent' ? 'danger' : 'info'} /> },
        ]}
      />
    </div>
  );
}
