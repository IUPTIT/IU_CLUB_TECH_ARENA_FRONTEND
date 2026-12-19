'use client';

import React, { useState } from 'react';
import { ImageUp, Inbox, Send } from 'lucide-react';
import { apiEnabled } from '../../api/client';
import { useArena } from '../../context/ArenaContext';
import type { RoundNumber } from '../../types';
import { Button, Card, CardTitle, EmptyState, Field, Notice, buttonClass, cx, inputClass } from '../../ui';
import { OUTREACH_TYPE_LABEL, OutreachStatusBadge, ROUNDS, ROUND_NAME, textareaClass } from './parts';
import { Select } from '@/components/Select';

export const OutreachSection: React.FC = () => {
  const { state, submitOutreach, currentUserShareScoreByRound } = useArena();

  // Outreach Submit Form
  const [outRound, setOutRound] = useState<RoundNumber>(1);
  const [outType, setOutType] = useState<'SHARE_5' | 'VIEWPOINT_10'>('SHARE_5');
  const [outUrl, setOutUrl] = useState(apiEnabled ? '' : 'https://facebook.com/posts/ript-arena-2027-demo');
  const [outCaption, setOutCaption] = useState(
    `Vừa hoàn thành thử thách Giải cứu Trường Thông Minh RIPT Tech Arena 2026–2027! Mã dự thi: ${state.profile.shareCode}`
  );
  const [outProofFile, setOutProofFile] = useState(apiEnabled ? '' : 'anh_chup_cong_khai.png');
  const [outFile, setOutFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const [outFeedback, setOutFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const handleSubmitOutreach = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending) return;
    setSending(true);
    const res = await submitOutreach({
      imageFile: outFile,
      round: outRound,
      type: outType,
      url: outUrl,
      captionOrEssay: outCaption,
      imageProofName: outProofFile,
    });
    if (!res.ok) {
      setOutFeedback({ ok: false, msg: res.error ?? 'Không thể nộp minh chứng.' });
    } else {
      setOutFeedback({
        ok: true,
        msg: 'Đã gửi minh chứng. Ban Tổ chức duyệt trong 3 ngày làm việc; điểm được cộng vào Bảng Vòng sau khi duyệt.',
      });
      setOutUrl(apiEnabled ? '' : `https://facebook.com/posts/ript-arena-2027-${Date.now().toString().slice(-4)}`);
      if (apiEnabled) {
        setOutFile(null);
        setOutProofFile('');
      }
    }
    setSending(false);
  };

  const mySubmissions = state.outreachQueue.filter((o) => o.contestantId === state.profile.id);
  const wordCount = outCaption.trim().split(/\s+/).filter(Boolean).length;

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
      <Card className="min-w-0 lg:col-span-7">
        <form onSubmit={handleSubmitOutreach} className="space-y-4">
          <CardTitle
            hint={
              <span className="font-mono tabular-nums">
                Vòng {outRound}: {currentUserShareScoreByRound[outRound]}/10 điểm
              </span>
            }
          >
            Nộp minh chứng lan tỏa
          </CardTitle>
          <p className="text-sm leading-relaxed text-slate-600">
            Mã dự thi của bạn là{' '}
            <code className="font-mono font-semibold text-[#0F2942]">{state.profile.shareCode}</code>.
            Điểm lan tỏa chỉ cộng vào Bảng Vòng, không cộng vào Bảng Toàn mùa.
          </p>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Vòng thi" htmlFor="out-round">
              <Select
                id="out-round"
                value={outRound}
                onChange={(e) => setOutRound(Number(e.target.value) as RoundNumber)}
                className={inputClass}
              >
                {ROUNDS.map((r) => (
                  <option key={r} value={r}>
                    {ROUND_NAME[r]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Loại bài" htmlFor="out-type">
              <Select
                id="out-type"
                value={outType}
                onChange={(e) => setOutType(e.target.value as 'SHARE_5' | 'VIEWPOINT_10')}
                className={inputClass}
              >
                <option value="SHARE_5">Chia sẻ bài chính thức kèm mã dự thi (5 điểm)</option>
                <option value="VIEWPOINT_10">Bài “Góc nhìn của tôi” (10 điểm)</option>
              </Select>
            </Field>
          </div>

          <Field
            label="Đường dẫn công khai"
            htmlFor="out-url"
            required
            hint="Facebook, TikTok, Threads hoặc blog. Bài phải để chế độ công khai."
          >
            <input
              id="out-url"
              type="url"
              required
              value={outUrl}
              onChange={(e) => setOutUrl(e.target.value)}
              className={cx(inputClass, 'font-mono')}
              placeholder="https://facebook.com/..."
            />
          </Field>

          <Field
            label={outType === 'SHARE_5' ? 'Lời dẫn chia sẻ' : 'Nội dung bài “Góc nhìn của tôi”'}
            htmlFor="out-caption"
            required
            hint={
              outType === 'SHARE_5'
                ? `Phải có mã ${state.profile.shareCode} và ít nhất một câu cảm nhận của chính bạn.`
                : `Từ 150 chữ, đúng đề tài, tự viết; có dùng công cụ AI thì ghi rõ. Hiện có ${wordCount} chữ.`
            }
          >
            <textarea
              id="out-caption"
              rows={4}
              required
              value={outCaption}
              onChange={(e) => setOutCaption(e.target.value)}
              className={textareaClass}
            />
          </Field>

          <Field
            label="Ảnh chụp minh chứng"
            htmlFor="out-proof"
            hint="Ảnh phải thấy tên tài khoản, mã dự thi và thời gian đăng."
          >
            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="out-proof" className={cx(buttonClass('outline', 'md'), 'cursor-pointer')}>
                <ImageUp className="h-4 w-4" strokeWidth={1.75} />
                Chọn ảnh
              </label>
              <input
                id="out-proof"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setOutProofFile(file.name);
                    setOutFile(file);
                  }
                }}
              />
              <span className="min-w-0 break-all font-mono text-xs text-slate-600">{outProofFile || 'Chưa chọn ảnh'}</span>
            </div>
          </Field>

          {outFeedback && (
            <Notice tone={outFeedback.ok ? 'success' : 'danger'}>{outFeedback.msg}</Notice>
          )}

          <Button type="submit" variant="accent" data-testid="submit-outreach-btn" disabled={sending}>
            <Send className="h-4 w-4" strokeWidth={1.75} />
            Gửi minh chứng
          </Button>
        </form>
      </Card>

      <div className="min-w-0 space-y-5 lg:col-span-5">
        <Card>
          <CardTitle>Cách tính điểm lan tỏa</CardTitle>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-slate-600">
            <li>
              <strong className="text-[#0F2942]">5 điểm</strong> cho mỗi bài chia sẻ bài viết chính
              thức của vòng, tối đa 2 bài mỗi vòng.
            </li>
            <li>
              <strong className="text-[#0F2942]">10 điểm</strong> cho một bài “Góc nhìn của tôi” từ
              150 chữ hoặc một poster, tối đa 1 bài mỗi vòng. Bài chỉ chấm Đạt hoặc Không đạt.
            </li>
            <li>Mỗi vòng nhận nhiều nhất 10 điểm lan tỏa.</li>
            <li>Đường dẫn hoặc ảnh trùng với bài đã nộp sẽ bị từ chối.</li>
            <li>
              Giữ bài công khai ít nhất 7 ngày và đến khi công bố chính thức. Ban Tổ chức mở lại
              đường dẫn trước khi công bố; bài đã gỡ bị trừ điểm.
            </li>
            <li>Thiếu mã, sai bài hoặc ảnh mờ thì không được cộng điểm, bạn được nộp lại trong hạn.</li>
          </ul>
        </Card>

        <Card>
          <CardTitle hint={mySubmissions.length > 0 ? `${mySubmissions.length} bài` : undefined}>
            Bài bạn đã nộp
          </CardTitle>
          {mySubmissions.length === 0 ? (
            <EmptyState
              icon={<Inbox className="h-6 w-6" strokeWidth={1.75} />}
              title="Bạn chưa nộp minh chứng nào"
              description="Bài đã gửi sẽ hiện ở đây cùng kết quả duyệt."
            />
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {mySubmissions.map((item) => (
                <li key={item.id} className="space-y-1.5 py-3 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#0F2942]">
                      Vòng {item.round} · {OUTREACH_TYPE_LABEL[item.type]}
                    </span>
                    <OutreachStatusBadge status={item.status} />
                  </div>
                  <p className="break-all font-mono text-xs text-slate-500">{item.url}</p>
                  <p className="text-xs text-slate-500">
                    Nộp lúc <span className="font-mono tabular-nums">{item.submittedAt}</span>
                    {item.status === 'APPROVED' && (
                      <>
                        {' '}
                        · cộng <span className="font-mono tabular-nums">{item.pointsAwarded}</span> điểm
                      </>
                    )}
                  </p>
                  {item.reviewerNote && (
                    <p className="text-xs leading-relaxed text-slate-600">
                      Ghi chú của người duyệt: {item.reviewerNote}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
};
