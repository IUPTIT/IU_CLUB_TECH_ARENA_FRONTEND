import type { Metadata } from "next";
import { Be_Vietnam_Pro, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const brand = Be_Vietnam_Pro({
  variable: "--font-brand",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800", "900"],
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin", "vietnamese"],
});

export const metadata: Metadata = {
  title: {
    default: "RIPT Tech Arena 2026–2027 · Giải cứu Trường Thông Minh",
    template: "%s · RIPT Tech Arena",
  },
  description:
    "Cuộc thi lập trình trực tuyến, miễn phí cho học sinh lớp 10–12 cả nước. Ba đêm thi, 92 giải thưởng, tổng 52 triệu đồng.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" data-scroll-behavior="smooth" className={`${brand.variable} ${jetbrains.variable} antialiased`}>
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
