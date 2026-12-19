'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CalendarClock, Map as MapIcon, Trophy, UserRound } from 'lucide-react';
import { Net3D } from '@/components/Net3D';
import { ApiError, api, apiEnabled } from '../api/client';
import { useArena } from '../context/ArenaContext';
import { Countdown } from '../components/RoundGate';
import { ROUND_LIST, type RoundInfo, type RoundStatus, roundStatus, splitDuration, vnTimeLabel } from '../data/schedule';
import { useNow } from '../hooks/session';
import { Badge, Button, Card, CardTitle, Notice, Page, PageHeader, Stat, buttonClass, cx } from '../ui';

const STATUS_BADGE: Record<RoundStatus, { tone: 'warn' | 'success' | 'neutral'; label: string }> = {
  upcoming: { tone: 'warn', label: 'Chưa mở' },
  live: { tone: 'success', label: 'Đang thi' },
  ended: { tone: 'neutral', label: 'Đã kết thúc' },
};

function waitLabel(ms: number) {
  const d = splitDuration(ms);
  if (d.days > 0) return `Mở sau ${d.days} ngày ${d.hours} giờ`;
  if (d.hours > 0) return `Mở sau ${d.hours} giờ ${d.minutes} phút`;
  return `Mở sau ${d.minutes} phút ${d.seconds} giây`;
}

function RoundCard({ info, now }: { info: RoundInfo; now: number }) {
  const status = roundStatus(info, now);
  const badge = STATUS_BADGE[status];
  return (
    <article
      data-testid={`round-card-${info.no}`}
      className={cx('arena-card fx-tilt flex flex-col rounded-3xl border border-slate-200 bg-white p-5', status === 'live' && 'is-live')}
      style={{ '--glow': info.rgb } as React.CSSProperties}
    >
      <div className="fx-pop-2 relative h-36">
        <Net3D variant={info.solid} color={info.rgb} className="absolute inset-0 h-full w-full" />
      </div>
      <div className="fx-pop flex items-center justify-between gap-2">
        <span className="font-mono text-xs font-semibold tabular-nums text-slate-500">VÒNG {info.no}</span>
        <Badge tone={badge.tone}>{badge.label}</Badge>
      </div>
      <h2 className="fx-pop mt-2 text-xl font-extrabold tracking-[-0.02em] text-[#0F2942]">{info.name}</h2>
      <p className="mt-1 text-sm text-slate-600">{info.kind} · 10 bài · 100 điểm</p>
      <p className="mt-3 flex items-center gap-2 text-sm text-slate-600">
        <CalendarClock className="h-4 w-4 shrink-0" strokeWidth={1.75} />
        {vnTimeLabel(info.startMs)}–{vnTimeLabel(info.endMs)} {info.dateLabel}
      </p>
      <div className="fx-pop mt-5 flex flex-1 items-end">
        {status === 'live' && (
          <Link href={info.href} className={cx(buttonClass('accent'), 'w-full')}>
            Vào phòng thi <ArrowRight className="h-4 w-4" strokeWidth={2} />
          </Link>
        )}
        {status === 'ended' && (
          <Link href={info.href} className={cx(buttonClass('outline'), 'w-full')}>
            Xem lại và luyện tập
          </Link>
        )}
        {status === 'upcoming' && (
          <Link href={info.href} className={cx(buttonClass('outline'), 'w-full')}>
            {waitLabel(info.startMs - now)}
          </Link>
        )}
      </div>
    </article>
  );
}

const CHANNEL_LABEL = { zalo: 'Zalo', email: 'email' } as const;

/** Nút xin gửi lại đường dẫn đồng ý cho phụ huynh, kèm câu báo kết quả thật của lần gửi. */
function ConsentResend() {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const send = async () => {
    setBusy(true);
    try {
      const { channels } = await api.resendConsent();
      setResult(
        channels.length > 0
          ? { ok: true, text: `Đã gửi lại đường dẫn qua ${channels.map((c) => CHANNEL_LABEL[c]).join(' và ')} của phụ huynh. Đường dẫn cũ không còn dùng được.` }
          : { ok: false, text: 'Chưa gửi được: hệ thống chưa có kênh nào tới được phụ huynh của bạn. Bạn nhắn Zalo OA của cuộc thi để Ban Tổ chức hỗ trợ xác nhận.' },
      );
    } catch (err) {
      setResult({ ok: false, text: err instanceof ApiError ? err.message : 'Chưa gửi được. Bạn thử lại sau.' });
    } finally {
      setBusy(false);
    }
  };
  return (
    <span className="mt-3 flex flex-wrap items-center gap-3">
      <Button size="sm" onClick={send} disabled={busy} data-testid="consent-resend">
        {busy ? 'Đang gửi…' : 'Gửi lại đường dẫn cho phụ huynh'}
      </Button>
      {result && (
        <span role="status" data-testid="consent-resend-result" className={result.ok ? 'text-emerald-700' : 'text-rose-700'}>
          {result.text}
        </span>
      )}
    </span>
  );
}

