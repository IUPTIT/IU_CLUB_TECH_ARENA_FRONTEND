import type { Metadata } from "next";
import { PRIVATE_PAGE } from "@/lib/site";
import { Suspense } from "react";
import { ResetPasswordScreen } from "@/arena/pages/ResetPasswordPage";

export const metadata: Metadata = { title: "Đặt mật khẩu mới", ...PRIVATE_PAGE };
export const instant = false;

export default function Page() {
  return (
    <Suspense>
      <ResetPasswordScreen />
    </Suspense>
  );
}
