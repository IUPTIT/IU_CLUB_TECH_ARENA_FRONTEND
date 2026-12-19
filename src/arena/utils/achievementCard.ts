import type { CompanionId } from '../types';

export interface AchievementCardPayload {
  fullName: string;
  nickname: string;
  schoolName: string;
  gradeClass: string;
  companion: CompanionId;
  companionName: string;
  litZonesCount: number;
  cluesCount: number;
  seasonScoreT: number;
  honorRank: string;
  luckyDrawCode: string;
  /** Mã dự thi của thí sinh; chưa có hồ sơ trên máy chủ thì để trống. */
  contestantCode?: string;
}

const SKY = '#5cc8ff';
const TEAL = '#2dd4bf';
const AMBER = '#ffc233';
const SANS = '"Be Vietnam Pro", system-ui, sans-serif';
const MONO = '"JetBrains Mono", ui-monospace, monospace';

/** Cắt chữ cho vừa bề rộng, thêm dấu ba chấm khi phải cắt. */
function fit(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) out = out.slice(0, -1);
  return `${out.trimEnd()}…`;
}

/** Biểu tượng đấu trường: vòng ngoài, vòng ghế nét đứt và dấu </> ở giữa. */
function drawMark(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  const ring = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  ring.addColorStop(0, SKY);
  ring.addColorStop(1, TEAL);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.strokeStyle = ring;
  ctx.lineWidth = r * 0.09;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = r * 0.05;
  ctx.setLineDash([r * 0.12, r * 0.14]);
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.lineWidth = r * 0.12;
  ctx.strokeStyle = SKY;
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.2, cy - r * 0.28);
  ctx.lineTo(cx - r * 0.46, cy);
  ctx.lineTo(cx - r * 0.2, cy + r * 0.28);
  ctx.stroke();
  ctx.strokeStyle = TEAL;
  ctx.beginPath();
  ctx.moveTo(cx + r * 0.2, cy - r * 0.28);
  ctx.lineTo(cx + r * 0.46, cy);
  ctx.lineTo(cx + r * 0.2, cy + r * 0.28);
  ctx.stroke();
  ctx.strokeStyle = AMBER;
  ctx.beginPath();
  ctx.moveTo(cx + r * 0.09, cy - r * 0.36);
  ctx.lineTo(cx - r * 0.09, cy + r * 0.36);
  ctx.stroke();
}

/**
 * Vẽ Thẻ thành tích thành ảnh PNG 1200×630 (tỷ lệ ảnh chia sẻ mạng xã hội), cùng tông nền tối và
 * ba màu nhấn của trang.
 */
