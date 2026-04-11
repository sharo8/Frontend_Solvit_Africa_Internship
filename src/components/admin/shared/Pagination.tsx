interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  hasNext?: boolean;
  hasPrevious?: boolean;
  className?: string;
}

export default function Pagination({
  page,
  totalPages,
  onPageChange,
  hasNext = page < totalPages - 1,
  hasPrevious = page > 0,
  className = '',
}: PaginationProps) {
  const pages: number[] = [];
  const show = 5;
  let start = Math.max(0, page - Math.floor(show / 2));
  let end = Math.min(totalPages, start + show);
  if (end - start < show) start = Math.max(0, end - show);
  for (let i = start; i < end; i++) pages.push(i);

  return (
    <div className={`flex items-center justify-center gap-1 ${className}`}>
      <button
        type="button"
        onClick={() => onPageChange(page - 1)}
        disabled={!hasPrevious}
        className="rounded border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
      >
        Previous
      </button>
      <div className="flex gap-1">
        {pages.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange(p)}
            className={`rounded border px-3 py-1.5 text-sm font-medium ${
              p === page
                ? 'border-[#1a56db] bg-[#1a56db] text-white'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {p + 1}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => onPageChange(page + 1)}
        disabled={!hasNext}
        className="rounded border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
      >
        Next
      </button>
    </div>
  );
}
