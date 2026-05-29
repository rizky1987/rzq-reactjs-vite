import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingRoot: '/app',
  async redirects() {
    return [
      {
        source: "/",           
        destination: "/login", 
        permanent: false,      
      },
    ];
  },
};

export default nextConfig;