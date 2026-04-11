/**
 * Ribbon “S” on the split line — sits above panel backgrounds, below text (z-5 vs z-10).
 */
export default function AuthSplitGraphic() {
  return (
    <div className="relative h-full w-full overflow-hidden" aria-hidden>
      <svg
        className="absolute top-1/2 left-[60%] hidden h-[min(78vh,600px)] w-[min(36vw,400px)] -translate-x-1/2 -translate-y-1/2 lg:block"
        viewBox="0 0 140 260"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="authRibbonGrad" x1="0" y1="0" x2="140" y2="0" gradientUnits="userSpaceOnUse">
            <stop stopColor="#cfe2f8" stopOpacity="0.65" />
            <stop offset="0.38" stopColor="#9cc0eb" stopOpacity="0.75" />
            <stop offset="0.52" stopColor="#2a9df4" />
            <stop offset="1" stopColor="#0d4d8c" />
          </linearGradient>
        </defs>
        <path
          d="M 72 22 C 72 6 108 6 108 44 C 108 82 72 82 72 120 C 72 158 108 158 108 196 C 108 234 72 234 72 218"
          stroke="url(#authRibbonGrad)"
          strokeWidth="26"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 72 22 C 72 6 108 6 108 44 C 108 82 72 82 72 120 C 72 158 108 158 108 196 C 108 234 72 234 72 218"
          stroke="rgba(255,255,255,0.2)"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <div className="absolute bottom-10 left-1/2 h-20 w-14 -translate-x-1/2 opacity-20 lg:hidden">
        <svg viewBox="0 0 140 260" className="h-full w-full" fill="none">
          <defs>
            <linearGradient id="authRibbonMob" x1="0" y1="0" x2="140" y2="0">
              <stop stopColor="#2a9df4" />
              <stop offset="1" stopColor="#0d4d8c" />
            </linearGradient>
          </defs>
          <path
            d="M 72 22 C 72 6 108 6 108 44 C 108 82 72 82 72 120 C 72 158 108 158 108 196 C 108 234 72 234 72 218"
            stroke="url(#authRibbonMob)"
            strokeWidth="26"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  );
}
