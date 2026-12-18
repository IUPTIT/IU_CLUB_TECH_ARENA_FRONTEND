// Số liệu cuộc thi lấy từ bộ tài liệu bàn giao (Baseline 1.0).
// Sửa ở đây thì mọi trang công khai đổi theo.

export type Track = "UDU" | "AIoT";

export const ARENA = {
  name: "RIPT Tech Arena",
  season: "2026–2027",
  theme: "Giải cứu Trường Thông Minh",
  host: "Viện Khoa học Kỹ thuật Bưu điện (RIPT) – Học viện Công nghệ Bưu chính Viễn thông",
  organizers: "Câu lạc bộ Sinh viên IU CLUB phối hợp Liên chi Đoàn Viện",
  // Mốc giờ theo GMT+7.
  registrationOpens: "2027-01-01T00:00:00+07:00",
  registrationCloses: "2027-01-15T23:59:59+07:00",
  firstNight: "2027-01-17T20:00:00+07:00",
} as const;

export interface Zone {
  id: string;
  name: string;
  track: Track;
  tier: "Khởi động" | "Thử thách" | "Trùm cuối";
  points: 6 | 10 | 18;
  x: number; // toạ độ trên bản đồ 960 × 540
  y: number;
  task: string;
}

// Thứ tự là thứ tự thắp sáng khi cuộn trang.
export const ZONES: Zone[] = [
  { id: "cong_truong", name: "Cổng trường", track: "UDU", tier: "Khởi động", points: 6, x: 120, y: 430, task: "Kiểm tra thẻ học sinh" },
  { id: "bai_xe", name: "Bãi xe", track: "UDU", tier: "Khởi động", points: 6, x: 115, y: 265, task: "Tính cước xe buýt" },
  { id: "lop_hoc", name: "Lớp học", track: "AIoT", tier: "Khởi động", points: 6, x: 345, y: 120, task: "Điều khiển quạt và đèn" },
  { id: "san_truong", name: "Sân trường", track: "AIoT", tier: "Khởi động", points: 6, x: 475, y: 380, task: "Dẫn đường cho drone" },
  { id: "thu_vien", name: "Thư viện", track: "UDU", tier: "Thử thách", points: 10, x: 245, y: 195, task: "Phát hiện trùng lịch phòng" },
  { id: "cang_tin", name: "Căng tin", track: "UDU", tier: "Thử thách", points: 10, x: 280, y: 445, task: "Sắp xếp hàng chờ" },
  { id: "phong_may", name: "Phòng máy", track: "AIoT", tier: "Thử thách", points: 10, x: 665, y: 118, task: "Lọc cảm biến báo sai" },
  { id: "vuon_truong", name: "Vườn trường", track: "AIoT", tier: "Thử thách", points: 10, x: 735, y: 415, task: "Điều khiển máy bơm theo độ ẩm" },
  { id: "hoi_truong", name: "Hội trường", track: "UDU", tier: "Trùm cuối", points: 18, x: 475, y: 170, task: "Xếp lịch hội trường" },
  { id: "tram_dien", name: "Trạm điện", track: "AIoT", tier: "Trùm cuối", points: 18, x: 830, y: 230, task: "Tối ưu điện với ba cảm biến" },
];

export const MILESTONES: { title: string; when: string }[] = [
  { title: "Mở đăng ký", when: "01/01 – 15/01/2027" },
  { title: "Đêm thi 1", when: "Chủ nhật 17/01/2027" },
  { title: "Đêm thi 2", when: "Chủ nhật 31/01/2027" },
  { title: "Đêm thi 3", when: "Chủ nhật 28/02/2027" },
  { title: "Trao giải tại trường", when: "16/04 – 30/04/2027" },
];

export const ROUNDS = [
  {
    name: "Thắp Sáng Sân Trường",
    opening: "Sáu giờ sáng, đèn không tắt, cổng không mở.",
    format: "Kéo thả khối lệnh, điền code và viết đoạn ngắn",
    lab: "04/01 – 16/01",
    night: "Chủ nhật 17/01/2027",
    result: "Chủ nhật 24/01",
  },
  {
    name: "Săn Bóng Ma 0 Giờ",
    opening: "Đêm nào “bóng ma” cũng làm số liệu sai lệch.",
    format: "Gỡ lỗi và điền code vào chương trình có sẵn",
    lab: "18/01 – 30/01",
    night: "Chủ nhật 31/01/2027",
    result: "Thứ năm 04/02",
  },
  {
    name: "Đại Chiến Bộ Não",
    opening: "Hệ điều khiển cũ không thể vá tiếp.",
    format: "Tự viết cả chương trình điều khiển",
    lab: "15/02 – 27/02",
    night: "Chủ nhật 28/02/2027",
    result: "Chủ nhật 07/03",
  },
] as const;

