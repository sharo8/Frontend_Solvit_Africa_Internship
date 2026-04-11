import ComparisonChart from '../../components/analytics/ComparisonChart';
import DataTable from '../../components/analytics/DataTable';
import { useAnalyticsDataset } from './useAnalyticsDataset';

export default function ProjectCollaborationPage() {
  const { projects, groups, tasks } = useAnalyticsDataset();
  const collaborations = projects.filter((p) => {
    const linkedGroups = groups.filter((g) => tasks.some((t) => t.projectId === p.id && t.cohortGroupId === g.id));
    return linkedGroups.length > 1;
  });
  const rows = collaborations.map((p) => {
    const linkedGroups = groups.filter((g) => tasks.some((t) => t.projectId === p.id && t.cohortGroupId === g.id));
    return {
      projet: p.title,
      groupes: linkedGroups.map((g) => g.name).join(' + '),
      nbGroupes: linkedGroups.length,
    };
  });
  const chartData = rows.map((r) => ({ name: String(r.projet), groupes: Number(r.nbGroupes), performance: Math.max(1, Number(r.nbGroupes) - 1) }));
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-800">Collaboration entre groupes</h1>
      <ComparisonChart data={chartData} leftKey="groupes" rightKey="performance" leftLabel="Groupes" rightLabel="Perf. relative" />
      <DataTable rows={rows} columns={[{ key: 'projet', label: 'Projet' }, { key: 'groupes', label: 'Groupes participants' }, { key: 'nbGroupes', label: 'Nombre' }]} />
    </div>
  );
}
