import { format } from 'date-fns';
import { Draggable } from '@hello-pangea/dnd';
import type { Task } from '../../types';
import AvatarInitials from '../admin/shared/AvatarInitials';

function priorityClasses(priority?: string) {
  switch ((priority || '').toUpperCase()) {
    case 'URGENT':
      return 'bg-red-100 text-red-700';
    case 'HIGH':
      return 'bg-orange-100 text-orange-700';
    case 'MEDIUM':
      return 'bg-amber-100 text-amber-700';
    case 'LOW':
      return 'bg-sky-100 text-sky-700';
    default:
      return 'bg-slate-100 text-slate-700';
  }
}

export default function TaskCard({ task, index, onOpen }: { task: Task; index: number; onOpen: (task: Task) => void }) {
  return (
    <Draggable draggableId={String(task.id)} index={index}>
      {(provided) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm"
        >
          <button type="button" onClick={() => onOpen(task)} className="w-full text-left">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <AvatarInitials
                  firstName={task.assignee?.firstName ?? '—'}
                  lastName={task.assignee?.lastName ?? ''}
                  profilePhotoUrl={task.assignee?.profilePhotoUrl}
                  size="sm"
                />
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-slate-800">
                    {task.assignee?.firstName ?? ''} {task.assignee?.lastName ?? ''}
                  </div>
                </div>
              </div>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${priorityClasses(task.priority)}`}>
                {(task.priority || 'MEDIUM').toUpperCase()}
              </span>
            </div>

            <div className="mt-2 text-sm font-semibold text-slate-900 line-clamp-1">{task.title}</div>

            <div className="mt-2 text-xs text-slate-600">
              Due: {task.dueDate ? format(new Date(task.dueDate), 'd MMM') : '—'}
            </div>

            <div className="mt-2">
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>Progress</span>
                <span className="font-medium">{task.progressPercent ?? 0}%</span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded bg-slate-100">
                <div
                  className="h-full rounded bg-[#1a56db]"
                  style={{ width: `${Math.max(0, Math.min(100, task.progressPercent ?? 0))}%` }}
                />
              </div>
            </div>
          </button>
        </div>
      )}
    </Draggable>
  );
}

