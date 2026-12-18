import type { Metadata } from "next";
import { RegisterScreen } from "@/arena/screens";

export const metadata: Metadata = {
  title: "Đăng ký dự thi",
  description: "Đăng ký dự thi RIPT Tech Arena 2026–2027: miễn phí cho học sinh lớp 10–12, xác thực bằng số Zalo, mất khoảng ba phút.",
  alternates: { canonical: "/dang-ky" },
  openGraph: { title: "Đăng ký dự thi · RIPT Tech Arena", description: "Đăng ký dự thi RIPT Tech Arena 2026–2027: miễn phí cho học sinh lớp 10–12, xác thực bằng số Zalo, mất khoảng ba phút.", url: "/dang-ky" },
};

// Màn này chỉ vẽ ở trình duyệt (dữ liệu lưu trên máy, Blockly), nên không kiểm tra điều hướng tức thì.
export const instant = false;

export default function Page() {
  return <RegisterScreen />;
}
