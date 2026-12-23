'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Lightbulb,
  List,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { SubmissionHistory } from '../components/SubmissionHistory';
import { useArena } from '../context/ArenaContext';
import {
  CONTEST_PROBLEMS,
  getLabProblemsByRound,
  getProblemByRoundAndZone,
  getProblemsByRound,
} from '../data/problems';
import { CAMPUS_ZONES } from '../data/schools';
import { BlocklyWorkspace } from '../engines/blockly/BlocklyWorkspace';
import type { BlocklyModeKey } from '../engines/blockly/blocklyConfig';
import {
  MAZE_MAX_BLOCKS,
  runMazeAntiHardcodeSuite,
  type MazeSuiteResult,
} from '../engines/maze/mazeEngine';
import { runBirdSimulation, type BirdRunResult } from '../engines/bird/birdEngine';
import {
  evaluateTurtleAgainstPreset,
  type TurtleExecutionResult,
  type TurtlePresetId,
} from '../engines/turtle/turtleEngine';
import { runTestCases, type JudgeRunResult } from '../engines/judge/codeJudge';
import { BirdStage, MazeStage, TurtleStage } from '../components/CanvasStages';
import { IftttSensorSimulator, UduAppPreview } from '../components/Simulators2D';
import { CodeEditorBox, Under16Panel } from '../components/CodeEditorBox';
import { apiEnabled } from '../api/client';
import { useConsentLocked } from '../hooks/session';
import { TOKEN_COLOR_CLASS, tokenizeCodeLine } from '../utils/syntaxHighlight';
import type { CodeLanguage, DifficultyTier, LabStage, ProblemDef } from '../types';
import { Badge, Button, Notice, Segmented, TrackBadge, cx } from '../ui';

type InspectorTab = 'python' | 'tests' | 'brief';

const STAGE_LABELS: Record<LabStage, string> = {
  INTRO: 'Làm quen (2)',
  BASIC: 'Cơ bản (6)',
  ADVANCED: 'Nâng cao (5)',
  BOSS_PRACTICE: 'Đấu tập trùm (2)',
};

const TIER_LABELS: Record<DifficultyTier, string> = {
  WARMUP: 'Khởi động',
  CHALLENGE: 'Thử thách',
  BOSS: 'Trùm cuối',
};

/** Đêm Đấu trường: mỗi bài chỉ nộp một lượt trong 15 giây. Phòng Lab nộp thoải mái. */
const SUBMIT_COOLDOWN_SECONDS = 15;

const ENGINE_LABELS: Partial<Record<ProblemDef['engineType'], string>> = {
  blockly_maze: 'Ghép khối · mê cung 4 bản đồ',
  blockly_bird: 'Ghép khối · điều khiển drone',
  blockly_turtle: 'Ghép khối · vẽ khớp mẫu từ 95%',
  blockly_ifttt: 'Ghép khối · mô phỏng cảm biến',
  blockly_udu: 'Ghép khối · xem trước ứng dụng',
};

/** Khung kết quả một lần chấm: xanh khi đạt, đỏ nhạt khi chưa đạt. */
function Verdict({
  passed,
  title,
  children,
  testId,
}: {
  passed: boolean;
  title: React.ReactNode;
  children?: React.ReactNode;
  testId?: string;
}) {
  return (
    <div
      data-testid={testId}
      className={cx(
        'rounded-xl border p-3 text-xs leading-relaxed',
        passed
          ? 'border-emerald-100 bg-emerald-50/70 text-emerald-900'
          : 'border-rose-200 bg-rose-50 text-rose-900',
      )}
    >
      <p className="flex items-start gap-1.5 text-sm font-semibold">
        {passed ? (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
        ) : (
          <XCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
        )}
        <span>{title}</span>
      </p>
      {children && <div className="mt-2 space-y-1.5">{children}</div>}
    </div>
  );
}

function evaluatePuzzlePython(pythonCode: string): {
  passed: boolean;
  aiotMatched: number;
  uduMatched: number;
  wrongCount: number;
  message: string;
} {
  const lines = pythonCode.split('\n');
  let currentTrack: 'AIoT' | 'UDU' | null = null;
  const aiotSet = new Set<string>();
  const uduSet = new Set<string>();
  let wrongCount = 0;

  for (const raw of lines) {
    const t = raw.trim();
    if (t === '# AIoT') {
      currentTrack = 'AIoT';
      continue;
    }
    if (t === '# UDU') {
      currentTrack = 'UDU';
      continue;
    }
    const m = t.match(/^match\("(AIoT|UDU):(\w+)"\)$/);
    if (m) {
      const itemTrack = m[1];
      const itemKey = `${m[1]}:${m[2]}`;
      if (!currentTrack || currentTrack !== itemTrack) {
        wrongCount += 1;
      } else if (itemTrack === 'AIoT') {
        aiotSet.add(itemKey);
      } else {
        uduSet.add(itemKey);
      }
    }
  }

  const passed = wrongCount === 0 && aiotSet.size === 3 && uduSet.size === 3;
  return {
    passed,
    aiotMatched: aiotSet.size,
    uduMatched: uduSet.size,
    wrongCount,
    message: passed
      ? 'Xuất sắc! Bạn đã phân loại đúng 3/3 cảm biến AIoT và 3/3 kiểu dữ liệu UDU.'
      : wrongCount > 0
        ? `Có ${wrongCount} khối đang gắn sai nhánh (AIoT/UDU). Hãy kiểm tra lại!`
        : `Đang đúng ${aiotSet.size}/3 khối AIoT và ${uduSet.size}/3 khối UDU. Mở danh mục Ghép cặp AIoT / UDU bên trái để kéo thêm khối còn thiếu!`,
  };
}

