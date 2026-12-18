/** Địa chỉ công khai của trang, dùng cho đường dẫn chuẩn, sơ đồ trang và ảnh chia sẻ. Đặt NEXT_PUBLIC_SITE_URL khi đưa lên mạng. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
export const SITE_NAME = "RIPT Tech Arena";
export const SITE_TITLE = "RIPT Tech Arena 2026–2027 · Giải cứu Trường Thông Minh";
export const SITE_DESCRIPTION =
  "Cuộc thi lập trình trực tuyến, miễn phí cho học sinh lớp 10–12 cả nước. Ba đêm thi tháng 1 và tháng 2 năm 2027, 92 giải thưởng, tổng 52 triệu đồng.";

/** Trang sau đăng nhập: không cho máy tìm kiếm lập chỉ mục. */
export const PRIVATE_PAGE = { robots: { index: false, follow: false } } as const;
