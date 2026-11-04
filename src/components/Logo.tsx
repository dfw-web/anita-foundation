import Image from "next/image";

/** The foundation logo on a white rounded tile, so it reads on sky blue too. */
export function Logo({ size = 48, alt = "" }: { size?: number; alt?: string }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white"
      style={{ width: size, height: size }}
    >
      <Image
        src="/anita-logo.svg"
        alt={alt}
        width={size}
        height={size}
        unoptimized
      />
    </span>
  );
}
