'use client';

import React, { useEffect, useState } from 'react';
import { DatabaseBackup, RefreshCw } from 'lucide-react';
import { ApiError, adminApi, type SystemHealth } from '../../api/client';
import { CONTEST_PROBLEMS } from '../../data/problems';
import { Badge, Button, Card, CardTitle, EmptyState, Field, Notice, Stat, cx, inputClass } from '../../ui';
import { Select } from '@/components/Select';

interface PendingAction {
  title: string;
  body: React.ReactNode;
  confirmLabel: string;
  danger?: boolean;
  run: (reason: string) => Promise<string>;
}

const REFRESH_MS = 15000;
const errorText = (err: unknown) => (err instanceof ApiError ? err.message : 'Có lỗi chưa rõ nguyên nhân. Bạn thử lại.');
const when = (iso: string) =>
  new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    day: '2-digit',
    month: '2-digit',
  }).format(new Date(iso));
const uptime = (s: number) => (s >= 3600 ? `${Math.floor(s / 3600)} giờ ${Math.floor((s % 3600) / 60)} phút` : `${Math.floor(s / 60)} phút`);
const SENDER: Record<string, string> = {
  console: 'chỉ ghi ra log',
  memory: 'giữ trong bộ nhớ',
  zalo: 'Zalo ZNS',
  smtp: 'SMTP',
};
const QUEUES: { key: keyof SystemHealth['queues']; label: string }[] = [
  { key: 'pendingProofs', label: 'Minh chứng chờ duyệt' },
  { key: 'secondChecks', label: 'Minh chứng cần kiểm tra lần 2' },
  { key: 'openAppeals', label: 'Khiếu nại chờ xử lý' },
  { key: 'pendingConsents', label: 'Phiếu phụ huynh chờ duyệt' },
];

