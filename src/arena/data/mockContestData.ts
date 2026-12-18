import type {
  AuditLogEntry,
  CertRecord,
  ComicChapter,
  OutreachSubmission,
  SeedContestant,
} from '../types';

/** Thí sinh trên bảng xếp hạng. Để trống cho tới khi máy chủ có API xếp hạng; không dùng tên giả. */
export const SEED_CONTESTANTS: SeedContestant[] = [];

/** Bài chia sẻ chờ duyệt. Để trống: chỉ có bài do người dùng thật gửi. */
export const INITIAL_OUTREACH_QUEUE: OutreachSubmission[] = [];

/** Giấy chứng nhận đã cấp. Để trống cho tới khi có kết quả thật. */
export const CERT_RECORDS: CertRecord[] = [];

export const COMIC_CHAPTERS: ComicChapter[] = [
  {
    round: 1,
    title: 'Chương 1: Thắp Sáng Sân Trường',
    subtitle: '06:00 sáng — Toàn bộ thiết bị học đường mất điều khiển',
    frames: [
      {
        caption: 'Khung 01 · 06:00 AM',
        scene: 'Cổng trường khóa cứng',
        detail: 'Màn hình LED nhấp nháy lỗi đỏ: "ERR_AUTH_06". Quạt lớp 10A1 quay bất chấp nhiệt độ.',
      },
      {
        caption: 'Khung 02 · Tín hiệu từ Trạm điện',
        scene: 'Nhân vật đồng hành xuất hiện',
        detail: 'Robot Byte phát hiện bảng mạch điều khiển bị xóa trắng quy tắc Blockly. Khắc dấu mật mã ở góc bảng: [RIPT2027].',
      },
      {
        caption: 'Khung 03 · Nhiệm vụ khởi động',
        scene: 'Khôi phục 10 khu vực',
        detail: 'Hãy kéo-thả khối lệnh để thắp sáng từng khu vực UDU & AIoT trước khi đồng hồ điểm 0 giờ!',
      },
    ],
    cipherHint: 'Tìm chuỗi 8 ký tự nằm trong ngoặc vuông [ ... ] ở Khung 02 của Chương 1.',
    cipherAnswer: 'RIPT2027',
    epilogue: 'Đèn sân trường vừa sáng ổn định thì đúng 00:00 tất cả đồng loạt tắt phụt — một "bóng ma" vừa xâm nhập nhật ký!',
  },
  {
    round: 2,
    title: 'Chương 2: Săn Bóng Ma 0 Giờ',
    subtitle: '00:00 đêm — Nhật ký cảm biến bị sửa sai lệch toàn diện',
    frames: [
      {
        caption: 'Khung 01 · Nhật ký 00:00',
        scene: 'Cảm biến báo nhiệt 99°C giữa mùa đông',
        detail: 'Hàng chờ căng tin hiện -6 người, lịch phòng Thư viện bị nhân đôi khung giờ.',
      },
      {
        caption: 'Khung 02 · Truy vết mã nguồn',
        scene: 'Cáo Lửa soi thấy vết vá lỗi',
        detail: 'Ai đó đã tráo toán tử "and" thành "or" trên khắp hệ thống. Ký tự đánh dấu của bóng ma: [BONGMA0H].',
      },
      {
        caption: 'Khung 03 · Phòng Gỡ lỗi',
        scene: 'Sửa lỗi trên Python 3, C, C++17',
        detail: 'Gỡ từng dòng bug logic và điền khuyết hàm bảo vệ để khóa chặt kẽ hở hệ thống cũ.',
      },
    ],
    cipherHint: 'Tìm chuỗi 8 ký tự trong ngoặc vuông ở Khung 02 của Chương 2.',
    cipherAnswer: 'BONGMA0H',
    epilogue: 'Bóng ma không phải hacker bên ngoài — nó là lỗi kiến trúc sâu trong hệ điều khiển cũ, vá chỗ này lại hỏng chỗ khác!',
  },
  {
    round: 3,
    title: 'Chương 3: Đại Chiến Bộ Não',
    subtitle: '20:00 tối Chủ Nhật — Tự viết bộ não mới cho Trường Thông Minh',
    frames: [
      {
        caption: 'Khung 01 · Hệ cũ ngừng hoạt động',
        scene: 'Trạm điện báo quá tải',
        detail: 'Không thể tiếp tục chắp vá phần mềm cũ. Cả ngôi trường cần một bộ não thuật toán hoàn toàn mới.',
      },
      {
        caption: 'Khung 02 · Hợp lực UDU & AIoT',
        scene: 'Kết nối 3 cảm biến & lịch Hội trường',
        detail: 'Cú Đêm và Mạch đồng bộ dữ liệu KEY:VALUE về trung tâm. Mã kích hoạt lõi mới: [BONAOMOI].',
      },
      {
        caption: 'Khung 03 · 90 phút quyết định',
        scene: 'Đêm Đấu trường toàn quốc',
        detail: 'Tự viết chương trình hoàn chỉnh để bản đồ 10 khu vực sáng rực toàn bộ!',
      },
    ],
    cipherHint: 'Tìm chuỗi 8 ký tự trong ngoặc vuông ở Khung 02 của Chương 3.',
    cipherAnswer: 'BONAOMOI',
    epilogue: 'Trường Thông Minh tự vận hành êm ái! Chúc mừng bạn mở khóa Huy hiệu "Người giải cứu trường".',
  },
];

/** Nhật ký thao tác của Ban Tổ chức. Để trống: chỉ ghi thao tác thật. */
export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [];