export const Round1StudioPage: React.FC = () => {
  const {
    state,
    currentUserCodeScoreByRound,
    labCountByRound,
    setRound1Selection,
    setActiveTab,
    recordContestSubmission,
    reportLabAttempt,
    saveBlocklyDraft,
    saveCodeDraft,
  } = useArena();

  const round1Problems = useMemo(() => getProblemsByRound(1), []);
  const round1Labs = useMemo(() => getLabProblemsByRound(1), []);

  const mode = state.selectedRound1Mode;
  const consentLocked = useConsentLocked();
  const isUnder16Locked = mode === 'contest' && consentLocked;
  const activeLab = useMemo(
    () => round1Labs.find((l) => l.id === state.selectedRound1LabId) ?? round1Labs[0],
    [round1Labs, state.selectedRound1LabId]
  );

  const activeContestProblem = useMemo(() => {
    if (mode === 'lab' && activeLab?.linkedContestProblemId) {
      return (
        CONTEST_PROBLEMS.find((p) => p.id === activeLab.linkedContestProblemId) ??
        round1Problems[0]
      );
    }
    return getProblemByRoundAndZone(1, state.selectedRound1Zone) ?? round1Problems[0];
  }, [mode, activeLab, state.selectedRound1Zone, round1Problems]);

  const isPuzzleLab = mode === 'lab' && activeLab?.engineType === 'blockly_puzzle';
  const isTurtleSquareLab = mode === 'lab' && activeLab?.id === 'lab-r1-02';

  // Determine Blockly Mode Key (or null if text code problem like thu_vien / cang_tin)
  const blocklyMode: BlocklyModeKey | null = useMemo(() => {
    if (isPuzzleLab) return 'puzzle';
    if (isTurtleSquareLab) return 'turtle_square';
    const p = activeContestProblem;
    if (p.engineType === 'blockly_maze') return 'maze';
    if (p.engineType === 'blockly_bird') return 'bird';
    if (p.engineType === 'blockly_turtle') {
      if (p.turtlePresetId === 'star') return 'turtle_star';
      if (p.turtlePresetId === 'square') return 'turtle_square';
      return 'turtle_hexagon';
    }
    if (p.blocklyMode === 'ifttt_fan') return 'ifttt_fan';
    if (p.blocklyMode === 'ifttt_garden') return 'ifttt_garden';
    if (p.blocklyMode === 'udu_card') return 'udu_card';
    if (p.blocklyMode === 'udu_bus') return 'udu_bus';
    return null;
  }, [isPuzzleLab, isTurtleSquareLab, activeContestProblem]);

  const turtlePresetId: TurtlePresetId = useMemo(() => {
    if (isTurtleSquareLab) return 'square';
    return activeContestProblem.turtlePresetId ?? 'hexagon';
  }, [isTurtleSquareLab, activeContestProblem]);

  const draftKey = isPuzzleLab
    ? 'lab-r1-01-puzzle'
    : isTurtleSquareLab
      ? 'lab-r1-02-square'
      : `r1-${activeContestProblem.id}`;

  // Navigation & Drawer / Fullscreen states
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [resizeTrigger, setResizeTrigger] = useState(0);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('python');

  // Workspace states
  const [generatedPython, setGeneratedPython] = useState('');
  const [blockCount, setBlockCount] = useState(0);
  const [loadSolutionTrigger, setLoadSolutionTrigger] = useState(0);
  const [resetStarterTrigger, setResetStarterTrigger] = useState(0);
  const [hintsOpen, setHintsOpen] = useState(0);

  // Results for each engine type
  const [mazeResult, setMazeResult] = useState<MazeSuiteResult | null>(null);
  const [birdResult, setBirdResult] = useState<BirdRunResult | null>(null);
  const [turtleResult, setTurtleResult] = useState<TurtleExecutionResult | null>(null);
  const [judgeResult, setJudgeResult] = useState<JudgeRunResult | null>(null);
  const [puzzleResult, setPuzzleResult] = useState<ReturnType<typeof evaluatePuzzlePython> | null>(
    null
  );

  // Text-code mode state for thu_vien & cang_tin
  const [codeLang, setCodeLang] = useState<CodeLanguage>('python');
  const [textCode, setTextCode] = useState(activeContestProblem.starterCode.python);

  // Active index for Prev / Next quick-step navigation
  const activeIndex = useMemo(() => {
    if (mode === 'lab') {
      return Math.max(
        0,
        round1Labs.findIndex((l) => l.id === activeLab.id)
      );
    }
    return Math.max(
      0,
      round1Problems.findIndex((p) => p.zoneId === activeContestProblem.zoneId)
    );
  }, [mode, round1Labs, activeLab.id, round1Problems, activeContestProblem.zoneId]);

  const totalItems = mode === 'lab' ? round1Labs.length : round1Problems.length;
  const solvedContestCount = useMemo(
    () => round1Problems.filter((p) => state.contestProgress[p.id]?.accepted).length,
    [round1Problems, state.contestProgress]
  );

  // Giãn cách nộp bài 15 giây cho từng bài ở Đêm Đấu trường (giữ cục bộ trong màn này).
  const [lastSubmitAt, setLastSubmitAt] = useState<Record<string, number>>({});
  const [nowMs, setNowMs] = useState(0);
  const activeLastSubmitAt = lastSubmitAt[activeContestProblem.id] ?? 0;

  useEffect(() => {
    if (mode !== 'contest' || !activeLastSubmitAt) return;
    const timer = window.setInterval(() => {
      const now = Date.now();
      setNowMs(now);
      if (now - activeLastSubmitAt >= SUBMIT_COOLDOWN_SECONDS * 1000) window.clearInterval(timer);
    }, 500);
    return () => window.clearInterval(timer);
  }, [mode, activeLastSubmitAt]);

  const waitSeconds =
    mode === 'contest' && activeLastSubmitAt
      ? Math.max(0, SUBMIT_COOLDOWN_SECONDS - Math.floor((nowMs - activeLastSubmitAt) / 1000))
      : 0;
  const contestLocked = mode === 'contest' && state.arenaWindowState === 'LOCKED';
  const submitBlocked = contestLocked || waitSeconds > 0;

  /** Bọc một lượt nộp: chặn khi đề chưa mở hoặc chưa đủ 15 giây, còn lại chạy đúng handler cũ. */
  const guardSubmit = (run: () => void) => () => {
    if (mode === 'contest') {
      if (state.arenaWindowState === 'LOCKED') return;
      const now = Date.now();
      if (activeLastSubmitAt && now - activeLastSubmitAt < SUBMIT_COOLDOWN_SECONDS * 1000) {
        setNowMs(now);
        return;
      }
      setLastSubmitAt((prev) => ({ ...prev, [activeContestProblem.id]: now }));
      setNowMs(now);
    }
    run();
  };

  const handleModeChange = (next: 'contest' | 'lab') => {
    setRound1Selection(state.selectedRound1Zone, next);
    setResizeTrigger((n) => n + 1);
  };

  const handleStepProblem = (delta: -1 | 1) => {
    const nextIdx = (activeIndex + delta + totalItems) % totalItems;
    if (mode === 'lab') {
      const target = round1Labs[nextIdx];
      if (target) setRound1Selection(target.zoneId, 'lab', target.id);
    } else {
      const target = round1Problems[nextIdx];
      if (target) setRound1Selection(target.zoneId, 'contest');
    }
    setResizeTrigger((n) => n + 1);
  };

  // Reset results when switching problems/modes
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMazeResult(null);
    setBirdResult(null);
    setTurtleResult(null);
    setJudgeResult(null);
    setPuzzleResult(null);
    setHintsOpen(0);
    setLoadSolutionTrigger(0);
    setResetStarterTrigger(0);
    setInspectorTab('python');

    const savedDraft = state.codeDrafts[`${activeContestProblem.id}:${codeLang}`];
    setTextCode(savedDraft ?? activeContestProblem.starterCode[codeLang]);
  }, [draftKey, activeContestProblem.id, codeLang]);

  // Escape exits fullscreen or drawer cleanly
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isFullscreen) {
          setIsFullscreen(false);
          setResizeTrigger((n) => n + 1);
        } else if (drawerOpen) {
          setDrawerOpen(false);
          setResizeTrigger((n) => n + 1);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen, drawerOpen]);

  const toggleFullscreen = () => {
    setIsFullscreen((prev) => !prev);
    setResizeTrigger((n) => n + 1);
  };

  const handleBlocklyCodeChange = useCallback((code: string, count: number) => {
    setGeneratedPython(code);
    setBlockCount(count);
  }, []);

  /** Mã Python sinh từ khối lệnh, kèm cấu trúc khối đã lưu, để máy chủ giữ lại bài làm. */
  const blockSource = () => ({ code: generatedPython, blockly: state.blocklyDrafts[draftKey] || '{}' });

  const recordSuccess = (accepted: boolean, accuracy?: number) => {
    if (mode === 'lab') {
      reportLabAttempt(activeLab.id, accepted, 'python', blockSource());
    } else {
      recordContestSubmission(activeContestProblem.id, accepted, 'python', accuracy, blockSource());
    }
  };

  const handleRunMaze = () => {
    const maxB = activeContestProblem.maxBlocks ?? MAZE_MAX_BLOCKS;
    const res = runMazeAntiHardcodeSuite(generatedPython, blockCount, maxB);
    setMazeResult(res);
    setInspectorTab('tests');
    recordSuccess(res.allPassed);
  };

  const handleRunBird = () => {
    const res = runBirdSimulation(generatedPython);
    setBirdResult(res);
    setInspectorTab('tests');
    recordSuccess(res.passed);
  };

  const handleRunTurtle = () => {
    const res = evaluateTurtleAgainstPreset(generatedPython, turtlePresetId);
    setTurtleResult(res);
    setInspectorTab('tests');
    recordSuccess(res.accepted, res.accuracyPercent);
  };

  const handleRunBlocklyJudge = () => {
    const res = runTestCases('python', generatedPython, activeContestProblem.testCases);
    setJudgeResult(res);
    setInspectorTab('tests');
    recordSuccess(res.allPassed);
  };

  const handleRunPuzzle = () => {
    const res = evaluatePuzzlePython(generatedPython);
    setPuzzleResult(res);
    setInspectorTab('tests');
    reportLabAttempt(activeLab.id, res.passed, 'python', blockSource());
  };

  const handleRunTextJudge = () => {
    const res = runTestCases(codeLang, textCode, activeContestProblem.testCases);
    setJudgeResult(res);
    if (mode === 'lab') {
      reportLabAttempt(activeLab.id, res.allPassed, codeLang, { code: textCode });
    } else {
      recordContestSubmission(activeContestProblem.id, res.allPassed, codeLang, undefined, { code: textCode, compileError: Boolean(res.compileError) });
    }
  };

  const zoneInfo = CAMPUS_ZONES.find(
    (z) => z.id === (mode === 'lab' ? activeLab.zoneId : activeContestProblem.zoneId)
  );
  const currentMaxBlocks =
    blocklyMode === 'maze' ? (activeContestProblem.maxBlocks ?? MAZE_MAX_BLOCKS) : undefined;

  const activeTitle = isPuzzleLab
    ? activeLab.title
    : isTurtleSquareLab
      ? activeLab.title
      : activeContestProblem.title;

  const activeStatement = isPuzzleLab
    ? 'Kéo-thả 6 khối thiết bị / kiểu dữ liệu từ danh mục Ghép cặp AIoT / UDU vào đúng hai nhánh AIoT (Nhiệt độ, Hồng ngoại, Ánh sáng) và UDU (JSON, Mã thẻ Chuỗi, Số nguyên hàng chờ).'
    : isTurtleSquareLab
      ? 'Sử dụng khối Lặp lại 4 lần (danh mục Điều khiển) kết hợp Tiến thẳng 100px và Rẽ phải 90° (danh mục Bút vẽ Turtle) để vẽ hình vuông khớp bóng mờ ≥ 95%.'
      : activeContestProblem.statement;

  const activeTrack = mode === 'lab' ? activeLab.track : activeContestProblem.track;
  const activeSolved =
    mode === 'lab'
      ? state.labAcceptedIds.includes(activeLab.id)
      : Boolean(state.contestProgress[activeContestProblem.id]?.accepted);

  // Summary badge for Kết quả Test case tab
  const testStatusSummary = useMemo(() => {
    if (judgeResult) {
      return {
        passed: judgeResult.allPassed,
        label: `${judgeResult.passedCount}/${judgeResult.totalCount}`,
      };
    }
    if (mazeResult) {
      return {
        passed: mazeResult.allPassed,
        label: `${mazeResult.passedCount}/${mazeResult.totalMaps}`,
      };
    }
    if (birdResult) {
      return {
        passed: birdResult.passed,
        label: birdResult.passed ? 'Đạt' : 'Chưa đạt',
      };
    }
    if (turtleResult) {
      return {
        passed: turtleResult.accepted,
        label: `${turtleResult.accuracyPercent}%`,
      };
    }
    if (puzzleResult) {
      return {
        passed: puzzleResult.passed,
        label: `${puzzleResult.aiotMatched + puzzleResult.uduMatched}/6`,
      };
    }
    return null;
  }, [judgeResult, mazeResult, birdResult, turtleResult, puzzleResult]);

  const highlightedPythonLines = useMemo(() => {
    const raw =
      generatedPython.trim() ||
      '# Mở các danh mục màu bên trái (Sự kiện, Điều khiển, Logic, Biến số, Toán học)\n# và kéo ghép các khối lệnh dưới khối "Khi chương trình chạy"...';
    return raw.split('\n').map((line) => tokenizeCodeLine(line, 'python'));
  }, [generatedPython]);

  // Bộ kiểm thử có đầu vào/đầu ra đọc được (bài mô phỏng cảm biến và ứng dụng).
  const showsIoCases = Boolean(
    blocklyMode && (blocklyMode.startsWith('ifttt_') || blocklyMode.startsWith('udu_'))
  );
  const listsContestCases = !isPuzzleLab && !isTurtleSquareLab;
  const pythonLineCount = generatedPython.trim() ? generatedPython.trim().split('\n').length : 0;
  const overBlockLimit = Boolean(currentMaxBlocks && blockCount > currentMaxBlocks);

  const renderHints = (hintButtonTestId?: string) => (
    <div className="space-y-2 border-t border-slate-100 pt-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-sm font-semibold text-[#0F2942]">
          <Lightbulb className="h-4 w-4 text-amber-600" strokeWidth={1.75} />
          Gợi ý (3 nấc)
        </span>
        <Button
          size="sm"
          data-testid={hintButtonTestId}
          onClick={() => setHintsOpen((h) => (h >= 3 ? 0 : h + 1))}
        >
          {hintsOpen >= 3 ? 'Ẩn gợi ý' : `Xem gợi ý ${hintsOpen + 1}/3`}
        </Button>
      </div>
      {hintsOpen > 0 ? (
        <ol className="space-y-1.5">
          {activeContestProblem.hints.slice(0, hintsOpen).map((h, i) => (
            <li
              key={i}
              className="rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-xs leading-relaxed text-amber-900"
            >
              <strong className="font-semibold">Gợi ý {i + 1}:</strong> {h}
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-xs text-slate-500">
          Bạn mở lần lượt từng gợi ý khi bí. Mở gợi ý không bị trừ điểm.
        </p>
      )}
    </div>
  );

  const submitNotices = (
    <>
      {contestLocked && (
        <Notice tone="warn" icon={<Clock className="h-4 w-4" strokeWidth={1.75} />}>
          Đề chưa mở nên bạn chưa nộp bài được.
        </Notice>
      )}
      {!contestLocked && waitSeconds > 0 && (
        <div role="status">
          <Notice tone="warn" icon={<Clock className="h-4 w-4" strokeWidth={1.75} />}>
            Bạn vừa nộp bài này. Bạn nộp lại được sau{' '}
            <strong className="font-mono tabular-nums">{waitSeconds}</strong> giây.
          </Notice>
        </div>
      )}
    </>
  );

  return (
    <div className="arena-page mx-auto w-full max-w-[1600px] space-y-3 px-3 py-4 sm:px-5">
      {/* Thanh bài: chọn bài, nhãn bài, chuyển Đêm Đấu trường / Phòng Lab, điểm vòng */}
      <div className="rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5">
          <div className="flex shrink-0 items-center gap-1">
            <Button
              size="sm"
              data-testid="r1-open-drawer-btn"
              onClick={() => setDrawerOpen(true)}
            >
              <List className="h-4 w-4" strokeWidth={1.75} />
              Danh sách bài
            </Button>
            <Button
              variant="ghost"
              size="sm"
              data-testid="r1-prev-problem-btn"
              onClick={() => handleStepProblem(-1)}
              title="Bài trước"
              aria-label="Bài trước"
            >
              <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
            </Button>
            <span className="font-mono text-xs font-semibold tabular-nums text-[#0F2942]">
              {activeIndex + 1}/{totalItems}
            </span>
            <Button
              variant="ghost"
              size="sm"
              data-testid="r1-next-problem-btn"
              onClick={() => handleStepProblem(1)}
              title="Bài sau"
              aria-label="Bài sau"
            >
              <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
            </Button>
          </div>

          <div className="flex min-w-0 flex-1 basis-64 flex-wrap items-center gap-x-2 gap-y-1">
            <TrackBadge track={activeTrack} />
            <h1 className="min-w-0 max-w-full truncate text-sm font-bold text-[#0F2942] sm:text-base">
              {activeTitle}
            </h1>
            {zoneInfo?.name && <span className="text-xs text-slate-500">{zoneInfo.name}</span>}
            {mode === 'contest' && (
              <Badge>
                {TIER_LABELS[activeContestProblem.tier]} ·{' '}
                <span className="font-mono tabular-nums">{activeContestProblem.points}</span> điểm
              </Badge>
            )}
            {activeSolved && (
              <Badge tone="success">
                <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                Đã đạt
              </Badge>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <Segmented
              label="Chọn Đêm Đấu trường hoặc Phòng Lab"
              value={mode}
              onChange={handleModeChange}
              options={[
                { value: 'contest', label: 'Đêm Đấu trường', testId: 'r1-mode-contest' },
                { value: 'lab', label: 'Phòng Lab', testId: 'r1-mode-lab' },
              ]}
            />
            <p className="text-xs text-slate-500">
              Điểm Vòng 1{' '}
              <span className="font-mono text-sm font-bold tabular-nums text-[#0F2942]">
                {currentUserCodeScoreByRound[1]}/100
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-slate-100 px-3 py-2 text-xs text-slate-600">
          {mode === 'contest' ? (
            <>
              {state.arenaWindowState === 'ACTIVE' ? (
                <Badge tone="success">Đang mở</Badge>
              ) : state.arenaWindowState === 'GRACE_5S' ? (
                <Badge tone="warn">Sắp khóa nộp bài</Badge>
              ) : (
                <Badge>Chưa mở</Badge>
              )}
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-slate-400" strokeWidth={1.75} />
                <span>
                  <span className="font-mono tabular-nums">20:00–21:30</span> Chủ Nhật{' '}
                  <span className="font-mono tabular-nums">17/01/2027</span> · 90 phút
                </span>
              </span>
              <span>
                Đã giải{' '}
                <span className="font-mono font-semibold tabular-nums text-[#0F2942]">
                  {solvedContestCount}/10
                </span>{' '}
                bài
              </span>
              <span>Đúng hết bộ kiểm thử mới có điểm · mỗi bài nộp lại sau 15 giây</span>
            </>
          ) : (
            <>
              <Badge tone={labCountByRound[1] >= 5 ? 'success' : 'aiot'}>
                Đã đạt <span className="font-mono tabular-nums">{labCountByRound[1]}</span> bài Lab
              </Badge>
              <span>
                Phòng Lab cho bạn nộp thoải mái, không trừ điểm và không tính vào giải thưởng tiền
                mặt. Giải đúng từ 5 bài Lab để đủ điều kiện xét Giải Chuyên cần Lab &amp; Lan tỏa
                Tháng.
              </span>
            </>
          )}
        </div>
      </div>

      {contestLocked && (
        <Notice
          tone="warn"
          icon={<Clock className="h-4 w-4" strokeWidth={1.75} />}
          title="Đêm Đấu trường chưa mở"
        >
          <p>
            10 bài thi mở cùng lúc vào 20:00 Chủ Nhật 17/01/2027 và khóa nộp lúc 21:30. Trong lúc
            chờ, bạn luyện ở Phòng Lab.
          </p>
          <Button size="sm" className="mt-2" onClick={() => handleModeChange('lab')}>
            Sang Phòng Lab
          </Button>
        </Notice>
      )}

      {/* Bố cục 2 cột: 68% khu ghép khối | 32% mô phỏng + 3 tab */}
      {isUnder16Locked ? (
        <Under16Panel
          fullName={state.profile.fullName}
          age={state.profile.age}
          onGoLab={() => handleModeChange('lab')}
          onGoRegister={() => setActiveTab('home')}
        />
      ) : blocklyMode ? (
        <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,68fr)_minmax(0,32fr)]">
          {/* Nền mờ khi mở toàn màn hình */}
          {isFullscreen && (
            <div className="fixed inset-0 z-[140] bg-slate-950/50" onClick={toggleFullscreen} />
          )}

          {/* Cột trái 68%: khu ghép khối */}
          <div
            className={
              isFullscreen
                ? 'fixed inset-3 z-[150] flex flex-col gap-2.5 rounded-2xl border border-slate-300 bg-white p-3'
                : 'flex min-w-0 flex-col gap-2.5 rounded-2xl border border-slate-200 bg-white p-3'
            }
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <h2 className="text-sm font-bold text-[#0F2942]">Khu ghép khối lệnh</h2>
                <span
                  data-testid="blockly-block-count"
                  className={cx(
                    'inline-flex h-6 shrink-0 items-center rounded-md px-2 font-mono text-xs font-semibold tabular-nums',
                    overBlockLimit ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-700',
                  )}
                >
                  {currentMaxBlocks
                    ? `${blockCount}/${currentMaxBlocks} khối`
                    : `${blockCount} khối`}
                </span>
                <span className="text-xs text-slate-500">Tự lưu mỗi 30 giây</span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {/* Đêm thi thật (đã nối máy chủ) không cho nạp đáp án; Phòng Lab và bản chạy thử thì có. */}
                {(!apiEnabled || mode === 'lab') && (
                  <Button
                    size="sm"
                    data-testid="blockly-load-solution-btn"
                    onClick={() => setLoadSolutionTrigger((n) => n + 1)}
                    title="Trợ giúp: điền sẵn lời giải mẫu vào khu ghép khối"
                  >
                    <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Nạp đáp án mẫu
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  data-testid="blockly-reset-btn"
                  onClick={() => setResetStarterTrigger((n) => n + 1)}
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Đặt lại
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  data-testid="blockly-fullscreen-btn"
                  onClick={toggleFullscreen}
                  aria-pressed={isFullscreen}
                >
                  {isFullscreen ? (
                    <>
                      <Minimize2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Thu nhỏ
                    </>
                  ) : (
                    <>
                      <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Toàn màn hình
                    </>
                  )}
                </Button>
              </div>
            </div>

            {overBlockLimit && (
              <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-900">
                Bài này chỉ cho dùng tối đa {currentMaxBlocks} khối. Bạn bỏ bớt{' '}
                {blockCount - (currentMaxBlocks ?? 0)} khối rồi hãy nộp.
              </p>
            )}

            {/* Tóm tắt nhiệm vụ ngay trên khu ghép khối */}
            <div className="flex items-start justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-700">
              <p className="line-clamp-2 leading-relaxed">
                <strong className="text-[#0F2942]">Nhiệm vụ:</strong> {activeStatement}
              </p>
              <button
                type="button"
                onClick={() => {
                  if (isFullscreen) {
                    setIsFullscreen(false);
                    setResizeTrigger((n) => n + 1);
                  }
                  setInspectorTab('brief');
                }}
                className="shrink-0 font-semibold text-[#0F2942] underline underline-offset-2 hover:text-[#173a5c]"
              >
                Xem đề và gợi ý
              </button>
            </div>

            <BlocklyWorkspace
              mode={blocklyMode}
              draftKey={draftKey}
              savedJson={state.blocklyDrafts[draftKey]}
              maxBlocks={currentMaxBlocks}
              loadSolutionTrigger={loadSolutionTrigger}
              resetStarterTrigger={resetStarterTrigger}
              resizeTrigger={resizeTrigger}
              onCodeChange={handleBlocklyCodeChange}
              onSaveDraft={saveBlocklyDraft}
              heightClass={
                isFullscreen ? 'flex-1 min-h-0' : 'min-h-[600px] lg:h-[calc(100vh-215px)]'
              }
            />
          </div>

          {/* Cột phải 32%: mô phỏng (trên) + 3 tab (dưới) */}
          <div className="min-w-0 space-y-3">
            {blocklyMode === 'maze' && (
              <MazeStage
                suiteResult={mazeResult}
                blockCount={blockCount}
                maxBlocks={currentMaxBlocks ?? MAZE_MAX_BLOCKS}
                onRunSuite={guardSubmit(handleRunMaze)}
                runVariant="accent"
                runDisabled={submitBlocked}
              />
            )}

            {blocklyMode === 'bird' && (
              <BirdStage
                runResult={birdResult}
                onRun={guardSubmit(handleRunBird)}
                runVariant="accent"
                runDisabled={submitBlocked}
              />
            )}

            {blocklyMode.startsWith('turtle_') && (
              <TurtleStage
                presetId={turtlePresetId}
                result={turtleResult}
                onRun={guardSubmit(handleRunTurtle)}
                onReset={() => setTurtleResult(null)}
                runVariant="accent"
                runDisabled={submitBlocked}
              />
            )}

            {blocklyMode === 'puzzle' && (
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="min-w-0">
                    <h3 className="flex items-center gap-1.5 text-sm font-bold text-[#0F2942]">
                      <BookOpen className="h-4 w-4 shrink-0 text-[#0F766E]" strokeWidth={1.75} />
                      Ghép cặp AIoT / UDU (30 giây)
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Kéo 6 khối từ danh mục Ghép cặp vào đúng 2 nhánh
                    </p>
                  </div>
                  <Button
                    variant="accent"
                    data-testid="puzzle-check-btn"
                    onClick={handleRunPuzzle}
                    className="w-full sm:w-auto"
                  >
                    <Play className="h-4 w-4" strokeWidth={1.75} />
                    Kiểm tra
                  </Button>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="space-y-1 rounded-xl bg-teal-50 p-2.5">
                    <div className="font-semibold text-[#0F766E]">Nhánh AIoT (3)</div>
                    <ul className="list-inside list-disc space-y-0.5 text-slate-700">
                      <li>Nhiệt độ (°C)</li>
                      <li>Hồng ngoại</li>
                      <li>Ánh sáng (Lux)</li>
                    </ul>
                  </div>
                  <div className="space-y-1 rounded-xl bg-blue-50 p-2.5">
                    <div className="font-semibold text-[#1D4ED8]">Nhánh UDU (3)</div>
                    <ul className="list-inside list-disc space-y-0.5 text-slate-700">
                      <li>Bản tin JSON</li>
                      <li>Mã thẻ HS</li>
                      <li>Số nguyên hàng chờ</li>
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {(blocklyMode === 'ifttt_fan' || blocklyMode === 'ifttt_garden') && (
              <div className="space-y-3">
                <IftttSensorSimulator
                  mode={blocklyMode === 'ifttt_fan' ? 'ifttt_classroom' : 'ifttt_garden'}
                  code={generatedPython}
                  language="python"
                />
                <Button
                  variant="accent"
                  data-testid="blockly-judge-btn"
                  onClick={guardSubmit(handleRunBlocklyJudge)}
                  disabled={submitBlocked}
                  className="w-full"
                >
                  <Play className="h-4 w-4" strokeWidth={1.75} />
                  Nộp bài · chấm {activeContestProblem.testCases.length} bộ kiểm thử
                </Button>
              </div>
            )}

            {(blocklyMode === 'udu_card' || blocklyMode === 'udu_bus') && (
              <div className="space-y-3">
                <UduAppPreview
                  mode={blocklyMode === 'udu_card' ? 'udu_card' : 'udu_bus'}
                  code={generatedPython}
                  language="python"
                />
                <Button
                  variant="accent"
                  data-testid="blockly-judge-btn"
                  onClick={guardSubmit(handleRunBlocklyJudge)}
                  disabled={submitBlocked}
                  className="w-full"
                >
                  <Play className="h-4 w-4" strokeWidth={1.75} />
                  Nộp bài · chấm {activeContestProblem.testCases.length} bộ kiểm thử
                </Button>
              </div>
            )}

            {submitNotices}

            {/* 3 tab: mã Python 3 | bộ kiểm thử | đề và gợi ý */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="border-b border-slate-100 p-2">
                <Segmented
                  label="Thông tin bài"
                  value={inspectorTab}
                  onChange={setInspectorTab}
                  options={[
                    { value: 'python', label: 'Mã Python 3', testId: 'r1-tab-python' },
                    {
                      value: 'tests',
                      testId: 'r1-tab-tests',
                      label: (
                        <>
                          Bộ kiểm thử
                          {testStatusSummary && (
                            <span
                              className={cx(
                                'rounded px-1.5 py-0.5 font-mono text-[11px] font-bold tabular-nums',
                                testStatusSummary.passed
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-rose-50 text-rose-700',
                              )}
                            >
                              {testStatusSummary.label}
                            </span>
                          )}
                        </>
                      ),
                    },
                    { value: 'brief', label: 'Đề và gợi ý', testId: 'r1-tab-brief' },
                  ]}
                />
              </div>

              {/* Tab 1: mã Python 3 sinh từ khối, chỉ xem */}
              {inspectorTab === 'python' && (
                <div className="bg-[#111827] p-3 text-slate-100">
                  <div className="mb-2 flex items-center justify-between gap-2 border-b border-slate-800 pb-2 text-xs text-slate-400">
                    <span>Python 3 tạo từ các khối của bạn (chỉ xem)</span>
                    <span className="shrink-0 font-mono tabular-nums">{pythonLineCount} dòng</span>
                  </div>
                  <pre
                    data-testid="blockly-live-python"
                    className="max-h-[320px] overflow-auto font-mono text-xs leading-relaxed"
                  >
                    {highlightedPythonLines.map((tokens, lineIdx) => (
                      <div key={lineIdx} className="flex">
                        <span className="w-7 shrink-0 select-none pr-2.5 text-right tabular-nums text-slate-600">
                          {lineIdx + 1}
                        </span>
                        <span className="whitespace-pre">
                          {tokens.length === 0
                            ? ' '
                            : tokens.map((tk, tkIdx) => (
                                <span key={tkIdx} className={TOKEN_COLOR_CLASS[tk.type]}>
                                  {tk.text}
                                </span>
                              ))}
                        </span>
                      </div>
                    ))}
                  </pre>
                </div>
              )}

              {/* Tab 2: kết quả chấm */}
              {inspectorTab === 'tests' && (
                <div className="max-h-[420px] space-y-2.5 overflow-y-auto p-3.5">
                  {judgeResult ? (
                    <Verdict
                      testId="blockly-judge-verdict"
                      passed={judgeResult.allPassed}
                      title={
                        judgeResult.allPassed
                          ? `Đạt · đúng ${judgeResult.passedCount}/${judgeResult.totalCount} bộ kiểm thử`
                          : `Chưa đạt · mới đúng ${judgeResult.passedCount}/${judgeResult.totalCount} bộ kiểm thử`
                      }
                    >
                      {judgeResult.compileError && (
                        <p className="font-mono text-[11px]">{judgeResult.compileError}</p>
                      )}
                      {judgeResult.verdicts.map((v) => (
                        <div
                          key={v.testId}
                          className="space-y-0.5 rounded-lg border border-slate-200 bg-white p-2 text-[11px] text-slate-600"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-[#0F2942]">{v.label}</span>
                            <span
                              className={cx(
                                'shrink-0 font-semibold',
                                v.passed ? 'text-emerald-700' : 'text-rose-700',
                              )}
                            >
                              {v.passed ? 'Đúng' : 'Sai'}
                            </span>
                          </div>
                          <div className="break-words">
                            Đầu vào: <code className="font-mono">{v.input}</code> → Bạn in ra:{' '}
                            <code className="font-mono">{v.actualOutput || '(rỗng)'}</code>
                          </div>
                          {!v.passed && (
                            <div className="break-words text-rose-700">
                              Kết quả đúng: <code className="font-mono">{v.expectedOutput}</code>
                            </div>
                          )}
                        </div>
                      ))}
                    </Verdict>
                  ) : mazeResult ? (
                    <Verdict
                      passed={mazeResult.allPassed}
                      title={
                        mazeResult.allPassed
                          ? `Đạt · qua 4/4 bản đồ mê cung (${blockCount}/${currentMaxBlocks} khối)`
                          : !mazeResult.withinBlockLimit
                            ? `Chưa đạt · bạn dùng ${blockCount} khối, quá giới hạn ${currentMaxBlocks} khối`
                            : `Chưa đạt · mới qua ${mazeResult.passedCount}/${mazeResult.totalMaps} bản đồ mê cung`
                      }
                    >
                      {mazeResult.mapResults.map((m) => (
                        <div key={m.mapId} className="flex items-start justify-between gap-3">
                          <span>{m.mapName}</span>
                          <span
                            className={cx(
                              'text-right font-semibold',
                              m.passed ? 'text-emerald-700' : 'text-rose-700',
                            )}
                          >
                            {m.passed ? `Đạt (${m.steps} bước)` : m.reason}
                          </span>
                        </div>
                      ))}
                    </Verdict>
                  ) : birdResult ? (
                    <Verdict
                      passed={birdResult.passed}
                      title={
                        birdResult.passed
                          ? 'Đạt · Drone Cú Đêm đã thu thập Pin và về Trạm'
                          : 'Chưa đạt'
                      }
                    >
                      <p>{birdResult.reason}</p>
                    </Verdict>
                  ) : turtleResult ? (
                    <Verdict
                      passed={turtleResult.accepted}
                      title={
                        turtleResult.accepted
                          ? `Đạt · nét vẽ khớp bóng mờ ${turtleResult.accuracyPercent}% (cần từ 95%)`
                          : `Chưa đạt · mới khớp bóng mờ ${turtleResult.accuracyPercent}% (cần từ 95%)`
                      }
                    >
                      <p>
                        Tổng nét vẽ:{' '}
                        <span className="font-mono tabular-nums">{turtleResult.segments.length}</span>{' '}
                        đoạn thẳng
                      </p>
                    </Verdict>
                  ) : puzzleResult ? (
                    <Verdict
                      testId="puzzle-verdict"
                      passed={puzzleResult.passed}
                      title={puzzleResult.message}
                    />
                  ) : (
                    <div className="space-y-3 text-xs">
                      <div>
                        <p className="text-sm font-semibold text-[#0F2942]">Bạn chưa nộp lần nào</p>
                        <p className="mt-0.5 leading-relaxed text-slate-600">
                          Ghép khối ở khung bên trái rồi bấm nút đỏ ở khung mô phỏng phía trên.
                          Kết quả chấm sẽ hiện ở đây.
                        </p>
                      </div>
                      {listsContestCases && (
                        <ul className="space-y-1.5">
                          {activeContestProblem.testCases.map((tc) => (
                            <li
                              key={tc.id}
                              className="rounded-lg border border-slate-200 p-2 text-[11px] text-slate-600"
                            >
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="font-semibold text-[#0F2942]">{tc.label}</span>
                                {tc.isHidden && <Badge>Ẩn</Badge>}
                              </div>
                              {showsIoCases && !tc.isHidden && (
                                <div className="mt-0.5 break-words">
                                  Đầu vào: <code className="font-mono">{tc.input}</code> → Kết quả
                                  đúng: <code className="font-mono">{tc.expectedOutput}</code>
                                </div>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}

                  {testStatusSummary && (
                    <p className="text-xs leading-relaxed text-slate-600">
                      {mode === 'contest'
                        ? testStatusSummary.passed
                          ? `Bài này đã được tính ${activeContestProblem.points} điểm vào Điểm Vòng 1.`
                          : 'Bài chỉ có điểm khi đúng hết bộ kiểm thử. Bạn sửa rồi nộp lại sau 15 giây.'
                        : testStatusSummary.passed
                          ? `Bạn đã đạt ${labCountByRound[1]} bài Lab ở Vòng 1. Cần từ 5 bài để đủ điều kiện xét Giải Chuyên cần Lab & Lan tỏa Tháng.`
                          : 'Ở Phòng Lab bạn nộp lại thoải mái, không bị trừ điểm.'}
                    </p>
                  )}
                </div>
              )}

              {/* Tab 3: đề bài và gợi ý 3 nấc */}
              {inspectorTab === 'brief' && (
                <div className="max-h-[420px] space-y-3 overflow-y-auto p-3.5">
                  <div className="space-y-1.5">
                    <h3 className="text-sm font-bold text-[#0F2942]">{activeTitle}</h3>
                    <p className="text-sm leading-relaxed text-slate-700">{activeStatement}</p>
                  </div>

                  {(mode === 'contest' || currentMaxBlocks) && (
                    <div className="flex flex-wrap gap-1.5">
                      {mode === 'contest' && (
                        <Badge>
                          {TIER_LABELS[activeContestProblem.tier]} ·{' '}
                          <span className="font-mono tabular-nums">
                            {activeContestProblem.points}
                          </span>{' '}
                          điểm
                        </Badge>
                      )}
                      {currentMaxBlocks && (
                        <Badge>
                          Tối đa <span className="font-mono tabular-nums">{currentMaxBlocks}</span>{' '}
                          khối lệnh
                        </Badge>
                      )}
                    </div>
                  )}

                  {!isPuzzleLab && !isTurtleSquareLab && (
                    <dl className="space-y-1.5 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed">
                      <div>
                        <dt className="inline font-semibold text-[#0F2942]">Đầu vào: </dt>
                        <dd className="inline text-slate-700">{activeContestProblem.inputSpec}</dd>
                      </div>
                      <div>
                        <dt className="inline font-semibold text-[#0F2942]">Đầu ra: </dt>
                        <dd className="inline text-slate-700">{activeContestProblem.outputSpec}</dd>
                      </div>
                    </dl>
                  )}

                  {!isPuzzleLab && renderHints('r1-hint-btn')}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Bài viết mã (Thư viện, Căng tin): cùng lưới 68% – 32% */
        <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,68fr)_minmax(0,32fr)]">
          <div className="min-w-0">
            <CodeEditorBox
              problem={activeContestProblem}
              language={codeLang}
              onLanguageChange={(l) => setCodeLang(l)}
              code={textCode}
              onCodeChange={(val) => {
                setTextCode(val);
                saveCodeDraft(`${activeContestProblem.id}:${codeLang}`, val);
              }}
              onRunJudge={guardSubmit(handleRunTextJudge)}
              allowSolution={!apiEnabled || mode === 'lab'}
              onLoadSolution={() => {
                const sol = activeContestProblem.solutionCode[codeLang];
                setTextCode(sol);
                saveCodeDraft(`${activeContestProblem.id}:${codeLang}`, sol);
              }}
              onResetStarter={() => {
                const st = activeContestProblem.starterCode[codeLang];
                setTextCode(st);
                saveCodeDraft(`${activeContestProblem.id}:${codeLang}`, st);
              }}
              judgeResult={judgeResult}
              disabled={contestLocked}
              rateLimitSeconds={waitSeconds}
            />
          </div>

          <div className="min-w-0 space-y-3">
            <UduAppPreview
              mode={
                activeContestProblem.previewType === 'udu_canteen' ? 'udu_canteen' : 'udu_schedule'
              }
              code={textCode}
              language={codeLang}
            />

            {submitNotices}

            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
              <div className="space-y-1.5">
                <h2 className="text-sm font-bold text-[#0F2942]">{activeContestProblem.title}</h2>
                <p className="text-sm leading-relaxed text-slate-700">
                  {activeContestProblem.statement}
                </p>
              </div>
              <dl className="space-y-1.5 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed">
                <div>
                  <dt className="inline font-semibold text-[#0F2942]">Đầu vào: </dt>
                  <dd className="inline text-slate-700">{activeContestProblem.inputSpec}</dd>
                </div>
                <div>
                  <dt className="inline font-semibold text-[#0F2942]">Đầu ra: </dt>
                  <dd className="inline text-slate-700">{activeContestProblem.outputSpec}</dd>
                </div>
              </dl>
              <p className="text-xs text-slate-500">
                Bài làm của bạn được lưu ngay khi gõ. Bạn chọn Python 3, C hoặc C++17 đều được chấm
                như nhau.
              </p>
              {renderHints()}
            </div>
          </div>
        </div>
      )}

      {/* Ngăn kéo danh sách bài: 10 bài thi hoặc 15 bài Lab */}
      {drawerOpen && (
        <div className="fixed inset-0 z-[200] flex" data-testid="r1-problem-drawer">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => {
              setDrawerOpen(false);
              setResizeTrigger((n) => n + 1);
            }}
          />
          <aside
            aria-label="Danh sách bài Vòng 1"
            className="relative z-10 flex h-full w-full max-w-[380px] flex-col border-r border-slate-200 bg-white"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-3.5">
              <div className="min-w-0">
                <h2 className="text-base font-bold text-[#0F2942]">
                  Vòng 1 · Thắp Sáng Sân Trường
                </h2>
                <p className="mt-0.5 text-sm text-slate-600">
                  {mode === 'contest' ? (
                    <>
                      10 bài thi · đã đạt{' '}
                      <span className="font-mono font-semibold tabular-nums">
                        {solvedContestCount}/10
                      </span>
                    </>
                  ) : (
                    <>
                      15 bài Lab · đã đạt{' '}
                      <span className="font-mono font-semibold tabular-nums">
                        {labCountByRound[1]}/15
                      </span>
                    </>
                  )}
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                data-testid="r1-close-drawer-btn"
                onClick={() => {
                  setDrawerOpen(false);
                  setResizeTrigger((n) => n + 1);
                }}
                aria-label="Đóng danh sách bài"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </Button>
            </div>

            <p className="border-b border-slate-100 bg-slate-50 px-4 py-2.5 text-xs leading-relaxed text-slate-600">
              {mode === 'contest'
                ? '4 bài Khởi động × 6 điểm, 4 bài Thử thách × 10 điểm, 2 bài Trùm cuối × 18 điểm, tổng 100 điểm. Bạn giải theo thứ tự tùy ý; bài chỉ có điểm khi đúng hết bộ kiểm thử.'
                : 'Nộp thoải mái, không trừ điểm. Giải đúng từ 5 bài Lab để đủ điều kiện xét Giải Chuyên cần Lab & Lan tỏa Tháng.'}
            </p>

            {mode === 'contest' ? (
              <div className="flex-1 divide-y divide-slate-100 overflow-y-auto">
                {round1Problems.map((prob, idx) => {
                  const isSelected = prob.zoneId === activeContestProblem.zoneId;
                  const solved = state.contestProgress[prob.id]?.accepted;
                  const z = CAMPUS_ZONES.find((c) => c.id === prob.zoneId);
                  return (
                    <button
                      key={prob.id}
                      type="button"
                      data-testid={`r1-zone-btn-${prob.zoneId}`}
                      aria-current={isSelected ? 'true' : undefined}
                      onClick={() => {
                        setRound1Selection(prob.zoneId, 'contest');
                        setDrawerOpen(false);
                        setResizeTrigger((n) => n + 1);
                      }}
                      className={cx(
                        'flex w-full items-start gap-3 px-4 py-3 text-left',
                        isSelected ? 'bg-slate-100' : 'hover:bg-slate-50',
                      )}
                    >
                      <span
                        className={cx(
                          'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold tabular-nums',
                          solved
                            ? 'bg-emerald-600 text-white'
                            : isSelected
                              ? 'bg-[#0F2942] text-white'
                              : 'bg-slate-100 text-slate-600',
                        )}
                      >
                        {solved ? <Check className="h-3.5 w-3.5" strokeWidth={2.5} /> : idx + 1}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-start justify-between gap-2">
                          <span className="text-sm font-semibold leading-snug text-[#0F2942]">
                            {prob.title}
                          </span>
                          <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-[#0F2942]">
                            {prob.points}đ
                          </span>
                        </span>
                        <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                          <TrackBadge track={prob.track} />
                          <span>{z?.name}</span>
                          <span>· {TIER_LABELS[prob.tier]}</span>
                        </span>
                        <span className="mt-1 block text-xs text-slate-500">
                          {ENGINE_LABELS[prob.engineType] ?? 'Viết mã Python 3, C hoặc C++17'}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto">
                {(['INTRO', 'BASIC', 'ADVANCED', 'BOSS_PRACTICE'] as LabStage[]).map((st) => {
                  const items = round1Labs.filter((l) => l.stage === st);
                  return (
                    <div key={st}>
                      <div className="border-y border-slate-100 bg-slate-50 px-4 py-1.5 text-xs font-semibold text-slate-600">
                        {STAGE_LABELS[st]}
                      </div>
                      <div className="divide-y divide-slate-100">
                        {items.map((lab) => {
                          const isSelected = lab.id === activeLab.id;
                          const done = state.labAcceptedIds.includes(lab.id);
                          return (
                            <button
                              key={lab.id}
                              type="button"
                              data-testid={`r1-lab-btn-${lab.id}`}
                              aria-current={isSelected ? 'true' : undefined}
                              onClick={() => {
                                setRound1Selection(lab.zoneId, 'lab', lab.id);
                                setDrawerOpen(false);
                                setResizeTrigger((n) => n + 1);
                              }}
                              className={cx(
                                'flex w-full items-start gap-3 px-4 py-2.5 text-left',
                                isSelected ? 'bg-slate-100' : 'hover:bg-slate-50',
                              )}
                            >
                              <span
                                className={cx(
                                  'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full',
                                  done ? 'bg-emerald-600 text-white' : 'border border-slate-300',
                                )}
                              >
                                {done && <Check className="h-3 w-3" strokeWidth={2.5} />}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block text-sm font-semibold leading-snug text-[#0F2942]">
                                  {lab.title}
                                </span>
                                <span className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                                  <TrackBadge track={lab.track} />
                                  <span className="font-mono tabular-nums">+{lab.xpReward} XP</span>
                                </span>
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </aside>
        </div>
      )}
      {!isFullscreen && (
        <div className="mx-auto w-full max-w-[1500px] px-4 pb-6 sm:px-6">
          <SubmissionHistory
            problemId={mode === 'lab' ? activeLab.id : activeContestProblem.id}
            mode={mode === 'lab' ? 'LAB' : 'CONTEST'}
          />
        </div>
      )}
    </div>
  );
};
