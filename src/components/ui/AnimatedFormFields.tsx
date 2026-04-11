import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';

/** Selects, dates, and plain inputs (hover + focus glow). */
export const animatedControlClassName =
  'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition-all duration-200 ease-out hover:border-slate-300 focus:border-[#1a56db] focus:shadow-[0_0_0_3px_rgba(26,86,219,0.12)] focus:ring-0 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100';

export const animatedSelectClassName = `solvit-anim-select mt-1.5 ${animatedControlClassName}`;

const labelUpperClass =
  'text-xs font-semibold uppercase tracking-wide text-slate-500 transition-colors duration-200 ease-out dark:text-slate-400';

type FloatingInputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hideLabelWhenFilled?: boolean;
};

/** Text input with floating label and smooth focus animation (placeholder must stay `" "`). */
export function FloatingInput({ id, label, className = '', hideLabelWhenFilled = false, ...props }: FloatingInputProps) {
  const fid = id ?? props.name ?? 'floating-input';
  const labelStateClass = hideLabelWhenFilled
    ? 'peer-focus:top-2 peer-focus:translate-y-0 peer-focus:text-[11px] peer-focus:font-semibold peer-focus:text-[#1a56db] peer-[:not(:placeholder-shown)]:opacity-0'
    : 'peer-focus:top-2 peer-focus:translate-y-0 peer-focus:text-[11px] peer-focus:font-semibold peer-focus:text-[#1a56db] peer-[:not(:placeholder-shown)]:top-2 peer-[:not(:placeholder-shown)]:translate-y-0 peer-[:not(:placeholder-shown)]:text-[11px] peer-[:not(:placeholder-shown)]:font-semibold peer-[:not(:placeholder-shown)]:text-slate-600 dark:peer-[:not(:placeholder-shown)]:text-slate-300';
  return (
    <div className="group relative pt-0.5">
      <input
        id={fid}
        className={`peer w-full rounded-xl border border-slate-200 bg-white px-3.5 pb-2.5 pt-5 text-sm text-slate-900 shadow-sm outline-none transition-all duration-200 ease-out placeholder:text-transparent hover:border-slate-300 focus:border-[#1a56db] focus:shadow-[0_0_0_3px_rgba(26,86,219,0.12)] focus:ring-0 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 ${className}`}
        placeholder=" "
        {...props}
      />
      <label
        htmlFor={fid}
        className={`pointer-events-none absolute left-3.5 top-[22px] origin-[0] -translate-y-1/2 text-sm text-slate-500 transition-all duration-200 ease-[cubic-bezier(0.4,0,0.2,1)] ${labelStateClass}`}
      >
        {label}
      </label>
    </div>
  );
}

type FloatingTextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string;
  hideLabelWhenFilled?: boolean;
};

export function FloatingTextarea({ id, label, className = '', rows = 3, hideLabelWhenFilled = false, ...props }: FloatingTextareaProps) {
  const fid = id ?? props.name ?? 'floating-textarea';
  const labelStateClass = hideLabelWhenFilled
    ? 'peer-focus:top-3 peer-focus:translate-y-0 peer-focus:text-[11px] peer-focus:font-semibold peer-focus:text-[#1a56db] peer-[:not(:placeholder-shown)]:opacity-0'
    : 'peer-focus:top-3 peer-focus:translate-y-0 peer-focus:text-[11px] peer-focus:font-semibold peer-focus:text-[#1a56db] peer-[:not(:placeholder-shown)]:top-3 peer-[:not(:placeholder-shown)]:translate-y-0 peer-[:not(:placeholder-shown)]:text-[11px] peer-[:not(:placeholder-shown)]:font-semibold peer-[:not(:placeholder-shown)]:text-slate-600 dark:peer-[:not(:placeholder-shown)]:text-slate-300';
  return (
    <div className="group relative pt-0.5">
      <textarea
        id={fid}
        rows={rows}
        className={`peer min-h-[5.5rem] w-full resize-y rounded-xl border border-slate-200 bg-white px-3.5 pb-2.5 pt-6 text-sm text-slate-900 shadow-sm outline-none transition-all duration-200 ease-out placeholder:text-transparent hover:border-slate-300 focus:border-[#1a56db] focus:shadow-[0_0_0_3px_rgba(26,86,219,0.12)] focus:ring-0 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 ${className}`}
        placeholder=" "
        {...props}
      />
      <label
        htmlFor={fid}
        className={`pointer-events-none absolute left-3.5 top-[26px] origin-[0] -translate-y-1/2 text-sm text-slate-500 transition-all duration-200 ease-[cubic-bezier(0.4,0,0.2,1)] ${labelStateClass}`}
      >
        {label}
      </label>
    </div>
  );
}

type SelectFieldProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label: ReactNode;
  hint?: string;
};

export function SelectField({ label, hint, className = '', children, ...props }: SelectFieldProps) {
  return (
    <div className="group/field">
      <label className={`${labelUpperClass} group-focus-within/field:text-[#1a56db] dark:group-focus-within/field:text-sky-400`}>{label}</label>
      <select className={`${animatedSelectClassName} ${className}`} {...props}>
        {children}
      </select>
      {hint ? <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">{hint}</p> : null}
    </div>
  );
}

export { labelUpperClass as animatedLabelClassName };