/** Tổ Kỹ thuật theo dõi máy chủ trong đêm thi, sao lưu dữ liệu và tính lại điểm một bài. */
export function SystemTab({ ask, version }: { ask: (action: PendingAction) => void; version: number }) {
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);
  const [problemId, setProblemId] = useState(CONTEST_PROBLEMS[0]?.id ?? '');

  useEffect(() => {
    let alive = true;
    adminApi
      .systemHealth()
      .then((h) => {
        if (!alive) return;
        setHealth(h);
        setError('');
      })
      .catch((err) => alive && setError(errorText(err)));
    const timer = window.setTimeout(() => setTick((n) => n + 1), REFRESH_MS);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [version, tick]);

  const backup = () =>
    ask({
      title: 'Sao lưu dữ liệu ngay?',
      body: 'Toàn bộ cơ sở dữ liệu được ghi thành một tệp nén trên máy chủ. Hệ thống cũng tự sao lưu 2 giờ trước giờ mở đề và 15 phút sau giờ đóng của mỗi đêm thi.',
      confirmLabel: 'Sao lưu',
      run: async (reason) => {
        const { backup: b } = await adminApi.backupNow(reason);
        return `Đã sao lưu ${b.documents} bản ghi (${b.sizeKb} KB).`;
      },
    });

  const problem = CONTEST_PROBLEMS.find((p) => p.id === problemId);
  const rejudge = () =>
    ask({
      title: `Tính lại điểm bài “${problem?.title ?? problemId}”?`,
      body: 'Điểm, số lần sai và thời gian phạt của mọi thí sinh ở bài này được tính lại từ nhật ký bài nộp, theo giờ mở đề hiện tại. Kết quả đúng/sai của từng lần nộp giữ nguyên: chấm lại bằng bộ test mới cần máy chấm cody.ript.vn.',
      confirmLabel: 'Tính lại điểm',
      danger: true,
      run: async (reason) => {
        const r = await adminApi.rejudgeProblem(problemId, reason);
        return `Đã tính lại ${r.submissions} lần nộp của ${r.contestants} thí sinh; ${r.changed} kết quả thay đổi.`;
      },
    });

  const dbOk = health?.database.state === 'connected';
  return (
    <div className="space-y-5">
      {error && <Notice tone="danger">{error}</Notice>}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4" data-testid="system-stats">
        <Stat
          label="Cơ sở dữ liệu"
          value={<span className={dbOk ? undefined : 'text-rose-600'}>{health ? (dbOk ? 'Đang chạy' : 'Mất kết nối') : '…'}</span>}
          hint={health ? `Phản hồi ${health.database.pingMs} ms` : undefined}
        />
        <Stat label="Bài nộp 1 phút qua" value={health?.submissions.lastMinute ?? '…'} hint={health ? `${health.submissions.last5Minutes} bài trong 5 phút` : undefined} />
        <Stat label="Bài nộp 1 giờ qua" value={health?.submissions.lastHour ?? '…'} hint="Chấm tại trình duyệt, không có hàng đợi chấm" />
        <Stat
          label="Máy chủ chạy được"
          value={<span className="text-lg sm:text-xl">{health ? uptime(health.server.uptimeSeconds) : '…'}</span>}
          hint={health ? `Bộ nhớ ${health.server.memoryMb} MB` : undefined}
        />
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        <Card>
          <CardTitle hint={health ? `Cập nhật ${when(health.checkedAt)}, tự làm mới mỗi 15 giây` : undefined}>Hàng đợi</CardTitle>
          <ul className="mt-3 divide-y divide-slate-100">
            {QUEUES.map((q) => {
              const n = health?.queues[q.key] ?? 0;
              return (
                <li key={q.key} className="flex items-center justify-between gap-3 py-2.5 text-sm first:pt-0 last:pb-0">
                  <span className="text-slate-700">{q.label}</span>
                  <Badge tone={n > 0 ? 'warn' : 'neutral'}>{n}</Badge>
                </li>
              );
            })}
          </ul>
          {health && (
            <p className="mt-4 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-500">
              Kênh gửi mã xác thực: {SENDER[health.senders.otp] ?? health.senders.otp}. Kênh gửi email:{' '}
              {SENDER[health.senders.email] ?? health.senders.email}.
            </p>
          )}
        </Card>

        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle>Sao lưu dữ liệu</CardTitle>
            <Button size="sm" onClick={backup} data-testid="system-backup">
              <DatabaseBackup className="h-4 w-4" strokeWidth={1.75} />
              Sao lưu ngay
            </Button>
          </div>
          {health && health.backups.length === 0 ? (
            <EmptyState
              icon={<DatabaseBackup className="h-6 w-6" strokeWidth={1.75} />}
              title="Chưa có bản sao lưu nào"
              description="Bản sao lưu tự động được tạo 2 giờ trước giờ mở đề và 15 phút sau giờ đóng của mỗi đêm thi."
            />
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {health?.backups.slice(0, 6).map((b) => (
                <li key={b.file} data-testid="system-backup-row" className="py-2.5 first:pt-0 last:pb-0">
                  <p className="break-all font-mono text-xs text-slate-700">{b.file}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {when(b.createdAt)} · {b.sizeKb} KB
                  </p>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs leading-relaxed text-slate-500">
            Tệp nằm trên đĩa máy chủ. Khôi phục bằng lệnh <span className="font-mono">npm run restore</span> vào một cơ sở dữ
            liệu trống.
          </p>
        </Card>
      </div>

      <Card>
        <CardTitle>Tính lại điểm một bài thi</CardTitle>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Dùng sau khi đổi giờ mở đề hoặc sửa điểm của bài. Thao tác được ghi vào nhật ký với mã REJUDGE.
        </p>
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <div className="min-w-0 flex-1">
            <Field label="Bài thi" htmlFor="rejudge-problem">
              <Select
                id="rejudge-problem"
                className={cx(inputClass)}
                value={problemId}
                onChange={(e) => setProblemId(e.target.value)}
              >
                {CONTEST_PROBLEMS.map((p) => (
                  <option key={p.id} value={p.id}>
                    Vòng {p.round} · {p.title}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <Button onClick={rejudge} disabled={!problemId} data-testid="system-rejudge">
            <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
            Tính lại điểm
          </Button>
        </div>
      </Card>
    </div>
  );
}
