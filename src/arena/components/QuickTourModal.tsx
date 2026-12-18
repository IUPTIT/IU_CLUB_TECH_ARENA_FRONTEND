'use client';

import React, { useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Compass,
  Cpu,
  FlaskConical,
  Map,
  Trophy,
  X,
} from 'lucide-react';
import { useArena } from '../context/ArenaContext';
import type { AppTab } from '../types';

interface QuickTourModalProps {
  open: boolean;
  onClose: () => void;
}

const TOUR_STEPS: {
  badge: string;
  title: string;
  summary: string;
  bullets: string[];
  targetTab: AppTab;
  targetLabel: string;
  icon: React.FC<{ className?: string; strokeWidth?: number }>;
}[] = [
  {
    badge: 'BƯỚC 1 / 4 · 08 GIÂY',
    title: 'Khám phá Bản đồ 10 Khu vực Trường Thông Minh',
    summary:
      'Mỗi vòng thi (Vòng 1, 2, 3) đều gắn chặt với đúng 10 khu vực cố định: 5 khu UDU (50đ) và 5 khu AIoT (50đ) = 100 điểm Code/vòng.',
    bullets: [
      'Nhấp trực tiếp vào bất kỳ khu vực nào trên bản đồ SVG để nhảy thẳng vào bài tập.',
      'Giải bài mở khóa 15 mảnh manh mối, giải mật mã truyện tranh (+10 XP phụ kiện) và tải Thẻ thành tích PNG.',
    ],
    targetTab: 'map',
    targetLabel: 'Mở Bản đồ Trường Thông Minh',
    icon: Map,
  },
  {
    badge: 'BƯỚC 2 / 4 · 08 GIÂY',
    title: 'Vòng 1: Kéo-Thả Google Blockly sinh mã Python 3 thật',
    summary:
      'Thí sinh lớp 10 làm quen ngay với 4 dạng tương tác: Puzzle ghép cặp 30 giây, Mê cung Robot Byte (giới hạn 6 khối · 4 bản đồ chống hardcode), Drone Cú Đêm 2D và vẽ hình Turtle khớp bóng mờ ≥ 95%.',
    bullets: [
      'Mã Python 3 sinh trực tiếp theo thời gian thực ngay bên dưới vùng kéo-thả.',
      'Có nút Nạp đáp án mẫu giúp Ban Tổ chức kiểm chứng nhanh từng dạng bài.',
    ],
    targetTab: 'round1',
    targetLabel: 'Thử ngay Phòng thi Vòng 1',
    icon: Cpu,
  },
  {
    badge: 'BƯỚC 3 / 4 · 07 GIÂY',
    title: 'Phòng Lab Ôn tập (15 bài) tách biệt Đêm Đấu trường 90 phút',
    summary:
      'Vòng 2 (Săn Bóng Ma 0 Giờ) và Vòng 3 (Đại Chiến Bộ Não) hỗ trợ tô màu cú pháp cho Python 3, C và C++17 cùng hộp Chạy thử Custom Input không tính phạt.',
    bullets: [
      'Hoàn thành ≥ 5 bài Phòng Lab mỗi vòng để đủ điều kiện Giải Chuyên cần Lab & Lan tỏa.',
      'Đêm Đấu trường Vòng 3 có đủ 3 chế độ NTP (Trước 20:00 / Đang thi / Grace 5s), Tự lưu 30s và cảnh báo Single Session.',
    ],
    targetTab: 'round3',
    targetLabel: 'Xem Đêm Đấu trường Vòng 3',
    icon: FlaskConical,
  },
  {
    badge: 'BƯỚC 4 / 4 · 07 GIÂY',
    title: '3 Bảng xếp hạng minh bạch, Cert_ID & Cổng BTC (RBAC)',
    summary:
      'Tách bạch hoàn toàn BXH Vòng (Ri = Code + Share ≤ 110đ), BXH Toàn mùa Top 11 (T ≤ 300đ · thuần Code) và Giải Tập thể Trường THPT (điểm S).',
    bullets: [
      'Lọc nhanh theo Tỉnh/TP, Trường THPT, Khối lớp; tuyệt đối ẩn SĐT, Email, Ngày sinh theo Luật 91/2025/QH15.',
      'Ban Tổ chức có đủ 3 nút duyệt/hủy điểm Lan tỏa, Điều 4 (+6đ), Audit Log và xuất file CSV mở ngay bằng Excel.',
    ],
    targetTab: 'rankings',
    targetLabel: 'Mở BXH & Quản trị BTC',
    icon: Trophy,
  },
];

