import DataTable from '../../components/analytics/DataTable';
import ExportButton from '../../components/analytics/ExportButton';
import ProgressBar from '../../components/analytics/ProgressBar';
import { useAnalyticsDataset } from './useAnalyticsDataset';

export default function InternsTopProjectsPage() {
  const { interns, projects } = useAnalyticsDataset();
  const rows = interns
    .map((i) => {
      const count = projects.filter((p) => (p.assignedInterns ?? []).some((u) => u.id === i.id)).length;
      return {
        nom: i.lastName,
        prenom: i.firstName,
        superviseur: i.supervisorName ?? '-',
        projets: count,
        statut: i.active ? 'ACTIVE' : 'INACTIVE',
      };
    })
    .sort((a, b) => b.projets - a.projets);
  const max = rows[0]?.projets ?? 1;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-800">Interns avec le plus de projets</h1>
        <ExportButton rows={rows} filename="analytics-interns-top-projects.csv" />
      </div>
      <DataTable
        rows={rows}
        columns={[
          { key: 'nom', label: 'Nom' },
          { key: 'prenom', label: 'Prénom' },
          { key: 'superviseur', label: 'Superviseur' },
          { key: 'projets', label: 'Nombre de projets', render: (r) => <ProgressBar value={Number(r.projets)} max={max} /> },
          { key: 'statut', label: 'Statut' },
        ]}
      />
    </div>
  );
}
