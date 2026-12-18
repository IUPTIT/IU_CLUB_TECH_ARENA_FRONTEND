import type { Metadata } from "next";
import { DashboardScreen } from "@/arena/screens";

export const metadata: Metadata = { title: "Tổng quan" };

// Màn này chỉ vẽ ở trình duyệt (dữ liệu lưu trên máy, đồng hồ đếm ngược), nên không kiểm tra điều hướng tức thì.
export const instant = false;

export default function Page() {
  return <DashboardScreen />;
}
