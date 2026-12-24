import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  basePath: "/aquaforceforautocare",
  devIndicators: false,
  async redirects() {
    return [
      {
        source: "/",
        destination: "/aquaforceforautocare",
        basePath: false,
        permanent: false,
      },
      {
        source: "/inquiry-form",
        destination: "/inquiryform",
        permanent: false,
      },
      {
        source: "/inquiry",
        destination: "/inquiryform",
        permanent: false,
      },
      {
        source: "/enquiryform",
        destination: "/inquiryform",
        permanent: false,
      },
      {
        source: "/enquiry",
        destination: "/inquiryform",
        permanent: false,
      },
      {
        source: "/aquaforceforhomecare",
        destination: "/aquaforceforautocare/inquiryform?category=Home+Care",
        basePath: false,
        permanent: false,
      },
      {
        source: "/aquaforceforcorporatecare",
        destination: "/aquaforceforautocare/inquiryform?category=Corporate+%26+Facility+Care",
        basePath: false,
        permanent: false,
      },
      {
        source: "/aquaforceforhome",
        destination: "/aquaforceforautocare/inquiryform?category=Home+Care",
        basePath: false,
        permanent: false,
      },
      {
        source: "/aquaforceforcorporate",
        destination: "/aquaforceforautocare/inquiryform?category=Corporate+%26+Facility+Care",
        basePath: false,
        permanent: false,
      },
      {
        source: "/homecare",
        destination: "/aquaforceforautocare/inquiryform?category=Home+Care",
        basePath: false,
        permanent: false,
      },
      {
        source: "/corporatecare",
        destination: "/aquaforceforautocare/inquiryform?category=Corporate+%26+Facility+Care",
        basePath: false,
        permanent: false,
      },
      {
        source: "/aquaforceforhomecare",
        destination: "/inquiryform?category=Home+Care",
        permanent: false,
      },
      {
        source: "/aquaforceforcorporatecare",
        destination: "/inquiryform?category=Corporate+%26+Facility+Care",
        permanent: false,
      },
      {
        source: "/homecare",
        destination: "/inquiryform?category=Home+Care",
        permanent: false,
      },
      {
        source: "/corporatecare",
        destination: "/inquiryform?category=Corporate+%26+Facility+Care",
        permanent: false,
      },
      {
        source: "/profile",
        destination: "/aquaforceforautocare/account?tab=profile",
        basePath: false,
        permanent: false,
      },
      {
        source: "/orders",
        destination: "/aquaforceforautocare/account?tab=orders",
        basePath: false,
        permanent: false,
      },
      {
        source: "/track",
        destination: "/aquaforceforautocare/account?tab=orders",
        basePath: false,
        permanent: false,
      },
      {
        source: "/aquaforceforgigworkers",
        destination: "/aquaforceforservicepartner",
        basePath: false,
        permanent: true,
      },
      {
        source: "/aquaforceforgigworkers/:path*",
        destination: "/aquaforceforservicepartner/:path*",
        basePath: false,
        permanent: true,
      },
      {
        source: "/servicepartner",
        destination: "/aquaforceforservicepartner",
        basePath: false,
        permanent: true,
      },
      {
        source: "/servicepartner/:path*",
        destination: "/aquaforceforservicepartner/:path*",
        basePath: false,
        permanent: true,
      },
      {
        source: "/:path((?!aquaforceforautocare|aquaforceforgigworkers|aquaforceforservicepartner|servicepartner|_next|favicon.ico).+)",
        destination: "/aquaforceforautocare/:path*",
        basePath: false,
        permanent: false,
      },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: "/aquaforceforservicepartner",
          destination: "https://aquaforceforgigworkers.vercel.app/aquaforceforservicepartner",
          basePath: false,
        },
        {
          source: "/aquaforceforservicepartner/:path*",
          destination: "https://aquaforceforgigworkers.vercel.app/aquaforceforservicepartner/:path*",
          basePath: false,
        },
      ],
    };
  },
  async headers() {
    const immutableCache = [
      { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
    ];
    const imageRevalidateCache = [
      { key: "Cache-Control", value: "public, max-age=3600, stale-while-revalidate=86400" },
    ];
    return [
      { source: "/images/:path*", headers: imageRevalidateCache },
      { source: "/customer-videos/:path*", headers: immutableCache },
      { source: "/:file*.mp4", headers: immutableCache },
      { source: "/:file*.webp", headers: imageRevalidateCache },
      { source: "/:file*.svg", headers: immutableCache },
    ];
  },
  images: {
    formats: ["image/avif", "image/webp"],
    dangerouslyAllowSVG: true,
    minimumCacheTTL: 3600,
    qualities: [75, 80, 82, 85, 90, 100],
    localPatterns: [
      {
        pathname: "/**",
      },
    ],
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
  },
};

export default nextConfig;
