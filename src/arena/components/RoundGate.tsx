'use client';

import React from 'react';
import Link from 'next/link';
import { CalendarClock, Lock } from 'lucide-react';
import { Net3D } from '@/components/Net3D';
import { apiEnabled } from '../api/client';
import { useArena } from '../context/ArenaContext';
import { type RoundNo, roundInfo, roundStatus, splitDuration, vnTimeLabel } from '../data/schedule';
import { setRoundPreview, useNow, useRoundPreview, useSignedIn } from '../hooks/session';
import { Badge, Card, EmptyState, Page, buttonClass } from '../ui';

/** Màn chỉ dành cho thí sinh đã có hồ sơ. Chưa có thì mời đăng ký thay vì mở màn. */
export function RequireContestant({ children }: { children: React.ReactNode }) {
  const signedIn = useSignedIn();
  if (signedIn) return <>{children}</>;
  return (
    <Page>
      <Card className="mx-auto mt-6 max-w-xl">
        <EmptyState
          icon={<Lock className="h-6 w-6" strokeWidth={1.75} />}
          title="Bạn cần có hồ sơ dự thi"
          description="Đăng nhập bằng số Zalo đã đăng ký để mở Tổng quan, Bản đồ và các phòng thi."
          action={
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Link href="/dang-nhap" className={buttonClass('primary')}>
                Đăng nhập
              </Link>
              <Link href="/dang-ky" className={buttonClass('outline')}>
                Đăng ký dự thi
              </Link>
            </div>
          }
        />
      </Card>
    </Page>
  );
}

const TILE_LABELS = ['ngày', 'giờ', 'phút', 'giây'] as const;

export function Countdown({ ms, rgb }: { ms: number; rgb?: string }) {
  const d = splitDuration(ms);
  const values = [d.days, d.hours, d.minutes, d.seconds];
  return (
    <div className="fx-count" role="timer" aria-label={`Còn ${d.days} ngày ${d.hours} giờ ${d.minutes} phút`}>
      {values.map((v, i) => (
        <div key={TILE_LABELS[i]} className="fx-count-tile" style={rgb ? ({ '--glow': rgb } as React.CSSProperties) : undefined}>
          <span className="font-mono text-2xl font-bold tabular-nums text-[#0F2942] sm:text-4xl">
            {String(v).padStart(2, '0')}
          </span>
          <span className="text-[11px] font-medium text-slate-500">{TILE_LABELS[i]}</span>
        </div>
      ))}
    </div>
  );
}

/**
 * Cổng của từng vòng: trước giờ mở chỉ hiện ngày giờ và đồng hồ đếm ngược, tới giờ mới vào phòng thi.
 * Sau khi vòng kết thúc, phòng vẫn mở để xem lại và luyện tập. Ban Tổ chức vào được mọi lúc.
 */
export function RoundGate({ round, children }: { round: RoundNo; children: React.ReactNode }) {
  const { state } = useArena();
  const now = useNow();
  const preview = useRoundPreview();
  const info = roundInfo(round);

  if (now === 0) return null;
  if (roundStatus(info, now) !== 'upcoming' || preview || state.role === 'admin') return <>{children}</>;

  return (
    <Page>
      <section className="fx-lock arena-card relative isolate overflow-hidden rounded-3xl border border-slate-200 bg-white px-5 py-12 text-center sm:px-10 sm:py-16">
        <Net3D variant={info.solid} color={info.rgb} className="fx-lock-solid" />
        <Badge tone="warn">Chưa mở</Badge>
        <h1 className="mt-4 text-3xl font-extrabold tracking-[-0.03em] text-[#0F2942] sm:text-5xl">
          Vòng {info.no} · {info.name}
        </h1>
        <p className="mx-auto mt-3 flex max-w-xl items-center justify-center gap-2 text-sm text-slate-600 sm:text-base">
          <CalendarClock className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          Phòng thi mở lúc {vnTimeLabel(info.startMs)} {info.dateLabel}, đóng nộp bài lúc {vnTimeLabel(info.endMs)}.
        </p>
        <div className="mt-8 flex justify-center">
          <Countdown ms={info.startMs - now} rgb={info.rgb} />
        </div>
        <p className="mx-auto mt-8 max-w-lg text-sm leading-relaxed text-slate-500">
          Trong lúc chờ, bạn mở Bản đồ để làm quen 10 khu của trường và giải mật mã trong truyện tranh.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <Link href="/tong-quan" className={buttonClass('primary')}>
            Về Tổng quan
          </Link>
          <Link href="/ban-do" className={buttonClass('outline')}>
            Mở Bản đồ
          </Link>
        </div>
        {!apiEnabled && (
        <button
          type="button"
          data-testid="round-preview-btn"
          onClick={() => setRoundPreview(true)}
          className="mt-6 text-xs font-medium text-slate-500 underline underline-offset-4 hover:text-[#0F2942]"
        >
          Xem trước phòng thi với dữ liệu mẫu (bản dựng thử)
        </button>
        )}
      </section>
    </Page>
  );
}
