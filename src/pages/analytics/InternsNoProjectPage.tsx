import DataTable from '../../components/analytics/DataTable';
import { useAnalyticsDataset } from './useAnalyticsDataset';

export default function InternsNoProjectPage() {
  const { interns, projects } = useAnalyticsDataset();
  const rows = interns
    .filter((i) => !projects.some((p) => (p.assignedInterns ?? []).some((u) => u.id === i.id)))
    .map((i) => ({
      nom: i.lastName,
      prenom: i.firstName,
      superviseur: i.supervisorName ?? '-',
      joursSansProjet: i.internshipStartDate ? Math.max(0, Math.ceil((Date.now() - new Date(i.internshipStartDate).getTime()) / 86400000)) : 0,
      action: 'Assigner à un projet',
    }));
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-800">Interns sans projet</h1>
      <DataTable rows={rows} columns={[{ key: 'nom', label: 'Nom' }, { key: 'prenom', label: 'Prénom' }, { key: 'superviseur', label: 'Superviseur' }, { key: 'joursSansProjet', label: 'Jours sans projet' }, { key: 'action', label: 'Action' }]} />
    </div>
  );
}