export const QuickTourModal: React.FC<QuickTourModalProps> = ({ open, onClose }) => {
  const { setActiveTab } = useArena();
  const [stepIdx, setStepIdx] = useState(0);

  if (!open) return null;

  const step = TOUR_STEPS[stepIdx];
  const Icon = step.icon;

  return (
    <div
      role="dialog"
      aria-modal="true"
      data-testid="quick-tour-modal"
      className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
    >
      <div className="bg-white border border-slate-200 rounded-[14px] max-w-xl w-full overflow-hidden shadow-2xl">
        {/* Top Progress Strip */}
        <div className="bg-[#0F2942] text-white px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[8px] bg-teal-500/20 border border-teal-400/40 text-teal-300 flex items-center justify-center">
              <Compass className="w-4 h-4" strokeWidth={1.75} />
            </div>
            <div>
              <div className="text-[11px] font-mono text-teal-300 font-semibold">
                HƯỚNG DẪN NHANH 30 GIÂY · RIPT TECH ARENA
              </div>
              <div className="text-xs text-slate-300">{step.badge}</div>
            </div>
          </div>
          <button
            type="button"
            aria-label="Đóng hướng dẫn nhanh"
            data-testid="quick-tour-close"
            onClick={onClose}
            className="w-8 h-8 rounded-[6px] hover:bg-white/10 flex items-center justify-center text-slate-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step Indicator Bar */}
        <div className="grid grid-cols-4 gap-1 px-5 pt-4">
          {TOUR_STEPS.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Bước ${i + 1}`}
              onClick={() => setStepIdx(i)}
              className={`h-1.5 rounded-full transition-colors ${
                i <= stepIdx ? 'bg-[#0F766E]' : 'bg-slate-200'
              }`}
            />
          ))}
        </div>

        {/* Step Content */}
        <div className="p-5 space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-[10px] bg-[#F0FDFA] border border-teal-200 text-[#0F766E] flex items-center justify-center shrink-0">
              <Icon className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#0F2942] leading-snug">{step.title}</h3>
              <p className="text-sm text-slate-600 mt-1 leading-relaxed">{step.summary}</p>
            </div>
          </div>

          <div className="rounded-[10px] bg-slate-50 border border-slate-200 p-3.5 space-y-2">
            {step.bullets.map((b, idx) => (
              <div key={idx} className="flex items-start gap-2 text-xs text-slate-700 leading-relaxed">
                <span className="w-5 h-5 rounded-full bg-[#0F2942] text-white font-mono text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <span>{b}</span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                setActiveTab(step.targetTab);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[8px] border border-blue-200 bg-[#EFF6FF] hover:bg-blue-100 text-[#1D4ED8] text-xs font-semibold transition-colors"
            >
              {step.targetLabel}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={stepIdx === 0}
                onClick={() => setStepIdx((s) => Math.max(0, s - 1))}
                className="inline-flex items-center gap-1 h-9 px-3 rounded-[8px] border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-xs font-semibold text-[#0F2942]"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Trước
              </button>
              {stepIdx < TOUR_STEPS.length - 1 ? (
                <button
                  type="button"
                  data-testid="quick-tour-next"
                  onClick={() => setStepIdx((s) => Math.min(TOUR_STEPS.length - 1, s + 1))}
                  className="inline-flex items-center gap-1 h-9 px-4 rounded-[8px] bg-[#0F2942] hover:bg-slate-800 text-white text-xs font-semibold"
                >
                  Tiếp theo
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex items-center gap-1 h-9 px-4 rounded-[8px] bg-[#C8102E] hover:bg-[#A60D25] text-white text-xs font-semibold"
                >
                  Bắt đầu trải nghiệm
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
