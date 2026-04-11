import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

type Props = {
  children: ReactNode;
  onBackdropClick?: () => void;
  /** Higher than parent dialog when stacking (e.g. nested forms). */
  zClass?: string;
};

/**
 * Full-viewport overlay and centered dialog. Rendered via portal so `position: fixed`
 * is always relative to the viewport (not a clipped main column), and the backdrop
 * covers the whole screen including the sidebar.
 */
export default function MainAreaModalFrame({ children, onBackdropClick, zClass = 'z-[450]' }: Props) {
  return createPortal(
    <div
      className={`fixed inset-0 flex items-center justify-center overflow-y-auto p-4 sm:p-6 ${zClass}`}
      role="presentation"
    >
      <div
        className="absolute inset-0 bg-gradient-to-b from-slate-900/55 via-slate-900/50 to-slate-950/65 backdrop-blur-[6px] dark:from-black/75 dark:via-black/70 dark:to-black/80"
        onClick={onBackdropClick}
        aria-hidden
      />
      <div
        className="relative z-10 my-auto flex max-h-[min(92vh,calc(100vh-2rem))] w-full max-w-[calc(100vw-2rem)] items-center justify-center"
        style={{ animation: 'fadeUp 0.22s ease both' }}
      >
        {children}
      </div>
    </div>,
    document.body
  );
}
