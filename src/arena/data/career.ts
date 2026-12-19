/** Nội dung trang Khám phá Ngành. Định nghĩa UDU và AIoT lấy theo bảng thuật ngữ của tài liệu cuộc thi. */

export interface CareerTrack {
  key: 'UDU' | 'AIoT';
  name: string;
  lead: string;
  points: string[];
  example: string;
}

export const CAREER_TRACKS: CareerTrack[] = [
  {
    key: 'UDU',
    name: 'Công nghệ thông tin định hướng ứng dụng',
    lead: 'UDU là chương trình Công nghệ thông tin theo định hướng ứng dụng, thực hành tại Viện RIPT – PTIT. Trọng tâm là làm ra phần mềm mà người khác dùng được ngay.',
    points: [
      'Đọc yêu cầu của người dùng rồi biến thành các bước xử lý rõ ràng.',
      'Viết ứng dụng nhận dữ liệu, kiểm tra điều kiện và trả kết quả đúng.',
      'Tìm và sửa lỗi trong chương trình có sẵn trước khi nó tới tay người dùng.',
    ],
    example: 'Cổng trường quét mã để điểm danh, căng tin thanh toán một chạm, thư viện tra sách theo mã.',
  },
  {
    key: 'AIoT',
    name: 'Trí tuệ nhân tạo kết hợp Internet vạn vật',
    lead: 'AIoT là sự kết hợp giữa Trí tuệ nhân tạo (AI) và Internet vạn vật (IoT): thiết bị thu dữ liệu từ cảm biến, phần AI đọc dữ liệu đó để tự ra quyết định.',
    points: [
      'Đọc số liệu cảm biến: nhiệt độ, ánh sáng, độ ẩm, chuyển động.',
      'Đặt luật "nếu… thì…" để thiết bị tự bật, tắt đúng lúc.',
      'Dùng dữ liệu đã thu để dự đoán và tiết kiệm năng lượng.',
    ],
    example: 'Lớp học tự bật quạt khi nóng, vườn trường tự tưới khi đất khô, trạm điện cảnh báo quá tải.',
  },
];

export interface CareerQuestion {
  prompt: string;
  options: string[];
  /** Vị trí đáp án đúng. Máy chủ giữ một bản giống hệt để cộng XP (CAREER_QUIZ trong progress.service.js). */
  answer: number;
  explain: string;
}

export const CAREER_QUIZ: CareerQuestion[] = [
  {
    prompt: 'UDU ở Viện RIPT – PTIT là gì?',
    options: [
      'Tên một ngôn ngữ lập trình',
      'Chương trình Công nghệ thông tin định hướng ứng dụng',
      'Một loại cảm biến nhiệt độ',
      'Tên máy chủ chấm bài của cuộc thi',
    ],
    answer: 1,
    explain: 'UDU là chương trình Công nghệ thông tin theo định hướng ứng dụng, thực hành.',
  },
  {
    prompt: 'AIoT là sự kết hợp của hai lĩnh vực nào?',
    options: [
      'Trí tuệ nhân tạo và Internet vạn vật',
      'Đồ họa và âm thanh',
      'Toán học và Vật lý',
      'Mạng xã hội và trò chơi điện tử',
    ],
    answer: 0,
    explain: 'AIoT = AI (Trí tuệ nhân tạo) + IoT (Internet vạn vật).',
  },
  {
    prompt: 'Việc nào dưới đây là một ví dụ của AIoT trong trường học?',
    options: [
      'Soạn bài thuyết trình bằng máy tính',
      'Tra từ điển trên điện thoại',
      'Cảm biến đo nhiệt độ rồi quạt tự bật khi phòng nóng',
      'Gửi thư điện tử cho giáo viên',
    ],
    answer: 2,
    explain: 'Có cảm biến thu dữ liệu và thiết bị tự quyết định theo dữ liệu đó thì là AIoT.',
  },
  {
    prompt: 'Trên Bản đồ trường, khu Cổng trường (điểm danh bằng mã) thuộc nhánh nào?',
    options: ['UDU', 'AIoT', 'Cả hai nhánh', 'Không thuộc nhánh nào'],
    answer: 0,
    explain: 'Cổng trường, Bãi xe, Thư viện, Căng tin và Hội trường là năm khu của nhánh UDU.',
  },
  {
    prompt: 'Một thiết bị IoT cần thêm gì để trở thành AIoT?',
    options: [
      'Màn hình lớn hơn',
      'Vỏ máy chống nước',
      'Dây điện dài hơn',
      'Phần AI đọc dữ liệu cảm biến để tự ra quyết định',
    ],
    answer: 3,
    explain: 'IoT thu và gửi dữ liệu; thêm AI xử lý dữ liệu đó để tự quyết định thì thành AIoT.',
  },
];

export const CAREER_QUIZ_XP = 10;
