import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginPage } from "@/arena/pages/LoginPage";

export const metadata: Metadata = { title: "Đăng nhập" };
export const instant = false;

export default function Page() {
  return (
    <Suspense>
      <LoginPage />
    </Suspense>
  );
}
