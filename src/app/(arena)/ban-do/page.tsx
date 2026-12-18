import type { Metadata } from "next";
import { PRIVATE_PAGE } from "@/lib/site";
import { CampusMapScreen } from "@/arena/screens";

export const metadata: Metadata = { title: "Bản đồ Trường Thông Minh", ...PRIVATE_PAGE };

// Màn này chỉ vẽ ở trình duyệt (dữ liệu lưu trên máy, Blockly), nên không kiểm tra điều hướng tức thì.
export const instant = false;

export default function Page() {
  return <CampusMapScreen />;
}
