// Chạy bản web để mở qua tunnel cho người khác thử:  npm run tunnel
// Web chạy ở cổng 3100 và tự chuyển tiếp /api sang máy chủ trên máy này (mặc định http://localhost:4000),
// nên chỉ cần trỏ tunnel vào đúng một cổng 3100. Bản build nằm ở .next-tunnel, không đụng tới `npm run dev`.
import { spawnSync, spawn } from "node:child_process";

const port = process.env.TUNNEL_PORT ?? "3100";
const env = {
  ...process.env,
  NEXT_PUBLIC_API_URL: "/api",
  API_PROXY_TARGET: process.env.API_PROXY_TARGET ?? "http://localhost:4000",
  NEXT_DIST_DIR: ".next-tunnel",
};
const next = (args) => ["node_modules/next/dist/bin/next", ...args];

if (!process.argv.includes("--no-build")) {
  const built = spawnSync(process.execPath, next(["build"]), { stdio: "inherit", env });
  if (built.status !== 0) process.exit(built.status ?? 1);
}
console.log(`\nWeb cho tunnel: http://localhost:${port}  (API chuyển tiếp tới ${env.API_PROXY_TARGET})\n`);
spawn(process.execPath, next(["start", "-p", port]), { stdio: "inherit", env }).on("exit", (code) => process.exit(code ?? 0));
