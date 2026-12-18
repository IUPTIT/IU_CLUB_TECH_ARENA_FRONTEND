import type { Metadata } from "next";
import { RankingsScreen } from "@/arena/screens";

export const metadata: Metadata = { title: "Bảng xếp hạng" };

// Màn này chỉ vẽ ở trình duyệt (dữ liệu lưu trên máy, Blockly), nên không kiểm tra điều hướng tức thì.
export const instant = false;

export default function Page() {
  return <RankingsScreen />;
}
