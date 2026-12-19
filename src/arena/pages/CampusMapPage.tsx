'use client';

import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  Compass,
  Download,
  KeyRound,
  Lock,
  Map as MapIcon,
  Puzzle,
  Sparkles,
  Ticket,
} from 'lucide-react';
import { useArena } from '../context/ArenaContext';
import { ACCESSORY_MILESTONES, CAMPUS_ZONES, COMPANIONS } from '../data/schools';
import { COMIC_CHAPTERS } from '../data/mockContestData';
import { CONTEST_PROBLEMS, LAB_PROBLEMS, getProblemByRoundAndZone } from '../data/problems';
import { CompanionAvatar } from '../components/CompanionAvatar';
import { ComicFrameIllustration } from '../components/ComicIllustrations';
import { downloadAchievementCardPng } from '../utils/achievementCard';
import { BrandMark } from '@/components/BrandMark';
import {
  Badge,
  Button,
  Card,
  CardTitle,
  Field,
  Notice,
  Page,
  PageHeader,
  Segmented,
  Stat,
  TrackBadge,
  cx,
  inputClass,
} from '../ui';
import type { RoundNumber, Track, ZoneDef, ZoneId } from '../types';

interface CampusMapPageProps {
  onOpenTour?: () => void;
}

const ROUNDS: RoundNumber[] = [1, 2, 3];
const TRACK_COLOR: Record<Track, string> = { UDU: '#3B82F6', AIoT: '#14B8A6' };
const TRACKS: Track[] = ['UDU', 'AIoT'];

// Hạn thu đủ 15 mảnh để nhận mã quay số: 23:59:59 ngày 28/02/2027 (giờ Việt Nam).
const LUCKY_DEADLINE_MS = new Date('2027-02-28T23:59:59+07:00').getTime();

const NODE_W = 128;
const NODE_H = 56;
const HUB = { x: 475, y: 275 };

