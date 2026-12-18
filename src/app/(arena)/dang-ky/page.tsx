import type { Metadata } from "next";
import { RegisterScreen } from "@/arena/screens";

export const metadata: Metadata = { title: "Đăng ký dự thi" };

// Màn này chỉ vẽ ở trình duyệt (dữ liệu lưu trên máy, Blockly), nên không kiểm tra điều hướng tức thì.
export const instant = false;

export default function Page() {
  return <RegisterScreen />;
}
