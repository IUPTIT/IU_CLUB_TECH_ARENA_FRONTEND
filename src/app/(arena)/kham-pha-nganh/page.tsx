import type { Metadata } from "next";
import { CareerScreen } from "@/arena/screens";

const DESCRIPTION =
  "Tìm hiểu hai nhánh UDU (Công nghệ thông tin định hướng ứng dụng) và AIoT (Trí tuệ nhân tạo kết hợp Internet vạn vật) của Viện RIPT – PTIT, kèm 5 câu hỏi nhanh.";

export const metadata: Metadata = {
  title: "Khám phá ngành UDU & AIoT",
  description: DESCRIPTION,
  alternates: { canonical: "/kham-pha-nganh" },
  openGraph: { title: "Khám phá ngành UDU & AIoT · RIPT Tech Arena", description: DESCRIPTION, url: "/kham-pha-nganh" },
};

// Màn này chỉ vẽ ở trình duyệt (dữ liệu lưu trên máy), nên không kiểm tra điều hướng tức thì.
export const instant = false;

export default function Page() {
  return <CareerScreen />;
}
