import { useEffect, useMemo, useState } from 'react';
import { evaluationsApi, groupsApi, projectsApi, tasksApi } from '../../api/endpoints';
import * as usersApi from '../../api/usersApi';
import * as adminAttendanceApi from '../../api/adminAttendanceApi';
import type { EvaluationDTO } from '../../types/evaluations';
import type { Project, ProjectGroup, Task } from '../../types';
import type { InternResponseDTO, SupervisorResponseDTO } from '../../types/users';

export function useAnalyticsDataset() {
  const [loading, setLoading] = useState(true);
  const [interns, setInterns] = useState<InternResponseDTO[]>([]);
  const [supervisors, setSupervisors] = useState<SupervisorResponseDTO[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [groups, setGroups] = useState<ProjectGroup[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [evaluations, setEvaluations] = useState<EvaluationDTO[]>([]);
  const [attendanceByIntern, setAttendanceByIntern] = useState<Record<number, number>>({});

  useEffect(() => {
    let cancelled = false;
    const cacheKey = 'analytics_dataset_v1';
    const cachedRaw = sessionStorage.getItem(cacheKey);
    if (cachedRaw) {
      try {
        const cached = JSON.parse(cachedRaw) as {
          ts: number;
          interns: InternResponseDTO[];
          supervisors: SupervisorResponseDTO[];
          projects: Project[];
          groups: ProjectGroup[];
          tasks: Task[];
          evaluations: EvaluationDTO[];
          attendanceByIntern: Record<number, number>;
        };
        if (Date.now() - cached.ts < 5 * 60 * 1000) {
          setInterns(cached.interns ?? []);
          setSupervisors(cached.supervisors ?? []);
          setProjects(cached.projects ?? []);
          setGroups(cached.groups ?? []);
          setTasks(cached.tasks ?? []);
          setEvaluations(cached.evaluations ?? []);
          setAttendanceByIntern(cached.attendanceByIntern ?? {});
          setLoading(false);
        }
      } catch {
        // ignore invalid cache
      }
    }

    const now = new Date();
    const from = new Date(now);
    from.setMonth(from.getMonth() - 3);
    const toIso = now.toISOString().slice(0, 10);
    const fromIso = from.toISOString().slice(0, 10);

    Promise.all([
      usersApi.getInterns(undefined, true, undefined, 0, 500).then((r) => r.data.content ?? []),
      usersApi.getSupervisors(undefined, true, 0, 200).then((r) => r.data.content ?? []),
      projectsApi.list().then((r) => r.data ?? []),
      groupsApi.list(0, 500).then((r) => r.data.content ?? []),
      tasksApi.list({ page: 0, size: 1000 }).then((r) => r.data.content ?? []),
      evaluationsApi.list({ page: 0, size: 500 }).then((r) => r.data.content ?? []),
      adminAttendanceApi.analytics({ from: fromIso, to: toIso }).then((r) => r.data.byIntern ?? []),
    ])
      .then(([i, s, p, g, t, e, att]) => {
        if (cancelled) return;
        setInterns(i);
        setSupervisors(s);
        setProjects(p);
        setGroups(g);
        setTasks(t);
        setEvaluations(e);
        const rates: Record<number, number> = {};
        for (const row of att) rates[row.internId] = row.attendanceRatePercent ?? 0;
        setAttendanceByIntern(rates);
        sessionStorage.setItem(
          cacheKey,
          JSON.stringify({
            ts: Date.now(),
            interns: i,
            supervisors: s,
            projects: p,
            groups: g,
            tasks: t,
            evaluations: e,
            attendanceByIntern: rates,
          })
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const today = new Date().toISOString().slice(0, 10);

  const computed = useMemo(() => {
    const inProgressProjects = projects.filter((p) => p.status === 'ACTIVE').length;
    const lateProjects = projects.filter((p) => p.endDate && p.endDate.slice(0, 10) < today && p.status !== 'COMPLETED').length;
    const onTimeProjects = projects.filter((p) => p.status === 'COMPLETED' && (!p.endDate || p.endDate.slice(0, 10) >= today)).length;
    const groupsWithoutProject = groups.filter((g) => !projects.some((p) => p.groupId === g.id)).length;
    const internsWithoutProject = interns.filter((i) => !projects.some((p) => (p.assignedInterns ?? []).some((u) => u.id === i.id))).length;
    return { inProgressProjects, lateProjects, onTimeProjects, groupsWithoutProject, internsWithoutProject };
  }, [projects, groups, interns, today]);

  return { loading, interns, supervisors, projects, groups, tasks, evaluations, attendanceByIntern, computed };
}
