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
  /** Ban Tổ chức đang khóa cổng nộp bài của vòng này. */
  gateLocked?: boolean;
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

const WEEKDAYS = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

/** "Chủ nhật 17/01/2027" theo giờ Việt Nam. */
export function vnDateLabel(ms: number): string {
  const d = new Date(ms + VN_OFFSET_MS);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${WEEKDAYS[d.getUTCDay()]} ${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
}

/** "20:00" theo giờ Việt Nam. */
export function vnTimeLabel(ms: number): string {
  const d = new Date(ms + VN_OFFSET_MS);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

/**
 * Chép lịch thật từ máy chủ vào ROUND_LIST (giờ bắt đầu, giờ kết thúc đã cộng bù giờ, cổng khóa).
 * Các màn đọc ROUND_LIST theo nhịp đồng hồ nên tự cập nhật ở nhịp kế tiếp.
 */
export function applyServerRounds(
  rounds: { roundNo: number; startsAt: string; endsAt: string; gateLocked: boolean }[],
): void {
  for (const r of rounds) {
    const info = ROUND_LIST[r.roundNo - 1];
    if (!info) continue;
    info.startMs = new Date(r.startsAt).getTime();
    info.endMs = new Date(r.endsAt).getTime();
    info.dateLabel = vnDateLabel(info.startMs);
    info.gateLocked = r.gateLocked;
  }
}
