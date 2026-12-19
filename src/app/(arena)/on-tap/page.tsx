import type { Metadata } from "next";
import { PracticeScreen } from "@/arena/screens";

const DESCRIPTION = "Phiếu ghi nhớ kiến thức UDU và AIoT cùng lượt đấu tập 30 phút có đồng hồ của RIPT Tech Arena 2026–2027.";

export const metadata: Metadata = {
  title: "Ôn tập",
  description: DESCRIPTION,
  alternates: { canonical: "/on-tap" },
  openGraph: { title: "Ôn tập · RIPT Tech Arena", description: DESCRIPTION, url: "/on-tap" },
};

// Màn này chỉ vẽ ở trình duyệt (tiến độ lưu trên máy), nên không kiểm tra điều hướng tức thì.
export const instant = false;

export default function Page() {
  return <PracticeScreen />;
}
