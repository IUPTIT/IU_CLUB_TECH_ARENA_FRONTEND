/** Nội dung trang Ôn tập: phiếu ghi nhớ và ngân hàng câu hỏi cho lượt đấu tập 30 phút. Không tính vào điểm thi. */

export interface Flashcard {
  id: string;
  track: 'UDU' | 'AIoT';
  front: string;
  back: string;
}

export const FLASHCARDS: Flashcard[] = [
  { id: 'u-bien', track: 'UDU', front: 'Biến', back: 'Một cái tên gắn với một giá trị để dùng lại, ví dụ diem = 8. Gán lại thì giá trị cũ bị thay.' },
  { id: 'u-if', track: 'UDU', front: 'Câu lệnh if / else', back: 'Rẽ nhánh: điều kiện đúng thì chạy khối if, sai thì chạy khối else. Chỉ một trong hai khối được chạy.' },
  { id: 'u-for', track: 'UDU', front: 'Vòng lặp for', back: 'Lặp qua từng phần tử của một dãy. range(3) cho 0, 1, 2: bắt đầu từ 0 và không gồm số cuối.' },
  { id: 'u-while', track: 'UDU', front: 'Vòng lặp while', back: 'Lặp chừng nào điều kiện còn đúng. Quên thay đổi biến trong vòng lặp thì lặp mãi không dừng.' },
  { id: 'u-list', track: 'UDU', front: 'Danh sách (list)', back: 'Dãy giá trị có thứ tự, ví dụ [10, 20, 30]. Phần tử đầu có chỉ số 0, nên a[1] là 20.' },
  { id: 'u-chuoi', track: 'UDU', front: 'Chuỗi (string)', back: 'Dãy ký tự trong dấu nháy. len() đếm số ký tự, strip() bỏ khoảng trắng hai đầu, upper() đổi sang chữ hoa.' },
  { id: 'u-ham', track: 'UDU', front: 'Hàm', back: 'Một đoạn lệnh có tên, nhận đầu vào và trả kết quả bằng return. Viết một lần, gọi nhiều lần.' },
  { id: 'u-andor', track: 'UDU', front: 'and và or', back: 'and: đúng khi cả hai vế đúng. or: đúng khi ít nhất một vế đúng. Nhầm hai phép này là lỗi hay gặp ở Vòng 2.' },
  { id: 'u-debug', track: 'UDU', front: 'Gỡ lỗi (debug)', back: 'Tìm dòng làm chương trình chạy sai rồi sửa. Cách nhanh: chạy thử với một đầu vào nhỏ và so từng bước với kết quả mong đợi.' },
  { id: 'u-test', track: 'UDU', front: 'Test case', back: 'Một cặp đầu vào và kết quả mong đợi. Bài chỉ được tính đúng khi qua mọi test, kể cả giá trị ở biên như 0 hay đúng bằng ngưỡng.' },
  { id: 'a-iot', track: 'AIoT', front: 'IoT (Internet vạn vật)', back: 'Thiết bị có cảm biến và kết nối mạng, gửi dữ liệu đo được về hệ thống và nhận lệnh điều khiển.' },
  { id: 'a-aiot', track: 'AIoT', front: 'AIoT', back: 'IoT cộng thêm Trí tuệ nhân tạo: phần AI đọc dữ liệu cảm biến để thiết bị tự ra quyết định.' },
  { id: 'a-cambien', track: 'AIoT', front: 'Cảm biến', back: 'Bộ phận đo một đại lượng ngoài đời thành con số: nhiệt độ, ánh sáng, độ ẩm đất, chuyển động.' },
  { id: 'a-chaphanh', track: 'AIoT', front: 'Thiết bị chấp hành', back: 'Bộ phận làm việc theo lệnh: quạt, đèn, máy bơm, khóa cửa. Cảm biến là đầu vào, thiết bị chấp hành là đầu ra.' },
  { id: 'a-nguong', track: 'AIoT', front: 'Ngưỡng', back: 'Mốc để quyết định, ví dụ bật quạt khi nhiệt độ từ 30°C. Chú ý >= khác >: đúng bằng 30 thì >= mới bật.' },
  { id: 'a-ifttt', track: 'AIoT', front: 'Luật "nếu… thì…" (IFTTT)', back: 'If This Then That: nếu điều kiện xảy ra thì làm một việc. Ví dụ: nếu đất khô thì bật máy bơm.' },
  { id: 'a-dulieu', track: 'AIoT', front: 'Dữ liệu cảm biến', back: 'Chuỗi số đo theo thời gian. Có thể nhiễu hoặc thiếu, nên chương trình cần kiểm tra giá trị hợp lệ trước khi dùng.' },
  { id: 'a-tudong', track: 'AIoT', front: 'Tự động hóa', back: 'Hệ thống tự làm việc theo dữ liệu, không cần người bấm. Trường thông minh dùng để tiết kiệm điện và nước.' },
];

