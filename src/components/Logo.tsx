import Image from "next/image";

export const LOGO_SRC = "/apf-logo-band.svg";

/** The foundation's round badge logo on a white circle, so it reads on sky blue too. */
export function Logo({
  size = 48,
  alt = "",
  eager = false,
}: {
  size?: number;
  alt?: string;
  /** Load straight away (header and home hero, which are seen first). */
  eager?: boolean;
}) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-white p-[2px]"
      style={{ width: size, height: size }}
    >
      <Image
        src={LOGO_SRC}
        alt={alt}
        width={size}
        height={size}
        unoptimized
        loading={eager ? "eager" : "lazy"}
        className="h-full w-full"
      />
    </span>
  );
}
