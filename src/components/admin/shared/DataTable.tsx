import type { ReactNode } from 'react';

export interface Column<T> {
  id: string;
  header: string;
  render: (row: T) => ReactNode;
  className?: string;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  keyExtractor: (row: T) => string | number;
  loading?: boolean;
  selectable?: boolean;
  selectedIds?: Set<string | number>;
  onSelectionChange?: (ids: Set<string | number>) => void;
  getRowId?: (row: T) => string | number;
}

export default function DataTable<T>({
  columns,
  data,
  keyExtractor,
  loading = false,
  selectable = false,
  selectedIds = new Set(),
  onSelectionChange,
  getRowId,
}: DataTableProps<T>) {
  const idFn = getRowId ?? keyExtractor;

  const toggleOne = (id: string | number) => {
    if (!onSelectionChange) return;
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onSelectionChange(next);
  };

  const toggleAll = () => {
    if (!onSelectionChange) return;
    if (selectedIds.size === data.length) onSelectionChange(new Set());
    else onSelectionChange(new Set(data.map((r) => idFn(r))));
  };

  return (
    <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-900">
      <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-700">
        <thead className="bg-gray-50 dark:bg-gray-800">
          <tr>
            {selectable && (
              <th className="px-4 py-3 text-left">
                <input
                  type="checkbox"
                  checked={data.length > 0 && selectedIds.size === data.length}
                  onChange={toggleAll}
                  className="h-4 w-4 rounded border-slate-300 text-[#1a56db] focus:ring-[#1a56db]"
                />
              </th>
            )}
            {columns.map((col) => (
              <th
                key={col.id}
                className={`px-4 py-3 text-left text-xs font-medium uppercase text-gray-500 dark:text-gray-400 ${col.className ?? ''}`}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200 bg-white dark:divide-gray-800 dark:bg-gray-900">
          {loading ? (
            <tr>
              <td colSpan={columns.length + (selectable ? 1 : 0)} className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                <div className="flex justify-center gap-2">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div key={i} className="h-4 w-8 animate-pulse rounded bg-gray-200 dark:bg-gray-700" />
                  ))}
                </div>
              </td>
            </tr>
          ) : (
            data.map((row) => {
              const id = idFn(row);
              return (
                <tr key={keyExtractor(row)} className="border-b border-gray-100 transition-colors hover:bg-blue-50 dark:border-gray-800 dark:hover:bg-gray-800">
                  {selectable && (
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(id)}
                        onChange={() => toggleOne(id)}
                        className="h-4 w-4 rounded border-slate-300 text-[#1a56db] focus:ring-[#1a56db]"
                      />
                    </td>
                  )}
                  {columns.map((col) => (
                    <td key={col.id} className={`px-4 py-3 ${col.className ?? ''}`}>
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
