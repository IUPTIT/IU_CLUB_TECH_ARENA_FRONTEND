'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, CircleX, RotateCcw, Timer } from 'lucide-react';
import { FLASHCARDS, PRACTICE_BANK, PRACTICE_RULES, type PracticeQuestion } from '../data/practice';
import { useNow } from '../hooks/session';
import { Badge, Button, Card, CardTitle, Notice, Page, PageHeader, Segmented, TrackBadge, cx } from '../ui';

const STORE = 'ript_tech_arena_practice_v1';
const RUN_MS = PRACTICE_RULES.minutes * 60 * 1000;

interface Run {
  startedAt: number;
  questionIds: string[];
  answers: (number | null)[];
  finishedAt: number | null;
}
interface Saved {
  known: string[];
  run: Run | null;
  best: number | null;
}
const EMPTY: Saved = { known: [], run: null, best: null };

function load(): Saved {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE) ?? 'null');
    return raw && Array.isArray(raw.known) ? { ...EMPTY, ...raw } : EMPTY;
  } catch {
    return EMPTY;
  }
}

/** Rút ngẫu nhiên n câu, không lặp. */
function draw(n: number): string[] {
  const ids = PRACTICE_BANK.map((q) => q.id);
  for (let i = ids.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids.slice(0, n);
}

const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

/* ---------- Phiếu ghi nhớ ---------- */

function Flashcards({ known, onToggle }: { known: string[]; onToggle: (id: string) => void }) {
  const [track, setTrack] = useState<'ALL' | 'UDU' | 'AIoT'>('ALL');
  const [onlyNew, setOnlyNew] = useState(false);
  const [flipped, setFlipped] = useState<string[]>([]);
  const cards = FLASHCARDS.filter((c) => (track === 'ALL' || c.track === track) && (!onlyNew || !known.includes(c.id)));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label="Lọc phiếu theo nhánh"
          value={track}
          onChange={setTrack}
          options={[
            { value: 'ALL', label: 'Tất cả' },
            { value: 'UDU', label: 'UDU' },
            { value: 'AIoT', label: 'AIoT' },
          ]}
        />
        <div className="flex items-center gap-3">
          <span className="font-mono text-xs tabular-nums text-slate-500" data-testid="flash-progress">
            Đã thuộc {known.length}/{FLASHCARDS.length}
          </span>
          <Button size="sm" aria-pressed={onlyNew} variant={onlyNew ? 'primary' : 'outline'} onClick={() => setOnlyNew((v) => !v)}>
            Chỉ phiếu chưa thuộc
          </Button>
        </div>
      </div>

      {cards.length === 0 ? (
        <Notice tone="success" title="Bạn đã thuộc hết các phiếu trong mục này">
          Bỏ lọc “Chỉ phiếu chưa thuộc” để xem lại, hoặc sang phần Đấu tập 30 phút.
        </Notice>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card) => {
            const open = flipped.includes(card.id);
            const done = known.includes(card.id);
            return (
              <li key={card.id} data-testid="flashcard" className="arena-card flex min-h-44 flex-col rounded-2xl border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between gap-2">
                  <TrackBadge track={card.track} />
                  {done && <Badge tone="success">Đã thuộc</Badge>}
                </div>
                <button
                  type="button"
                  aria-expanded={open}
                  data-testid={`flash-flip-${card.id}`}
                  onClick={() => setFlipped((f) => (open ? f.filter((x) => x !== card.id) : [...f, card.id]))}
                  className="mt-3 flex-1 text-left"
                >
                  <span className="block text-base font-bold text-[#0F2942]">{card.front}</span>
                  <span className={cx('mt-2 block text-sm leading-relaxed', open ? 'text-slate-700' : 'text-slate-500')}>
                    {open ? card.back : 'Thử tự nhớ lại, rồi bấm để xem giải thích.'}
                  </span>
                </button>
                {open && (
                  <Button size="sm" className="mt-3 self-start" data-testid={`flash-known-${card.id}`} onClick={() => onToggle(card.id)}>
                    {done ? 'Cần ôn lại' : 'Tôi đã thuộc'}
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/* ---------- Đấu tập 30 phút ---------- */

function PracticeRun({
  run,
  best,
  now,
  onStart,
  onAnswer,
  onFinish,
}: {
  run: Run | null;
  best: number | null;
  now: number;
  onStart: () => void;
  onAnswer: (index: number, option: number) => void;
  onFinish: () => void;
}) {
  const questions = useMemo(
    () => (run ? run.questionIds.map((id) => PRACTICE_BANK.find((q) => q.id === id)).filter((q): q is PracticeQuestion => Boolean(q)) : []),
    [run],
  );

  if (!run) {
    return (
      <Card className="space-y-4" data-testid="practice-intro">
        <CardTitle>Đấu tập 30 phút</CardTitle>
        <p className="text-sm leading-relaxed text-slate-700">
          Mỗi lượt có {PRACTICE_RULES.questionsPerRun} câu rút ngẫu nhiên từ {PRACTICE_BANK.length} câu về UDU và AIoT, làm trong{' '}
          {PRACTICE_RULES.minutes} phút. Hết giờ thì bài tự nộp. Kết quả chỉ để bạn tự luyện, không tính vào điểm thi hay bảng
          xếp hạng.
        </p>
        {best !== null && (
          <p className="font-mono text-sm tabular-nums text-slate-600" data-testid="practice-best">
            Kết quả tốt nhất của bạn: {best}/{PRACTICE_RULES.questionsPerRun}
          </p>
        )}
        <Button variant="primary" onClick={onStart} data-testid="practice-start">
          <Timer className="h-4 w-4" strokeWidth={1.75} />
          Bắt đầu lượt đấu tập
        </Button>
      </Card>
    );
  }

  const finished = run.finishedAt !== null;
  const left = run.startedAt + RUN_MS - now;
  const answered = run.answers.filter((a) => a !== null).length;
  const score = questions.filter((q, i) => run.answers[i] === q.answer).length;

  return (
    <div className="space-y-5">
      <div
        className="arena-card sticky top-16 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3"
        data-testid="practice-bar"
      >
        {finished ? (
          <>
            <p className="text-sm font-semibold text-[#0F2942]" data-testid="practice-score">
              Kết quả: {score}/{questions.length} câu đúng
            </p>
            <Button size="sm" variant="primary" onClick={onStart} data-testid="practice-again">
              <RotateCcw className="h-4 w-4" strokeWidth={1.75} />
              Làm lượt mới
            </Button>
          </>
        ) : (
          <>
            <p className="flex items-center gap-2 text-sm text-slate-700">
              <Timer className="h-4 w-4" strokeWidth={1.75} />
              Còn{' '}
              <span
                role="timer"
                data-testid="practice-clock"
                className={cx('font-mono text-base font-bold tabular-nums', left < 5 * 60 * 1000 ? 'text-rose-600' : 'text-[#0F2942]')}
              >
                {now > 0 ? clock(left) : '--:--'}
              </span>
              <span className="text-slate-500">
                · đã chọn {answered}/{questions.length}
              </span>
            </p>
            <Button size="sm" variant="primary" onClick={onFinish} data-testid="practice-submit">
              Nộp bài
            </Button>
          </>
        )}
      </div>

      <ol className="space-y-4">
        {questions.map((q, qi) => {
          const mine = run.answers[qi];
          const right = mine === q.answer;
          return (
            <li key={q.id} data-testid={`practice-q-${qi}`}>
              <Card className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-semibold text-[#0F2942]" id={`practice-q-${qi}-label`}>
                    {qi + 1}. {q.prompt}
                  </p>
                  <TrackBadge track={q.track} />
                </div>
                {q.code && (
                  <pre className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-[13px] leading-relaxed text-slate-800">
                    {q.code}
                  </pre>
                )}
                <div role="radiogroup" aria-labelledby={`practice-q-${qi}-label`} className="grid gap-2 sm:grid-cols-2">
                  {q.options.map((option, oi) => {
                    const selected = mine === oi;
                    const showRight = finished && oi === q.answer;
                    return (
                      <button
                        key={option}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        disabled={finished}
                        data-testid={`practice-q-${qi}-o-${oi}`}
                        onClick={() => onAnswer(qi, oi)}
                        className={cx(
                          'min-h-11 rounded-xl border px-3.5 py-2.5 text-left text-sm leading-snug transition-colors disabled:cursor-default',
                          showRight
                            ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                            : selected
                              ? finished
                                ? 'border-rose-500 bg-rose-50 text-rose-800'
                                : 'border-[#1D4ED8] bg-blue-50 text-[#0F2942]'
                              : 'border-slate-200 bg-white text-slate-700 enabled:hover:border-slate-400',
                        )}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>
                {finished && (
                  <p className={cx('flex items-start gap-1.5 text-xs leading-relaxed', right ? 'text-emerald-700' : 'text-rose-700')}>
                    {right ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                    ) : (
                      <CircleX className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                    )}
                    <span>
                      {right ? 'Đúng. ' : mine === null ? 'Bạn chưa chọn. ' : 'Chưa đúng. '}
                      {q.explain}
                    </span>
                  </p>
                )}
              </Card>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export const PracticePage: React.FC = () => {
  const [section, setSection] = useState<'flashcards' | 'practice'>('flashcards');
  const [saved, setSaved] = useState<Saved>(EMPTY);
  const [ready, setReady] = useState(false);
  const now = useNow();

  useEffect(() => {
    // Tiến độ ôn tập chỉ lưu trên máy này.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSaved(load());
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) localStorage.setItem(STORE, JSON.stringify(saved));
  }, [saved, ready]);

  const finish = useCallback(
    (at: number) =>
      setSaved((prev) => {
        const current = prev.run;
        if (!current || current.finishedAt !== null) return prev;
        const score = current.questionIds.filter((id, i) => PRACTICE_BANK.find((q) => q.id === id)?.answer === current.answers[i]).length;
        return { ...prev, run: { ...current, finishedAt: at }, best: Math.max(prev.best ?? 0, score) };
      }),
    [],
  );

  // Hết 30 phút thì tự nộp, kể cả khi thí sinh vừa quay lại trang sau khi rời đi (hẹn giờ 0 ms).
  const run = saved.run;
  const startedAt = run && run.finishedAt === null ? run.startedAt : null;
  useEffect(() => {
    if (startedAt === null) return;
    const timer = window.setTimeout(() => finish(startedAt + RUN_MS), Math.max(0, startedAt + RUN_MS - Date.now()));
    return () => window.clearTimeout(timer);
  }, [startedAt, finish]);

  return (
    <Page className="fx-rise">
      <PageHeader
        title="Ôn tập"
        description="Phiếu ghi nhớ kiến thức UDU và AIoT, cùng lượt đấu tập 30 phút có đồng hồ. Phần này để tự luyện, không tính vào điểm thi."
      />
      <Segmented
        label="Các phần ôn tập"
        value={section}
        onChange={setSection}
        options={[
          { value: 'flashcards', label: 'Phiếu ghi nhớ', testId: 'practice-tab-flashcards' },
          { value: 'practice', label: 'Đấu tập 30 phút', testId: 'practice-tab-run' },
        ]}
      />
      {section === 'flashcards' ? (
        <Flashcards
          known={saved.known}
          onToggle={(id) =>
            setSaved((prev) => ({ ...prev, known: prev.known.includes(id) ? prev.known.filter((x) => x !== id) : [...prev.known, id] }))
          }
        />
      ) : (
        <PracticeRun
          run={run}
          best={saved.best}
          now={now}
          onStart={() =>
            setSaved((prev) => {
              const questionIds = draw(PRACTICE_RULES.questionsPerRun);
              return { ...prev, run: { startedAt: Date.now(), questionIds, answers: questionIds.map(() => null), finishedAt: null } };
            })
          }
          onAnswer={(index, option) =>
            setSaved((prev) =>
              prev.run && prev.run.finishedAt === null
                ? { ...prev, run: { ...prev.run, answers: prev.run.answers.map((a, i) => (i === index ? option : a)) } }
                : prev,
            )
          }
          onFinish={() => finish(Date.now())}
        />
      )}
    </Page>
  );
};
