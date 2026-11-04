import type { NextConfig } from "next";

// Allow next/image to load photos from this project's Supabase Storage only.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const remotePatterns: URL[] = supabaseUrl
  ? [new URL("/storage/v1/object/public/**", supabaseUrl)]
  : [];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns,
    qualities: [75],
    formats: ["image/webp"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
