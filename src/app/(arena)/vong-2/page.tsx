import type { Metadata } from "next";
import { PRIVATE_PAGE } from "@/lib/site";
import { Round2Screen } from "@/arena/screens";

export const metadata: Metadata = { title: "Vòng 2 · Săn Bóng Ma 0 Giờ", ...PRIVATE_PAGE };

// Màn này chỉ vẽ ở trình duyệt (dữ liệu lưu trên máy, Blockly), nên không kiểm tra điều hướng tức thì.
export const instant = false;

export default function Page() {
  return <Round2Screen />;
}
