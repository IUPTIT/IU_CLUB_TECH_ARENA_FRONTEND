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
}

/**
 * Vẽ và xuất Thẻ thành tích RIPT Tech Arena 2026–2027 thành ảnh PNG độ nét cao qua HTML5 Canvas.
 */
export function renderAchievementCardToCanvas(
  canvas: HTMLCanvasElement,
  data: AchievementCardPayload
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = 900;
  const h = 520;
  canvas.width = w;
  canvas.height = h;

  // Background blueprint white
  ctx.fillStyle = '#F7F8FA';
  ctx.fillRect(0, 0, w, h);

  // Subtle 24px engineering dot grid
  ctx.fillStyle = 'rgba(15, 41, 66, 0.08)';
  for (let x = 24; x < w; x += 24) {
    for (let y = 24; y < h; y += 24) {
      ctx.fillRect(x, y, 1.5, 1.5);
    }
  }

  // Main white card with crisp hairline border
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(32, 32, w - 64, h - 64, 12);
  ctx.fill();
  ctx.stroke();

  // Top Navy institutional header bar
  ctx.fillStyle = '#0F2942';
  ctx.beginPath();
  ctx.roundRect(32, 32, w - 64, 92, [12, 12, 0, 0]);
  ctx.fill();

  // Crimson accent hairline rule under header
  ctx.fillStyle = '#C8102E';
  ctx.fillRect(32, 124, w - 64, 4);

  // Header text
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 22px "Be Vietnam Pro", sans-serif';
  ctx.fillText('RIPT TECH ARENA 2026–2027', 64, 74);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '500 13px "Be Vietnam Pro", sans-serif';
  ctx.fillText('VIỆN KHOA HỌC KỸ THUẬT BƯU ĐIỆN (RIPT – PTIT)  ·  GIẢI CỨU TRƯỜNG THÔNG MINH', 64, 102);

  // Honor rank box on right of header
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.roundRect(w - 250, 52, 186, 52, 8);
  ctx.fill();
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '600 11px "JetBrains Mono", monospace';
  ctx.fillText('BẬC HẠNG DANH DỰ', w - 232, 72);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 16px "Be Vietnam Pro", sans-serif';
  ctx.fillText(data.honorRank.toUpperCase(), w - 232, 94);

  // Student identity
  ctx.fillStyle = '#64748B';
  ctx.font = '600 12px "JetBrains Mono", monospace';
  ctx.fillText('THẺ THÀNH TÍCH THÍ SINH', 64, 168);

  ctx.fillStyle = '#0F2942';
  ctx.font = '800 32px "Be Vietnam Pro", sans-serif';
  ctx.fillText(data.fullName, 64, 208);

  ctx.fillStyle = '#475569';
  ctx.font = '500 16px "Be Vietnam Pro", sans-serif';
  ctx.fillText(`${data.schoolName}  ·  ${data.gradeClass}`, 64, 238);

  ctx.fillStyle = '#0F766E';
  ctx.font = '600 14px "Be Vietnam Pro", sans-serif';
  ctx.fillText(`Nhân vật đồng hành: ${data.companionName} (${data.nickname || 'Thí sinh'})`, 64, 266);

  // 3 clean metric boxes (no nesting slop)
  const metrics = [
    { label: 'KHU VỰC THẮP SÁNG', value: `${data.litZonesCount} / 10`, color: '#1D4ED8' },
    { label: 'MẢNH MANH MỐI', value: `${data.cluesCount} / 15`, color: '#0F766E' },
    { label: 'ĐIỂM CODE TOÀN MÙA (T)', value: `${data.seasonScoreT} / 300`, color: '#0F2942' },
  ];

  metrics.forEach((m, idx) => {
    const mx = 64 + idx * 256;
    const my = 300;
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(mx, my, 236, 96, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#64748B';
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.fillText(m.label, mx + 18, my + 32);

    ctx.fillStyle = m.color;
    ctx.font = '700 30px "JetBrains Mono", monospace';
    ctx.fillText(m.value, mx + 18, my + 74);
  });

  // Footer strip
  ctx.strokeStyle = '#E2E8F0';
  ctx.beginPath();
  ctx.moveTo(64, 424);
  ctx.lineTo(w - 64, 424);
  ctx.stroke();

  ctx.fillStyle = '#0F2942';
  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.fillText(
    data.cluesCount >= 15
      ? `HUY HIỆU: NGƯỜI GIẢI CỨU TRƯỜNG  ·  MÃ QUAY SỐ: ${data.luckyDrawCode}`
      : `TIẾN ĐỘ CỐT TRUYỆN: CÒN ${15 - data.cluesCount} MẢNH ĐỂ MỞ KHÓA MÃ QUAY SỐ MAY MẮN`,
    64,
    454
  );

  ctx.fillStyle = '#64748B';
  ctx.font = '400 11px "Be Vietnam Pro", sans-serif';
  ctx.fillText(
    'Lưu ý: Nhân vật, manh mối & thẻ thành tích mang tính trải nghiệm, không cộng điểm vào BXH xét giải tiền mặt 52 triệu.',
    64,
    474
  );
}

export function downloadAchievementCardPng(data: AchievementCardPayload) {
  const canvas = document.createElement('canvas');
  renderAchievementCardToCanvas(canvas, data);
  const url = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.download = `RIPT-Tech-Arena-Card-${data.nickname || 'contestant'}.png`;
  link.href = url;
  link.click();
}
