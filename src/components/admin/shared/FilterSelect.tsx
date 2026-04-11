interface Option<T extends string = string> {
  value: T | '';
  label: string;
}

interface FilterSelectProps<T extends string = string> {
  value: T | '';
  onChange: (value: T | '') => void;
  options: Option<T>[];
  placeholder?: string;
  className?: string;
}

export default function FilterSelect<T extends string = string>({
  value,
  onChange,
  options,
  placeholder = 'All',
  className = '',
}: FilterSelectProps<T>) {
  return (
    <select
      value={value}
      onChange={(e) => onChange((e.target.value || '') as T | '')}
      className={`rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#1a56db] focus:outline-none focus:ring-1 focus:ring-[#1a56db] ${className}`}
    >
      <option value="">{placeholder}</option>
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  );
}
