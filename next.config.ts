import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Bản build cho tunnel nằm ở thư mục riêng để không ghi đè bản build thường.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  cacheComponents: true,
  // Khi mở trang qua một địa chỉ công khai (tunnel) thì trình duyệt của người thử không gọi được localhost:4000.
  // Đặt API_PROXY_TARGET=http://localhost:4000 và NEXT_PUBLIC_API_URL=/api: web tự chuyển tiếp /api sang máy chủ,
  // nên chỉ cần mở một địa chỉ cho cả web lẫn API.
  async rewrites() {
    const target = process.env.API_PROXY_TARGET?.replace(/\/$/, "");
    return target ? [{ source: "/api/:path*", destination: `${target}/api/:path*` }] : [];
  },
  partialPrefetching: true,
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
