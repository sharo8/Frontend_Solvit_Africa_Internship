import { X } from 'lucide-react';

type ModalFrameProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: 'md' | 'lg' | 'xl';
  icon?: React.ReactNode;
};

const sizeClass = {
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-3xl',
};

/**
 * Shared modal shell: backdrop, gradient header, body scroll + sticky footer.
 * Uses topbar offset and flex so inner scroll reaches all content (incl. footer actions).
 */
export default function ModalFrame({ open, onClose, title, subtitle, children, footer, size = 'lg', icon }: ModalFrameProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[500]" role="presentation">
      <button
        type="button"
        className="fixed inset-0 bg-slate-900/55 backdrop-blur-[2px] transition-opacity dark:bg-black/60"
        aria-label="Close dialog"
        onClick={onClose}
      />
      <div
        className="relative flex min-h-full justify-center overflow-y-auto overscroll-y-contain px-4 pb-10 pt-[calc(var(--topbar-h)+0.75rem)] sm:px-6 sm:pb-12 sm:pt-[calc(var(--topbar-h)+1.25rem)]"
        onClick={onClose}
      >
        <div
          className={`solvit-modal-pop my-2 flex w-full max-h-[min(calc(100dvh-var(--topbar-h)-2rem),52rem)] flex-col overflow-hidden rounded-2xl bg-white shadow-[0_25px_50px_-12px_rgba(15,23,42,0.35)] ring-1 ring-slate-200/60 sm:my-4 ${sizeClass[size]}`}
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-frame-title"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="relative shrink-0 bg-gradient-to-br from-[#1a56db] via-[#1746b5] to-[#0c348a] px-5 py-4 text-white sm:px-6 sm:py-5">
            <div className="absolute right-0 top-0 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
            <div className="absolute bottom-0 left-1/4 h-24 w-24 rounded-full bg-sky-400/20 blur-xl" />
            <div className="relative flex items-start justify-between gap-4">
              <div className="flex min-w-0 items-start gap-3">
                {icon && (
                  <span className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20">
                    {icon}
                  </span>
                )}
                <div className="min-w-0">
                  <h2 id="modal-frame-title" className="text-lg font-semibold tracking-tight sm:text-xl">
                    {title}
                  </h2>
                  {subtitle && <p className="mt-1 text-sm leading-relaxed text-white/85">{subtitle}</p>}
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="shrink-0 rounded-xl p-2 text-white/90 transition hover:bg-white/15 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain bg-gradient-to-b from-slate-50/80 to-white px-5 py-5 sm:px-6 sm:py-6">
            {children}
          </div>

          {footer && (
            <div className="shrink-0 border-t border-slate-100 bg-white px-5 py-4 sm:px-6">{footer}</div>
          )}
        </div>
      </div>
    </div>
  );
}
