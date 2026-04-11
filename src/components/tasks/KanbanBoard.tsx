import { DragDropContext, Droppable } from '@hello-pangea/dnd';
import type { Task } from '../../types';
import TaskCard from './TaskCard';

const columns = [
  { key: 'PENDING', title: 'TODO' },
  { key: 'IN_PROGRESS', title: 'In progress' },
  { key: 'IN_REVIEW', title: 'Completed' },
  { key: 'VALIDATED', title: 'Validated' },
  { key: 'OVERDUE', title: 'Overdue' },
  { key: 'CANCELLED', title: 'Cancelled' },
] as const;

export default function KanbanBoard({
  tasks,
  onOpen,
  onMove,
}: {
  tasks: Task[];
  onOpen: (t: Task) => void;
  onMove: (taskId: number, newStatus: string) => void;
}) {
  return (
    <div className="space-y-4">
      <DragDropContext
        onDragEnd={(result) => {
          const { destination, draggableId } = result;
          if (!destination) return;
          if (destination.droppableId === result.source.droppableId) return;
          onMove(Number(draggableId), destination.droppableId);
        }}
      >
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
          {columns.map((col) => {
            const colTasks = tasks.filter((t) => String(t.status) === col.key);
            return (
              <div key={col.key} className="rounded-xl border border-slate-200 bg-white p-3">
                <div className="mb-2 flex items-center justify-between">
                  <div className="text-sm font-semibold text-slate-800">{col.title}</div>
                  <div className="text-xs text-slate-500">{colTasks.length}</div>
                </div>
                <Droppable droppableId={col.key}>
                  {(provided) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className="min-h-[120px] space-y-3 rounded-lg bg-slate-50 p-2"
                    >
                      {colTasks.map((t, idx) => (
                        <TaskCard key={t.id} task={t} index={idx} onOpen={onOpen} />
                      ))}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </div>
            );
          })}
        </div>
      </DragDropContext>
    </div>
  );
}