/** Trang đầu của thí sinh sau khi đăng nhập: việc sắp tới và ba vòng thi, mỗi vòng mở vào một ngày riêng. */
export const DashboardPage: React.FC = () => {
  const { state, cluesCount, currentUserSeasonT, litZones } = useArena();
  const now = useNow();
  const { profile } = state;
  const name = profile.nickname || profile.fullName.split(' ').pop() || 'bạn';
  const waitingParent = profile.consentStatus === 'pending' || profile.consentStatus === 'rejected' || profile.ageStatus === 'PENDING_PARENT_CONSENT';

  const next = ROUND_LIST.find((r) => roundStatus(r, now) !== 'ended');
  const nextStatus = next ? roundStatus(next, now) : null;

  return (
    <Page className="fx-rise">
      <PageHeader
        title={`Chào ${name}`}
        description="Ba vòng thi mở vào ba tối Chủ nhật khác nhau. Tới giờ của vòng nào thì phòng thi của vòng đó mới mở."
        actions={
          <Link href="/dang-ky" className={buttonClass('outline', 'sm')}>
            <UserRound className="h-4 w-4" strokeWidth={1.75} />
            Hồ sơ của tôi
          </Link>
        }
      />

      {waitingParent && (
        <Notice tone="warn" title="Hồ sơ đang chờ phụ huynh xác nhận">
          Bạn chưa vào thi được cho tới khi phụ huynh bấm đồng ý trong đường dẫn gửi tới Zalo hoặc email của phụ huynh.
          {apiEnabled && profile.consentStatus === 'pending' && <ConsentResend />}
        </Notice>
      )}

      {now > 0 && next && (
        <Card className="fx-next relative isolate overflow-hidden" style={{ '--glow': next.rgb } as React.CSSProperties}>
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-500">
                {nextStatus === 'live' ? 'ĐANG DIỄN RA' : 'SẮP TỚI'}
              </p>
              <h2 className="mt-1 text-2xl font-extrabold tracking-[-0.02em] text-[#0F2942] sm:text-3xl">
                Vòng {next.no} · {next.name}
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                {nextStatus === 'live'
                  ? next.gateLocked
                    ? 'Ban Tổ chức đang tạm khóa cổng nộp bài. Bạn giữ nguyên trang và chờ thông báo.'
                    : `Phòng thi đang mở, đóng nộp bài lúc ${vnTimeLabel(next.endMs)} ${next.dateLabel}.`
                  : `Phòng thi mở lúc ${vnTimeLabel(next.startMs)} ${next.dateLabel}.`}
              </p>
              {nextStatus === 'live' && (
                <Link href={next.href} className={cx(buttonClass('accent'), 'mt-4')}>
                  Vào phòng thi <ArrowRight className="h-4 w-4" strokeWidth={2} />
                </Link>
              )}
            </div>
            <Countdown ms={(nextStatus === 'live' ? next.endMs : next.startMs) - now} rgb={next.rgb} />
          </div>
        </Card>
      )}
      {now > 0 && !next && (
        <Notice tone="success" title="Ba vòng thi đã kết thúc">
          Kết quả toàn mùa công bố Chủ nhật 07/03/2027 trên Bảng xếp hạng. Các phòng thi vẫn mở để bạn luyện tập.
        </Notice>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        {ROUND_LIST.map((info) => (
          <RoundCard key={info.no} info={info} now={now} />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat label="Điểm toàn mùa" value={`${currentUserSeasonT}/300`} hint="Cộng điểm ba vòng" />
        <Stat label="Khu đã sáng" value={`${litZones.length}/10`} hint="Mỗi bài giải đúng thắp một khu" />
        <Stat label="Mảnh manh mối" value={`${cluesCount}/15`} hint="Thu đủ để xem đoạn kết" />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardTitle icon={<MapIcon className="h-4 w-4 text-slate-500" strokeWidth={1.75} />}>Bản đồ Trường Thông Minh</CardTitle>
          <p className="mt-2 text-sm text-slate-600">Xem 10 khu của trường, đọc truyện tranh và giải mật mã. Mở mọi lúc.</p>
          <Link href="/ban-do" className={cx(buttonClass('outline'), 'mt-4')}>
            Mở Bản đồ
          </Link>
        </Card>
        <Card>
          <CardTitle icon={<Trophy className="h-4 w-4 text-slate-500" strokeWidth={1.75} />}>Bảng xếp hạng</CardTitle>
          <p className="mt-2 text-sm text-slate-600">Bảng từng vòng, bảng toàn mùa và bảng trường. 92 giải, tổng 52.000.000 VNĐ.</p>
          <Link href="/bang-xep-hang" className={cx(buttonClass('outline'), 'mt-4')}>
            Xem bảng xếp hạng
          </Link>
        </Card>
      </div>
    </Page>
  );
};
