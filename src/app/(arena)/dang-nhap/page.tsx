import type { Metadata } from "next";
import { LoginPage } from "@/arena/pages/LoginPage";

export const metadata: Metadata = {
  title: "Đăng nhập",
  description: "Đăng nhập RIPT Tech Arena bằng số Zalo hoặc email cùng mật khẩu.",
  alternates: { canonical: "/dang-nhap" },
  openGraph: { title: "Đăng nhập · RIPT Tech Arena", description: "Đăng nhập RIPT Tech Arena bằng số Zalo hoặc email cùng mật khẩu.", url: "/dang-nhap" },
  robots: { index: false, follow: true },
};
export const instant = false;

export default function Page() {
  return <LoginPage />;
}
