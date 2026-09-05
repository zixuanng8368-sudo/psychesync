import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: false,
  experimental: {
    authInterrupts: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "xfvbwyrztkreeigvgkik.supabase.co",
      },
    ],
  },
};

export default nextConfig;
