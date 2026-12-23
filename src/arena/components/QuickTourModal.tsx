'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, ChevronLeft, ChevronRight, LayoutDashboard, Map, Timer, Trophy, X } from 'lucide-react';
import { Net3D } from '@/components/Net3D';
import { buttonClass, cx } from '../ui';

interface QuickTourModalProps {
  open: boolean;
  onClose: () => void;
}

const TOUR_STEPS: {
  title: string;
  summary: string;
  bullets: string[];
  href: string;
  linkLabel: string;
  icon: React.FC<{ className?: string; strokeWidth?: number }>;
  solid: 'cube' | 'octa' | 'ico' | 'globe';
  rgb: string;
}[] = [
  {
    title: 'Tổng quan: ba vòng, ba tối Chủ nhật',
    summary: 'Trang Tổng quan cho biết vòng nào sắp mở và còn bao lâu. Tới giờ của vòng nào thì phòng thi của vòng đó mới mở.',
    bullets: [
      'Vòng 1 ngày 17/01, Vòng 2 ngày 31/01, Vòng 3 ngày 28/02/2027, đều từ 20:00 đến 21:30.',
      'Lỡ một vòng bạn vẫn thi được các vòng sau. Không ai bị loại sau mỗi vòng.',
    ],
    href: '/tong-quan',
    linkLabel: 'Mở Tổng quan',
    icon: LayoutDashboard,
    solid: 'cube',
    rgb: '92, 200, 255',
  },
  {
    title: 'Bản đồ: 10 khu của Trường Thông Minh',
    summary: 'Mỗi vòng có 10 bài, mỗi bài gắn với một khu: 5 khu nhánh UDU và 5 khu nhánh AIoT. Giải đúng bài ở khu nào thì khu đó sáng lên.',
    bullets: [
      'Bấm vào một khu trên bản đồ để mở bài của khu đó.',
      'Mỗi bài mới giải đúng cho bạn một mảnh manh mối. Đủ 15 mảnh thì xem được đoạn kết.',
    ],
    href: '/ban-do',
    linkLabel: 'Mở Bản đồ',
    icon: Map,
    solid: 'globe',
    rgb: '45, 212, 191',
  },
  {
    title: 'Phòng thi: 90 phút, một đồng hồ chung',
    summary: 'Cả nước thi cùng lúc. Mỗi vòng 100 điểm: 4 bài 6 điểm, 4 bài 10 điểm và 2 bài 18 điểm. Bạn giải theo thứ tự nào cũng được.',
    bullets: [
      'Một bài chỉ có điểm khi đúng hết các bộ kiểm thử. Bài làm tự lưu mỗi 30 giây.',
      'Trong giờ thi mỗi tài khoản chỉ mở được một phiên. Đăng nhập ở máy khác thì phiên cũ bị thoát.',
    ],
    href: '/tong-quan',
    linkLabel: 'Xem lịch mở phòng thi',
    icon: Timer,
    solid: 'octa',
    rgb: '255, 107, 129',
  },
  {
    title: 'Xếp hạng và 92 giải thưởng',
    summary: 'Có bảng của từng vòng, bảng toàn mùa cộng điểm ba vòng, và bảng trường. Tổng giải thưởng 52.000.000 VNĐ.',
    bullets: [
      'Bảng chỉ hiện biệt danh (hoặc mã dự thi), trường và khối lớp. Họ tên, số điện thoại, email và ngày sinh không hiện.',
      'Bằng điểm thì ai có thời gian phạt ít hơn xếp trên.',
    ],
    href: '/bang-xep-hang',
    linkLabel: 'Xem bảng xếp hạng',
    icon: Trophy,
    solid: 'ico',
    rgb: '255, 194, 51',
  },
];

export const QuickTourModal: React.FC<QuickTourModalProps> = ({ open, onClose }) => {
  const router = useRouter();
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setStepIdx((s) => Math.min(TOUR_STEPS.length - 1, s + 1));
      if (e.key === 'ArrowLeft') setStepIdx((s) => Math.max(0, s - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const step = TOUR_STEPS[stepIdx];
  const Icon = step.icon;
  const last = stepIdx === TOUR_STEPS.length - 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-tour-title"
      data-testid="quick-tour-modal"
      className="arena-overlay fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="tour-panel arena-dialog relative isolate w-full max-w-xl overflow-hidden rounded-3xl border border-slate-200 bg-white"
        style={{ '--glow': step.rgb } as React.CSSProperties}
      >
        <Net3D key={step.solid} variant={step.solid} count={120} color={step.rgb} className="tour-solid" />

        <div className="flex items-center justify-between gap-3 px-6 pt-5">
          <p className="text-xs font-semibold text-slate-500">
            Hướng dẫn nhanh · <span className="font-mono tabular-nums">{stepIdx + 1}/{TOUR_STEPS.length}</span>
          </p>
          <button
            type="button"
            aria-label="Đóng hướng dẫn nhanh"
            data-testid="quick-tour-close"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-[#0F2942]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1.5 px-6 pt-3">
          {TOUR_STEPS.map((s, i) => (
            <button
              key={s.title}
              type="button"
              aria-label={`Bước ${i + 1}: ${s.title}`}
              aria-current={i === stepIdx ? 'step' : undefined}
              onClick={() => setStepIdx(i)}
              className={cx('tour-seg h-1.5 rounded-full', i <= stepIdx && 'is-on')}
            />
          ))}
        </div>

        <div key={stepIdx} className="tour-step space-y-5 px-6 pb-6 pt-6">
          <div className="tour-icon flex h-12 w-12 items-center justify-center rounded-2xl">
            <Icon className="h-6 w-6" strokeWidth={1.75} />
          </div>
          <div>
            <h3 id="quick-tour-title" className="max-w-[26ch] text-2xl font-extrabold leading-tight tracking-[-0.02em] text-[#0F2942]">
              {step.title}
            </h3>
            <p className="mt-2 max-w-[52ch] text-sm leading-relaxed text-slate-600">{step.summary}</p>
          </div>

          <ul className="space-y-2.5">
            {step.bullets.map((b) => (
              <li key={b} className="flex items-start gap-3 text-sm leading-relaxed text-slate-700">
                <span className="tour-dot mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full" aria-hidden="true" />
                <span>{b}</span>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-5">
            <button
              type="button"
              onClick={() => {
                router.push(step.href);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F2942] underline-offset-4 hover:underline"
            >
              {step.linkLabel}
              <ArrowRight className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={stepIdx === 0}
                onClick={() => setStepIdx((s) => Math.max(0, s - 1))}
                className={buttonClass('outline', 'sm')}
              >
                <ChevronLeft className="h-4 w-4" />
                Trước
              </button>
              {last ? (
                <button type="button" onClick={onClose} className={buttonClass('primary', 'sm')}>
                  Bắt đầu
                </button>
              ) : (
                <button
                  type="button"
                  data-testid="quick-tour-next"
                  onClick={() => setStepIdx((s) => s + 1)}
                  className={buttonClass('primary', 'sm')}
                >
                  Tiếp theo
                  <ChevronRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
