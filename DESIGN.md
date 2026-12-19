# DESIGN.md — RIPT Tech Arena (frontend)

Nguồn: bản demo AI Studio (`demo.zip`) làm design ref, bộ tài liệu bàn giao Baseline 1.0 làm yêu cầu chức năng.

## Brief
Website cuộc thi lập trình trực tuyến cho học sinh lớp 10–12. Người dùng chính là học sinh 15–18 tuổi,
phần lớn mới học lập trình; người dùng thứ hai là Ban Tổ chức (điều phối, giám khảo, quản trị).
Giọng: nói với học sinh bằng "bạn", câu ngắn, tiếng Việt thường ngày.

## Bộ mặt
- Sáng, nổi nhẹ, không dark mode (đổi từ phẳng theo yêu cầu "hiện đại hơn, có hiệu ứng"). Nền trang `#F7F8FA` có lưới chấm 24px; card trắng viền 1px `slate-200`, bo 16px, bóng rất mềm (`.arena-card`); đầu trang là một thẻ lớn có hai quầng màu UDU/AIoT trôi chậm.
- Màu: navy `#0F2942` (chữ, nút chính), đỏ `#C8102E` (một việc quan trọng nhất của màn), UDU `#1D4ED8`, AIoT `#0F766E`, nền code `#111827`.
- Trang chủ và phần app dùng chung khung nền đen trung tính (`#09090B`), chữ trắng, một màu nhấn xanh da trời `#5CC8FF`; nút chính là viên thuốc trắng chữ đen, nút việc quan trọng nhất trong app dùng dải `--hot`. Đỏ, xanh ngọc, vàng chỉ báo trạng thái và phân biệt UDU / AIoT. Biến màu đổi nghĩa trong `.landing` và `.night` (gốc app) ở `globals.css`; vùng cần giữ nền sáng gắn lớp `.lit`.
- Thẻ sáng hơn nền hai bậc, viền tóc, mép trên bắt sáng; ô số liệu mỗi ô một màu nhấn.
- Cảnh 3D: `src/components/Net3D.tsx` vẽ mạng điểm ba chiều trên canvas (dãy núi ở phần mở đầu, vòng ở phần kêu gọi, quả cầu ở thẻ tiêu đề trong app), không dùng thư viện ngoài. `src/components/PointerFx.tsx` cho quầng sáng theo con trỏ và độ nghiêng 3D của thẻ. Cả hai tắt khi người dùng tắt chuyển động.
- Font: Be Vietnam Pro; JetBrains Mono chỉ cho số và mã nguồn (`font-mono tabular-nums`).
- Icon: lucide-react, `strokeWidth={1.75}`. Không emoji.

## Nguyên tố (ráp từ `src/arena/ui.tsx`, không tự nặn biến thể)
| Nguyên tố | Dùng |
| --- | --- |
| Khung trang | `<Page>` + `<PageHeader title description actions>`; tên trang `text-xl sm:text-2xl` |
| Card | `<Card>` + `<CardTitle icon hint>`; tối đa 2 tầng lồng |
| Nút | `<Button variant>`: `outline` (mặc định), `primary` navy, `accent` đỏ (mỗi màn tối đa một), `ghost`, `danger`; cỡ `md` 40px, `sm` 32px |
| Badge | `<Badge tone>`; nhánh dùng `<TrackBadge>`; trạng thái: success / warn / danger / neutral |
| Ô nhập | `inputClass` + `<Field label required hint error>`; cao 44px màn hẹp, 40px từ `md` |
| Chuyển chế độ, tab | `<Segmented>` |
| Thông báo trong trang | `<Notice tone>` |
| Số liệu | `<Stat>` |
| Rỗng | `<EmptyState>` |
| Hộp thoại | `<Modal>`; nút bên phải, việc chính nằm cuối |

## Chữ trên giao diện
- Không chữ in hoa kiểu nhãn kỹ thuật, không dòng "eyebrow" phía trên tiêu đề.
- Không thuật ngữ nội bộ: "Luồng 1", "Edge Case #2", "FR-xx", "SOP", "RBAC", mã trạng thái kiểu `PENDING_PARENT_CONSENT`,
  mã HTTP. Viết điều người dùng cần biết bằng lời thường.