export const TIERS = [
  { name: "Khởi động", count: 4, points: 6 },
  { name: "Thử thách", count: 4, points: 10 },
  { name: "Trùm cuối", count: 2, points: 18 },
] as const;

export interface Prize {
  name: string;
  count: number;
  each: number;
  rule: string;
}

// Trao sau mỗi đêm thi: 26 giải mỗi vòng.
export const ROUND_PRIZES: Prize[] = [
  { name: "Quán quân vòng", count: 1, each: 2_000_000, rule: "Điểm vòng cao nhất" },
  { name: "Á quân vòng", count: 2, each: 1_000_000, rule: "Một bạn nhánh UDU, một bạn nhánh AIoT" },
  { name: "Giải Ba vòng", count: 3, each: 500_000, rule: "Ba bạn có điểm vòng kế tiếp" },
  { name: "Khuyến khích vòng", count: 10, each: 200_000, rule: "Mười bạn có điểm vòng kế tiếp" },
  { name: "Chuyên cần Lab & Lan tỏa", count: 10, each: 200_000, rule: "Làm từ 5 bài Lab và có bài chia sẻ hợp lệ" },
];

// Trao cuối mùa: 14 giải.
export const SEASON_PRIZES: Prize[] = [
  { name: "Đặc biệt toàn cuộc", count: 1, each: 5_000_000, rule: "Hạng 1 Bảng Toàn mùa" },
  { name: "Nhất toàn mùa", count: 2, each: 3_000_000, rule: "Một bạn nhánh UDU, một bạn nhánh AIoT" },
  { name: "Nhì toàn mùa", count: 3, each: 1_500_000, rule: "Ba hạng kế tiếp" },
  { name: "Ba toàn mùa", count: 5, each: 1_000_000, rule: "Năm hạng kế tiếp" },
  { name: "Trường THPT Tiên phong", count: 3, each: 1_000_000, rule: "Ba trường có điểm tập thể cao nhất" },
];

export const COMPANIONS = [
  { id: "byte", name: "Byte", role: "Robot lắp ráp" },
  { id: "lua", name: "Lửa", role: "Cáo săn lỗi" },
  { id: "cu_dem", name: "Cú Đêm", role: "Cú phân tích dữ liệu" },
  { id: "mach", name: "Mạch", role: "Mèo cảm biến" },
] as const;

export type CompanionId = (typeof COMPANIONS)[number]["id"];

export const FAQ: { q: string; a: string }[] = [
  {
    q: "Tham gia có mất phí không?",
    a: "Không. Cuộc thi miễn phí hoàn toàn cho học sinh lớp 10, 11 và 12 trên cả nước.",
  },
  {
    q: "Em chưa học lập trình thì thi được không?",
    a: "Được. Vòng 1 bắt đầu bằng bài kéo thả khối lệnh, và Phòng Lab có bài hướng dẫn từ đầu cho người mới. Bạn cần nắm ba thứ: biến, điều kiện và vòng lặp.",
  },
  {
    q: "Lỡ một đêm thi thì sao?",
    a: "Không ai bị loại. Mỗi đêm có bảng xếp hạng và giải riêng. Dự từ hai đêm trở lên, bạn được xét Giải Toàn mùa và nhận chứng nhận điện tử.",
  },
  {
    q: "Vào thi muộn có được không?",
    a: "Được, nhưng đồng hồ chạy chung cả nước từ 20:00 đến 21:30. Vào sau 20:00, bạn chỉ còn phần thời gian còn lại.",
  },
  {
    q: "Thi bằng ngôn ngữ nào?",
    a: "Python 3, C hoặc C++17. Mỗi ngôn ngữ có sẵn chương trình mẫu đọc và in dữ liệu để bạn không mất điểm vì cú pháp nhập xuất.",
  },
  {
    q: "Dưới 18 tuổi thì cần gì?",
    a: "Dưới 16 tuổi: phụ huynh hoặc người giám hộ đồng ý trước khi tài khoản được kích hoạt; hồ sơ chờ quá 7 ngày sẽ bị xóa. Từ đủ 16 đến dưới 18 tuổi: người đại diện xác nhận trước khi công khai hình ảnh, bài đăng hoặc nhận thưởng.",
  },
];

export function formatVnd(amount: number): string {
  return amount.toLocaleString("vi-VN");
}
