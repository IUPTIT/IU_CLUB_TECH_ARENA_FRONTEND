import type { Metadata } from "next";
import { RankingsScreen } from "@/arena/screens";

export const metadata: Metadata = {
  title: "Bảng xếp hạng",
  description: "Bảng xếp hạng từng vòng, bảng toàn mùa và bảng trường của RIPT Tech Arena 2026–2027, cùng 92 giải thưởng tổng 52 triệu đồng.",
  alternates: { canonical: "/bang-xep-hang" },
  openGraph: { title: "Bảng xếp hạng · RIPT Tech Arena", description: "Bảng xếp hạng từng vòng, bảng toàn mùa và bảng trường của RIPT Tech Arena 2026–2027, cùng 92 giải thưởng tổng 52 triệu đồng.", url: "/bang-xep-hang" },
};

// Màn này chỉ vẽ ở trình duyệt (dữ liệu lưu trên máy, Blockly), nên không kiểm tra điều hướng tức thì.
export const instant = false;

export default function Page() {
  return <RankingsScreen />;
}
