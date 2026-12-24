/** @type {import('next').NextConfig} */
const nextConfig = {
  compress: true,
  serverExternalPackages: ["@supabase/supabase-js", "@supabase/ssr"],
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 86400,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "ik.imagekit.io",
      },
      {
        protocol: "https",
        hostname: "*.supabase.co",
      },
      {
        protocol: "https",
        hostname: "dhanakiist.org",
      },
      {
        protocol: "https",
        hostname: "www.dhanakiist.org",
      },
    ],
  },
  async redirects() {
    return [
      {
        source: "/dhanak",
        destination: "https://dhanakiist.org",
        permanent: false,
      },
      {
        source: "/dhanak-2027",
        destination: "https://dhanakiist.org",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
