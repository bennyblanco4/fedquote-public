import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: "/guides/free-dibbs-search",
        destination: "/guides/faster-dibbs-search",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
