import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Các trang cần đăng nhập và trang xác nhận của phụ huynh không có nội dung cho người tìm kiếm.
      disallow: ["/tong-quan", "/ban-do", "/vong-1", "/vong-2", "/vong-3", "/quan-tri", "/xac-nhan-phu-huynh"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
