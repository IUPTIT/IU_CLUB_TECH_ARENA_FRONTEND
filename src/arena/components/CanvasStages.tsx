'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Compass,
  FastForward,
  Flag,
  Layers,
  Play,
  RotateCcw,
  ShieldAlert,
  StepForward,
  XCircle,
} from 'lucide-react';
import {
  MAZE_MAPS,
  type MazeMapRunResult,
  type MazeSuiteResult,
} from '../engines/maze/mazeEngine';
import {
  BIRD_ARENA_CONFIG,
  type BirdRunResult,
} from '../engines/bird/birdEngine';
import {
  getPresetTargetSegments,
  TURTLE_PRESETS,
  type TurtleExecutionResult,
  type TurtlePresetId,
} from '../engines/turtle/turtleEngine';
import { buttonClass, cx } from '../ui';
import { Select } from '@/components/Select';

/** Nút chạy/chấm của sân khấu: màn nào coi đây là việc chính thì truyền 'accent'. */
type RunVariant = 'primary' | 'accent';

// ============================================================================
// 1. MAZE 2D GRID STAGE (Trạm điện — Robot Byte + Anti-Hardcode 4 Maps)
// ============================================================================
interface MazeStageProps {
  suiteResult: MazeSuiteResult | null;
  blockCount: number;
  maxBlocks: number;
  onRunSuite: () => void;
  runVariant?: RunVariant;
  runDisabled?: boolean;
}

const DIR_ROTATION: Record<number, number> = {
  0: -90, // North
  1: 0, // East
  2: 90, // South
  3: 180, // West
};

