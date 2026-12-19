'use client';

import React, { useEffect, useState } from 'react';
import { History } from 'lucide-react';
import { api, apiEnabled, getSessionToken, type ServerSubmission, type SubmitMode } from '../api/client';
import { useArena } from '../context/ArenaContext';
import { Badge, Card, CardTitle, type Tone } from '../ui';

const VERDICT: Record<ServerSubmission['verdict'], { label: string; tone: Tone }> = {
  AC: { label: 'Đúng', tone: 'success' },
  WA: { label: 'Sai kết quả', tone: 'danger' },
  TLE: { label: 'Quá thời gian', tone: 'warn' },
  CE: { label: 'Lỗi biên dịch', tone: 'warn' },
  RE: { label: 'Lỗi khi chạy', tone: 'danger' },
};
const LANGUAGE: Record<ServerSubmission['language'], string> = {
  BLOCKLY_PY: 'Khối lệnh',
  PYTHON3: 'Python 3',
  C: 'C',
  CPP17: 'C++17',
};
const when = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

/** 20 lần nộp gần nhất của mình cho một bài, đọc từ máy chủ. Chỉ hiện khi đã đăng nhập và có máy chủ. */
export function SubmissionHistory({ problemId, mode }: { problemId: string; mode: SubmitMode }) {
  const { submissionTick, state } = useArena();
  const [rows, setRows] = useState<ServerSubmission[] | null>(null);
  const signedIn = apiEnabled && state.profile.isRegistered;

  useEffect(() => {
    if (!signedIn || !getSessionToken()) return;
    let alive = true;
    api
      .submissions(problemId, mode)
      .then(({ submissions }) => alive && setRows(submissions))
      .catch(() => alive && setRows([]));
    return () => {
      alive = false;
    };
  }, [problemId, mode, submissionTick, signedIn]);

  if (!signedIn || rows === null) return null;

  return (
    <Card data-testid="submission-history">
      <CardTitle icon={<History className="h-4 w-4" strokeWidth={1.75} />}>Lịch sử nộp bài này</CardTitle>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">Bạn chưa nộp lần nào cho bài này.</p>
      ) : (
        <ul className="mt-3 divide-y divide-slate-100">
          {rows.map((r) => (
            <li key={r.id} data-testid="submission-row" className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 text-sm">
              <span className="font-mono text-xs tabular-nums text-slate-500">{when.format(new Date(r.submittedAt))}</span>
              <Badge tone={VERDICT[r.verdict].tone}>{VERDICT[r.verdict].label}</Badge>
              <span className="text-slate-600">{LANGUAGE[r.language]}</span>
              {mode === 'CONTEST' && r.verdict === 'AC' && r.score > 0 && (
                <span className="ml-auto font-mono text-xs tabular-nums text-slate-600">
                  +{r.score} điểm · phạt {r.penaltyMinutes} phút
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
