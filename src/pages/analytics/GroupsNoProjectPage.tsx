import DataTable from '../../components/analytics/DataTable';
import { useAnalyticsDataset } from './useAnalyticsDataset';

export default function GroupsNoProjectPage() {
  const { groups, projects } = useAnalyticsDataset();
  const rows = groups
    .filter((g) => !projects.some((p) => p.groupId === g.id && p.status === 'ACTIVE'))
    .map((g) => ({
      groupe: g.name,
      membres: g.internCount ?? 0,
      superviseur: g.supervisorName ?? '-',
      creeLe: g.createdAt?.slice(0, 10) ?? '-',
      action: 'Assigner un projet',
    }));
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-800">Groupes sans projet</h1>
      <DataTable rows={rows} columns={[{ key: 'groupe', label: 'Groupe' }, { key: 'membres', label: 'Membres' }, { key: 'superviseur', label: 'Superviseur' }, { key: 'creeLe', label: 'Date création' }, { key: 'action', label: 'Action' }]} />
    </div>
  );
}