export const MazeStage: React.FC<MazeStageProps> = ({
  suiteResult,
  blockCount,
  maxBlocks,
  onRunSuite,
  runVariant = 'primary',
  runDisabled = false,
}) => {
  const [selectedMapIdx, setSelectedMapIdx] = useState(0);
  const [frameIdx, setFrameIdx] = useState(0);
  const [playing, setPlaying] = useState(false);

  const activeMap = MAZE_MAPS[selectedMapIdx];
  const activeRun: MazeMapRunResult | undefined = suiteResult?.mapResults[selectedMapIdx];

  useEffect(() => {
    // Chạy lại hoạt cảnh khi có kết quả mới: đặt lại khung hình là việc của effect này.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFrameIdx(0);
    if (suiteResult && activeRun && activeRun.frames.length > 1) {
      setPlaying(true);
    } else {
      setPlaying(false);
    }
  }, [suiteResult, selectedMapIdx]);

  useEffect(() => {
    if (!playing || !activeRun) return;
    if (frameIdx >= activeRun.frames.length - 1) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setFrameIdx((prev) => prev + 1);
    }, 140);
    return () => window.clearTimeout(timer);
  }, [playing, frameIdx, activeRun]);

  const currentFrame = activeRun?.frames[Math.min(frameIdx, activeRun.frames.length - 1)] ?? {
    r: 1,
    c: 1,
    dir: activeMap.startDir,
    action: 'START' as const,
  };

  const visitedSet = useMemo(() => {
    const set = new Set<string>();
    if (!activeRun) return set;
    for (let i = 0; i <= Math.min(frameIdx, activeRun.frames.length - 1); i++) {
      const f = activeRun.frames[i];
      if (f.action !== 'COLLISION') set.add(`${f.r},${f.c}`);
    }
    return set;
  }, [activeRun, frameIdx]);

  const remainingBlocks = Math.max(0, maxBlocks - blockCount);
  const overLimit = blockCount > maxBlocks;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-sm font-bold text-[#0F2942] flex items-center gap-1.5">
            <Compass className="w-4 h-4 text-[#0F766E]" strokeWidth={1.75} />
            Mê cung · Robot Byte
          </h3>
          <p className="text-xs text-slate-500">
            Bài được chấm trên 1 bản đồ công khai và 3 bản đồ ẩn
          </p>
        </div>
        <div
          data-testid="maze-block-counter"
          className={`inline-flex h-6 items-center rounded-md px-2 font-mono text-xs font-semibold tabular-nums ${
            overLimit ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-700'
          }`}
        >
          Còn {remainingBlocks}/{maxBlocks} khối · đang dùng {blockCount}
        </div>
      </div>

      {/* Map Selector Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        {MAZE_MAPS.map((m, idx) => {
          const run = suiteResult?.mapResults[idx];
          const isSelected = idx === selectedMapIdx;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setSelectedMapIdx(idx);
                setFrameIdx(0);
              }}
              aria-pressed={isSelected}
              className={`px-2.5 py-2 rounded-xl border text-left ${
                isSelected
                  ? 'bg-[#0F2942] text-white border-[#0F2942]'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-semibold">
                  {m.isHidden ? `Ẩn ${idx}` : 'Công khai'}
                </span>
                {run &&
                  (run.passed ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" strokeWidth={2} />
                  ) : (
                    <XCircle className="w-3.5 h-3.5 text-red-400 shrink-0" strokeWidth={2} />
                  ))}
              </div>
              <div className={`text-[11px] truncate mt-0.5 ${isSelected ? 'text-slate-200' : 'text-slate-500'}`}>
                {m.name.split(':')[1]?.trim() ?? m.name}
              </div>
            </button>
          );
        })}
      </div>

      {/* 7x7 Grid Blueprint */}
      <div className="flex flex-col gap-4 items-center">
        <div className="bg-[#111827] p-3 rounded-xl shrink-0 max-w-full">
          <div className="grid grid-cols-7 gap-1" style={{ width: '252px' }}>
            {activeMap.grid.map((row, rIdx) =>
              row.map((cell, cIdx) => {
                const isRobot = currentFrame.r === rIdx && currentFrame.c === cIdx;
                const isCollision =
                  currentFrame.action === 'COLLISION' &&
                  currentFrame.r === rIdx &&
                  currentFrame.c === cIdx;
                const isVisited = visitedSet.has(`${rIdx},${cIdx}`);
                return (
                  <div
                    key={`${rIdx}-${cIdx}`}
                    title={`Tọa độ (${rIdx}, ${cIdx})`}
                    className={`w-8 h-8 rounded-[4px] flex items-center justify-center relative font-mono text-[10px] select-none transition-colors duration-150 ${
                      cell === 0
                        ? 'bg-slate-800 border border-slate-700 text-slate-600'
                        : cell === 3
                          ? 'bg-emerald-950 border border-emerald-500 text-emerald-300'
                          : isVisited
                            ? 'bg-teal-950/80 border border-teal-700/70 text-teal-400'
                            : 'bg-slate-900 border border-slate-700/60 text-slate-500'
                    } ${isCollision ? 'ring-2 ring-[#C8102E] bg-red-950' : ''}`}
                  >
                    {cell === 3 && !isRobot && <Flag className="w-3.5 h-3.5 text-emerald-400" strokeWidth={2} />}
                    {cell === 2 && !isRobot && <span className="text-[9px] text-sky-400">S</span>}
                    {isRobot && (
                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center ${
                          isCollision ? 'bg-[#C8102E] text-white' : 'bg-[#0F766E] text-white'
                        }`}
                        style={{
                          transform: `rotate(${DIR_ROTATION[currentFrame.dir]}deg)`,
                          transition: 'transform 120ms ease',
                        }}
                      >
                        <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="none">
                          <path
                            d="M3 8H12M12 8L8 4M12 8L8 12"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] font-mono text-slate-400 tabular-nums">
            <span>
              Vị trí: ({currentFrame.r}, {currentFrame.c})
            </span>
            <span>
              Bước: {frameIdx}/{Math.max(0, (activeRun?.frames.length ?? 1) - 1)}
            </span>
          </div>
        </div>

        {/* Playback Controls + 4-Map Anti-Hardcode Verdict Table */}
        <div className="flex-1 w-full space-y-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              data-testid="maze-run-btn"
              onClick={onRunSuite}
              disabled={runDisabled}
              className={cx(buttonClass(runVariant, 'md'), 'w-full sm:w-auto')}
            >
              <Play className="w-4 h-4" strokeWidth={1.75} />
              Chạy và chấm 4 bản đồ
            </button>
            {activeRun && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    if (frameIdx >= activeRun.frames.length - 1) setFrameIdx(0);
                    setPlaying((p) => !p);
                  }}
                  className={buttonClass('outline', 'sm')}
                >
                  <FastForward className="w-3.5 h-3.5" strokeWidth={1.75} />
                  {playing ? 'Tạm dừng' : 'Phát lại'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setFrameIdx((prev) => Math.min(activeRun.frames.length - 1, prev + 1));
                  }}
                  className={buttonClass('outline', 'sm')}
                >
                  <StepForward className="w-3.5 h-3.5" strokeWidth={1.75} />
                  Từng bước
                </button>
              </>
            )}
          </div>

          {suiteResult ? (
            <div className="space-y-2">
              <div
                data-testid="maze-suite-verdict"
                className={`p-3 rounded-xl border text-xs ${
                  suiteResult.allPassed
                    ? 'bg-emerald-50/70 border-emerald-100 text-emerald-900'
                    : 'bg-rose-50 border-rose-200 text-rose-900'
                }`}
              >
                <div className="font-semibold flex items-center gap-1.5">
                  {suiteResult.allPassed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" strokeWidth={2} />
                  ) : (
                    <ShieldAlert className="w-4 h-4 text-[#C8102E] shrink-0" strokeWidth={2} />
                  )}
                  <span>
                    {suiteResult.allPassed
                      ? `Đạt · qua 4/4 bản đồ (${suiteResult.blockCount}/${suiteResult.maxBlocks} khối lệnh)`
                      : !suiteResult.withinBlockLimit
                        ? `Bạn dùng quá số khối cho phép (${suiteResult.blockCount}/${suiteResult.maxBlocks})`
                        : `Mới qua ${suiteResult.passedCount}/${suiteResult.totalMaps} bản đồ. Lời giải cần chạy đúng trên cả bản đồ ẩn.`}
                  </span>
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 text-xs overflow-hidden">
                {suiteResult.mapResults.map((res, i) => (
                  <div
                    key={res.mapId}
                    onClick={() => {
                      setSelectedMapIdx(i);
                      setFrameIdx(res.frames.length - 1);
                      setPlaying(false);
                    }}
                    className="px-3 py-2 flex items-start justify-between gap-2 cursor-pointer hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[#0F2942] truncate">
                        {res.isHidden ? `Bản đồ ẩn ${i}: ` : 'Công khai: '}
                        {res.mapName.split(':')[1]?.trim() ?? res.mapName}
                      </div>
                      <div className="text-[11px] text-slate-600 mt-0.5">{res.reason}</div>
                    </div>
                    <span
                      className={`text-[11px] font-semibold shrink-0 ${
                        res.passed ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {res.passed ? 'Đạt' : 'Chưa đạt'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-xs leading-relaxed text-slate-600">
              Ghép thuật toán bám tường bằng cảm biến (tối đa {maxBlocks} khối lệnh) rồi bấm{' '}
              <strong className="text-[#0F2942]">Chạy và chấm 4 bản đồ</strong>. Robot phải tới đích
              mà không va tường trên cả 3 bản đồ ẩn.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2. BIRD 2D FLIGHT STAGE (Sân trường — Drone Cú Đêm 0..100 × 0..100)
// ============================================================================
interface BirdStageProps {
  runResult: BirdRunResult | null;
  onRun: () => void;
  runVariant?: RunVariant;
  runDisabled?: boolean;
}

export const BirdStage: React.FC<BirdStageProps> = ({
  runResult,
  onRun,
  runVariant = 'primary',
  runDisabled = false,
}) => {
  const [frameIdx, setFrameIdx] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    // Chạy lại hoạt cảnh khi có kết quả mới: đặt lại khung hình là việc của effect này.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFrameIdx(0);
    if (runResult && runResult.frames.length > 1) {
      setPlaying(true);
    } else {
      setPlaying(false);
    }
  }, [runResult]);

  useEffect(() => {
    if (!playing || !runResult) return;
    if (frameIdx >= runResult.frames.length - 1) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => setFrameIdx((p) => p + 1), 65);
    return () => window.clearTimeout(timer);
  }, [playing, frameIdx, runResult]);

  const activeFrame = runResult?.frames[Math.min(frameIdx, runResult.frames.length - 1)] ?? {
    x: BIRD_ARENA_CONFIG.start.x,
    y: BIRD_ARENA_CONFIG.start.y,
    heading: 90,
    hasData: false,
    status: 'FLYING' as const,
  };

  // Convert math coordinates (0..100, y-up) -> SVG coordinates (360×280, y-down)
  const W = 360;
  const H = 280;
  const pad = 24;
  const sx = (x: number) => pad + (x / 100) * (W - pad * 2);
  const sy = (y: number) => H - pad - (y / 100) * (H - pad * 2);

  const pathPoints = useMemo(() => {
    if (!runResult) return '';
    return runResult.frames
      .slice(0, frameIdx + 1)
      .map((f) => `${sx(f.x).toFixed(1)},${sy(f.y).toFixed(1)}`)
      .join(' ');
  }, [runResult, frameIdx]);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-sm font-bold text-[#0F2942]">
            Bản đồ bay · Drone Cú Đêm (tọa độ 0..100)
          </h3>
          <p className="text-xs text-slate-500">
            Thu gói dữ liệu tại (25, 80), tránh vùng nhiễu RF và đáp trạm sạc tại (82, 78)
          </p>
        </div>
        <button
          type="button"
          data-testid="bird-run-btn"
          onClick={onRun}
          disabled={runDisabled}
          className={cx(buttonClass(runVariant, 'md'), 'w-full sm:w-auto')}
        >
          <Play className="w-4 h-4" strokeWidth={1.75} />
          Bay thử và chấm
        </button>
      </div>

      <div className="flex flex-col gap-3 items-center">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full max-w-[420px] rounded-xl border border-slate-200 bg-[#F8FAFC]"
          role="img"
          aria-label="Sân khấu tọa độ bay Drone Cú Đêm"
        >
          {/* Blueprint Grid Lines */}
          {[0, 20, 40, 60, 80, 100].map((v) => (
            <g key={v}>
              <line
                x1={sx(v)}
                y1={sy(0)}
                x2={sx(v)}
                y2={sy(100)}
                stroke="#E2E8F0"
                strokeWidth="1"
              />
              <line
                x1={sx(0)}
                y1={sy(v)}
                x2={sx(100)}
                y2={sy(v)}
                stroke="#E2E8F0"
                strokeWidth="1"
              />
              <text
                x={sx(v)}
                y={H - 8}
                textAnchor="middle"
                className="fill-slate-400 font-mono"
                fontSize="9"
              >
                {v}
              </text>
              <text
                x={10}
                y={sy(v) + 3}
                textAnchor="middle"
                className="fill-slate-400 font-mono"
                fontSize="9"
              >
                {v}
              </text>
            </g>
          ))}

          {/* RF Interference Obstacles */}
          {BIRD_ARENA_CONFIG.obstacles.map((obs) => (
            <g key={obs.label}>
              <rect
                x={sx(obs.x1)}
                y={sy(obs.y2)}
                width={sx(obs.x2) - sx(obs.x1)}
                height={sy(obs.y1) - sy(obs.y2)}
                fill="#FEE2E2"
                stroke="#C8102E"
                strokeDasharray="4 3"
                strokeWidth="1.5"
              />
              <text
                x={(sx(obs.x1) + sx(obs.x2)) / 2}
                y={(sy(obs.y1) + sy(obs.y2)) / 2}
                textAnchor="middle"
                className="fill-[#C8102E] font-semibold"
                fontSize="9"
              >
                Nhiễu RF
              </text>
            </g>
          ))}

          {/* Data Pickup Point */}
          <g>
            <circle
              cx={sx(BIRD_ARENA_CONFIG.dataPoint.x)}
              cy={sy(BIRD_ARENA_CONFIG.dataPoint.y)}
              r={11}
              fill={activeFrame.hasData ? '#D1FAE5' : '#DBEAFE'}
              stroke={activeFrame.hasData ? '#059669' : '#1D4ED8'}
              strokeWidth="1.75"
            />
            <text
              x={sx(BIRD_ARENA_CONFIG.dataPoint.x)}
              y={sy(BIRD_ARENA_CONFIG.dataPoint.y) - 15}
              textAnchor="middle"
              className="fill-[#1D4ED8] font-mono font-semibold"
              fontSize="9"
            >
              Dữ liệu (25,80)
            </text>
          </g>

          {/* Charging Pad Goal */}
          <g>
            <rect
              x={sx(BIRD_ARENA_CONFIG.chargingPad.x) - 14}
              y={sy(BIRD_ARENA_CONFIG.chargingPad.y) - 14}
              width={28}
              height={28}
              rx={5}
              fill="#CCFBF1"
              stroke="#0F766E"
              strokeWidth="2"
            />
            <text
              x={sx(BIRD_ARENA_CONFIG.chargingPad.x)}
              y={sy(BIRD_ARENA_CONFIG.chargingPad.y) + 4}
              textAnchor="middle"
              className="fill-[#0F766E] font-mono font-bold"
              fontSize="10"
            >
              SẠC
            </text>
          </g>

          {/* Trajectory Line */}
          {pathPoints && (
            <polyline
              points={pathPoints}
              fill="none"
              stroke="#0F2942"
              strokeWidth="2"
              strokeDasharray="3 3"
            />
          )}

          {/* Animated Drone Cú Đêm Marker */}
          <g transform={`translate(${sx(activeFrame.x)}, ${sy(activeFrame.y)})`}>
            <circle
              r={8}
              fill={activeFrame.status === 'CRASHED' ? '#C8102E' : '#0F2942'}
              stroke="#FFFFFF"
              strokeWidth="2"
            />
            <path
              d="M-3 0H4M4 0L1 -3M4 0L1 3"
              stroke="#FFFFFF"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              transform={`rotate(${-activeFrame.heading})`}
            />
          </g>
        </svg>

        <div className="flex-1 w-full space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-2 font-mono tabular-nums">
            <div className="p-2.5 rounded-xl bg-slate-50">
              <div className="text-[11px] text-slate-500">Tọa độ (x, y)</div>
              <div className="font-bold text-[#0F2942] mt-0.5">
                ({Math.round(activeFrame.x)}, {Math.round(activeFrame.y)})
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50">
              <div className="text-[11px] text-slate-500">Gói dữ liệu</div>
              <div
                className={`font-bold mt-0.5 ${
                  activeFrame.hasData ? 'text-[#0F766E]' : 'text-slate-600'
                }`}
              >
                {activeFrame.hasData ? 'Đã thu' : 'Chưa thu'}
              </div>
            </div>
          </div>

          {runResult ? (
            <div
              data-testid="bird-verdict"
              className={`p-3 rounded-xl border leading-relaxed ${
                runResult.passed
                  ? 'bg-emerald-50/70 border-emerald-100 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              <div className="font-semibold mb-0.5">
                {runResult.passed ? 'Đạt · bay đúng quỹ đạo' : 'Chưa đạt'}
              </div>
              <div>{runResult.reason}</div>
            </div>
          ) : (
            <p className="leading-relaxed text-slate-600">
              Bấm <strong className="text-[#0F2942]">Bay thử và chấm</strong> để xem Drone Cú Đêm
              có tránh được vùng nhiễu RF hay không.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 3. TURTLE 2D BLUEPRINT CANVAS (Ghost Target Overlay + Speed + Step Debug + %)
// ============================================================================
interface TurtleStageProps {
  presetId: TurtlePresetId;
  onPresetChange?: (preset: TurtlePresetId) => void;
  result: TurtleExecutionResult | null;
  onRun: () => void;
  onReset: () => void;
  showPresetSwitcher?: boolean;
  runVariant?: RunVariant;
  runDisabled?: boolean;
}

export const TurtleStage: React.FC<TurtleStageProps> = ({
  presetId,
  onPresetChange,
  result,
  onRun,
  onReset,
  showPresetSwitcher = false,
  runVariant = 'primary',
  runDisabled = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [showGhost, setShowGhost] = useState(true);
  const [speed, setSpeed] = useState<'1x' | '3x' | 'instant'>('3x');
  const [stepIdx, setStepIdx] = useState(0);
  const [animating, setAnimating] = useState(false);

  const preset = TURTLE_PRESETS[presetId];
  const targetSegments = useMemo(() => getPresetTargetSegments(presetId), [presetId]);

  useEffect(() => {
    if (!result) {
      // Chạy lại hoạt cảnh khi có kết quả mới: đặt lại khung hình là việc của effect này.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setStepIdx(0);
      setAnimating(false);
      return;
    }
    if (speed === 'instant') {
      setStepIdx(Math.max(0, result.steps.length - 1));
      setAnimating(false);
    } else {
      setStepIdx(0);
      setAnimating(result.steps.length > 1);
    }
  }, [result, speed]);

  useEffect(() => {
    if (!animating || !result) return;
    if (stepIdx >= result.steps.length - 1) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setAnimating(false);
      return;
    }
    const delay = speed === '1x' ? 280 : 90;
    const t = window.setTimeout(() => setStepIdx((p) => p + 1), delay);
    return () => window.clearTimeout(t);
  }, [animating, stepIdx, result, speed]);

  // Draw on HTML5 Canvas 2D
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 400;
    const H = 300;
    ctx.clearRect(0, 0, W, H);

    // Blueprint dot/grid background
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    for (let gx = 0; gx <= W; gx += 25) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, H);
      ctx.stroke();
    }
    for (let gy = 0; gy <= H; gy += 25) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(W, gy);
      ctx.stroke();
    }

    // Origin / start point indicator
    ctx.fillStyle = '#94A3B8';
    ctx.font = '10px JetBrains Mono, monospace';
    ctx.fillText(`Start (${preset.startX}, ${preset.startY})`, 8, 16);

    // Ghost Target Blueprint Overlay
    if (showGhost) {
      ctx.save();
      ctx.strokeStyle = 'rgba(29, 78, 216, 0.34)';
      ctx.lineWidth = 6;
      ctx.setLineDash([7, 5]);
      ctx.lineCap = 'round';
      for (const seg of targetSegments) {
        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Drawn user segments up to stepIdx
    let curX = preset.startX;
    let curY = preset.startY;
    let curHeading = preset.startHeadingDeg;

    if (result && result.steps.length > 0) {
      const limit = Math.min(stepIdx, result.steps.length - 1);
      for (let i = 0; i <= limit; i++) {
        const st = result.steps[i];
        curX = st.x;
        curY = st.y;
        curHeading = st.headingDeg;
        if (st.segment && st.segment.penDown) {
          ctx.save();
          ctx.strokeStyle = st.segment.color || '#0F766E';
          ctx.lineWidth = 3;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(st.segment.x1, st.segment.y1);
          ctx.lineTo(st.segment.x2, st.segment.y2);
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    // Turtle Pen Cursor Arrow
    ctx.save();
    ctx.translate(curX, curY);
    ctx.rotate((curHeading * Math.PI) / 180);
    ctx.fillStyle = '#0F2942';
    ctx.beginPath();
    ctx.moveTo(9, 0);
    ctx.lineTo(-6, -5.5);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-6, 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }, [preset, targetSegments, showGhost, result, stepIdx]);

  const activeLabel = result?.steps[Math.min(stepIdx, (result?.steps.length ?? 1) - 1)]?.commandLabel ?? 'Sẵn sàng';

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-sm font-bold text-[#0F2942]">{preset.name}</h3>
          <p className="text-xs text-slate-500">{preset.tierLabel}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {showPresetSwitcher && onPresetChange && (
            <Select
              aria-label="Chọn hình mẫu Turtle"
              value={presetId}
              onChange={(e) => onPresetChange(e.target.value as TurtlePresetId)}
              className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-[#0F2942]"
            >
              <option value="square">Hình vuông (4×100, 90°)</option>
              <option value="hexagon">Lục giác (6×75, 60°)</option>
              <option value="star">Ngôi sao 5 cánh (5×120, 144°)</option>
            </Select>
          )}
          <button
            type="button"
            onClick={() => setShowGhost((v) => !v)}
            aria-pressed={showGhost}
            className={cx(
              buttonClass('outline', 'sm'),
              showGhost ? 'bg-slate-100' : 'text-slate-500',
            )}
          >
            <Layers className="w-3.5 h-3.5" strokeWidth={1.75} />
            Bóng mờ mẫu
          </button>
        </div>
      </div>

      <div className="flex flex-col items-center">
        <canvas
          ref={canvasRef}
          width={400}
          height={300}
          className="w-full max-w-[400px] h-auto rounded-xl border border-slate-200"
        />
      </div>

      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-testid="turtle-run-btn"
            onClick={onRun}
            disabled={runDisabled}
            className={buttonClass(runVariant, 'md')}
          >
            <Play className="w-4 h-4" strokeWidth={1.75} />
            Chạy và chấm
          </button>
          <button
            type="button"
            onClick={() => {
              if (!result) {
                onRun();
                return;
              }
              setAnimating(false);
              setStepIdx((p) => (p >= result.steps.length - 1 ? 0 : p + 1));
            }}
            className={buttonClass('outline', 'sm')}
          >
            <StepForward className="w-3.5 h-3.5" strokeWidth={1.75} />
            Từng bước
          </button>
          <button
            type="button"
            onClick={() => {
              setStepIdx(0);
              setAnimating(false);
              onReset();
            }}
            className={buttonClass('ghost', 'sm')}
          >
            <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
            Đặt lại
          </button>
        </div>

        {/* Speed Selector */}
        <div role="group" aria-label="Tốc độ vẽ" className="inline-flex rounded-lg border border-slate-200 overflow-hidden text-[11px] font-mono">
          {(['1x', '3x', 'instant'] as const).map((sp) => (
            <button
              key={sp}
              type="button"
              onClick={() => setSpeed(sp)}
              className={`px-2 py-1.5 ${
                speed === sp
                  ? 'bg-[#0F2942] text-white font-semibold'
                  : 'bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {sp === 'instant' ? 'Tức thì' : sp}
            </button>
          ))}
        </div>
      </div>

      {/* Live Accuracy Result */}
      <div className="p-3 rounded-xl bg-slate-50 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="text-slate-600">
          Lệnh hiện tại: <span className="font-semibold text-[#0F2942]">{activeLabel}</span>
        </div>
        {result ? (
          result.error ? (
            <span className="font-semibold text-rose-700">{result.error}</span>
          ) : (
            <div data-testid="turtle-accuracy" className="flex items-center gap-2 font-mono tabular-nums">
              <span className="text-slate-500">Độ khớp mẫu:</span>
              <span
                className={`text-sm font-bold ${
                  result.accepted ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {result.accuracyPercent}%
              </span>
              <span
                className={`inline-flex h-6 items-center rounded-md px-2 text-[11px] font-semibold ${
                  result.accepted ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                }`}
              >
                {result.accepted ? 'Đạt (≥95%)' : 'Cần ≥95%'}
              </span>
            </div>
          )
        ) : (
          <span className="text-slate-500">Bài đạt khi nét vẽ khớp bóng mờ từ 95%</span>
        )}
      </div>
    </div>
  );
};
