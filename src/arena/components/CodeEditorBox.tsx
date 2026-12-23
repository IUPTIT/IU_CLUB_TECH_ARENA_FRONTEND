'use client';

// Khung làm bài dùng chung cho Vòng 2 và Vòng 3: danh sách bài, đề bài, trình soạn mã,
// kết quả chấm, cách tính điểm. Hai màn ráp từ cùng các khối này để trông như một sản phẩm.
import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  ListChecks,
  Lock,
  Play,
  RefreshCw,
  RotateCcw,
  Save,
  Scale,
  Send,
  ShieldAlert,
  SlidersHorizontal,
  Smartphone,
  Terminal,
  Wifi,
  WifiOff,
  XCircle,
} from 'lucide-react';
import type {
  CodeLanguage,
  ContestWindowState,
  DifficultyTier,
  LabProblemDef,
  LabStage,
  ProblemDef,
  SubmissionProgress,
  ZoneId,
} from '../types';
import { apiEnabled } from '../api/client';
import { CAMPUS_ZONES } from '../data/schools';
import { executeCodeOnInput, type JudgeRunResult } from '../engines/judge/codeJudge';
import { TOKEN_COLOR_CLASS, tokenizeCodeLine } from '../utils/syntaxHighlight';
import { Badge, Button, Card, CardTitle, EmptyState, Notice, Segmented, Stat, TrackBadge, cx } from '../ui';

interface CodeEditorBoxProps {
  problem: ProblemDef;
  language: CodeLanguage;
  onLanguageChange: (lang: CodeLanguage) => void;
  code: string;
  onCodeChange: (code: string) => void;
  onRunJudge: () => void;
  onLoadSolution: () => void;
  /** Có cho nạp lời giải mẫu không. Đêm thi thật thì không. */
  allowSolution?: boolean;
  onResetStarter: () => void;
  judgeResult: JudgeRunResult | null;
  disabled?: boolean;
  rateLimitSeconds?: number;
  runButtonLabel?: string;
  /** Màn tự đặt bảng kết quả ở chỗ khác (cột phải) thì ẩn bảng nằm dưới trình soạn mã. */
  hideResult?: boolean;
  /** Bài luyện ở Phòng Lab: không hiện điểm cộng. */
  practice?: boolean;
}

const LANG_LABELS: Record<CodeLanguage, string> = {
  python: 'Python 3',
  c: 'C (GCC)',
  cpp: 'C++17',
};

const LANGS: CodeLanguage[] = ['python', 'c', 'cpp'];

const TIER_LABELS: Record<DifficultyTier, string> = {
  WARMUP: 'Khởi động',
  CHALLENGE: 'Thử thách',
  BOSS: 'Trùm cuối',
};

const STAGE_LABELS: Record<LabStage, string> = {
  INTRO: 'Làm quen',
  BASIC: 'Cơ bản',
  ADVANCED: 'Nâng cao',
  BOSS_PRACTICE: 'Đấu tập trùm',
};

const STAGES: LabStage[] = ['INTRO', 'BASIC', 'ADVANCED', 'BOSS_PRACTICE'];

const HINT_LABELS = ['Hướng đi', 'Ví dụ nhỏ', 'Trường hợp biên'];

const zoneName = (id: ZoneId) => CAMPUS_ZONES.find((z) => z.id === id)?.name ?? '';