- Không nhắc "demo", "test" trong chữ người dùng thấy. Số liệu giả gắn nhãn "Dữ liệu mẫu"; bước đang giả lập vì chưa có máy chủ (mã Zalo, phụ huynh xác nhận) ghi rõ một câu bắt đầu bằng "Bản dựng thử".
- Số liệu cuộc thi lấy đúng tài liệu; không bịa tính năng, cam kết, con số.

## Màn đã dựng
| Route | File | Ghi chú |
| --- | --- | --- |
| `/` | `src/app/page.tsx` | Landing, có chuyển động theo cuộn |
| `/dang-ky` | `src/arena/pages/HomeRegisterPage.tsx` | Hồ sơ và đăng ký |
| `/ban-do` | `src/arena/pages/CampusMapPage.tsx` | Bản đồ 10 khu, manh mối, truyện tranh |
| `/vong-1` | `src/arena/pages/Round1StudioPage.tsx` | Blockly, bố cục 68/32 |
| `/vong-2` | `src/arena/pages/Round2DebugPage.tsx` | Gỡ lỗi, điền khuyết |
| `/vong-3` | `src/arena/pages/Round3ArenaPage.tsx` | Tự viết chương trình |
| `/bang-xep-hang` | `src/arena/pages/RankingsAdminPage.tsx` | Bảng xếp hạng, lan tỏa, khiếu nại, tra cứu chứng nhận |
| `/quan-tri` | `src/arena/pages/AdminConsolePage.tsx` | Ban Tổ chức |

## Chưa có máy chủ
Toàn bộ dữ liệu nằm ở `localStorage` (khóa `ript_tech_arena_2026_state_v2`), trạng thái chung ở `src/arena/context/ArenaContext.tsx`.
Chấm bài, đồng hồ thi, gửi mã Zalo, duyệt phụ huynh, bảng xếp hạng đều là giả lập phía trình duyệt.

## Chuyển động (Lucian UX/UI, file ở `src/arena/motion/`)
| Chỗ dùng | Phần tử | File |
| --- | --- | --- |
| Mở trang: khung chờ đúng bố cục rồi nội dung hiện dần từng khối | #439 | `Gate.tsx`, `skeletons.tsx`, `skeleton.css` |
| Mở phòng làm bài Vòng 1–3: vòng quay quỹ đạo | #080 | `OrbitLoader.tsx`, `orbit.css` |
| Mọi tab phân đoạn: con trượt kiểu thạch | #416 | `ui.tsx` (`Segmented`), `segmented.css` |
| Nút lưu hồ sơ: co thành vòng xoay rồi vẽ dấu tích | #438 | `LoadingButton.tsx`, `loading-button.css` |

Khung chờ ở lại tối thiểu 600ms (phòng làm bài 900ms) để không chớp; `prefers-reduced-motion` thì bỏ qua thời gian chờ và mọi chuyển động.
Số trong `<Stat>` chạy từ 0 lên; nút nhún khi bấm; hộp thoại bật lên; mục điều hướng đang mở có gạch chân đỏ vẽ ra.

## Nối máy chủ

- Đặt `NEXT_PUBLIC_API_URL` (xem `.env.example`) thì màn Hồ sơ gọi backend thật: OTP, đăng ký, đăng nhập, sửa hồ sơ, và trang `/xac-nhan-phu-huynh` cho phụ huynh. Bỏ trống thì app chạy mô phỏng như trước.
- Mã gọi API nằm ở `src/arena/api/client.ts`. Các màn còn lại (bản đồ, ba vòng, xếp hạng, quản trị) vẫn dùng dữ liệu trên trình duyệt.

## Luồng của thí sinh

