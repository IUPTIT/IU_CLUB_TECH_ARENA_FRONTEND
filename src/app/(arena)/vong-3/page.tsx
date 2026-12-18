import type { Metadata } from "next";
import { PRIVATE_PAGE } from "@/lib/site";
import { Round3Screen } from "@/arena/screens";

export const metadata: Metadata = { title: "Vòng 3 · Đại Chiến Bộ Não", ...PRIVATE_PAGE };

// Màn này chỉ vẽ ở trình duyệt (dữ liệu lưu trên máy, Blockly), nên không kiểm tra điều hướng tức thì.
export const instant = false;

export default function Page() {
  return <Round3Screen />;
}
