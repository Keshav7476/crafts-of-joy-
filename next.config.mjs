/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    unoptimized: true,
  },
  outputFileTracingIncludes: {
    "/api/**": [
      "./public/logos/nirmaan-logo.png",
      "./public/logos/jogw-logo.png",
      "./public/logos/samruddhi-logo-inline.png",
      "./public/logos/instagram-icon.png",
    ],
  },
};

export default nextConfig;