export interface PracticeQuestion {
  id: string;
  track: 'UDU' | 'AIoT';
  prompt: string;
  /** Đoạn mã Python kèm theo câu hỏi, nếu có. */
  code?: string;
  options: string[];
  answer: number;
  explain: string;
}

export const PRACTICE_RULES = { minutes: 30, questionsPerRun: 10 };

export const PRACTICE_BANK: PracticeQuestion[] = [
  { id: 'q01', track: 'UDU', prompt: 'Đoạn mã in ra gì?', code: 'x = 5\nif x > 3:\n    print("A")\nelse:\n    print("B")', options: ['A', 'B', 'A rồi B', 'Không in gì'], answer: 0, explain: '5 > 3 đúng nên chỉ khối if chạy.' },
  { id: 'q02', track: 'UDU', prompt: 'Đoạn mã in ra những số nào?', code: 'for i in range(3):\n    print(i)', options: ['1 2 3', '0 1 2', '0 1 2 3', '3'], answer: 1, explain: 'range(3) bắt đầu từ 0 và không gồm 3.' },
  { id: 'q03', track: 'AIoT', prompt: 'Quạt bật khi nhiệt độ từ 30°C trở lên. Cảm biến báo đúng 30°C. Quạt thế nào?', code: 'if nhiet_do >= 30:\n    bat_quat()', options: ['Bật', 'Tắt', 'Báo lỗi', 'Bật rồi tắt ngay'], answer: 0, explain: '>= gồm cả trường hợp bằng, nên 30 thỏa điều kiện.' },
  { id: 'q04', track: 'AIoT', prompt: 'Với nhiet_do = 32 và so_nguoi = 0, điều kiện có giá trị gì?', code: 'nhiet_do > 30 and so_nguoi > 0', options: ['True', 'False', '32', 'Báo lỗi'], answer: 1, explain: 'and cần cả hai vế đúng; so_nguoi > 0 sai nên kết quả là False.' },
  { id: 'q05', track: 'UDU', prompt: 'Với a = False và b = True, biểu thức a or b có giá trị gì?', options: ['True', 'False', 'None', 'Báo lỗi'], answer: 0, explain: 'or đúng khi ít nhất một vế đúng.' },
  { id: 'q06', track: 'UDU', prompt: 'Sau khi chạy, tong bằng bao nhiêu?', code: 'tong = 0\nfor x in [2, 4, 6]:\n    tong += x', options: ['6', '10', '12', '246'], answer: 2, explain: '2 + 4 + 6 = 12.' },
  { id: 'q07', track: 'UDU', prompt: 'len("HS123456") bằng bao nhiêu?', options: ['6', '7', '8', '9'], answer: 2, explain: 'Chuỗi có 2 chữ cái và 6 chữ số, tổng 8 ký tự.' },
  { id: 'q08', track: 'UDU', prompt: 'Dòng lệnh này báo lỗi cú pháp. Vì sao?', code: 'if x = 5:\n    print("năm")', options: ['Thiếu dấu ngoặc tròn', 'So sánh bằng phải viết ==', 'print viết sai', 'x chưa có giá trị'], answer: 1, explain: 'Dấu = là phép gán; so sánh bằng dùng ==.' },
  { id: 'q09', track: 'UDU', prompt: 'Với dem = 0, biểu thức max(0, dem - 1) bằng bao nhiêu?', options: ['-1', '0', '1', 'Báo lỗi'], answer: 1, explain: 'dem - 1 là -1; max(0, -1) là 0. Cách này chặn không cho số đếm xuống dưới 0.' },
  { id: 'q10', track: 'UDU', prompt: '"  hs001 ".strip().upper() cho kết quả nào?', options: ['"hs001"', '"  HS001 "', '"HS001"', '"Hs001"'], answer: 2, explain: 'strip() bỏ khoảng trắng hai đầu, upper() đổi sang chữ hoa.' },
  { id: 'q11', track: 'UDU', prompt: '7 % 2 bằng bao nhiêu?', options: ['3', '3.5', '1', '0'], answer: 2, explain: '% lấy phần dư: 7 chia 2 được 3 dư 1.' },
  { id: 'q12', track: 'AIoT', prompt: 'Muốn tự tưới cây khi đất khô, cần cảm biến nào?', options: ['Cảm biến ánh sáng', 'Cảm biến độ ẩm đất', 'Cảm biến âm thanh', 'Cảm biến chuyển động'], answer: 1, explain: 'Độ ẩm đất cho biết đất khô hay ướt.' },
  { id: 'q13', track: 'AIoT', prompt: 'Luật kiểu IFTTT có dạng nào?', options: ['Lặp lại một việc mãi mãi', 'Nếu điều này xảy ra thì làm việc kia', 'Làm hai việc cùng lúc', 'Chờ người dùng bấm nút'], answer: 1, explain: 'IFTTT là If This Then That.' },
  { id: 'q14', track: 'UDU', prompt: 'Bạn nộp sai 2 lần rồi nộp đúng ở phút thứ 20 kể từ lúc mở đề. Thời gian phạt của bài là bao nhiêu phút?', options: ['20', '25', '30', '40'], answer: 2, explain: '20 phút cộng 5 phút cho mỗi lần sai trước khi đúng: 20 + 2 × 5 = 30.' },
  { id: 'q15', track: 'UDU', prompt: 'Lần nộp bị lỗi biên dịch có bị cộng 5 phút phạt không?', options: ['Có, như mọi lần sai', 'Không', 'Chỉ từ lần thứ ba', 'Bị cộng 10 phút'], answer: 1, explain: 'Theo Thể lệ, lỗi biên dịch không tính phạt.' },
  { id: 'q16', track: 'UDU', prompt: 'range(1, 5) gồm những số nào?', options: ['1 2 3 4 5', '1 2 3 4', '0 1 2 3 4', '2 3 4 5'], answer: 1, explain: 'Bắt đầu từ 1 và dừng trước 5.' },
  { id: 'q17', track: 'UDU', prompt: 'Với a = [10, 20, 30], a[1] bằng bao nhiêu?', options: ['10', '20', '30', 'Báo lỗi'], answer: 1, explain: 'Chỉ số bắt đầu từ 0 nên a[1] là phần tử thứ hai.' },
  { id: 'q18', track: 'UDU', prompt: 'Sau vòng lặp, n bằng bao nhiêu?', code: 'n = 3\nwhile n > 0:\n    n -= 1', options: ['3', '1', '0', '-1'], answer: 2, explain: 'Vòng lặp dừng khi n > 0 không còn đúng, tức n = 0.' },
  { id: 'q19', track: 'AIoT', prompt: 'Trong hệ thống tưới tự động, máy bơm thuộc loại nào?', options: ['Cảm biến', 'Thiết bị chấp hành', 'Bộ nhớ', 'Nguồn điện'], answer: 1, explain: 'Máy bơm làm việc theo lệnh nên là thiết bị chấp hành; cảm biến mới là phần đo.' },
  { id: 'q20', track: 'AIoT', prompt: 'Đèn sân trường bật khi trời tối (ánh sáng dưới 200) và có người. Ánh sáng = 150, không có người. Đèn thế nào?', code: 'if anh_sang < 200 and co_nguoi:\n    bat_den()', options: ['Bật', 'Tắt', 'Nhấp nháy', 'Báo lỗi'], answer: 1, explain: 'Trời tối nhưng không có người; and cần cả hai nên đèn không bật.' },
];
