import { Pie, PieChart, ResponsiveContainer, Tooltip, Cell } from 'recharts';
import MetricCard from '../../components/analytics/MetricCard';
import { useAnalyticsDataset } from './useAnalyticsDataset';

export default function OverviewAnalyticsPage() {
  const { loading, interns, computed } = useAnalyticsDataset();
  const data = [
    { name: 'En retard', value: computed.lateProjects, color: '#ef4444' },
    { name: 'Dans les délais', value: computed.onTimeProjects, color: '#10b981' },
    { name: 'Sans projet', value: computed.internsWithoutProject, color: '#f59e0b' },
  ];
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-800">Analytics - Vue d'ensemble</h1>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <MetricCard title="Interns actifs" value={interns.length} />
        <MetricCard title="Projets en cours" value={computed.inProgressProjects} />
        <MetricCard title="Projets en retard" value={computed.lateProjects} />
        <MetricCard title="Projets dans les délais" value={computed.onTimeProjects} />
        <MetricCard title="Groupes sans projet" value={computed.groupsWithoutProject} />
        <MetricCard title="Interns sans projet" value={computed.internsWithoutProject} />
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        {loading ? (
          <p className="text-sm text-slate-500">Chargement...</p>
        ) : (
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={data} dataKey="value" nameKey="name" outerRadius={90}>
                {data.map((d) => (
                  <Cell key={d.name} fill={d.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