export function renderAchievementCardToCanvas(canvas: HTMLCanvasElement, data: AchievementCardPayload) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = 1200;
  const h = 630;
  const pad = 72;
  canvas.width = w;
  canvas.height = h;

  // Nền
  ctx.fillStyle = '#09090b';
  ctx.fillRect(0, 0, w, h);
  const glowA = ctx.createRadialGradient(w * 0.86, h * 0.1, 0, w * 0.86, h * 0.1, 560);
  glowA.addColorStop(0, 'rgba(92, 200, 255, 0.30)');
  glowA.addColorStop(1, 'rgba(92, 200, 255, 0)');
  ctx.fillStyle = glowA;
  ctx.fillRect(0, 0, w, h);
  const glowB = ctx.createRadialGradient(w * 0.08, h, 0, w * 0.08, h, 520);
  glowB.addColorStop(0, 'rgba(45, 212, 191, 0.20)');
  glowB.addColorStop(1, 'rgba(45, 212, 191, 0)');
  ctx.fillStyle = glowB;
  ctx.fillRect(0, 0, w, h);

  // Lưới mờ
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= w; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(w, y + 0.5);
    ctx.stroke();
  }

  // Biểu tượng lớn mờ ở góc phải
  ctx.save();
  ctx.globalAlpha = 0.16;
  drawMark(ctx, w - 190, h / 2 + 10, 210);
  ctx.restore();

  // Viền thẻ
  const edge = ctx.createLinearGradient(0, 0, w, h);
  edge.addColorStop(0, 'rgba(92, 200, 255, 0.75)');
  edge.addColorStop(0.5, 'rgba(255, 255, 255, 0.10)');
  edge.addColorStop(1, 'rgba(45, 212, 191, 0.65)');
  ctx.strokeStyle = edge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(20, 20, w - 40, h - 40, 28);
  ctx.stroke();

  // Đầu thẻ
  ctx.textBaseline = 'alphabetic';
  drawMark(ctx, pad + 22, 92, 22);
  ctx.fillStyle = '#fafafa';
  ctx.font = `800 24px ${SANS}`;
  ctx.fillText('RIPT Tech Arena', pad + 58, 88);
  ctx.fillStyle = '#a1a1aa';
  ctx.font = `500 15px ${SANS}`;
  ctx.fillText('Giải cứu Trường Thông Minh · 2026–2027', pad + 58, 112);

  // Bậc hạng
  ctx.font = `700 15px ${SANS}`;
  const rank = data.honorRank;
  const rankW = ctx.measureText(rank).width + 36;
  ctx.fillStyle = 'rgba(255, 194, 51, 0.14)';
  ctx.strokeStyle = 'rgba(255, 194, 51, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(w - pad - rankW, 72, rankW, 38, 19);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = AMBER;
  ctx.fillText(rank, w - pad - rankW + 18, 97);

  // Tên và trường
  ctx.fillStyle = SKY;
  ctx.font = `600 14px ${MONO}`;
  ctx.fillText('THẺ THÀNH TÍCH', pad, 200);

  ctx.fillStyle = '#fafafa';
  ctx.font = `800 58px ${SANS}`;
  ctx.fillText(fit(ctx, data.fullName, w - pad * 2 - 260), pad, 268);

  ctx.fillStyle = '#d4d4d8';
  ctx.font = `500 22px ${SANS}`;
  ctx.fillText(fit(ctx, `${data.schoolName} · ${data.gradeClass}`, w - pad * 2 - 260), pad, 310);

  ctx.fillStyle = TEAL;
  ctx.font = `600 18px ${SANS}`;
  const companion = data.nickname ? `@${data.nickname} · đồng hành cùng ${data.companionName}` : `Đồng hành cùng ${data.companionName}`;
  ctx.fillText(fit(ctx, companion, w - pad * 2 - 260), pad, 346);

  // Ba chỉ số
  const metrics = [
    { label: 'Khu đã sáng', value: String(data.litZonesCount), total: '/10', color: SKY },
    { label: 'Mảnh manh mối', value: String(data.cluesCount), total: '/15', color: TEAL },
    { label: 'Điểm toàn mùa', value: String(data.seasonScoreT), total: '/300', color: AMBER },
  ];
  const boxW = 252;
  const boxY = 390;
  metrics.forEach((m, i) => {
    const x = pad + i * (boxW + 20);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, boxY, boxW, 124, 18);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = m.color;
    ctx.beginPath();
    ctx.roundRect(x + 22, boxY, 44, 4, 2);
    ctx.fill();

    ctx.fillStyle = '#a1a1aa';
    ctx.font = `500 15px ${SANS}`;
    ctx.fillText(m.label, x + 22, boxY + 42);

    ctx.fillStyle = m.color;
    ctx.font = `700 46px ${MONO}`;
    ctx.fillText(m.value, x + 22, boxY + 98);
    const valueW = ctx.measureText(m.value).width;
    ctx.fillStyle = '#71717a';
    ctx.font = `600 22px ${MONO}`;
    ctx.fillText(m.total, x + 26 + valueW, boxY + 98);
  });

  // Chân thẻ
  ctx.fillStyle = '#a1a1aa';
  ctx.font = `500 15px ${SANS}`;
  ctx.fillText(
    data.cluesCount >= 15
      ? `Huy hiệu Người giải cứu trường · Mã quay số ${data.luckyDrawCode}`
      : `Còn ${15 - data.cluesCount} mảnh manh mối nữa để mở mã quay số may mắn`,
    pad,
    h - 56,
  );
  if (data.contestantCode) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#71717a';
    ctx.font = `500 13px ${SANS}`;
    ctx.fillText('MÃ DỰ THI', w - pad, h - 78);
    ctx.fillStyle = '#fafafa';
    ctx.font = `700 20px ${MONO}`;
    ctx.fillText(data.contestantCode, w - pad, h - 54);
    ctx.textAlign = 'left';
  }
}

export function downloadAchievementCardPng(data: AchievementCardPayload) {
  const canvas = document.createElement('canvas');
  renderAchievementCardToCanvas(canvas, data);
  const url = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.download = `RIPT-Tech-Arena-the-thanh-tich-${data.nickname || 'thi-sinh'}.png`;
  link.href = url;
  link.click();
}
