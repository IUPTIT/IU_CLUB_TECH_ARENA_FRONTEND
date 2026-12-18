import type { Metadata } from "next";
import { Round1Screen } from "@/arena/screens";

export const metadata: Metadata = { title: "Vòng 1 · Thắp Sáng Sân Trường" };

// Màn này chỉ vẽ ở trình duyệt (dữ liệu lưu trên máy, Blockly), nên không kiểm tra điều hướng tức thì.
export const instant = false;

export default function Page() {
  return <Round1Screen />;
}
