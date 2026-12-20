/**
 * Nội dung trang Khám phá Ngành. Thông tin hai chương trình lấy từ Cổng thông tin Đào tạo của PTIT (đường dẫn ở trường source),
 * đọc ngày 20/12/2026. Không tự thêm số liệu tuyển sinh ngoài hai trang đó.
 * Đơn vị đào tạo là Viện Khoa học Kỹ thuật Bưu điện (RIPT), theo xác nhận của Ban Tổ chức.
 */

export interface CareerTrack {
  key: 'UDU' | 'AIoT';
  name: string;
  lead: string;
  facts: { label: string; value: string }[];
  points: string[];
  jobs: string[];
  example: string;
  source: string;
}

const CAREER_UNIT = 'Viện Khoa học Kỹ thuật Bưu điện (RIPT)';

export const CAREER_TRACKS: CareerTrack[] = [
  {
    key: 'UDU',
    name: 'Chương trình Công nghệ thông tin (định hướng ứng dụng)',
    lead: 'Cuộc thi gọi tắt chương trình này là UDU. Chương trình đào tạo người làm phần mềm có kỹ năng nghề để vào việc ngay khi tốt nghiệp: phân tích yêu cầu và quy trình nghiệp vụ, rồi thiết kế và triển khai phần mềm.',
    facts: [
      { label: 'Mã ngành', value: '7480201' },
      { label: 'Thời gian học', value: '4 năm' },
      { label: 'Bằng cấp', value: 'Cử nhân' },
      { label: 'Cơ sở', value: 'Hà Nội' },
      { label: 'Đơn vị đào tạo', value: CAREER_UNIT },
    ],
    points: [
      'Hai chuyên ngành: Công nghệ phần mềm và Hệ thống thông tin.',
      'Phân tích, thiết kế và phát triển hệ thống web, ứng dụng di động: máy chủ, cơ sở dữ liệu, giao diện.',
      'Kiểm thử, phân tích nghiệp vụ, quản lý dự án phần mềm và bảo đảm an toàn thông tin.',
      'Cơ sở dữ liệu, mạng máy tính, điện toán đám mây và khoa học dữ liệu cho bài toán thực tế.',
    ],
    jobs: [
      'Lập trình viên website',
      'Lập trình viên ứng dụng di động',
      'Chuyên viên kiểm thử phần mềm',
      'Chuyên viên phân tích nghiệp vụ',
      'Lập trình viên cơ sở dữ liệu',
      'Quản trị viên mạng máy tính',
    ],
    example: 'Cổng trường quét mã để điểm danh, căng tin thanh toán một chạm, thư viện tra sách theo mã.',
    source: 'https://daotao.ptit.edu.vn/chuong-trinh-dao-tao/chuong-trinh-cong-nghe-thong-tin-dinh-huong-ung-dung/',
  },
  {
    key: 'AIoT',
    name: 'Trí tuệ nhân tạo vạn vật (AIoT)',
    lead: 'AIoT kết hợp Trí tuệ nhân tạo (AI) và Internet vạn vật (IoT): đưa khả năng xử lý thông minh vào ngay thiết bị IoT, để thiết bị tự phân tích dữ liệu và ra quyết định tại nơi dữ liệu sinh ra, thay vì gửi hết lên đám mây.',
    facts: [
      { label: 'Mã ngành', value: '7520207' },
      { label: 'Thời gian học', value: '4,5 năm' },
      { label: 'Cơ sở', value: 'Phía Bắc' },
      { label: 'Đơn vị đào tạo', value: CAREER_UNIT },
    ],
    points: [
      'Nền tảng Kỹ thuật điện tử viễn thông, cộng kiến thức liên ngành về AI và IoT.',
      'Thu thập dữ liệu từ thiết bị IoT, khai phá và xử lý dữ liệu đó.',
      'Phát triển mô hình AI chạy trên thiết bị IoT.',
      'Thiết kế phần cứng và phần mềm ứng dụng AI cho thiết bị IoT.',
    ],
    jobs: [
      'Kiến trúc sư hệ thống AIoT',
      'Kỹ sư xử lý dữ liệu AIoT',
      'Kỹ sư an toàn thông tin AIoT',
      'Kỹ sư phát triển sản phẩm AIoT',
    ],
    example: 'Lớp học tự bật quạt khi nóng, vườn trường tự tưới khi đất khô, trạm điện cảnh báo quá tải.',
    source: 'https://daotao.ptit.edu.vn/chuong-trinh-dao-tao/tri-tue-nhan-tao-van-vat-aiot/',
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
    prompt: 'Trong cuộc thi, UDU là tên gọi tắt của chương trình nào ở Viện RIPT – PTIT?',
    options: [
      'Tên một ngôn ngữ lập trình',
      'Chương trình Công nghệ thông tin (định hướng ứng dụng)',
      'Một loại cảm biến nhiệt độ',
      'Tên máy chủ chấm bài của cuộc thi',
    ],
    answer: 1,
    explain: 'UDU là chương trình Công nghệ thông tin (định hướng ứng dụng) do Viện RIPT – PTIT đào tạo, mã ngành 7480201, học 4 năm.',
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
    explain: 'AIoT = AI (Trí tuệ nhân tạo) + IoT (Internet vạn vật). Tên chương trình ở Viện RIPT – PTIT là Trí tuệ nhân tạo vạn vật.',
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
    explain: 'Thiết bị thu dữ liệu từ cảm biến rồi tự phân tích và ra quyết định ngay tại chỗ thì là AIoT.',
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
      'Phần AI chạy ngay trên thiết bị để tự phân tích dữ liệu và ra quyết định',
    ],
    answer: 3,
    explain: 'IoT thu và gửi dữ liệu; đưa AI vào thiết bị để nó tự xử lý dữ liệu và quyết định thì thành AIoT.',
  },
];

export const CAREER_QUIZ_XP = 10;
