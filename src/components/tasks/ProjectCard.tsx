import type { Project } from '../../types';

export default function ProjectCard({ project }: { project: Project }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-slate-800">{project.title}</div>
          <div className="mt-1 text-xs text-slate-500">
            {project.startDate ? `Start: ${project.startDate}` : '—'} · {project.endDate ? `End: ${project.endDate}` : '—'}
          </div>
        </div>
        <span className="rounded-full bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-700">{project.status}</span>
      </div>
      {project.description ? <div className="mt-3 text-sm text-slate-600 line-clamp-2">{project.description}</div> : null}
    </div>
  );
}

