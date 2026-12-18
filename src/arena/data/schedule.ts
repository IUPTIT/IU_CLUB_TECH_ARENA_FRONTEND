// Lịch ba đêm thi (giờ Việt Nam). Mỗi vòng mở phòng thi đúng giờ bắt đầu và đóng nộp bài lúc kết thúc.
export type RoundNo = 1 | 2 | 3;
export type RoundStatus = 'upcoming' | 'live' | 'ended';

export interface RoundInfo {
  no: RoundNo;
  name: string;
  kind: string;
  href: string;
  dateLabel: string;
  startMs: number;
  endMs: number;
  /** Khối 3D và màu nhấn của vòng trên trang Tổng quan. */
  solid: 'cube' | 'octa' | 'ico';
  rgb: string;
}

const round = (
  no: RoundNo,
  name: string,
  kind: string,
  day: string,
  dateLabel: string,
  solid: RoundInfo['solid'],
  rgb: string,
): RoundInfo => ({
  no,
  name,
  kind,
  href: `/vong-${no}`,
  dateLabel,
  startMs: new Date(`${day}T20:00:00+07:00`).getTime(),
  endMs: new Date(`${day}T21:30:00+07:00`).getTime(),
  solid,
  rgb,
});

export const ROUND_LIST: RoundInfo[] = [
  round(1, 'Thắp Sáng Sân Trường', 'Ghép khối lệnh', '2027-01-17', 'Chủ nhật 17/01/2027', 'cube', '92, 200, 255'),
  round(2, 'Săn Bóng Ma 0 Giờ', 'Sửa chương trình bị lỗi', '2027-01-31', 'Chủ nhật 31/01/2027', 'octa', '45, 212, 191'),
  round(3, 'Đại Chiến Bộ Não', 'Tự viết cả chương trình', '2027-02-28', 'Chủ nhật 28/02/2027', 'ico', '255, 194, 51'),
];

export const roundInfo = (no: RoundNo) => ROUND_LIST[no - 1];

export function roundStatus(info: RoundInfo, nowMs: number): RoundStatus {
  if (nowMs < info.startMs) return 'upcoming';
  return nowMs < info.endMs ? 'live' : 'ended';
}

/** Tách khoảng thời gian còn lại thành ngày, giờ, phút, giây. */
export function splitDuration(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}
