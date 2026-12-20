'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, CircleX, Cpu, Smartphone } from 'lucide-react';
import { useArena } from '../context/ArenaContext';
import { CAREER_QUIZ, CAREER_QUIZ_XP, CAREER_TRACKS } from '../data/career';
import { CAMPUS_ZONES } from '../data/schools';
import { useSignedIn } from '../hooks/session';
import { Badge, Button, Card, CardTitle, Notice, Page, PageHeader, TrackBadge, buttonClass, cx } from '../ui';

const TRACK_ICON = { UDU: Smartphone, AIoT: Cpu };

export const CareerExplorePage: React.FC = () => {
  const { state, claimCareerQuiz } = useArena();
  const signedIn = useSignedIn();
  const [picked, setPicked] = useState<(number | null)[]>(() => CAREER_QUIZ.map(() => null));
  const [checked, setChecked] = useState(false);
  const [awarded, setAwarded] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const answered = picked.filter((p) => p !== null).length;
  const rightCount = picked.filter((p, i) => p === CAREER_QUIZ[i].answer).length;
  const allRight = checked && rightCount === CAREER_QUIZ.length;

  const pick = (q: number, option: number) => {
    setPicked((prev) => prev.map((p, i) => (i === q ? option : p)));
    setChecked(false);
  };

  const check = async () => {
    setChecked(true);
    if (rightCount !== CAREER_QUIZ.length || !signedIn || state.careerQuizDone) return;
    setBusy(true);
    setAwarded(await claimCareerQuiz(picked as number[]));
    setBusy(false);
  };

  return (
    <Page className="fx-rise">
      <PageHeader
        title="Khám phá ngành UDU & AIoT"
        description="Hai nhánh kiến thức của cuộc thi cũng là hai chương trình đại học do Viện Khoa học Kỹ thuật Bưu điện (RIPT) thuộc Học viện Công nghệ Bưu chính Viễn thông (PTIT) đào tạo. Đọc qua rồi trả lời 5 câu hỏi để nhận 10 XP."
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {CAREER_TRACKS.map((track) => {
          const Icon = TRACK_ICON[track.key];
          const zones = CAMPUS_ZONES.filter((z) => z.track === track.key);
          return (
            <Card key={track.key} className="min-w-0 space-y-4" data-testid={`career-track-${track.key}`}>
              <div className="flex items-start gap-3">
                <span
                  className={cx(
                    'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl',
                    track.key === 'UDU' ? 'bg-[#1D4ED8]/15 text-[#1D4ED8]' : 'bg-[#0F766E]/15 text-[#0F766E]',
                  )}
                >
                  <Icon className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <div className="min-w-0">
                  <TrackBadge track={track.key} />
                  <h2 className="mt-1 text-lg font-bold tracking-[-0.02em] text-[#0F2942]">{track.name}</h2>
                </div>
              </div>
              <p className="text-sm leading-relaxed text-slate-700">{track.lead}</p>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4 [&>div:last-child]:col-span-2 sm:[&>div:last-child]:col-span-4">
                {track.facts.map((f) => (
                  <div key={f.label} className="min-w-0">
                    <dt className="text-xs font-semibold text-slate-500">{f.label}</dt>
                    <dd className="mt-0.5 text-sm font-semibold text-[#0F2942]">{f.value}</dd>
                  </div>
                ))}
              </dl>
              <div>
                <p className="text-xs font-semibold text-slate-500">Chương trình dạy gì</p>
                <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-slate-700">
                  {track.points.map((p) => (
                    <li key={p} className="flex gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" strokeWidth={1.75} />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Ra trường làm gì</p>
                <p className="mt-1 text-sm leading-relaxed text-slate-700">{track.jobs.join(', ')}.</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Trong trường thông minh</p>
                <p className="mt-1 text-sm leading-relaxed text-slate-700">{track.example}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Năm khu trên Bản đồ trường</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {zones.map((z) => (
                    <Badge key={z.id} tone={track.key === 'UDU' ? 'udu' : 'aiot'}>
                      {z.name}
                    </Badge>
                  ))}
                </div>
              </div>
              <p className="text-xs text-slate-500">
                Nguồn:{' '}
                <a href={track.source} target="_blank" rel="noreferrer" className="font-semibold text-[#1D4ED8] underline underline-offset-2">
                  Cổng thông tin Đào tạo PTIT
                </a>
              </p>
            </Card>
          );
        })}
      </div>

      <Card className="space-y-5" data-testid="career-quiz">
        <CardTitle hint={`${answered}/${CAREER_QUIZ.length} câu đã chọn`}>5 câu hỏi nhanh</CardTitle>

        {state.careerQuizDone && awarded === null && (
          <Notice tone="success">Bạn đã nhận {CAREER_QUIZ_XP} XP của phần này. Bạn vẫn làm lại để ôn được.</Notice>
        )}

        <ol className="space-y-5">
          {CAREER_QUIZ.map((q, qi) => {
            const mine = picked[qi];
            const right = mine === q.answer;
            return (
              <li key={q.prompt} data-testid={`career-q-${qi}`}>
                <p className="text-sm font-semibold text-[#0F2942]" id={`career-q-${qi}-label`}>
                  {qi + 1}. {q.prompt}
                </p>
                <div role="radiogroup" aria-labelledby={`career-q-${qi}-label`} className="mt-2 grid gap-2 sm:grid-cols-2">
                  {q.options.map((option, oi) => {
                    const selected = mine === oi;
                    return (
                      <button
                        key={option}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        data-testid={`career-q-${qi}-o-${oi}`}
                        onClick={() => pick(qi, oi)}
                        className={cx(
                          'min-h-11 rounded-xl border px-3.5 py-2.5 text-left text-sm leading-snug transition-colors',
                          selected
                            ? checked
                              ? right
                                ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                                : 'border-rose-500 bg-rose-50 text-rose-800'
                              : 'border-[#1D4ED8] bg-blue-50 text-[#0F2942]'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400',
                        )}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>
                {checked && mine !== null && (
                  <p
                    className={cx('mt-2 flex items-start gap-1.5 text-xs leading-relaxed', right ? 'text-emerald-700' : 'text-rose-700')}
                  >
                    {right ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                    ) : (
                      <CircleX className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                    )}
                    <span>{right ? `Đúng. ${q.explain}` : 'Chưa đúng. Bạn đọc lại phần giới thiệu ở trên rồi chọn lại.'}</span>
                  </p>
                )}
              </li>
            );
          })}
        </ol>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="primary"
            disabled={answered < CAREER_QUIZ.length || busy}
            onClick={check}
            data-testid="career-check"
          >
            {busy ? 'Đang ghi nhận…' : 'Kiểm tra'}
          </Button>
          {checked && (
            <span className="font-mono text-sm tabular-nums text-slate-600" data-testid="career-score">
              Đúng {rightCount}/{CAREER_QUIZ.length}
            </span>
          )}
        </div>

        {allRight && (
          <div data-testid="career-result">
            {!signedIn ? (
              <Notice tone="info" title="Bạn trả lời đúng cả 5 câu">
                Đăng ký dự thi rồi làm lại phần này để nhận {CAREER_QUIZ_XP} XP.{' '}
                <Link href="/dang-ky" className={cx(buttonClass('outline', 'sm'), 'ml-1 align-middle')}>
                  Đăng ký
                </Link>
              </Notice>
            ) : awarded && awarded > 0 ? (
              <Notice tone="success" title={`Bạn nhận ${awarded} XP`}>
                Đúng cả 5 câu. Điểm XP đã cộng vào hồ sơ của bạn.
              </Notice>
            ) : (
              <Notice tone="success" title="Đúng cả 5 câu">
                Bạn đã nhận {CAREER_QUIZ_XP} XP của phần này từ trước.
              </Notice>
            )}
          </div>
        )}
      </Card>
    </Page>
  );
};
