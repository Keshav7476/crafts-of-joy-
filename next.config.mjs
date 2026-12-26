/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    unoptimized: true,
  },
  outputFileTracingIncludes: {
    "/api/**": ["./public/logos/nirmaan-logo.png"],
  },
};

export default nextConfig;
