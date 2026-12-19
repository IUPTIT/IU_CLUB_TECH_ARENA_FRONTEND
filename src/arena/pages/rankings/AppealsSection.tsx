'use client';

import React, { useState } from 'react';
import { Clock, Inbox } from 'lucide-react';
import { useArena } from '../../context/ArenaContext';
import type { AppealTicket, RoundNumber } from '../../types';
import { Button, Card, CardTitle, EmptyState, Field, Notice, inputClass } from '../../ui';
import { APPEAL_CATEGORY_LABEL, AppealStatusBadge, ROUNDS, textareaClass } from './parts';
import { Select } from '@/components/Select';

export const AppealsSection: React.FC = () => {
  const { state, submitAppeal } = useArena();

  // Appeal 48h Form
  const [appealRound, setAppealRound] = useState<RoundNumber>(1);
  const [appealCategory, setAppealCategory] = useState<AppealTicket['category']>('SCORE');
  const [appealReason, setAppealReason] = useState('');
  const [appealSent, setAppealSent] = useState(false);
  const [appealError, setAppealError] = useState('');
  const [sending, setSending] = useState(false);

  const handleSubmitAppeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appealReason.trim() || sending) return;
    setSending(true);
    setAppealError('');
    setAppealSent(false);
    const res = await submitAppeal(appealRound, appealCategory, appealReason.trim());
    setSending(false);
    if (!res.ok) {
      setAppealError(res.error ?? 'Không gửi được khiếu nại.');
      return;
    }
    setAppealReason('');
    setAppealSent(true);
  };

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
      <Card className="min-w-0 lg:col-span-7">
        <form onSubmit={handleSubmitAppeal} className="space-y-4">
          <CardTitle>Gửi khiếu nại kết quả</CardTitle>

          <Notice icon={<Clock className="h-4 w-4" strokeWidth={1.75} />}>
            Bạn có 48 giờ kể từ lúc công bố kết quả tạm thời để gửi khiếu nại. Ban Tổ chức trả lời
            trong 2 ngày làm việc; người trả lời khác với người chấm lần đầu.
          </Notice>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Vòng thi" htmlFor="appeal-round">
              <Select
                id="appeal-round"
                value={appealRound}
                onChange={(e) => setAppealRound(Number(e.target.value) as RoundNumber)}
                className={inputClass}
              >
                {ROUNDS.map((r) => (
                  <option key={r} value={r}>
                    Vòng {r}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Khiếu nại về" htmlFor="appeal-category">
              <Select
                id="appeal-category"
                value={appealCategory}
                onChange={(e) => setAppealCategory(e.target.value as AppealTicket['category'])}
                className={inputClass}
              >
                <option value="SCORE">Điểm bài thi, bộ test</option>
                <option value="OUTREACH">Điểm lan tỏa, kết quả duyệt bài</option>
                <option value="TECHNICAL">Sự cố kỹ thuật khi thi</option>
              </Select>
            </Field>
          </div>

          <Field
            label="Nội dung"
            htmlFor="appeal-reason"
            required
            hint="Ghi rõ tên bài, thời điểm nộp hoặc đường dẫn cần đối chiếu."
          >
            <textarea
              id="appeal-reason"
              rows={4}
              required
              value={appealReason}
              onChange={(e) => setAppealReason(e.target.value)}
              placeholder="Ví dụ: bài Trạm điện, nộp lúc 20:47, kết quả báo sai ở test 3..."
              className={textareaClass}
            />
          </Field>

          {appealError && (
            <div data-testid="appeal-error">
              <Notice tone="danger">{appealError}</Notice>
            </div>
          )}
          {appealSent && (
            <Notice tone="success">
              Đã nhận khiếu nại của bạn. Bạn theo dõi kết quả ở danh sách bên cạnh.
            </Notice>
          )}

          <Button type="submit" variant="primary" disabled={sending} data-testid="appeal-submit">
            Gửi khiếu nại
          </Button>
        </form>
      </Card>

      <Card className="min-w-0 lg:col-span-5">
        <CardTitle hint={state.appeals.length > 0 ? `${state.appeals.length} phiếu` : undefined}>
          Khiếu nại của bạn
        </CardTitle>
        {state.appeals.length === 0 ? (
          <EmptyState
            icon={<Inbox className="h-6 w-6" strokeWidth={1.75} />}
            title="Bạn chưa gửi khiếu nại nào"
            description="Phiếu đã gửi sẽ hiện ở đây cùng trạng thái xử lý."
          />
        ) : (
          <ul className="mt-3 divide-y divide-slate-100">
            {state.appeals.map((a) => (
              <li key={a.id} className="space-y-1.5 py-3 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#0F2942]">
                    <span className="font-mono">{a.id}</span> · Vòng {a.round} ·{' '}
                    {APPEAL_CATEGORY_LABEL[a.category]}
                  </span>
                  <AppealStatusBadge resolved={a.status === 'RESOLVED'} />
                </div>
                <p className="text-sm leading-relaxed text-slate-700">{a.reason}</p>
                <p className="text-xs text-slate-500">
                  Gửi lúc <span className="font-mono tabular-nums">{a.createdAt}</span>
                </p>
                {a.response && (
                  <p className="text-xs leading-relaxed text-slate-600">
                    Trả lời của Ban Tổ chức: {a.response}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
};
