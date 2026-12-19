import QRCode from 'qrcode';
import type { ServerCertificate } from '../api/client';

const SANS = '"Be Vietnam Pro", system-ui, sans-serif';
const MONO = '"JetBrains Mono", ui-monospace, monospace';
// A4 ngang ở 150 dpi.
const W = 1754;
const H = 1240;

export const certificateUrl = (certId: string) =>
  `${window.location.origin}/bang-xep-hang?cert=${encodeURIComponent(certId)}`;

const issuedDay = (iso: string) =>
  new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric' }).format(
    new Date(iso),
  );

/** Thu nhỏ cỡ chữ cho tới khi dòng vừa bề ngang cho phép. */
function fitText(ctx: CanvasRenderingContext2D, text: string, weight: number, size: number, maxWidth: number, family = SANS) {
  let px = size;
  do {
    ctx.font = `${weight} ${px}px ${family}`;
    px -= 2;
  } while (ctx.measureText(text).width > maxWidth && px > 18);
}

/** Vẽ giấy chứng nhận lên canvas: nền sáng để in, mã QR dẫn về cổng tra cứu. */
export async function renderCertificate(canvas: HTMLCanvasElement, cert: ServerCertificate) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  await Promise.all(
    [`800 60px ${SANS}`, `500 24px ${SANS}`, `700 30px ${MONO}`].map((f) => document.fonts.load(f, cert.fullName).catch(() => [])),
  );

  ctx.fillStyle = '#fbfcfe';
  ctx.fillRect(0, 0, W, H);
  // Khung đôi
  ctx.strokeStyle = '#0f2942';
  ctx.lineWidth = 6;
  ctx.strokeRect(40, 40, W - 80, H - 80);
  ctx.strokeStyle = '#5cc8ff';
  ctx.lineWidth = 2;
  ctx.strokeRect(58, 58, W - 116, H - 116);
  // Dải màu hai ngành ở mép trên
  const band = ctx.createLinearGradient(58, 0, W - 58, 0);
  band.addColorStop(0, '#1d4ed8');
  band.addColorStop(1, '#0f766e');
  ctx.fillStyle = band;
  ctx.fillRect(58, 58, W - 116, 14);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#475569';
  ctx.font = `600 24px ${SANS}`;
  ctx.fillText('VIỆN KHOA HỌC KỸ THUẬT BƯU ĐIỆN (RIPT) · HỌC VIỆN CÔNG NGHỆ BƯU CHÍNH VIỄN THÔNG', W / 2, 150);

  ctx.fillStyle = '#0f2942';
  ctx.font = `800 76px ${SANS}`;
  ctx.fillText('GIẤY CHỨNG NHẬN', W / 2, 270);
  ctx.fillStyle = '#475569';
  ctx.font = `500 28px ${SANS}`;
  ctx.fillText('Cuộc thi RIPT Tech Arena 2026–2027 · “Giải cứu Trường Thông Minh”', W / 2, 326);

  ctx.font = `500 26px ${SANS}`;
  ctx.fillText('Chứng nhận thí sinh', W / 2, 430);
  ctx.fillStyle = '#0f2942';
  fitText(ctx, cert.fullName, 800, 84, W - 360);
  ctx.fillText(cert.fullName, W / 2, 530);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 330, 566);
  ctx.lineTo(W / 2 + 330, 566);
  ctx.stroke();

  ctx.fillStyle = '#334155';
  fitText(ctx, `${cert.schoolName} · ${cert.gradeClass}`, 500, 30, W - 360);
  ctx.fillText(`${cert.schoolName} · ${cert.gradeClass}`, W / 2, 622);

  ctx.fillStyle = '#475569';
  ctx.font = `500 26px ${SANS}`;
  ctx.fillText('đã đạt danh hiệu', W / 2, 712);
  ctx.fillStyle = '#1d4ed8';
  fitText(ctx, cert.awardTitle, 800, 54, W - 360);
  ctx.fillText(cert.awardTitle, W / 2, 786);

  ctx.fillStyle = '#334155';
  ctx.font = `500 26px ${SANS}`;
  ctx.fillText(`Điểm Code toàn mùa ${cert.seasonScore}/300 · Dự ${cert.roundsCount} đêm thi`, W / 2, 850);

  // Chân: mã chứng nhận bên trái, QR bên phải
  ctx.textAlign = 'left';
  ctx.fillStyle = '#64748b';
  ctx.font = `600 20px ${SANS}`;
  ctx.fillText('MÃ CHỨNG NHẬN', 130, 1010);
  ctx.fillStyle = '#0f2942';
  ctx.font = `700 40px ${MONO}`;
  ctx.fillText(cert.certId, 130, 1062);
  ctx.fillStyle = '#64748b';
  ctx.font = `500 22px ${SANS}`;
  ctx.fillText(`Cấp ngày ${issuedDay(cert.issuedAt)}`, 130, 1104);
  ctx.fillText('Quét mã QR hoặc nhập mã ở cổng tra cứu của cuộc thi để kiểm tra.', 130, 1138);

  const qr = document.createElement('canvas');
  await QRCode.toCanvas(qr, certificateUrl(cert.certId), { width: 220, margin: 1, color: { dark: '#0f2942', light: '#ffffff' } });
  ctx.drawImage(qr, W - 130 - 220, 930, 220, 220);
}

/** Gói một ảnh JPEG thành tệp PDF một trang A4 ngang. */
function jpegToPdf(jpeg: Uint8Array, width: number, height: number): Blob {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const push = (chunk: string | Uint8Array) => {
    const bytes = typeof chunk === 'string' ? enc.encode(chunk) : chunk;
    parts.push(bytes);
    length += bytes.length;
  };
  const object = (id: number, body: string) => {
    offsets[id] = length;
    push(`${id} 0 obj\n${body}\nendobj\n`);
  };
  const PAGE_W = 841.89;
  const PAGE_H = 595.28;
  const content = `q ${PAGE_W} 0 0 ${PAGE_H} 0 0 cm /Im0 Do Q`;

  push('%PDF-1.4\n');
  object(1, '<< /Type /Catalog /Pages 2 0 R >>');
  object(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  object(
    3,
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`,
  );
  offsets[4] = length;
  push(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`,
  );
  push(jpeg);
  push('\nendstream\nendobj\n');
  object(5, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);

  const xrefAt = length;
  push(`xref\n0 6\n0000000000 65535 f \n`);
  for (let id = 1; id <= 5; id += 1) push(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`);
  push(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF\n`);
  return new Blob(parts as BlobPart[], { type: 'application/pdf' });
}

export async function downloadCertificatePdf(cert: ServerCertificate) {
  const canvas = document.createElement('canvas');
  await renderCertificate(canvas, cert);
  const base64 = canvas.toDataURL('image/jpeg', 0.92).split(',')[1];
  const jpeg = Uint8Array.from(atob(base64), (ch) => ch.charCodeAt(0));
  const url = URL.createObjectURL(jpegToPdf(jpeg, canvas.width, canvas.height));
  const link = document.createElement('a');
  link.href = url;
  link.download = `Chung-nhan-${cert.certId}.pdf`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}
