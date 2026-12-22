import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const backendUrl = process.env.BACKEND_URL ?? "http://localhost:8080";

const nextConfig: NextConfig = {
  output: "standalone",
  agentRules: false,
  experimental: { agentUpgrade: false },
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async redirects() {
    return [
      { source: "/paket", destination: "/harga", permanent: true },
      { source: "/contoh", destination: "/fitur/buat-soal", permanent: false },
      { source: "/faq", destination: "/bantuan", permanent: true },
      { source: "/fitur/generate-soal", destination: "/fitur/buat-soal", permanent: true },
      { source: "/fitur/kuis-kelas", destination: "/cara-kerja", permanent: true },
      { source: "/fitur/analisis-hasil", destination: "/fitur/analisis-nilai", permanent: true },
    ];
  },
  async rewrites() {
    return [
      { source: "/api/payment/:path*", destination: `${backendUrl}/api/payment/:path*` },
      { source: "/api/user/billing", destination: `${backendUrl}/api/user/billing` },
      { source: "/api/user/quota", destination: `${backendUrl}/api/user/quota` },
      { source: "/api/user/profile", destination: `${backendUrl}/api/user/profile` },
      { source: "/api/auth/register", destination: `${backendUrl}/api/auth/register` },
      { source: "/api/auth/resend-code", destination: `${backendUrl}/api/auth/resend-code` },
      { source: "/api/auth/verify", destination: `${backendUrl}/api/auth/verify` },
      { source: "/api/auth/login", destination: `${backendUrl}/api/auth/login` },
      { source: "/api/auth/logout", destination: `${backendUrl}/api/auth/logout` },
      { source: "/api/auth/me", destination: `${backendUrl}/api/auth/me` },
      { source: "/api/auth/forgot-password", destination: `${backendUrl}/api/auth/forgot-password` },
      { source: "/api/auth/reset-password", destination: `${backendUrl}/api/auth/reset-password` },
      { source: "/api/dashboard", destination: `${backendUrl}/api/dashboard` },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "i.pravatar.cc",
      },
      {
        protocol: "https",
        hostname: "upload.wikimedia.org",
        pathname: "/wikipedia/commons/**",
      },
      {
        protocol: "https",
        hostname: "thumb.wikimedia.org",
        pathname: "/wikipedia/commons/**",
      },
    ],
  },
};

export default nextConfig;