- Trang chủ → `/dang-ky` (lập hồ sơ, xác thực số Zalo bằng mã OTP, tạo mật khẩu) hoặc `/dang-nhap` → `/tong-quan`.
- `/dang-nhap` là một form cho mọi người: số Zalo hoặc email, cùng mật khẩu. Máy chủ xem tài khoản thuộc vai nào rồi đưa thí sinh vào `/tong-quan`, Ban Tổ chức vào `/quan-tri`. Không có chỗ chọn vai. Quên mật khẩu: xác thực lại số Zalo bằng mã OTP rồi đặt mật khẩu mới.
- Menu trong app chỉ có Tổng quan, Bản đồ, Xếp hạng. Ba vòng thi không nằm trên menu: đi vào từ thẻ vòng ở Tổng quan.
- Lịch từng vòng ở `src/arena/data/schedule.ts`. `RoundGate` khóa phòng thi trước giờ mở và hiện đồng hồ đếm ngược; sau giờ kết thúc phòng vẫn mở để luyện tập. Nút "Xem trước" trên màn khóa chỉ dùng cho bản dựng thử.
- Chưa có hồ sơ (hoặc chưa đăng nhập khi nối API) thì Tổng quan, Bản đồ và phòng thi mời đăng nhập.
- Khi chưa nối máy chủ (không có `NEXT_PUBLIC_API_URL`), `/quan-tri` có nút xem thử với dữ liệu mẫu.

## Ô chọn và lịch

- Mọi ô chọn dùng `src/components/Select.tsx` (Radix Select), ô ngày dùng `src/components/DatePicker.tsx` (react-day-picker trong Radix Popover). Không dùng `<select>` hay `<input type="date">` gốc của trình duyệt.

## Cảnh 3D chuyển theo từng phần

- `src/components/Scene3D.tsx` là một canvas phủ cả khung nhìn, nằm sau nội dung. Cả trang dùng chung một đám điểm; mỗi cảnh (`SceneStage`) cho biết hình (`field`, `globe`, `ring`, `helix`, `wave`, `cube`, `octa`, `ico`), vị trí, cỡ và màu.
- Trang chủ: danh sách `SECTIONS` trong `src/app/page.tsx` gắn mỗi cảnh với một phần qua thuộc tính `data-scene`. Cuộn giữa hai phần thì đám điểm bay từ hình này sang hình kia.
- Trong app: `ROUTE_SCENES` trong `src/arena/ArenaShell.tsx` gắn cảnh với đường dẫn; đổi trang thì đám điểm biến hình.
- Thêm một phần mới vào trang chủ: đặt `data-scene` cho phần đó và thêm một dòng vào `SECTIONS`. Thanh mốc dọc bên trái (`SectionRail`) đọc cùng danh sách này.
- `Net3D` vẫn dùng cho hình nhỏ gắn với một thẻ (thẻ vòng thi, đầu trang, hộp hướng dẫn).
- Thanh điều hướng của trang chủ nằm cố định khi cuộn, không tự ẩn.

## Logo và SEO

- Logo là `src/components/BrandMark.tsx` (vành đấu trường, dấu `</>` ở giữa). Bản rút gọn cho biểu tượng tab là `src/app/icon.svg`; sửa logo thì sửa cả hai.
- `src/app/opengraph-image.png`, `twitter-image.png` (1200×630) và `apple-icon.png` (180×180) là ảnh tĩnh. Đổi logo hoặc đổi số liệu trên ảnh thì phải xuất lại ba ảnh này.
- Địa chỉ công khai đặt ở `NEXT_PUBLIC_SITE_URL`; đường dẫn chuẩn, `sitemap.xml`, `robots.txt` và ảnh chia sẻ đều lấy từ đó (`src/lib/site.ts`).
- Trang cần đăng nhập gắn `PRIVATE_PAGE` (không lập chỉ mục) và có trong danh sách chặn của `src/app/robots.ts`. Thêm trang công khai mới thì thêm vào `src/app/sitemap.ts`.
- Dữ liệu có cấu trúc (sự kiện, hỏi đáp) ở `src/components/landing/StructuredData.tsx`. Đổi lịch thi thì sửa cả ở đó.

## Khu quản trị và chuyển cảnh 3D (19/12/2026)

- Khu quản trị thật (`StaffConsolePage`) dùng khi có `NEXT_PUBLIC_API_URL`; bản chạy thử trên trình duyệt (`AdminConsolePage`) chỉ còn dùng khi không có API. Tab hiện theo vai: Đêm thi (mọi vai, chỉ Quản trị Hệ thống được điều khiển), Thí sinh (Điều phối), Ngân hàng đề (Quản trị Đề), Nhật ký (Quản trị Hệ thống).
- Thao tác quản trị nào cũng đi qua hộp ghi lý do (ít nhất 20 ký tự); nút xác nhận khóa cho tới khi đủ.
- Lịch vòng thi đọc từ `GET /rounds` mỗi phút (`applyServerRounds`), không viết cứng 20:00–21:30 trong giao diện.
- Thẻ thành tích (`.ach-card`) và ảnh PNG tải về dùng cùng nền tối, viền sky → teal, ba chỉ số theo ba màu nhấn.
- `Scene3D` có "năng lượng chuyển cảnh": trong lúc đám điểm còn xa hình đích thì xoáy nhanh hơn, nở rộng, sáng lên và để vệt ngắn; yên rồi thì trở lại nét mảnh. Bật `prefers-reduced-motion` thì không có hiệu ứng này.