/** Đổi số giây thành phút:giây, không âm. */
export function formatClock(totalSec: number): string {
  const safe = Math.max(0, totalSec);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/* ---------- Trình soạn mã ---------- */

export const CodeEditorBox: React.FC<CodeEditorBoxProps> = ({
  problem,
  language,
  onLanguageChange,
  code,
  onCodeChange,
  onRunJudge,
  onLoadSolution,
  allowSolution = true,
  onResetStarter,
  judgeResult,
  disabled = false,
  rateLimitSeconds = 0,
  runButtonLabel = 'Nộp bài',
  hideResult = false,
  practice = false,
}) => {
  const [revealedHints, setRevealedHints] = useState(0);
  const [customOpen, setCustomOpen] = useState(true);
  const [customInput, setCustomInput] = useState(problem.testCases[0]?.input ?? '');
  const [customRun, setCustomRun] = useState<{
    output: string;
    execTimeMs: number;
    error?: string;
  } | null>(null);

  const preRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);

  // Đổi bài: nạp lại dữ liệu thử, xóa kết quả chạy thử và gấp gợi ý.
  const [loadedProblemId, setLoadedProblemId] = useState(problem.id);
  if (loadedProblemId !== problem.id) {
    setLoadedProblemId(problem.id);
    setCustomInput(problem.testCases[0]?.input ?? '');
    setCustomRun(null);
    setRevealedHints(0);
  }

  const buggyLine = problem.buggyLine?.[language];
  const lines = useMemo(() => code.replace(/\r\n/g, '\n').split('\n'), [code]);
  const highlightedLines = useMemo(
    () => lines.map((line) => tokenizeCodeLine(line, language)),
    [lines, language]
  );

  const handleScrollSync = (e: React.UIEvent<HTMLTextAreaElement>) => {
    const { scrollTop, scrollLeft } = e.currentTarget;
    if (preRef.current) {
      preRef.current.scrollTop = scrollTop;
      preRef.current.scrollLeft = scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = scrollTop;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next = `${code.slice(0, start)}    ${code.slice(end)}`;
      onCodeChange(next);
      window.requestAnimationFrame(() => {
        el.selectionStart = el.selectionEnd = start + 4;
      });
    }
  };

  const handleRunCustom = () => {
    const res = executeCodeOnInput(language, code, customInput);
    setCustomRun(res);
  };

  const editorHeightPx = Math.max(264, Math.min(440, (lines.length + 2) * 24 + 24));

  return (
    <div className="space-y-4">
      {/* Trình soạn mã: khung trắng, chỉ vùng gõ mã nền tối */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-3 py-2.5">
          <Segmented
            label="Ngôn ngữ lập trình"
            value={language}
            onChange={onLanguageChange}
            options={LANGS.map((lang) => ({
              value: lang,
              label: LANG_LABELS[lang],
              testId: `lang-tab-${lang}`,
            }))}
          />
          <div className="flex flex-wrap items-center gap-1">
            {allowSolution && (
              <Button variant="ghost" size="sm" data-testid="load-solution-btn" onClick={onLoadSolution}>
                Nạp lời giải mẫu
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={onResetStarter}>
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
              Đặt lại
            </Button>
          </div>
        </div>

        {buggyLine && (
          <div className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-3 py-2 text-[13px] text-amber-900">
            <AlertTriangle className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>
              Dòng <span className="font-mono font-semibold tabular-nums">{buggyLine}</span> được tô
              vàng là chỗ nghi có lỗi.
            </span>
          </div>
        )}

        {/* Vùng mã: cột số dòng, lớp tô màu và ô gõ trong suốt cuộn cùng nhau */}
        <div
          className="relative flex overflow-hidden bg-[#111827] font-mono text-[13px] leading-6"
          style={{ height: `${editorHeightPx}px` }}
        >
          <div
            ref={gutterRef}
            aria-hidden="true"
            className="w-11 shrink-0 select-none overflow-hidden border-r border-slate-800 bg-[#0B1220] py-3 pr-2.5 text-right tabular-nums"
          >
            {lines.map((_, idx) => {
              const lineNum = idx + 1;
              const isBug = buggyLine === lineNum;
              return (
                <div
                  key={lineNum}
                  className={
                    isBug
                      ? 'text-amber-300 font-bold bg-amber-500/20 -mr-2.5 pr-2.5'
                      : 'text-slate-500'
                  }
                >
                  {lineNum}
                </div>
              );
            })}
          </div>

          <div className="relative h-full min-w-0 flex-1 overflow-hidden">
            <pre
              ref={preRef}
              data-testid="syntax-highlight-layer"
              aria-hidden="true"
              className="absolute inset-0 m-0 py-3 px-3.5 overflow-hidden pointer-events-none font-mono text-[13px] leading-6 whitespace-pre"
            >
              {highlightedLines.map((tokens, idx) => {
                const lineNum = idx + 1;
                const isBug = buggyLine === lineNum;
                return (
                  <div
                    key={idx}
                    className={
                      isBug
                        ? 'bg-amber-500/15 -mx-3.5 px-3.5 min-h-[24px]'
                        : 'min-h-[24px]'
                    }
                  >
                    {tokens.length > 0 ? (
                      tokens.map((tok, tIdx) => (
                        <span key={tIdx} className={TOKEN_COLOR_CLASS[tok.type]}>
                          {tok.text}
                        </span>
                      ))
                    ) : (
                      <span>&nbsp;</span>
                    )}
                  </div>
                );
              })}
            </pre>

            <textarea
              data-testid="code-editor-textarea"
              aria-label="Trình soạn thảo mã nguồn"
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              value={code}
              onChange={(e) => onCodeChange(e.target.value)}
              onScroll={handleScrollSync}
              onKeyDown={handleKeyDown}
              className="absolute inset-0 w-full h-full py-3 px-3.5 bg-transparent text-transparent caret-white selection:bg-sky-500/35 focus:outline-none resize-none font-mono text-[13px] leading-6 whitespace-pre overflow-auto"
            />
          </div>
        </div>

        <div className="flex flex-col gap-2.5 border-t border-slate-200 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">
            <span className="font-mono tabular-nums">{problem.testCases.length}</span> bộ kiểm thử ·
            phím Tab thụt vào 4 dấu cách
          </p>
          <Button
            variant="accent"
            data-testid="run-judge-btn"
            disabled={disabled || rateLimitSeconds > 0}
            onClick={onRunJudge}
            className="w-full sm:w-auto"
          >
            <Send className="h-4 w-4" strokeWidth={1.75} />
            {rateLimitSeconds > 0 ? `Nộp lại sau ${rateLimitSeconds} giây` : runButtonLabel}
          </Button>
        </div>
      </div>

      {/* Chạy thử với dữ liệu tự nhập */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <button
          type="button"
          data-testid="custom-input-toggle"
          aria-expanded={customOpen}
          onClick={() => setCustomOpen((o) => !o)}
          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-50 sm:px-5"
        >
          <span className="flex min-w-0 items-center gap-2 text-sm font-bold text-[#0F2942]">
            <Terminal className="h-4 w-4 shrink-0 text-slate-500" strokeWidth={1.75} />
            Chạy thử với dữ liệu của bạn
          </span>
          <span className="flex shrink-0 items-center gap-2 text-xs text-slate-500">
            <span className="hidden sm:inline">Không tính là một lần nộp</span>
            {customOpen ? (
              <ChevronUp className="h-4 w-4" strokeWidth={1.75} />
            ) : (
              <ChevronDown className="h-4 w-4" strokeWidth={1.75} />
            )}
          </span>
        </button>

        {customOpen && (
          <div className="space-y-3 border-t border-slate-200 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-slate-500">Lấy dữ liệu từ:</span>
                {problem.testCases.slice(0, 3).map((tc, i) => (
                  <Button key={tc.id} size="sm" onClick={() => setCustomInput(tc.input)}>
                    Mẫu {i + 1}
                  </Button>
                ))}
              </div>
              <Button variant="primary" size="sm" data-testid="run-custom-input-btn" onClick={handleRunCustom}>
                <Play className="h-3.5 w-3.5" strokeWidth={1.75} />
                Chạy thử
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="min-w-0">
                <label
                  htmlFor={`custom-stdin-${problem.id}`}
                  className="mb-1.5 block text-xs font-semibold text-[#0F2942]"
                >
                  Dữ liệu vào
                </label>
                <textarea
                  id={`custom-stdin-${problem.id}`}
                  data-testid="custom-stdin-textarea"
                  rows={3}
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                  spellCheck={false}
                  placeholder="Nhập dữ liệu bạn muốn thử"
                  className="w-full rounded-xl border border-slate-200 bg-white p-2.5 font-mono text-xs text-[#0F2942] placeholder:text-slate-400 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/10"
                />
              </div>

              <div className="min-w-0">
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#0F2942]">Kết quả in ra</span>
                  {customRun && (
                    <span className="font-mono tabular-nums text-slate-500">{customRun.execTimeMs} ms</span>
                  )}
                </div>
                <div
                  data-testid="custom-stdout-box"
                  className={cx(
                    'min-h-[76px] overflow-x-auto whitespace-pre-wrap rounded-xl border p-2.5 font-mono text-xs',
                    customRun?.error
                      ? 'border-rose-200 bg-rose-50 text-rose-800'
                      : customRun
                        ? 'border-slate-800 bg-[#111827] text-slate-100'
                        : 'border-slate-200 bg-slate-50 font-sans text-slate-500'
                  )}
                >
                  {customRun
                    ? customRun.error
                      ? `Chương trình báo lỗi: ${customRun.error}`
                      : customRun.output || '(chương trình không in gì)'
                    : 'Bấm "Chạy thử" để xem chương trình in ra gì.'}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Gợi ý ba bước */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-bold text-[#0F2942]">
            <Lightbulb className="h-4 w-4 text-slate-500" strokeWidth={1.75} />
            Gợi ý
            <span className="font-mono text-xs font-medium tabular-nums text-slate-500">
              {revealedHints}/3
            </span>
          </h2>
          {revealedHints < 3 ? (
            <Button size="sm" onClick={() => setRevealedHints((h) => Math.min(3, h + 1))}>
              Xem gợi ý {revealedHints + 1}
            </Button>
          ) : (
            <Button variant="ghost" size="sm" onClick={() => setRevealedHints(0)}>
              Ẩn gợi ý
            </Button>
          )}
        </div>
        {revealedHints === 0 ? (
          <p className="mt-2 text-xs text-slate-500">
            Có ba gợi ý, mở lần lượt: hướng đi, ví dụ nhỏ, rồi trường hợp biên.
          </p>
        ) : (
          <ol className="mt-3 space-y-2">
            {problem.hints.slice(0, revealedHints).map((hint, idx) => (
              <li
                key={idx}
                className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm leading-relaxed text-slate-800"
              >
                <span className="mr-1.5 font-semibold text-amber-900">{HINT_LABELS[idx]}:</span>
                {hint}
              </li>
            ))}
          </ol>
        )}
      </Card>

      {!hideResult && judgeResult && (
        <JudgeResultPanel result={judgeResult} problem={problem} language={language} practice={practice} />
      )}
    </div>
  );
};

/* ---------- Kết quả chấm ---------- */

function IoBlock({ label, tone, children }: { label: string; tone?: 'ok' | 'bad'; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-medium text-slate-500">{label}</p>
      <pre
        className={cx(
          'mt-0.5 max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-slate-50 px-2 py-1.5 font-mono text-xs',
          tone === 'ok' ? 'text-[#0F766E]' : tone === 'bad' ? 'text-rose-700' : 'text-slate-800'
        )}
      >
        {children}
      </pre>
    </div>
  );
}

/** Kết quả từng bộ kiểm thử. Bộ sai mở sẵn chi tiết để bạn so đầu ra. */
export function JudgeResultPanel({
  result,
  problem,
  language,
  practice = false,
}: {
  result: JudgeRunResult;
  problem: ProblemDef;
  language: CodeLanguage;
  practice?: boolean;
}) {
  return (
    <div data-testid="judge-result-panel" className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div
        className={cx(
          'flex items-start gap-2.5 border-b px-4 py-3',
          result.allPassed
            ? 'border-emerald-100 bg-emerald-50 text-emerald-900'
            : 'border-rose-200 bg-rose-50 text-rose-900'
        )}
      >
        {result.allPassed ? (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
        ) : (
          <XCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
        )}
        <div className="min-w-0 text-sm">
          <p className="font-semibold">
            {result.allPassed ? 'Bài giải đúng' : 'Bài chưa đúng'}
            {result.allPassed && !practice && (
              <span className="font-mono tabular-nums"> · +{problem.points} điểm</span>
            )}
          </p>
          <p className="mt-0.5 text-[13px]">
            Đúng{' '}
            <span className="font-mono tabular-nums">
              {result.passedCount}/{result.totalCount}
            </span>{' '}
            bộ kiểm thử · {LANG_LABELS[language]}
            {!result.allPassed && '. Bài chỉ được điểm khi đúng tất cả.'}
          </p>
        </div>
      </div>

      <ul className="divide-y divide-slate-100">
        {result.verdicts.map((v) => (
          <li key={v.testId}>
            <details open={!v.passed} className="group">
              <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-2.5 text-sm hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
                {v.passed ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" strokeWidth={1.75} />
                ) : (
                  <XCircle className="h-4 w-4 shrink-0 text-rose-600" strokeWidth={1.75} />
                )}
                <span className="min-w-0 flex-1">
                  <span className="font-medium text-[#0F2942]">{v.label}</span>
                  {v.isEdgeCase && <span className="ml-1.5 text-xs text-amber-800">· trường hợp biên</span>}
                </span>
                <span className="shrink-0 font-mono text-xs tabular-nums text-slate-500">{v.execTimeMs} ms</span>
                <Badge tone={v.passed ? 'success' : 'danger'}>{v.passed ? 'Đúng' : 'Sai'}</Badge>
                <ChevronDown
                  className="h-4 w-4 shrink-0 text-slate-400 group-open:rotate-180"
                  strokeWidth={1.75}
                />
              </summary>
              <div className="space-y-2 px-4 pb-3">
                <IoBlock label="Dữ liệu vào">{v.input}</IoBlock>
                <IoBlock label="Kết quả mong đợi" tone="ok">
                  {v.expectedOutput}
                </IoBlock>
                <IoBlock label="Chương trình của bạn in ra" tone={v.passed ? undefined : 'bad'}>
                  {v.error ? v.error : v.actualOutput || '(không in gì)'}
                </IoBlock>
              </div>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Cột kết quả: có kết quả thì hiện bảng chấm, chưa có thì nhắc bạn nộp bài. */
export function ResultColumnCard({
  result,
  problem,
  language,
  practice = false,
}: {
  result: JudgeRunResult | null;
  problem: ProblemDef;
  language: CodeLanguage;
  practice?: boolean;
}) {
  if (result) {
    return <JudgeResultPanel result={result} problem={problem} language={language} practice={practice} />;
  }
  return (
    <Card>
      <CardTitle icon={<ListChecks className="h-4 w-4 text-slate-500" strokeWidth={1.75} />}>
        Kết quả chấm
      </CardTitle>
      <EmptyState
        title="Chưa có kết quả"
        description={
          practice
            ? `Bấm chạy thử để chấm bài với ${problem.testCases.length} bộ kiểm thử. Bạn sẽ thấy từng bộ đúng hay sai.`
            : `Khi bạn nộp, bài được chấm với ${problem.testCases.length} bộ kiểm thử. Bạn sẽ thấy từng bộ đúng hay sai.`
        }
      />
    </Card>
  );
}

/* ---------- Danh sách bài ---------- */

function IndexDot({ done, active, children }: { done: boolean; active: boolean; children: React.ReactNode }) {
  return (
    <span
      className={cx(
        'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold tabular-nums',
        done
          ? 'bg-emerald-600 text-white'
          : active
            ? 'bg-[#0F2942] text-white'
            : 'bg-slate-100 text-slate-600'
      )}
    >
      {done ? <Check className="h-3.5 w-3.5" strokeWidth={2.5} /> : children}
    </span>
  );
}

/**
 * Danh sách bài bên trái. Màn hẹp thu lại thành một ô chọn bài, bấm để mở danh sách;
 * từ `lg` trở lên luôn mở và cuộn được.
 */
export function ProblemRail({
  mode,
  problems,
  labs,
  activeZoneId,
  activeLabId,
  contestProgress,
  labAcceptedIds,
  labCount,
  onSelectProblem,
  onSelectLab,
  zoneTestIdPrefix,
}: {
  mode: 'contest' | 'lab';
  problems: ProblemDef[];
  labs: LabProblemDef[];
  activeZoneId: ZoneId;
  activeLabId: string;
  contestProgress: Record<string, SubmissionProgress>;
  labAcceptedIds: string[];
  labCount: number;
  onSelectProblem: (problem: ProblemDef) => void;
  onSelectLab: (lab: LabProblemDef) => void;
  zoneTestIdPrefix: string;
}) {
  const [open, setOpen] = useState(false);

  const solvedCount = problems.filter((p) => contestProgress[p.id]?.accepted).length;
  const activeIndex = problems.findIndex((p) => p.zoneId === activeZoneId);
  const activeLab = labs.find((l) => l.id === activeLabId);
  const currentLabel =
    mode === 'contest'
      ? `Bài ${activeIndex + 1}/${problems.length} · ${problems[activeIndex]?.title ?? ''}`
      : (activeLab?.title ?? '');

  return (
    <aside className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="hidden items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 lg:flex">
        <h2 className="text-sm font-bold text-[#0F2942]">
          {mode === 'contest' ? 'Bài thi' : 'Bài luyện'}
        </h2>
        <span className="font-mono text-xs tabular-nums text-slate-500">
          {mode === 'contest' ? `${solvedCount}/${problems.length}` : `${labCount}/${labs.length}`} đã
          đúng
        </span>
      </div>

      {/* Màn hẹp: ô chọn bài gọn */}
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left lg:hidden"
      >
        <span className="min-w-0">
          <span className="block text-xs text-slate-500">
            {mode === 'contest' ? 'Bài thi' : 'Bài luyện'} ·{' '}
            <span className="font-mono tabular-nums">
              {mode === 'contest' ? `${solvedCount}/${problems.length}` : `${labCount}/${labs.length}`}
            </span>{' '}
            đã đúng
          </span>
          <span className="mt-0.5 block truncate text-sm font-semibold text-[#0F2942]">{currentLabel}</span>
        </span>
        <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-slate-600">
          {open ? 'Đóng' : 'Đổi bài'}
          {open ? (
            <ChevronUp className="h-4 w-4" strokeWidth={1.75} />
          ) : (
            <ChevronDown className="h-4 w-4" strokeWidth={1.75} />
          )}
        </span>
      </button>

      <div
        className={cx(
          open ? 'block border-t border-slate-200 lg:border-t-0' : 'hidden',
          'max-h-[60vh] overflow-y-auto lg:block lg:max-h-[720px]'
        )}
      >
        {mode === 'contest' ? (
          <ul className="divide-y divide-slate-100">
            {problems.map((prob, idx) => {
              const isSelected = prob.zoneId === activeZoneId;
              const prog = contestProgress[prob.id];
              return (
                <li key={prob.id}>
                  <button
                    type="button"
                    data-testid={`${zoneTestIdPrefix}-${prob.zoneId}`}
                    aria-current={isSelected ? 'true' : undefined}
                    onClick={() => {
                      onSelectProblem(prob);
                      setOpen(false);
                    }}
                    className={cx(
                      'flex w-full items-start gap-2.5 px-4 py-3 text-left',
                      isSelected ? 'bg-slate-100' : 'hover:bg-slate-50'
                    )}
                  >
                    <IndexDot done={!!prog?.accepted} active={isSelected}>
                      {idx + 1}
                    </IndexDot>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-[13px] font-semibold text-[#0F2942]">{prob.title}</span>
                        <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-[#0F2942]">
                          {prob.points}đ
                        </span>
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-slate-500">
                        <span
                          className={cx(
                            'font-semibold',
                            prob.track === 'UDU' ? 'text-[#1D4ED8]' : 'text-[#0F766E]'
                          )}
                        >
                          {prob.track}
                        </span>{' '}
                        · {zoneName(prob.zoneId)} · {TIER_LABELS[prob.tier]}
                      </span>
                      {prog && prog.wrongAttempts > 0 && (
                        <span className="mt-0.5 block text-xs text-rose-700">
                          <span className="font-mono tabular-nums">{prog.wrongAttempts}</span> lần nộp sai ·
                          phạt <span className="font-mono tabular-nums">+{prog.wrongAttempts * 5}</span> phút
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="divide-y divide-slate-100">
            {STAGES.map((st) => {
              const items = labs.filter((l) => l.stage === st);
              if (items.length === 0) return null;
              return (
                <div key={st}>
                  <p className="border-b border-slate-100 bg-slate-50 px-4 py-1.5 text-xs font-semibold text-slate-600">
                    {STAGE_LABELS[st]} ·{' '}
                    <span className="font-mono font-medium tabular-nums">{items.length}</span> bài
                  </p>
                  <ul className="divide-y divide-slate-100">
                    {items.map((lab) => {
                      const isSelected = lab.id === activeLabId;
                      const done = labAcceptedIds.includes(lab.id);
                      return (
                        <li key={lab.id}>
                          <button
                            type="button"
                            aria-current={isSelected ? 'true' : undefined}
                            onClick={() => {
                              onSelectLab(lab);
                              setOpen(false);
                            }}
                            className={cx(
                              'flex w-full items-start gap-2.5 px-4 py-3 text-left',
                              isSelected ? 'bg-slate-100' : 'hover:bg-slate-50'
                            )}
                          >
                            <span
                              className={cx(
                                'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full',
                                done ? 'bg-emerald-600 text-white' : 'border border-slate-300'
                              )}
                            >
                              {done && <Check className="h-3 w-3" strokeWidth={2.5} />}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-[13px] font-semibold leading-snug text-[#0F2942]">
                                {lab.title}
                              </span>
                              <span className="mt-0.5 block text-xs text-slate-500">
                                <span
                                  className={cx(
                                    'font-semibold',
                                    lab.track === 'UDU' ? 'text-[#1D4ED8]' : 'text-[#0F766E]'
                                  )}
                                >
                                  {lab.track}
                                </span>{' '}
                                · <span className="font-mono tabular-nums">+{lab.xpReward}</span> XP
                              </span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}

/* ---------- Đề bài ---------- */

export function ProblemStatement({
  problem,
  solved,
  practice = false,
  kindLabel,
  lab,
}: {
  problem: ProblemDef;
  solved: boolean;
  practice?: boolean;
  /** Dạng bài, ví dụ "Sửa lỗi" hay "Điền chỗ trống". */
  kindLabel?: string;
  /** Bài luyện đang mở ở Phòng Lab. */
  lab?: LabProblemDef;
}) {
  return (
    <Card as="article" className="space-y-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <TrackBadge track={problem.track} />
        <Badge>{zoneName(problem.zoneId)}</Badge>
        <Badge>{TIER_LABELS[problem.tier]}</Badge>
        {kindLabel && <Badge tone="warn">{kindLabel}</Badge>}
        {!practice && (
          <Badge tone="navy">
            <span className="font-mono tabular-nums">{problem.points}</span> điểm
          </Badge>
        )}
        {solved && (
          <Badge tone="success">
            <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
            Đã giải đúng
          </Badge>
        )}
      </div>

      {lab && (
        <p className="text-[13px] leading-relaxed text-slate-600">
          <span className="font-semibold text-[#0F2942]">Bài luyện: {lab.title}.</span> {lab.summary}
        </p>
      )}

      <h2 className="text-lg font-bold tracking-[-0.01em] text-[#0F2942]">{problem.title}</h2>
      {problem.storyContext && (
        <p className="text-[13px] leading-relaxed text-slate-500">{problem.storyContext}</p>
      )}
      <p className="max-w-[75ch] text-sm leading-relaxed text-slate-700">{problem.statement}</p>

      <dl className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 sm:grid-cols-2">
        <div className="min-w-0">
          <dt className="text-xs font-semibold text-[#0F2942]">Dữ liệu vào</dt>
          <dd className="mt-1 break-words text-[13px] leading-relaxed text-slate-600">{problem.inputSpec}</dd>
        </div>
        <div className="min-w-0">
          <dt className="text-xs font-semibold text-[#0F2942]">Kết quả in ra</dt>
          <dd className="mt-1 break-words text-[13px] leading-relaxed text-slate-600">{problem.outputSpec}</dd>
        </div>
      </dl>
    </Card>
  );
}

/* ---------- Số liệu đêm thi ---------- */

export function ContestStats({
  windowState,
  remainingSeconds,
  graceSeconds,
  extraMinutes,
  contestDateLabel,
  solvedCount,
  problemCount,
  wrongCount,
  penaltyMinutes,
}: {
  windowState: ContestWindowState;
  remainingSeconds: number;
  graceSeconds: number;
  extraMinutes: number;
  /** Ví dụ "Chủ Nhật 31/01/2027". */
  contestDateLabel: string;
  solvedCount: number;
  problemCount: number;
  wrongCount: number;
  penaltyMinutes: number;
}) {
  const clock =
    windowState === 'LOCKED'
      ? { label: 'Giờ mở đề', value: '20:00', hint: contestDateLabel }
      : windowState === 'GRACE_5S'
        ? {
            label: 'Đang thu bài',
            value: formatClock(graceSeconds),
            hint: 'Hết giờ theo lịch của vòng, nhận thêm 5 giây',
          }
        : {
            label: 'Thời gian còn lại',
            value: formatClock(remainingSeconds),
            hint:
              extraMinutes > 0
                ? `Đã cộng ${extraMinutes} phút bù giờ`
                : 'Đồng hồ chung cả nước, theo giờ máy chủ',
          };

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Stat label={clock.label} value={clock.value} hint={clock.hint} />
      <Stat label="Bài đã giải đúng" value={`${solvedCount}/${problemCount}`} hint="Mỗi bài đúng hết mới có điểm" />
      <Stat label="Lần nộp sai" value={wrongCount} hint="Mỗi lần cộng 5 phút phạt" />
      <Stat label="Thời gian phạt" value={`${penaltyMinutes} phút`} hint="Dùng để xếp hạng khi bằng điểm" />
    </div>
  );
}

/* ---------- Cách tính điểm ---------- */

export function ScoringRulesCard({ practice = false }: { practice?: boolean }) {
  return (
    <Card>
      <CardTitle icon={<Scale className="h-4 w-4 text-slate-500" strokeWidth={1.75} />}>
        {practice ? 'Luyện tập ở Phòng Lab' : 'Cách tính điểm'}
      </CardTitle>
      {practice ? (
        <ul className="mt-3 list-disc space-y-1.5 pl-4 text-[13px] leading-relaxed text-slate-600 marker:text-slate-300">
          <li>Bài luyện không tính điểm thi và không tính phạt. Bạn nộp lại bao nhiêu lần cũng được.</li>
          <li>Mỗi vòng có 15 bài luyện: 2 làm quen, 6 cơ bản, 5 nâng cao, 2 đấu tập trùm.</li>
          <li>Giải đúng từ 5 bài luyện của vòng để đủ điều kiện xét giải Chuyên cần Lab &amp; Lan tỏa.</li>
        </ul>
      ) : (
        <ul className="mt-3 list-disc space-y-1.5 pl-4 text-[13px] leading-relaxed text-slate-600 marker:text-slate-300">
          <li>
            10 bài, tổng 100 điểm: 4 bài Khởi động × 6 điểm, 4 bài Thử thách × 10 điểm, 2 bài Trùm cuối
            × 18 điểm. Bạn giải theo thứ tự nào cũng được.
          </li>
          <li>Một bài chỉ được điểm khi đúng tất cả bộ kiểm thử.</li>
          <li>
            Thời gian phạt của một bài là số phút từ 20:00 đến lần nộp đúng đầu tiên, cộng 5 phút cho
            mỗi lần nộp sai trước đó. Chỉ tính với bài đã giải đúng.
          </li>
          <li>Lỗi cú pháp và lỗi biên dịch không bị tính phạt.</li>
          <li>Mỗi bài nộp tối đa 1 lần trong 15 giây.</li>
          <li>
            Đúng 21:30 hệ thống tự thu bài và đóng cổng nộp. Bài gửi kịp trước giờ đóng vẫn được nhận
            thêm trong 5 giây.
          </li>
          <li>Vào muộn sau 20:00 bạn vẫn thi được, nhưng chỉ còn thời gian đến 21:30.</li>
        </ul>
      )}
    </Card>
  );
}

/* ---------- Dữ liệu mẫu: xem thử các tình huống trong đêm thi ---------- */

const WINDOW_OPTIONS: { value: ContestWindowState; label: string; testId: string }[] = [
  { value: 'LOCKED', label: 'Trước 20:00', testId: 'ntp-mode-LOCKED' },
  { value: 'ACTIVE', label: 'Đang thi', testId: 'ntp-mode-ACTIVE' },
  { value: 'GRACE_5S', label: 'Vừa hết giờ', testId: 'ntp-mode-GRACE_5S' },
];

export function SampleStateCard({
  windowState,
  onWindowChange,
  offline,
  onToggleOffline,
  onSecondDevice,
}: {
  windowState: ContestWindowState;
  onWindowChange: (next: ContestWindowState) => void;
  offline: boolean;
  onToggleOffline: () => void;
  onSecondDevice?: () => void;
}) {
  // Bảng giả lập tình huống chỉ dành cho bản chạy thử trên trình duyệt; có máy chủ thì giờ thi và phiên do máy chủ quyết định.
  if (apiEnabled) return null;
  return (
    <Card>
      <CardTitle
        icon={<SlidersHorizontal className="h-4 w-4 text-slate-500" strokeWidth={1.75} />}
        hint={<Badge>Dữ liệu mẫu</Badge>}
      >
        Xem thử các tình huống trong đêm thi
      </CardTitle>
      <div className="mt-3 flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="text-[13px] text-slate-600">Thời điểm:</span>
          <Segmented
            label="Thời điểm trong đêm thi"
            value={windowState}
            onChange={onWindowChange}
            options={WINDOW_OPTIONS}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" data-testid="simulate-offline-btn" aria-pressed={offline} onClick={onToggleOffline}>
            {offline ? (
              <>
                <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
                Kết nối lại
              </>
            ) : (
              <>
                <WifiOff className="h-3.5 w-3.5" strokeWidth={1.75} />
                Thử mất mạng
              </>
            )}
          </Button>
          {onSecondDevice && (
            <Button size="sm" data-testid="simulate-single-session-btn" onClick={onSecondDevice}>
              <Smartphone className="h-3.5 w-3.5" strokeWidth={1.75} />
              Thử đăng nhập ở máy khác
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}

/* ---------- Trạng thái bản nháp và kết nối ---------- */

export function DraftStatusLine({ lastSaved, offline }: { lastSaved: string; offline: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-1 text-xs text-slate-500">
      <span className="inline-flex items-center gap-1.5">
        <Save className="h-3.5 w-3.5" strokeWidth={1.75} />
        Bản nháp tự lưu mỗi 30 giây · lần gần nhất:{' '}
        <span className="font-mono tabular-nums">{lastSaved}</span>
      </span>
      <span className={cx('inline-flex items-center gap-1.5', offline && 'font-semibold text-amber-800')}>
        {offline ? (
          <WifiOff className="h-3.5 w-3.5" strokeWidth={1.75} />
        ) : (
          <Wifi className="h-3.5 w-3.5" strokeWidth={1.75} />
        )}
        {offline ? 'Đang mất kết nối' : 'Đang kết nối'}
      </span>
    </div>
  );
}

export function OfflineBanner({
  message,
  offline,
  onClose,
}: {
  message: string;
  offline: boolean;
  onClose: () => void;
}) {
  return (
    <div data-testid="offline-notice-banner" role="status">
      <Notice
        tone={offline ? 'warn' : 'success'}
        icon={
          offline ? (
            <WifiOff className="h-4 w-4" strokeWidth={1.75} />
          ) : (
            <Wifi className="h-4 w-4" strokeWidth={1.75} />
          )
        }
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <span>{message}</span>
          <Button variant="ghost" size="sm" onClick={onClose} className="self-start sm:self-auto">
            Đóng
          </Button>
        </div>
      </Notice>
    </div>
  );
}

/** Hiện khi đã hết 90 phút: còn nhận bài trong 5 giây, sau đó đóng cổng nộp. */
export function TimeUpNotice({ graceSeconds, onBackToActive }: { graceSeconds: number; onBackToActive?: () => void }) {
  return (
    <Notice
      tone="warn"
      icon={<AlertTriangle className="h-4 w-4" strokeWidth={1.75} />}
      title="Đã hết giờ làm bài (21:30)"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <span>
          {graceSeconds > 0
            ? `Hệ thống còn nhận bài bạn đã gửi trong ${graceSeconds} giây nữa.`
            : 'Cổng nộp bài đã đóng. Những bài bạn đã nộp vẫn được chấm hết.'}
        </span>
        {onBackToActive && (
          <Button size="sm" onClick={onBackToActive} className="self-start sm:self-auto">
            Quay lại lúc đang thi
          </Button>
        )}
      </div>
    </Notice>
  );
}

/* ---------- Chưa vào thi được ---------- */

export function Under16Panel({
  fullName,
  age,
  onGoLab,
  onGoRegister,
}: {
  fullName: string;
  age: number;
  onGoLab: () => void;
  onGoRegister: () => void;
}) {
  return (
    <Card data-testid="under16-lock-panel" className="mx-auto max-w-2xl">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-700">
          <ShieldAlert className="h-5 w-5" strokeWidth={1.75} />
        </span>
        <div className="min-w-0">
          <h2 className="text-base font-bold text-[#0F2942]">Bạn cần phụ huynh đồng ý trước khi vào đêm thi</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
            <strong className="text-[#0F2942]">{fullName}</strong> ({age} tuổi) chưa đủ 16 tuổi nên theo Luật
            91/2025/QH15, hồ sơ phải có xác nhận đồng ý của phụ huynh mới được vào thi. Hồ sơ sẽ tự xóa sau{' '}
            <strong className="text-[#0F2942]">168 giờ</strong> (7 ngày) nếu chưa có xác nhận. Trong lúc chờ,
            bạn vẫn luyện tập ở Phòng Lab được.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="primary" onClick={onGoLab}>
              Sang Phòng Lab
            </Button>
            <Button onClick={onGoRegister}>Về trang đăng ký</Button>
          </div>
        </div>
      </div>
    </Card>
  );
}

export function LockedPanel({
  contestDateLabel,
  storyTitle,
  storyText,
  storySkipped,
  onSkipStory,
  onOpenRoom,
}: {
  contestDateLabel: string;
  storyTitle: string;
  storyText: React.ReactNode;
  storySkipped: boolean;
  onSkipStory: () => void;
  onOpenRoom: () => void;
}) {
  return (
    <Card data-testid="arena-locked-panel" className="mx-auto max-w-3xl space-y-4">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[#0F2942]">
          <Lock className="h-5 w-5" strokeWidth={1.75} />
        </span>
        <div className="min-w-0">
          <h2 className="text-base font-bold text-[#0F2942]">Đề sẽ mở lúc 20:00, {contestDateLabel}</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
            Cả 10 bài mở cùng lúc cho mọi thí sinh đúng{' '}
            <span className="font-mono tabular-nums text-[#0F2942]">20:00:00</span> và cổng nộp bài đóng lúc{' '}
            <span className="font-mono tabular-nums text-[#0F2942]">21:30:00</span> (giờ máy chủ, GMT+7). Vào
            muộn bạn vẫn thi được, nhưng chỉ còn thời gian đến 21:30.
          </p>
        </div>
      </div>

      {!storySkipped ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-sm font-bold text-[#0F2942]">{storyTitle}</h3>
            <Button variant="ghost" size="sm" onClick={onSkipStory} className="-mr-1 -mt-1 shrink-0">
              Bỏ qua
            </Button>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-slate-700">{storyText}</p>
        </div>
      ) : (
        <p className="text-sm text-slate-600">Bạn đã bỏ qua phần mở đầu câu chuyện.</p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
        <span className="inline-flex items-center gap-2 text-[13px] text-slate-500">
          <Badge>Dữ liệu mẫu</Badge>
          Xem phòng thi lúc đề đã mở
        </span>
        <Button variant="primary" onClick={onOpenRoom}>
          Mở phòng thi
        </Button>
      </div>
    </Card>
  );
}
