import DataTable from '../../components/analytics/DataTable';
import ExportButton from '../../components/analytics/ExportButton';
import MetricCard from '../../components/analytics/MetricCard';
import StatusBadge from '../../components/analytics/StatusBadge';
import { useAnalyticsDataset } from './useAnalyticsDataset';

export default function UnifiedAnalyticsPage() {
  const { loading, interns, supervisors, projects, groups, tasks, evaluations, attendanceByIntern, computed } = useAnalyticsDataset();
  const today = new Date().toISOString().slice(0, 10);

  const internTopProjects = interns
    .map((i) => ({
      name: `${i.firstName} ${i.lastName}`,
      supervisor: i.supervisorName ?? '-',
      projects: projects.filter((p) => (p.assignedInterns ?? []).some((u) => u.id === i.id)).length,
    }))
    .sort((a, b) => b.projects - a.projects)
    .slice(0, 10);

  const supervisorTop = supervisors
    .map((s) => {
      const mine = projects.filter((p) => p.supervisorId === s.id);
      const success = mine.length ? Math.round((mine.filter((p) => p.status === 'COMPLETED').length / mine.length) * 100) : 0;
      return { supervisor: `${s.firstName} ${s.lastName}`, projects: mine.length, interns: s.assignedInternsCount ?? 0, successRate: success };
    })
    .sort((a, b) => b.projects - a.projects)
    .slice(0, 10);

  const unassignedProjects = projects.filter((p) => (p.assignedInterns ?? []).length === 0 && !p.groupId).slice(0, 10);
  const lateProjects = projects.filter((p) => p.endDate && p.endDate.slice(0, 10) < today && p.status !== 'COMPLETED').slice(0, 10);
  const onTimeProjects = projects.filter((p) => p.status === 'COMPLETED' && (!p.endDate || p.endDate.slice(0, 10) >= today)).slice(0, 10);
  const groupsWithoutProjects = groups.filter((g) => !projects.some((p) => p.groupId === g.id)).slice(0, 10);
  const internsWithoutProjects = interns.filter((i) => !projects.some((p) => (p.assignedInterns ?? []).some((u) => u.id === i.id))).slice(0, 10);
  const mostPresent = interns
    .map((i) => ({ name: `${i.firstName} ${i.lastName}`, attendance: Math.round(attendanceByIntern[i.id] ?? 0) }))
    .sort((a, b) => b.attendance - a.attendance)
    .slice(0, 10);
  const mostAbsent = interns
    .map((i) => ({ name: `${i.firstName} ${i.lastName}`, absence: 100 - Math.round(attendanceByIntern[i.id] ?? 0) }))
    .sort((a, b) => b.absence - a.absence)
    .slice(0, 10);
  const bestEvaluations = interns
    .map((i) => {
      const mine = evaluations.filter((e) => e.internId === i.id);
      const avg = mine.length
        ? Math.round(
            mine.reduce((acc, e) => acc + ((e.technicalScore ?? 0) + (e.communicationScore ?? 0) + (e.attendanceScore ?? 0) + (e.initiativeScore ?? 0)) / 4, 0) /
              mine.length
          )
        : 0;
      return { name: `${i.firstName} ${i.lastName}`, avg, evaluations: mine.length };
    })
    .sort((a, b) => b.avg - a.avg)
    .slice(0, 10);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-800">Analytics & Reports</h1>
        <ExportButton
          filename="analytics-overview.csv"
          rows={internTopProjects.map((r) => ({ section: 'Top interns by projects', ...r }))}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <MetricCard title="Active Interns" value={interns.length} />
        <MetricCard title="Running Projects" value={computed.inProgressProjects} />
        <MetricCard title="Late Projects" value={computed.lateProjects} />
        <MetricCard title="On-time Projects" value={computed.onTimeProjects} />
        <MetricCard title="Groups Without Projects" value={computed.groupsWithoutProject} />
        <MetricCard title="Interns Without Projects" value={computed.internsWithoutProject} />
      </div>

      {loading ? <p className="text-sm text-slate-500">Loading analytics...</p> : null}

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-800">Top Interns by Project Count</h2>
        <DataTable rows={internTopProjects} columns={[{ key: 'name', label: 'Intern' }, { key: 'supervisor', label: 'Supervisor' }, { key: 'projects', label: 'Projects' }]} />
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-800">Top Supervisors by Project Count</h2>
        <DataTable
          rows={supervisorTop}
          columns={[
            { key: 'supervisor', label: 'Supervisor' },
            { key: 'projects', label: 'Projects' },
            { key: 'interns', label: 'Interns' },
            { key: 'successRate', label: 'Success Rate', render: (r) => <StatusBadge label={`${r.successRate}%`} variant={Number(r.successRate) >= 70 ? 'success' : 'warning'} /> },
          ]}
        />
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-800">Unassigned Projects</h2>
        <DataTable rows={unassignedProjects.map((p) => ({ project: p.title, deadline: p.endDate ?? '-', supervisor: p.supervisorName ?? '-' }))} columns={[{ key: 'project', label: 'Project' }, { key: 'deadline', label: 'Deadline' }, { key: 'supervisor', label: 'Supervisor' }]} />
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div>
          <h2 className="mb-2 text-lg font-semibold text-slate-800">Late Projects</h2>
          <DataTable rows={lateProjects.map((p) => ({ project: p.title, deadline: p.endDate ?? '-', supervisor: p.supervisorName ?? '-' }))} columns={[{ key: 'project', label: 'Project' }, { key: 'deadline', label: 'Deadline' }, { key: 'supervisor', label: 'Supervisor' }]} />
        </div>
        <div>
          <h2 className="mb-2 text-lg font-semibold text-slate-800">On-time Projects</h2>
          <DataTable rows={onTimeProjects.map((p) => ({ project: p.title, deadline: p.endDate ?? '-', supervisor: p.supervisorName ?? '-' }))} columns={[{ key: 'project', label: 'Project' }, { key: 'deadline', label: 'Deadline' }, { key: 'supervisor', label: 'Supervisor' }]} />
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div>
          <h2 className="mb-2 text-lg font-semibold text-slate-800">Groups Without Projects</h2>
          <DataTable rows={groupsWithoutProjects.map((g) => ({ group: g.name, members: g.internCount ?? 0, supervisor: g.supervisorName ?? '-' }))} columns={[{ key: 'group', label: 'Group' }, { key: 'members', label: 'Members' }, { key: 'supervisor', label: 'Supervisor' }]} />
        </div>
        <div>
          <h2 className="mb-2 text-lg font-semibold text-slate-800">Interns Without Projects</h2>
          <DataTable rows={internsWithoutProjects.map((i) => ({ intern: `${i.firstName} ${i.lastName}`, supervisor: i.supervisorName ?? '-' }))} columns={[{ key: 'intern', label: 'Intern' }, { key: 'supervisor', label: 'Supervisor' }]} />
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div>
          <h2 className="mb-2 text-lg font-semibold text-slate-800">Most Present Interns</h2>
          <DataTable rows={mostPresent} columns={[{ key: 'name', label: 'Intern' }, { key: 'attendance', label: 'Attendance %' }]} />
        </div>
        <div>
          <h2 className="mb-2 text-lg font-semibold text-slate-800">Most Absent Interns</h2>
          <DataTable rows={mostAbsent} columns={[{ key: 'name', label: 'Intern' }, { key: 'absence', label: 'Absence %' }]} />
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-800">Best Grades & Evaluations</h2>
        <DataTable rows={bestEvaluations} columns={[{ key: 'name', label: 'Intern' }, { key: 'avg', label: 'Average Score' }, { key: 'evaluations', label: 'Evaluations' }]} />
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-800">Group Collaboration on Shared Projects</h2>
        <DataTable
          rows={projects
            .map((p) => {
              const linkedGroups = groups.filter((g) => tasks.some((t) => t.projectId === p.id && t.cohortGroupId === g.id));
              return { project: p.title, groups: linkedGroups.map((g) => g.name).join(' + '), shared: linkedGroups.length > 1 ? 'Yes' : 'No' };
            })
            .filter((r) => r.shared === 'Yes')
            .slice(0, 10)}
          columns={[{ key: 'project', label: 'Project' }, { key: 'groups', label: 'Groups' }, { key: 'shared', label: 'Shared Project' }]}
        />
      </section>
    </div>
  );
}