## Tiến độ lưu trên máy chủ (19/12/2026)

- Có `NEXT_PUBLIC_API_URL` và đã đăng nhập thì bài nộp, bản nháp (gửi mỗi 30 giây và khi rời trang), mật mã, XP, minh chứng lan tỏa và bảng xếp hạng đều lấy từ máy chủ; `localStorage` chỉ còn là bản đệm. Đăng xuất dọn tiến độ khỏi máy.
- Trình duyệt vẫn chấm đúng/sai; máy chủ quyết định điểm, phạt, giờ nộp và chặn nộp dồn. Lần nộp bị từ chối hiện thông báo ở đáy màn hình (`server-notice`).
- `SubmissionHistory` hiện 20 lần nộp gần nhất của bài đang mở, ở cuối ba phòng thi.
- Bảng giả lập tình huống (`SampleStateCard`) chỉ còn ở bản chạy thử không có máy chủ.
- Khu quản trị có thêm tab Minh chứng: Giám khảo duyệt hoặc từ chối, Điều phối hủy điểm khi kiểm tra lần 2.

## Kết quả, chứng nhận, khám phá ngành (19/12/2026)

- Bảng xếp hạng hiện đúng trạng thái công bố của máy chủ: Chưa công bố, Tạm thời (kèm hạn khiếu nại 48 giờ), Chính thức. Bảng Chính thức dùng dữ liệu máy chủ chốt lúc phê duyệt.
- Khu quản trị có tab Kết quả (`pages/staff/ResultsTab.tsx`): công bố bảng, cấp chứng nhận, trả lời khiếu nại, cấp mã Zalo thủ công, xuất CSV. Tab Đêm thi có nút Cộng 6 điểm theo Điều 4.
- Tra cứu chứng nhận hỏi máy chủ; `?cert=<mã>` mở thẳng mục tra cứu (đích của mã QR). PDF vẽ bằng canvas trong `utils/certificatePdf.ts`, nền sáng để in, không cần thư viện PDF. Mã QR dùng gói `qrcode`.
- Trang `/kham-pha-nganh` mở cho cả khách. Câu hỏi nằm ở `data/career.ts`; đáp án ở máy chủ phải giữ cùng thứ tự.

## Bổ sung 19/12/2026

- **Ôn tập** (`/on-tap`, FN-15): phiếu ghi nhớ UDU/AIoT và lượt đấu tập 30 phút (10 câu rút từ 20 câu, hết giờ tự nộp). Tiến độ chỉ lưu ở `localStorage` (`ript_tech_arena_practice_v1`), không tính điểm. Nội dung ở `src/arena/data/practice.ts`.
- **Tab Hệ thống** trong `/quan-tri` (chỉ Quản trị Hệ thống): sức khỏe máy chủ, hàng đợi, sao lưu ngay, tính lại điểm một bài. Tự làm mới 15 giây.
- **Minh chứng lan tỏa**: ảnh PNG/JPG/WebP tối đa 3 MB được tải lên máy chủ; Giám khảo xem ảnh trong hộp thoại; Điều phối có bộ lọc "Cần kiểm tra lần 2".
- **Quên mật khẩu qua email**: `/dat-lai-mat-khau?token=…`.
- `Modal` đóng bằng phím Esc ở mọi nơi (nghe trên `window`).
- **Phòng thi**: thí sinh dưới 16 tuổi chưa có phụ huynh đồng ý thấy bảng khóa ở cả ba vòng (`useConsentLocked`). Khi nối máy chủ, nút nạp lời giải mẫu chỉ có ở Phòng Lab, không có ở đêm thi.
- **Phụ huynh**: ô email phụ huynh (không bắt buộc) ở form đăng ký; trang Tổng quan có nút gửi lại đường dẫn đồng ý.
