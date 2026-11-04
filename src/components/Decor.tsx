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
 * Large, very faint white watermark of the foundation's badge logo: its rings
 * and "APF" lettering, drawn as inline SVG so it loads instantly and never
 * competes with real content.
 */
export function LogoWatermark({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 1600 1600"
      className={`pointer-events-none absolute opacity-[0.06] ${className}`}
    >
      <defs>
        <path
          id="apf-watermark-ring"
          d="M 800 800 m -686 0 a 686 686 0 1 1 1372 0 a 686 686 0 1 1 -1372 0"
        />
      </defs>
      <g fill="none" stroke="#FFFFFF">
        <circle cx="800" cy="800" r="786" strokeWidth="16" />
        <circle cx="800" cy="800" r="760" strokeWidth="6" />
        <circle cx="800" cy="800" r="640" strokeWidth="16" />
        <circle cx="800" cy="800" r="600" strokeWidth="10" />
      </g>
      <text
        fill="#FFFFFF"
        fontWeight="700"
        fontSize="92"
        letterSpacing="10"
        style={{ fontFamily: "var(--font-montserrat), sans-serif" }}
      >
        <textPath href="#apf-watermark-ring" textLength="4240" lengthAdjust="spacing">
          APF ✚ APF ✚ APF ✚ APF ✚ APF ✚ APF ✚
        </textPath>
      </text>
    </svg>
  );
}
