'use client';

// Mảnh dùng chung cho màn Xếp hạng và màn Ban Tổ chức: nhãn, khung bảng, badge trạng thái.
import React from 'react';
import { Badge, cx, type Tone } from '../../ui';
import type { AppealTicket, OutreachSubmission, RoundNumber } from '../../types';

export const REGION_LABEL: Record<string, string> = {
  BAC: 'Miền Bắc',
  TRUNG: 'Miền Trung',
  NAM: 'Miền Nam',
};

export const ROUNDS: RoundNumber[] = [1, 2, 3];

export const ROUND_NAME: Record<RoundNumber, string> = {
  1: 'Vòng 1 — Thắp Sáng Sân Trường',
  2: 'Vòng 2 — Săn Bóng Ma 0 Giờ',
  3: 'Vòng 3 — Đại Chiến Bộ Não',
};

export const OUTREACH_TYPE_LABEL: Record<OutreachSubmission['type'], string> = {
  SHARE_5: 'Chia sẻ bài chính thức · 5 điểm',
  VIEWPOINT_10: 'Góc nhìn của tôi · 10 điểm',
};

const OUTREACH_STATUS: Record<OutreachSubmission['status'], { label: string; tone: Tone }> = {
  PENDING: { label: 'Chờ duyệt', tone: 'warn' },
  APPROVED: { label: 'Đã duyệt', tone: 'success' },
  REJECTED: { label: 'Từ chối', tone: 'danger' },
  REVOKED: { label: 'Đã hủy điểm', tone: 'neutral' },
};

export function OutreachStatusBadge({ status }: { status: OutreachSubmission['status'] }) {
  const s = OUTREACH_STATUS[status];
  return <Badge tone={s.tone}>{s.label}</Badge>;
}

export const APPEAL_CATEGORY_LABEL: Record<AppealTicket['category'], string> = {
  SCORE: 'Điểm bài thi',
  OUTREACH: 'Điểm lan tỏa',
  TECHNICAL: 'Sự cố kỹ thuật',
};

export function AppealStatusBadge({ resolved }: { resolved: boolean }) {
  return <Badge tone={resolved ? 'success' : 'warn'}>{resolved ? 'Đã trả lời' : 'Đang xử lý'}</Badge>;
}

/* ---------- Bảng ---------- */

/** Card chứa bảng: không đệm trong, bảng tự cuộn ngang trong khung của nó. */
export function TableCard({
  title,
  hint,
  children,
  footer,
}: {
  title: React.ReactNode;
  hint?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 px-4 py-3.5 sm:px-5">
        <h2 className="text-base font-bold text-[#0F2942]">{title}</h2>
        {hint && <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">{hint}</div>}
      </div>
      {children}
      {footer && (
        <div className="border-t border-slate-100 px-4 py-3 text-xs leading-relaxed text-slate-500 sm:px-5">
          {footer}
        </div>
      )}
    </section>
  );
}

export function TableScroll({
  children,
  minWidth,
  className,
}: {
  children: React.ReactNode;
  minWidth: number;
  className?: string;
}) {
  return (
    <div className={cx('overflow-x-auto border-t border-slate-100', className)}>
      <table className="w-full border-collapse text-left text-sm" style={{ minWidth }}>
        {children}
      </table>
    </div>
  );
}

export const thClass = 'whitespace-nowrap px-3 py-2.5 text-xs font-medium text-slate-500 first:pl-4 last:pr-4 sm:first:pl-5 sm:last:pr-5';
export const tdClass = 'px-3 py-3 align-top first:pl-4 last:pr-4 sm:first:pl-5 sm:last:pr-5';
export const numClass = 'whitespace-nowrap text-right font-mono tabular-nums';
export const rowClass = (highlight?: boolean) =>
  cx('border-t border-slate-100', highlight ? 'bg-blue-50/60' : 'hover:bg-slate-50/70');

/** Trước đây gắn nhãn "Dữ liệu mẫu" lên bảng. Bảng không còn dữ liệu mẫu nên không hiện gì. */
export const SampleNote = () => null;

/** Ô nhập nhiều dòng: như inputClass nhưng không khóa chiều cao. */
export const textareaClass =
  'w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm leading-relaxed text-[#0F2942] ' +
  'placeholder:text-slate-400 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/10 ' +
  'disabled:bg-slate-50 disabled:text-slate-500';