export const CampusMapPage: React.FC<CampusMapPageProps> = ({ onOpenTour }) => {
  const {
    state,
    litZones,
    cluesCount,
    currentUserSeasonT,
    currentUserHonorRank,
    jumpToZoneChallenge,
    solveCipher,
  } = useArena();

  const [selectedRound, setSelectedRound] = useState<RoundNumber>(1);
  const [hoveredZone, setHoveredZone] = useState<ZoneId | null>(null);
  const [comicChapterRound, setComicChapterRound] = useState<RoundNumber>(1);
  const [cipherInput, setCipherInput] = useState('');
  const [cipherFeedback, setCipherFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [openedAt] = useState(() => Date.now());

  const companionObj = useMemo(
    () => COMPANIONS.find((c) => c.id === state.profile.companion) ?? COMPANIONS[0],
    [state.profile.companion]
  );

  const activeComic = useMemo(
    () => COMIC_CHAPTERS.find((c) => c.round === comicChapterRound) ?? COMIC_CHAPTERS[0],
    [comicChapterRound]
  );

  // Số mảnh theo từng chương (tối đa 5 mỗi chương), tính cùng cách với tổng `cluesCount` của context.
  const cluesByChapter = useMemo(() => {
    const keys = new Set<string>();
    for (const prob of CONTEST_PROBLEMS) {
      if (state.contestProgress[prob.id]?.accepted) keys.add(`${prob.round}-${prob.zoneId}`);
    }
    for (const labId of state.labAcceptedIds) {
      const lab = LAB_PROBLEMS.find((l) => l.id === labId);
      if (lab) keys.add(`${lab.round}-${lab.zoneId}`);
    }
    const perChapter: Record<RoundNumber, number> = { 1: 0, 2: 0, 3: 0 };
    for (const key of keys) {
      const r = Number(key.charAt(0)) as RoundNumber;
      if (perChapter[r] < 5) perChapter[r] += 1;
    }
    return perChapter;
  }, [state.contestProgress, state.labAcceptedIds]);

  const isZoneSolvedInSelectedRound = (zoneId: ZoneId) => {
    const prob = getProblemByRoundAndZone(selectedRound, zoneId);
    if (!prob) return false;
    return Boolean(state.contestProgress[prob.id]?.accepted);
  };

  const luckyDrawCode = `RIPT-LUCKY-${state.profile.shareCode
    .replace(/[^A-Za-z0-9]/g, '')
    .toUpperCase()
    .slice(-6)
    .padStart(6, '0')}`;
  const hasAllClues = cluesCount >= 15;
  const luckyDeadlinePassed = openedAt > LUCKY_DEADLINE_MS;

  const handleCheckCipher = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = cipherInput.trim().toUpperCase();
    if (cleaned === activeComic.cipherAnswer) {
      const alreadySolved = state.solvedCiphers.includes(activeComic.round);
      solveCipher(activeComic.round);
      setCipherFeedback({
        ok: true,
        msg: alreadySolved
          ? `Đúng rồi. Bạn đã nhận 10 XP của Chương ${activeComic.round} từ lần giải trước.`
          : `Đúng rồi! Bạn nhận 10 XP cho Chương ${activeComic.round}. XP chỉ để mở phụ kiện nhân vật, không cộng vào điểm xếp hạng.`,
      });
      setCipherInput('');
    } else {
      setCipherFeedback({
        ok: false,
        msg: 'Mật mã chưa đúng. Bạn đọc lại khung thứ hai của truyện và tìm chuỗi nằm trong ngoặc vuông [ ... ] nhé.',
      });
    }
  };

  const handleDownloadCard = () => {
    downloadAchievementCardPng({
      fullName: state.profile.fullName,
      nickname: state.profile.nickname,
      schoolName: state.profile.schoolName,
      gradeClass: `Khối ${state.profile.grade} · ${state.profile.className}`,
      companion: state.profile.companion,
      companionName: companionObj.name,
      litZonesCount: litZones.length,
      cluesCount,
      seasonScoreT: currentUserSeasonT,
      honorRank: currentUserHonorRank,
      luckyDrawCode,
      contestantCode: state.profile.shareCode || undefined,
    });
  };

  const activeZoneDef = CAMPUS_ZONES.find((z) => z.id === hoveredZone);
  const activeZoneProblem = activeZoneDef
    ? getProblemByRoundAndZone(selectedRound, activeZoneDef.id)
    : undefined;

  const zoneStatus = (z: ZoneDef) => {
    const solvedThisRound = isZoneSolvedInSelectedRound(z.id);
    const lit = solvedThisRound || litZones.includes(z.id);
    return {
      solvedThisRound,
      lit,
      label: solvedThisRound
        ? `Đã giải ở Vòng ${selectedRound}`
        : lit
          ? 'Đã sáng nhờ bài ở vòng khác hoặc phòng luyện tập'
          : 'Chưa sáng',
    };
  };

  const solvedThisRoundCount = CAMPUS_ZONES.filter((z) => isZoneSolvedInSelectedRound(z.id)).length;
  const nextAccessory = ACCESSORY_MILESTONES.find((m) => state.xpPoints < m.xp);
  const maxAccessoryXp = ACCESSORY_MILESTONES[ACCESSORY_MILESTONES.length - 1].xp;
  const chapterClues = cluesByChapter[activeComic.round];
  const cipherSolved = state.solvedCiphers.includes(activeComic.round);

  return (
    <Page className="fx-rise">
      <PageHeader
        title="Bản đồ Trường Thông Minh"
        description="Mỗi vòng có 10 bài, mỗi bài gắn với một khu trong trường: 5 khu UDU (50 điểm) và 5 khu AIoT (50 điểm), tổng 100 điểm mỗi vòng. Bạn giải đúng bài ở khu nào thì khu đó sáng lên."
        actions={
          <>
            {onOpenTour && (
              <Button data-testid="map-quick-tour-btn" onClick={onOpenTour}>
                <Compass className="h-4 w-4 text-[#1D4ED8]" strokeWidth={1.75} />
                Hướng dẫn 30 giây
              </Button>
            )}
            <Segmented
              label="Chọn vòng thi"
              value={String(selectedRound)}
              onChange={(v) => setSelectedRound(Number(v) as RoundNumber)}
              options={ROUNDS.map((r) => ({ value: String(r), label: `Vòng ${r}` }))}
            />
          </>
        }
      />

      <div className="grid grid-cols-3 gap-3">
        <Stat label="Khu đã sáng" value={`${litZones.length}/10`} />
        <Stat label="Manh mối" value={`${cluesCount}/15`} />
        <Stat label="XP" value={state.xpPoints} />
      </div>

      <Notice tone="info">
        Truyện, nhân vật đồng hành và manh mối không làm thay đổi điểm thi. Bạn vào muộn vẫn thu đủ
        manh mối được, vì phòng luyện tập của các chương trước luôn mở.
      </Notice>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="min-w-0 space-y-6 lg:col-span-8">
          {/* Bản đồ 10 khu */}
          <Card className="space-y-4">
            <CardTitle
              icon={<MapIcon className="h-4 w-4 text-[#0F2942]" strokeWidth={1.75} />}
              hint={
                <span>
                  Vòng {selectedRound}: đã giải{' '}
                  <span className="font-mono font-semibold tabular-nums text-[#0F2942]">
                    {solvedThisRoundCount}/10
                  </span>{' '}
                  bài
                </span>
              }
            >
              10 khu của trường
            </CardTitle>

            {/* Màn từ md trở lên: sơ đồ */}
            <div className="hidden rounded-xl border border-slate-200 bg-[#F7F8FA] md:block">
              <svg
                viewBox="24 64 896 436"
                className="block h-auto w-full"
                role="img"
                aria-label="Sơ đồ Trường Thông Minh gồm 10 khu, 5 khu UDU và 5 khu AIoT"
              >
                {CAMPUS_ZONES.map((z) => {
                  const { lit } = zoneStatus(z);
                  return (
                    <line
                      key={`wire-${z.id}`}
                      x1={HUB.x}
                      y1={HUB.y}
                      x2={z.x}
                      y2={z.y}
                      stroke={lit ? TRACK_COLOR[z.track] : '#3F3F46'}
                      strokeWidth={lit ? 2 : 1.5}
                      strokeOpacity={lit ? 0.55 : 1}
                      strokeDasharray={lit ? undefined : '4 6'}
                    />
                  );
                })}

                <circle cx={HUB.x} cy={HUB.y} r="36" fill="#1B1B20" stroke="#5CC8FF" strokeWidth="1.5" />
                <text
                  x={HUB.x}
                  y={HUB.y + 1}
                  textAnchor="middle"
                  fontSize="18"
                  fontWeight="700"
                  fill="#FAFAFA"
                  className="font-mono"
                >
                  {litZones.length}/10
                </text>
                <text x={HUB.x} y={HUB.y + 17} textAnchor="middle" fontSize="11" fill="#A1A1AA">
                  khu sáng
                </text>

                {CAMPUS_ZONES.map((z) => {
                  const { solvedThisRound, lit, label } = zoneStatus(z);
                  const accent = TRACK_COLOR[z.track];
                  const isActive = hoveredZone === z.id;

                  return (
                    <g
                      key={z.id}
                      transform={`translate(${z.x - NODE_W / 2}, ${z.y - NODE_H / 2})`}
                      className="cursor-pointer outline-none"
                      role="button"
                      tabIndex={0}
                      aria-label={`${z.name}, nhánh ${z.track}, ${z.points} điểm. ${label}. Nhấn để mở bài Vòng ${selectedRound}.`}
                      onClick={() => jumpToZoneChallenge(z.id, selectedRound, 'contest')}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          jumpToZoneChallenge(z.id, selectedRound, 'contest');
                        }
                      }}
                      onMouseEnter={() => setHoveredZone(z.id)}
                      onFocus={() => setHoveredZone(z.id)}
                    >
                      {isActive && (
                        <rect
                          x="-4"
                          y="-4"
                          width={NODE_W + 8}
                          height={NODE_H + 8}
                          rx="14"
                          fill="none"
                          stroke="#5CC8FF"
                          strokeWidth="2"
                        />
                      )}
                      <rect
                        width={NODE_W}
                        height={NODE_H}
                        rx="10"
                        fill={lit ? accent : '#1B1B20'}
                        stroke={lit ? accent : '#3F3F46'}
                        strokeWidth="1.5"
                      />
                      {!lit && <rect x="12" y="46" width="24" height="3" rx="1.5" fill={accent} />}
                      <text x="12" y="24" fontSize="14" fontWeight="700" fill={lit ? '#FFFFFF' : '#FAFAFA'}>
                        {z.name}
                      </text>
                      <text
                        x="12"
                        y="40"
                        fontSize="11"
                        fill={lit ? '#FFFFFF' : '#A1A1AA'}
                        fillOpacity={lit ? 0.9 : 1}
                      >
                        {z.slotLabel}
                      </text>
                      {solvedThisRound && (
                        <g transform={`translate(${NODE_W - 18}, 16)`}>
                          <circle r="9" fill="#FFFFFF" />
                          <path
                            d="M -4 0 L -1 3 L 4 -3"
                            fill="none"
                            stroke={accent}
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </g>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Chú giải */}
            <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600">
              <li className="flex items-center gap-2">
                <span className="h-3 w-5 rounded-[4px] bg-[#1D4ED8]" aria-hidden="true" />
                Khu UDU đã sáng
              </li>
              <li className="flex items-center gap-2">
                <span className="h-3 w-5 rounded-[4px] bg-[#0F766E]" aria-hidden="true" />
                Khu AIoT đã sáng
              </li>
              <li className="flex items-center gap-2">
                <span className="h-3 w-5 rounded-[4px] border border-slate-300 bg-white" aria-hidden="true" />
                Chưa sáng
              </li>
              <li className="flex items-center gap-2">
                <span
                  className="flex h-4 w-4 items-center justify-center rounded-full border border-slate-300 bg-white text-[#0F2942]"
                  aria-hidden="true"
                >
                  <Check className="h-3 w-3" strokeWidth={2.5} />
                </span>
                Đã giải ở Vòng {selectedRound}
              </li>
            </ul>

            {/* Chi tiết khu đang xem (đi cùng sơ đồ) */}
            <div className="hidden rounded-xl border border-slate-200 bg-[#F7F8FA] p-4 md:block" aria-live="polite">
              {activeZoneDef ? (
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-bold text-[#0F2942]">{activeZoneDef.name}</span>
                      <TrackBadge track={activeZoneDef.track} />
                      <Badge tone={zoneStatus(activeZoneDef).lit ? 'success' : 'neutral'}>
                        {zoneStatus(activeZoneDef).label}
                      </Badge>
                    </div>
                    <p className="text-sm text-slate-600">
                      {activeZoneDef.slotLabel} ·{' '}
                      <span className="font-mono tabular-nums">{activeZoneDef.points}</span> điểm ·{' '}
                      {activeZoneDef.shortDesc}
                    </p>
                    {activeZoneProblem && (
                      <p className="text-sm text-[#0F2942]">
                        Bài Vòng {selectedRound}:{' '}
                        <span className="font-semibold">{activeZoneProblem.title}</span>
                      </p>
                    )}
                  </div>
                  <Button
                    variant="primary"
                    onClick={() => jumpToZoneChallenge(activeZoneDef.id, selectedRound, 'contest')}
                  >
                    Mở bài Vòng {selectedRound}
                    <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
                  </Button>
                </div>
              ) : (
                <p className="text-sm text-slate-600">
                  Rê chuột hoặc bấm phím Tab để xem từng khu. Nhấn vào một khu để mở bài của Vòng{' '}
                  {selectedRound} ở khu đó.
                </p>
              )}
            </div>

            {/* Màn hẹp: danh sách khu thay cho sơ đồ */}
            <div className="space-y-4 md:hidden">
              {TRACKS.map((track) => (
                <div key={track} className="space-y-2">
                  <div className="flex items-center gap-2">
                    <TrackBadge track={track} />
                    <span className="text-xs text-slate-500">5 khu · 50 điểm</span>
                  </div>
                  <ul className="space-y-2">
                    {CAMPUS_ZONES.filter((z) => z.track === track).map((z) => {
                      const { solvedThisRound, lit, label } = zoneStatus(z);
                      const prob = getProblemByRoundAndZone(selectedRound, z.id);
                      return (
                        <li key={z.id}>
                          <button
                            type="button"
                            onClick={() => jumpToZoneChallenge(z.id, selectedRound, 'contest')}
                            className="flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 text-left hover:bg-slate-50 active:scale-[0.99]"
                          >
                            <span
                              className={cx(
                                'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border',
                                !lit && 'border-slate-200 bg-white text-slate-400',
                              )}
                              style={
                                lit
                                  ? {
                                      backgroundColor: TRACK_COLOR[z.track],
                                      borderColor: TRACK_COLOR[z.track],
                                      color: '#FFFFFF',
                                    }
                                  : undefined
                              }
                              aria-hidden="true"
                            >
                              {solvedThisRound ? (
                                <Check className="h-4 w-4" strokeWidth={2.25} />
                              ) : (
                                <span className="font-mono text-xs font-semibold tabular-nums">{z.points}</span>
                              )}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-sm font-bold text-[#0F2942]">{z.name}</span>
                              <span className="block truncate text-xs text-slate-600">
                                {prob ? prob.title : z.shortDesc}
                              </span>
                              <span className="block text-xs text-slate-500">
                                <span className="font-mono tabular-nums">{z.points}</span> điểm · {label}
                              </span>
                            </span>
                            <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" strokeWidth={1.75} />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </Card>

          {/* Truyện tranh và mật mã */}
          <Card className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <CardTitle icon={<BookOpen className="h-4 w-4 text-[#1D4ED8]" strokeWidth={1.75} />}>
                  Truyện tranh và mật mã
                </CardTitle>
                <p className="mt-1 text-sm text-slate-600">
                  Mỗi chương có ba khung truyện và một mật mã ẩn. Tìm đúng mật mã, bạn nhận 10 XP.
                </p>
              </div>
              <Segmented
                label="Chọn chương truyện"
                value={String(comicChapterRound)}
                onChange={(v) => {
                  setComicChapterRound(Number(v) as RoundNumber);
                  setCipherFeedback(null);
                }}
                options={ROUNDS.map((ch) => ({ value: String(ch), label: `Chương ${ch}` }))}
              />
            </div>

            <div>
              <p className="text-sm font-bold text-[#0F2942]">{activeComic.title}</p>
              <p className="text-sm text-slate-600">{activeComic.subtitle}</p>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {activeComic.frames.map((frame, idx) => (
                <div
                  key={frame.caption}
                  data-testid={`comic-frame-${activeComic.round}-${idx + 1}`}
                  className="space-y-2 rounded-xl border border-slate-200 bg-[#F7F8FA] p-3"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="min-w-0 truncate font-semibold text-[#0F2942]">{frame.caption}</span>
                    <span className="shrink-0 font-mono tabular-nums">{idx + 1}/3</span>
                  </div>
                  <ComicFrameIllustration round={activeComic.round} frameIndex={idx as 0 | 1 | 2} />
                  <p className="text-sm font-bold text-[#0F2942]">{frame.scene}</p>
                  <p className="text-xs leading-relaxed text-slate-700">{frame.detail}</p>
                </div>
              ))}
            </div>

            <form onSubmit={handleCheckCipher} className="rounded-xl border border-slate-200 p-4">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <KeyRound className="h-4 w-4 text-[#1D4ED8]" strokeWidth={1.75} />
                <span className="text-sm font-bold text-[#0F2942]">Mật mã ẩn của Chương {activeComic.round}</span>
                {cipherSolved && (
                  <Badge tone="success">
                    <Check className="h-3 w-3" strokeWidth={2.25} />
                    Đã giải, +10 XP
                  </Badge>
                )}
              </div>
              <Field label="Nhập mật mã" htmlFor="cipher-input" hint={activeComic.cipherHint}>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    id="cipher-input"
                    type="text"
                    value={cipherInput}
                    onChange={(e) => setCipherInput(e.target.value)}
                    aria-label="Nhập mật mã ẩn từ truyện tranh"
                    placeholder="8 ký tự"
                    autoComplete="off"
                    className={cx(inputClass, 'font-mono uppercase placeholder:normal-case sm:max-w-[240px]')}
                  />
                  <Button type="submit" variant="primary">
                    Kiểm tra
                  </Button>
                </div>
              </Field>
              {cipherFeedback && (
                <Notice tone={cipherFeedback.ok ? 'success' : 'danger'} className="mt-3">
                  <span role="status">{cipherFeedback.msg}</span>
                </Notice>
              )}
            </form>

            <div className="rounded-xl border border-slate-200 bg-[#F7F8FA] p-4">
              <p className="text-sm font-bold text-[#0F2942]">Đoạn kết Chương {activeComic.round}</p>
              {chapterClues >= 5 ? (
                <p className="mt-1 text-sm leading-relaxed text-slate-700">{activeComic.epilogue}</p>
              ) : (
                <p className="mt-1 flex items-start gap-2 text-sm text-slate-600">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" strokeWidth={1.75} />
                  <span>
                    Đoạn kết mở khi bạn thu đủ 5 mảnh manh mối của chương này, hoặc khi vòng thi đóng. Bạn
                    đang có <span className="font-mono tabular-nums">{chapterClues}/5</span> mảnh.
                  </span>
                </p>
              )}
            </div>
          </Card>
        </div>

        <div className="min-w-0 space-y-6 lg:col-span-4">
          {/* 15 mảnh manh mối */}
          <Card className="space-y-3">
            <CardTitle
              icon={<Puzzle className="h-4 w-4 text-[#0F766E]" strokeWidth={1.75} />}
              hint={
                <span className="font-mono text-sm font-bold tabular-nums text-[#0F766E]">{cluesCount}/15</span>
              }
            >
              Manh mối
            </CardTitle>
            <p className="text-sm text-slate-600">
              Mỗi chương có 5 mảnh. Giải đúng một bài mới của chương, ở phòng luyện tập hoặc phòng thi,
              bạn nhận một mảnh.
            </p>
            <div className="space-y-2.5">
              {ROUNDS.map((ch) => (
                <div key={ch} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#0F2942]">Chương {ch}</span>
                    <span className="font-mono tabular-nums text-slate-500">{cluesByChapter[ch]}/5</span>
                  </div>
                  <div className="grid grid-cols-5 gap-2">
                    {Array.from({ length: 5 }, (_, idx) => {
                      const unlocked = idx < cluesByChapter[ch];
                      return (
                        <div
                          key={idx}
                          aria-label={`Chương ${ch}, mảnh ${idx + 1}: ${unlocked ? 'đã có' : 'chưa có'}`}
                          className={cx(
                            'flex h-9 items-center justify-center rounded-lg border font-mono text-xs font-semibold tabular-nums',
                            unlocked
                              ? 'border-[#0F766E] bg-teal-50 text-[#0F766E]'
                              : 'border-slate-200 bg-slate-50 text-slate-400',
                          )}
                        >
                          {unlocked ? idx + 1 : <Lock className="h-3 w-3" strokeWidth={1.75} />}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
            <p className="text-xs leading-relaxed text-slate-500">
              Thu đủ 15 mảnh, bạn xem được đoạn kết toàn mùa, nhận huy hiệu “Người giải cứu trường” và
              một mã quay số may mắn.
            </p>
          </Card>

          {/* Phụ kiện nhân vật */}
          <Card className="space-y-3">
            <CardTitle
              icon={<Sparkles className="h-4 w-4 text-[#1D4ED8]" strokeWidth={1.75} />}
              hint={
                <span className="font-mono text-sm font-bold tabular-nums text-[#0F2942]">
                  {state.xpPoints} XP
                </span>
              }
            >
              Phụ kiện nhân vật
            </CardTitle>
            <p className="text-sm text-slate-600">
              XP chỉ dùng để mở phụ kiện trang trí cho {companionObj.name}. XP không đổi thành điểm và
              không cộng vào bảng xếp hạng.
            </p>
            <div
              className="h-2 overflow-hidden rounded-full bg-slate-100"
              role="progressbar"
              aria-label="Tiến độ XP"
              aria-valuemin={0}
              aria-valuemax={maxAccessoryXp}
              aria-valuenow={Math.min(state.xpPoints, maxAccessoryXp)}
            >
              <div
                className="h-full rounded-full bg-[#1D4ED8]"
                style={{ width: `${Math.min(100, (state.xpPoints / maxAccessoryXp) * 100)}%` }}
              />
            </div>
            <p className="text-xs text-slate-500">
              {nextAccessory ? (
                <>
                  Còn <span className="font-mono tabular-nums">{nextAccessory.xp - state.xpPoints}</span> XP
                  nữa để mở {nextAccessory.name}.
                </>
              ) : (
                'Bạn đã mở hết phụ kiện.'
              )}
            </p>
            <ul className="divide-y divide-slate-100">
              {ACCESSORY_MILESTONES.map((m) => {
                const unlocked = state.xpPoints >= m.xp;
                return (
                  <li key={m.name} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0F2942]">{m.name}</p>
                      <p className="text-xs text-slate-500">{m.desc}</p>
                    </div>
                    {unlocked ? (
                      <Badge tone="success">Đã mở</Badge>
                    ) : (
                      <Badge>
                        <span className="font-mono tabular-nums">{m.xp}</span> XP
                      </Badge>
                    )}
                  </li>
                );
              })}
            </ul>
          </Card>

          {/* Thẻ thành tích */}
          <Card className="space-y-3">
            <CardTitle
              icon={<Award className="h-4 w-4 text-[#ffc233]" strokeWidth={1.75} />}
              hint={<Badge tone="warn">{currentUserHonorRank}</Badge>}
            >
              Thẻ thành tích
            </CardTitle>

            <div className="ach-card" data-testid="achievement-card">
              <BrandMark width={150} height={150} className="ach-card-mark" />
              <div className="relative flex items-center gap-3">
                <CompanionAvatar companion={state.profile.companion} size={48} />
                <div className="min-w-0">
                  <p className="truncate text-base font-extrabold tracking-[-0.01em] text-white">
                    {state.profile.fullName}
                  </p>
                  <p className="truncate text-xs text-zinc-300">
                    {state.profile.schoolName} · Khối {state.profile.grade}
                    {state.profile.shareCode && <span className="font-mono"> · {state.profile.shareCode}</span>}
                  </p>
                </div>
              </div>
              <div className="relative mt-4 grid grid-cols-3 gap-2">
                {[
                  { label: 'Khu sáng', value: litZones.length, total: 10, color: '#5cc8ff' },
                  { label: 'Manh mối', value: cluesCount, total: 15, color: '#2dd4bf' },
                  { label: 'Điểm mùa', value: currentUserSeasonT, total: 300, color: '#ffc233' },
                ].map((m) => (
                  <div key={m.label} className="ach-card-stat" style={{ '--tone': m.color } as React.CSSProperties}>
                    <p className="text-[11px] text-zinc-400">{m.label}</p>
                    <p className="mt-0.5 font-mono text-lg font-bold tabular-nums" style={{ color: m.color }}>
                      {m.value}
                      <span className="text-xs font-semibold text-zinc-500">/{m.total}</span>
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <p className="text-xs text-slate-500">
              Thẻ mang tên bạn và nhân vật {companionObj.name}, tải về dưới dạng ảnh PNG.
            </p>
            <Button variant="primary" className="w-full" onClick={handleDownloadCard}>
              <Download className="h-4 w-4" strokeWidth={1.75} />
              Tải thẻ thành tích
            </Button>
          </Card>

          {/* Mã quay số may mắn */}
          <Card className="space-y-3">
            <CardTitle
              icon={<Ticket className="h-4 w-4 text-[#0F766E]" strokeWidth={1.75} />}
              hint={
                hasAllClues ? (
                  <Badge tone="success">Đủ điều kiện</Badge>
                ) : (
                  <Badge>
                    <span className="font-mono tabular-nums">{cluesCount}/15</span> mảnh
                  </Badge>
                )
              }
            >
              Mã quay số may mắn
            </CardTitle>

            {hasAllClues ? (
              <>
                <div className="rounded-xl border border-dashed border-[#0F766E] bg-teal-50 px-3 py-3 text-center">
                  <p className="text-xs text-slate-600">Mã của bạn</p>
                  <p className="mt-0.5 break-all font-mono text-base font-bold tabular-nums text-[#0F2942]">
                    {luckyDrawCode}
                  </p>
                </div>
                <p className="flex items-center gap-1.5 text-sm font-semibold text-[#0F766E]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                  Bạn đã nhận huy hiệu “Người giải cứu trường”.
                </p>
              </>
            ) : luckyDeadlinePassed ? (
              <Notice tone="warn">
                Đã qua hạn 23:59:59 ngày 28/02/2027 nên bạn không còn nhận được mã quay số. Bạn vẫn thu
                manh mối để xem đoạn kết và nhận huy hiệu được.
              </Notice>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-300 bg-[#F7F8FA] px-3 py-3 text-sm text-slate-600">
                Thu đủ 15 mảnh trước <span className="font-mono tabular-nums">23:59:59</span> ngày{' '}
                <span className="font-mono tabular-nums">28/02/2027</span> để nhận mã dạng{' '}
                <span className="font-mono">RIPT-LUCKY-XXXXXX</span>. Bạn còn thiếu{' '}
                <span className="font-mono tabular-nums">{15 - cluesCount}</span> mảnh.
              </div>
            )}

            <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-slate-500">
              <li>Mỗi bạn có 1 mã. Mã không tăng thêm theo điểm hay lượt chia sẻ.</li>
              <li>
                Chương trình quay số chỉ diễn ra nếu Ban Tổ chức có quà hiện vật tài trợ. Danh mục quà
                được công bố sau.
              </li>
              <li>Quà quay số tách riêng, không nằm trong quỹ giải thưởng 52.000.000 VNĐ.</li>
            </ul>
          </Card>
        </div>
      </div>
    </Page>
  );
};
