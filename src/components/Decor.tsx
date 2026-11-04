/** Decorative shapes. All are aria-hidden and purely visual. */

const WAVE =
  "M0,30 C180,52 360,58 560,40 C760,22 920,4 1120,14 C1280,22 1380,36 1440,40 L1440,64 L0,64 Z";

/**
 * Soft wave between a sky-blue block and the white area below it.
 * Place as the last child of a `relative` sky-blue block.
 */
export function WaveBottom() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 1440 64"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-x-0 -bottom-px block h-8 w-full sm:h-14"
    >
      <path d={WAVE} fill="#FFFFFF" />
    </svg>
  );
}

/** The same wave, sitting on white, leading into the sky-blue footer. */
export function WaveTop() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 1440 64"
      preserveAspectRatio="none"
      className="-mb-px block h-8 w-full bg-white sm:h-14"
    >
      <path d={WAVE} fill="#2B9CD8" />
    </svg>
  );
}

/**
 * Large, very faint white watermark of the foundation logo (inline SVG so it
 * never competes with real content for loading time).
 */
export function LogoWatermark({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 100 100"
      className={`pointer-events-none absolute opacity-[0.06] ${className}`}
    >
      <g fill="none" stroke="#FFFFFF" strokeLinecap="round">
        <circle cx="50" cy="50" r="46" strokeWidth="3" />
        <path d="M54 10 C63 13 61 20 50 23 C40 26 40 31 47 35" strokeWidth="4.6" />
        <g strokeWidth="3.6">
          <path d="M43 65.5 Q50 66 57 70.5" />
          <path d="M43 75.5 Q50 76 57 80.5" />
          <path d="M57 60.5 Q50 64.5 43 65.5" />
          <path d="M57 70.5 Q50 74.5 43 75.5" />
          <path d="M57 80.5 Q52 83.5 48 84" />
        </g>
      </g>
      <g fill="#FFFFFF">
        <circle cx="54" cy="9.5" r="3.6" />
        <rect x="47.5" y="55" width="5" height="31" />
        <path d="M30 33 H70 Q70 56 50 58 Q30 56 30 33 Z" />
        <rect x="36" y="85" width="28" height="4.5" rx="2.25" />
      </g>
    </svg>
  );
}
