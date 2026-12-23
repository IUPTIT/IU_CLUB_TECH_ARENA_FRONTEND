'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import type {
  AppealTicket,
  AppTab,
  AuditLogEntry,
  CodeLanguage,
  ContestWindowState,
  ContestantProfile,
  OutreachSubmission,
  RoundNumber,
  SeedContestant,
  SubmissionProgress,
  UserRole,
  ZoneId,
} from '../types';
import { CONTEST_PROBLEMS, LAB_PROBLEMS } from '../data/problems';
import { PROVINCES } from '../data/schools';
import {
  ApiError,
  SESSION_EVENT,
  api,
  apiEnabled,
  getSessionToken,
  type BoardEntry,
  type BoardScope,
  type PublicationState,
  type ServerAppeal,
  type ServerProof,
  type ServerLanguage,
  type ServerStanding,
  type SubmitInput,
} from '../api/client';
import {
  INITIAL_AUDIT_LOGS,
  INITIAL_OUTREACH_QUEUE,
  SEED_CONTESTANTS,
} from '../data/mockContestData';
import { evaluateAgeCompliance } from '../utils/compliance';
import {
  computeRoundScoreRi,
  computeSeasonScoreT,
  getHonorRank,
  rankRoundLeaderboard,
  rankSchoolCollective,
  rankSeasonLeaderboard,
} from '../utils/scoring';

// Đổi số phiên bản khi cấu trúc hoặc dữ liệu khởi đầu thay đổi, để trình duyệt bỏ bản lưu cũ.
const STORAGE_KEY = 'ript_tech_arena_2026_state_v3';

export interface ArenaPersistedState {
  profile: ContestantProfile;
  role: UserRole;
  contestProgress: Record<string, SubmissionProgress>;
  labAcceptedIds: string[];
  solvedCiphers: RoundNumber[];
  xpPoints: number;
  /** Đã nhận 10 XP của bộ câu hỏi Khám phá Ngành. */
  careerQuizDone: boolean;
  codeDrafts: Record<string, string>;
  blocklyDrafts: Record<string, string>;
  outreachQueue: OutreachSubmission[];
  appeals: AppealTicket[];
  auditLogs: AuditLogEntry[];
  seedContestants: SeedContestant[];
  // Arena Round 3 & Admin controls
  arenaWindowState: ContestWindowState;
  arenaExtraMinutes: number;
  article4AppliedRounds: Record<RoundNumber, boolean>;
  lastSubmitTimestamp: number;
  singleSessionAlert: boolean;
  networkOfflineSimulated: boolean;
  // Active navigation & cross-screen jumping
  activeTab: AppTab;
  selectedRound1Zone: ZoneId;
  selectedRound1Mode: 'lab' | 'contest';
  selectedRound1LabId: string;
  selectedRound2Zone: ZoneId;
  selectedRound2Mode: 'lab' | 'contest';
  selectedRound3Zone: ZoneId;
  selectedRound3Mode: 'lab' | 'contest';
}

/** Hồ sơ trống: chưa ai đăng ký trên máy này. Hồ sơ thật đến từ form đăng ký hoặc từ máy chủ. */
const DEFAULT_PROFILE: ContestantProfile = {
  id: 'current-user',
  fullName: '',
  nickname: '',
  dob: '',
  age: 0,
  ageStatus: 'ACTIVE',
  parentConsentApproved: false,
  registeredAt: '',
  province: '',
  schoolId: '',
  schoolName: '',
  region: 'BAC',
  unverifiedSchool: false,
  grade: '10',
  className: '',
  email: '',
  zaloPhone: '',
  zaloVerified: false,
  zaloVerificationMethod: 'OTP',
  companion: 'byte',
  shareCode: '',
  isRegistered: false,
};

function createInitialState(): ArenaPersistedState {
  return {
    profile: DEFAULT_PROFILE,
    role: 'student',
    contestProgress: {},
    labAcceptedIds: [],
    solvedCiphers: [],
    xpPoints: 0,
    careerQuizDone: false,
    codeDrafts: {},
    blocklyDrafts: {},
    outreachQueue: INITIAL_OUTREACH_QUEUE,
    appeals: [],
    auditLogs: INITIAL_AUDIT_LOGS,
    seedContestants: SEED_CONTESTANTS,
    arenaWindowState: 'ACTIVE',
    arenaExtraMinutes: 0,
    article4AppliedRounds: { 1: false, 2: false, 3: false },
    lastSubmitTimestamp: 0,
    singleSessionAlert: false,
    networkOfflineSimulated: false,
    activeTab: 'home',
    selectedRound1Zone: 'tram_dien',
    selectedRound1Mode: 'contest',
    selectedRound1LabId: 'lab-r1-01',
    selectedRound2Zone: 'phong_may',
    selectedRound2Mode: 'contest',
    selectedRound3Zone: 'hoi_truong',
    selectedRound3Mode: 'contest',
  };
}

/** Mã nguồn kèm theo một lần nộp, để máy chủ lưu lại. */
export interface SubmitSource {
  code?: string;
  blockly?: string;
  /** Chương trình không biên dịch được: máy chủ ghi CE và không cộng phút phạt. */
  compileError?: boolean;
}

const SERVER_LANG: Record<CodeLanguage, ServerLanguage> = { python: 'PYTHON3', c: 'C', cpp: 'CPP17' };
const LOCAL_LANG: Record<ServerLanguage, CodeLanguage> = { BLOCKLY_PY: 'python', PYTHON3: 'python', C: 'c', CPP17: 'cpp' };
const DRAFT_SYNC_MS = 30_000;

const fromStanding = (s: ServerStanding): SubmissionProgress => ({
  accepted: s.accepted,
  pointsEarned: s.pointsEarned,
  wrongAttempts: s.wrongAttempts,
  penaltyMinutes: s.penaltyMinutes,
  bestAccuracy: s.bestAccuracy,
  lastLanguage: s.lastLanguage ? LOCAL_LANG[s.lastLanguage] : undefined,
  acceptedAt: s.acceptedAt,
});

const byRound = (v: Record<string, number>): Record<RoundNumber, number> => ({ 1: v['1'] ?? 0, 2: v['2'] ?? 0, 3: v['3'] ?? 0 });

/** Dòng bảng xếp hạng của máy chủ chỉ có biệt danh, nên cột tên hiển thị biệt danh. */
const fromBoardEntry = (e: BoardEntry): SeedContestant => ({
  id: e.id,
  fullName: e.nickname,
  nickname: e.nickname,
  schoolId: e.schoolId,
  schoolName: e.schoolName,
  province: e.province,
  region: PROVINCES.find((p) => p.name === e.province)?.region ?? 'BAC',
  grade: String(e.grade) as '10' | '11' | '12',
  className: '',
  companion: e.companion as SeedContestant['companion'],
  roundCodeScores: byRound(e.roundCodeScores),
  roundShareScores: byRound(e.roundShareScores ?? {}),
  roundPenalties: byRound(e.roundPenalties),
  roundBossSolved: byRound(e.roundBossSolved),
  roundUduScores: byRound(e.roundUduScores),
  roundAiotScores: byRound(e.roundAiotScores),
  labAcceptedByRound: byRound(e.labAcceptedByRound),
  roundsParticipated: e.roundsParticipated,
  awardsCount: 0,
  lastAcceptedMinuteByRound: byRound(e.lastAcceptedMinuteByRound),
});

const fromProof = (p: ServerProof, profile: ContestantProfile): OutreachSubmission => ({
  id: p.id,
  contestantId: profile.id,
  contestantName: profile.fullName,
  schoolName: profile.schoolName,
  round: p.roundNo,
  type: p.proofType,
  url: p.publicUrl,
  captionOrEssay: p.contentText,
  imageProofName: p.imageName,
  shareCodeUsed: profile.shareCode,
  submittedAt: new Date(p.submittedAt).toLocaleString('vi-VN'),
  status: p.status === 'REVOKED_SECOND_CHECK' ? 'REVOKED' : p.status,
  pointsAwarded: p.pointsAwarded,
  reviewerNote: p.reviewNote || undefined,
});

const APPEAL_TO_SERVER = { SCORE: 'SCORE', OUTREACH: 'SHARE', TECHNICAL: 'TECHNICAL' } as const;
const fromAppeal = (a: ServerAppeal, profile: ContestantProfile): AppealTicket => ({
  id: `KN-${a.id.slice(-5).toUpperCase()}`,
  contestantName: profile.fullName,
  round: a.roundNo,
  category: a.category === 'SHARE' ? 'OUTREACH' : a.category === 'SCORE' ? 'SCORE' : 'TECHNICAL',
  reason: a.description,
  createdAt: new Date(a.createdAt).toLocaleString('vi-VN'),
  status: a.status === 'OPEN' ? 'OPEN' : 'RESOLVED',
  response: a.status === 'OPEN' ? undefined : `${a.status === 'REJECTED' ? 'Không chấp nhận. ' : ''}${a.resolutionNote}`,
});

async function sha256Hex(file: File): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function loadState(): ArenaPersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<ArenaPersistedState>;
    return { ...createInitialState(), ...parsed };
  } catch {
    return createInitialState();
  }
}

function nowStamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export interface ArenaContextValue {
  /** Đã nạp xong dữ liệu lưu trên máy; trước đó `state` là trạng thái khởi tạo. */
  hydrated: boolean;
  state: ArenaPersistedState;
  // Derived metrics
  currentUserCodeScoreByRound: Record<RoundNumber, number>;
  currentUserShareScoreByRound: Record<RoundNumber, number>;
  currentUserRiByRound: Record<RoundNumber, number>;
  currentUserSeasonT: number;
  currentUserHonorRank: string;
  litZones: ZoneId[];
  cluesCount: number;
  labCountByRound: Record<RoundNumber, number>;
  allContestantsForRankings: SeedContestant[];
  roundRankings: Record<RoundNumber, ReturnType<typeof rankRoundLeaderboard>>;
  seasonRankings: ReturnType<typeof rankSeasonLeaderboard>;
  schoolRankings: ReturnType<typeof rankSchoolCollective>;
  // Navigation
  setActiveTab: (tab: AppTab) => void;
  setRole: (role: UserRole) => void;
  jumpToZoneChallenge: (zoneId: ZoneId, round?: RoundNumber, mode?: 'lab' | 'contest') => void;
  setRound1Selection: (zone: ZoneId, mode?: 'lab' | 'contest', labId?: string) => void;
  setRound2Selection: (zone: ZoneId, mode?: 'lab' | 'contest') => void;
  setRound3Selection: (zone: ZoneId, mode?: 'lab' | 'contest') => void;
  // Profile & Registration
  saveProfile: (partial: Partial<ContestantProfile>) => void;
  approveParentConsent: () => void;
  /** Đưa hồ sơ về trạng thái chưa đăng ký (dùng khi nối API mà chưa đăng nhập). */
  clearProfile: () => void;
  verifySchoolInAdmin: (normalizedName: string, normalizedId: string) => void;
  // Solving & Drafts
  recordContestSubmission: (
    problemId: string,
    accepted: boolean,
    language: CodeLanguage,
    accuracy?: number,
    source?: SubmitSource
  ) => { rateLimited: boolean; waitSeconds: number };
  recordLabAccepted: (labId: string) => void;
  /** Ghi một lần làm bài Lab, cả đúng lẫn sai, để có lịch sử nộp. */
  reportLabAttempt: (labId: string, accepted: boolean, language: CodeLanguage, source?: SubmitSource) => void;
  /** Câu báo từ máy chủ khi một lần nộp không được ghi nhận. */
  serverNotice: string | null;
  dismissServerNotice: () => void;
  /** Tăng mỗi khi máy chủ ghi xong một lần nộp, để danh sách lịch sử tải lại. */
  submissionTick: number;
  solveCipher: (round: RoundNumber) => void;
  saveCodeDraft: (key: string, code: string) => void;
  saveBlocklyDraft: (key: string, jsonText: string) => void;
  // Arena controls
  setArenaWindowState: (mode: ContestWindowState) => void;
  toggleNetworkOffline: () => void;
  triggerSingleSessionDemo: () => void;
  dismissSingleSessionAlert: () => void;
  // Outreach & Appeals
  submitOutreach: (payload: {
    round: RoundNumber;
    type: 'SHARE_5' | 'VIEWPOINT_10';
    url: string;
    captionOrEssay: string;
    imageProofName: string;
    /** Tệp ảnh đã chọn; có máy chủ thì gửi kèm mã băm của ảnh để chặn nộp trùng. */
    imageFile?: File | null;
  }) => Promise<{ ok: boolean; error?: string }>;
  reviewOutreach: (
    id: string,
    action: 'APPROVE' | 'REJECT' | 'REVOKE_SECOND_CHECK',
    reason: string
  ) => void;
  submitAppeal: (
    round: RoundNumber,
    category: AppealTicket['category'],
    reason: string
  ) => Promise<{ ok: boolean; error?: string }>;
  /** Nhận XP của bộ câu hỏi Khám phá Ngành; trả về số XP vừa được cộng (0 nếu đã nhận rồi). */
  claimCareerQuiz: (answers: number[]) => Promise<number>;
  /** Trạng thái công bố của từng bảng do máy chủ trả về; chưa có máy chủ thì rỗng. */
  publication: Partial<PublicationState>;
  // Admin emergency SOP actions
  adminAddExtraTime: (minutes: number) => void;
  adminRejudgeRound: (round: RoundNumber) => void;
  adminApplyArticle4Bonus: (round: RoundNumber) => void;
  addAuditLog: (actorRole: string, action: string, target: string, detail: string) => void;
  resetDemoState: () => void;
}

export const TAB_PATH: Record<AppTab, string> = {
  home: '/dang-ky',
  map: '/ban-do',
  round1: '/vong-1',
  round2: '/vong-2',
  round3: '/vong-3',
  rankings: '/bang-xep-hang',
};

function tabOfPath(pathname: string): AppTab | null {
  const hit = (Object.keys(TAB_PATH) as AppTab[]).find((t) => TAB_PATH[t] === pathname);
  return hit ?? null;
}

const ArenaContext = createContext<ArenaContextValue | null>(null);

export const ArenaProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Máy chủ và lần vẽ đầu ở trình duyệt dùng chung trạng thái khởi tạo; dữ liệu đã lưu
  // được nạp ngay sau khi gắn vào trang để hai bên không lệch nhau.
  const [state, setState] = useState<ArenaPersistedState>(() => createInitialState());
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(loadState());
    setHydrated(true);
  }, []);

  // Mỗi màn là một route: `activeTab` suy ra từ đường dẫn, đổi màn là đẩy route.
  const router = useRouter();
  const pathname = usePathname();
  const activeTab = tabOfPath(pathname) ?? state.activeTab;
  const go = (tab: AppTab) => {
    if (TAB_PATH[tab] !== pathname) router.push(TAB_PATH[tab]);
  };

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state, hydrated]);

  // ───── Đồng bộ với máy chủ: tiến độ, bài nộp, bản nháp và dữ liệu bảng xếp hạng ─────
  const [serverNotice, setServerNotice] = useState<string | null>(null);
  const [submissionTick, setSubmissionTick] = useState(0);
  const [boardEntries, setBoardEntries] = useState<SeedContestant[]>([]);
  const [publication, setPublication] = useState<Partial<PublicationState>>({});
  const [officialBoards, setOfficialBoards] = useState<Partial<Record<BoardScope, SeedContestant[]>>>({});
  const dirtyDrafts = useRef(new Map<string, { kind: 'code' | 'blockly'; key: string; content: string }>());
  const online = () => apiEnabled && Boolean(getSessionToken());

  const pullBoard = useCallback(() => {
    if (!apiEnabled) return;
    api
      .leaderboardEntries()
      .then(({ entries }) => setBoardEntries(entries.map(fromBoardEntry)))
      .catch(() => undefined);
    api
      .publication()
      .then(({ state: pub, official }) => {
        setPublication(pub);
        setOfficialBoards(
          Object.fromEntries(Object.entries(official).map(([scope, list]) => [scope, (list ?? []).map(fromBoardEntry)])),
        );
      })
      .catch(() => undefined);
    // Điều 4: vòng nào được cộng 6 điểm thì máy chủ báo trong lịch vòng thi.
    api
      .rounds()
      .then(({ rounds }) =>
        setState((prev) => ({
          ...prev,
          article4AppliedRounds: {
            1: Boolean(rounds.find((r) => r.roundNo === 1)?.article4Bonus),
            2: Boolean(rounds.find((r) => r.roundNo === 2)?.article4Bonus),
            3: Boolean(rounds.find((r) => r.roundNo === 3)?.article4Bonus),
          },
        })),
      )
      .catch(() => undefined);
  }, []);

  const pullProofs = useCallback(() => {
    if (!online()) return;
    api
      .myProofs()
      .then(({ proofs }) =>
        setState((prev) => ({ ...prev, outreachQueue: proofs.map((p) => fromProof(p, prev.profile)) })),
      )
      .catch(() => undefined);
  }, []);

  const pullAppeals = useCallback(() => {
    if (!online()) return;
    api
      .myAppeals()
      .then(({ appeals }) => setState((prev) => ({ ...prev, appeals: appeals.map((a) => fromAppeal(a, prev.profile)) })))
      .catch(() => undefined);
  }, []);

  const pullProgress = useCallback(() => {
    if (!online()) return;
    pullProofs();
    pullAppeals();
    api
      .progress()
      .then((p) =>
        setState((prev) => ({
          ...prev,
          contestProgress: Object.fromEntries(Object.entries(p.contestProgress).map(([id, s]) => [id, fromStanding(s)])),
          labAcceptedIds: p.labAcceptedIds,
          solvedCiphers: p.solvedCiphers,
          xpPoints: p.xpPoints,
          careerQuizDone: Boolean(p.careerQuizDone),
          // Bản nháp trên máy này mới hơn bản ở máy chủ; máy chủ chỉ bù những bài máy này chưa có.
          codeDrafts: { ...p.codeDrafts, ...prev.codeDrafts },
          blocklyDrafts: { ...p.blocklyDrafts, ...prev.blocklyDrafts },
        })),
      )
      .catch((err) => {
        if (err instanceof ApiError && err.code === 'SESSION_REPLACED') {
          setState((prev) => ({ ...prev, singleSessionAlert: true }));
        }
      });
  }, [pullProofs, pullAppeals]);

  const flushDrafts = useCallback(() => {
    if (!online() || dirtyDrafts.current.size === 0) return;
    const batch = [...dirtyDrafts.current.entries()];
    dirtyDrafts.current.clear();
    for (const [id, d] of batch) {
      api.saveDraft(d.key, d.kind, d.content).catch(() => {
        // Gửi hỏng thì giữ lại cho lượt sau, trừ khi đã có bản mới hơn.
        if (!dirtyDrafts.current.has(id)) dirtyDrafts.current.set(id, d);
      });
    }
  }, []);

  const queueDraft = (kind: 'code' | 'blockly', key: string, content: string) => {
    if (!apiEnabled || !/^[A-Za-z0-9_:.-]{1,80}$/.test(key) || content.length > 60000) return;
    dirtyDrafts.current.set(`${kind}|${key}`, { kind, key, content });
  };

  useEffect(() => {
    if (!hydrated || !apiEnabled) return;
    pullProgress();
    pullBoard();
    const boardTimer = window.setInterval(pullBoard, 60_000);
    const draftTimer = window.setInterval(flushDrafts, DRAFT_SYNC_MS);
    const onHide = () => document.visibilityState === 'hidden' && flushDrafts();
    window.addEventListener(SESSION_EVENT, pullProgress);
    window.addEventListener('online', pullProgress);
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', flushDrafts);
    return () => {
      window.clearInterval(boardTimer);
      window.clearInterval(draftTimer);
      window.removeEventListener(SESSION_EVENT, pullProgress);
      window.removeEventListener('online', pullProgress);
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', flushDrafts);
    };
  }, [hydrated, pullProgress, pullBoard, flushDrafts]);

  /** Gửi một lần nộp lên máy chủ. Máy chủ quyết định điểm và phạt; bị từ chối thì báo lý do và lấy lại tiến độ thật. */
  const sendSubmission = (input: SubmitInput) => {
    if (!online()) return;
    api
      .submit(input)
      .then(({ standing }) => {
        if (input.mode === 'CONTEST') {
          setState((prev) => ({
            ...prev,
            contestProgress: { ...prev.contestProgress, [input.problemId]: fromStanding(standing) },
          }));
          pullBoard();
        }
        setSubmissionTick((n) => n + 1);
      })
      .catch((err) => {
        if (err instanceof ApiError && err.code === 'SESSION_REPLACED') {
          setState((prev) => ({ ...prev, singleSessionAlert: true }));
          return;
        }
        setServerNotice(
          err instanceof ApiError && err.code !== 'NETWORK'
            ? `Lần nộp vừa rồi chưa được ghi nhận: ${err.message}`
            : 'Chưa gửi được bài lên máy chủ nên lần nộp vừa rồi chưa được ghi nhận. Bạn kiểm tra mạng rồi nộp lại.',
        );
        pullProgress();
      });
  };

  const submitPayload = (language: CodeLanguage, source?: SubmitSource) => ({
    language: source?.blockly ? ('BLOCKLY_PY' as const) : SERVER_LANG[language],
    sourceCode: source?.code?.slice(0, 60000),
    blocklyJson: source?.blockly?.slice(0, 60000),
  });

  const appendLog = (
    prevLogs: AuditLogEntry[],
    actorRole: string,
    action: string,
    target: string,
    detail: string
  ): AuditLogEntry[] => [
    {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: nowStamp(),
      actorRole,
      action,
      target,
      detail,
    },
    ...prevLogs,
  ];

  // Derived per-round scores for current user
  const derived = useMemo(() => {
    const codeByRound: Record<RoundNumber, number> = { 1: 0, 2: 0, 3: 0 };
    const uduByRound: Record<RoundNumber, number> = { 1: 0, 2: 0, 3: 0 };
    const aiotByRound: Record<RoundNumber, number> = { 1: 0, 2: 0, 3: 0 };
    const penaltyByRound: Record<RoundNumber, number> = { 1: 0, 2: 0, 3: 0 };
    const bossByRound: Record<RoundNumber, number> = { 1: 0, 2: 0, 3: 0 };
    const litZoneSet = new Set<ZoneId>();
    const clueKeys = new Set<string>();

    for (const prob of CONTEST_PROBLEMS) {
      const prog = state.contestProgress[prob.id];
      if (prog?.accepted) {
        codeByRound[prob.round] += prob.points;
        if (prob.track === 'UDU') uduByRound[prob.round] += prob.points;
        else aiotByRound[prob.round] += prob.points;
        penaltyByRound[prob.round] += prog.penaltyMinutes;
        if (prob.tier === 'BOSS') bossByRound[prob.round] += 1;
        litZoneSet.add(prob.zoneId);
        clueKeys.add(`r${prob.round}-${prob.zoneId}`);
      }
    }

    // Apply Article 4 (+6pt flat bonus capped at 100) if activated by Admin
    for (const r of [1, 2, 3] as RoundNumber[]) {
      // Chỉ người đã nộp bài thi ở vòng đó mới được cộng.
      const joined = CONTEST_PROBLEMS.some((p) => p.round === r && state.contestProgress[p.id]);
      if (state.article4AppliedRounds[r] && (joined || !apiEnabled)) {
        codeByRound[r] = Math.min(100, codeByRound[r] + 6);
      }
    }

    const labCountByRound: Record<RoundNumber, number> = { 1: 0, 2: 0, 3: 0 };
    for (const labId of state.labAcceptedIds) {
      const lab = LAB_PROBLEMS.find((l) => l.id === labId);
      if (lab) {
        labCountByRound[lab.round] += 1;
        litZoneSet.add(lab.zoneId);
        clueKeys.add(`r${lab.round}-${lab.zoneId}`);
      }
    }

    const shareByRound: Record<RoundNumber, number> = { 1: 0, 2: 0, 3: 0 };
    for (const item of state.outreachQueue) {
      if (item.contestantId === state.profile.id && item.status === 'APPROVED') {
        shareByRound[item.round] = Math.min(10, shareByRound[item.round] + item.pointsAwarded);
      }
    }

    const riByRound: Record<RoundNumber, number> = {
      1: computeRoundScoreRi(codeByRound[1], shareByRound[1]).totalRi,
      2: computeRoundScoreRi(codeByRound[2], shareByRound[2]).totalRi,
      3: computeRoundScoreRi(codeByRound[3], shareByRound[3]).totalRi,
    };

    const seasonT = computeSeasonScoreT(codeByRound[1], codeByRound[2], codeByRound[3]);
    const honorRank = getHonorRank(seasonT);

    // Cap clues to 5 per chapter -> max 15
    const cluesPerRound: Record<RoundNumber, number> = { 1: 0, 2: 0, 3: 0 };
    for (const key of clueKeys) {
      const r = Number(key.charAt(1)) as RoundNumber;
      if (cluesPerRound[r] < 5) cluesPerRound[r] += 1;
    }
    const cluesCount = Math.min(15, cluesPerRound[1] + cluesPerRound[2] + cluesPerRound[3]);

    const participated: RoundNumber[] = [];
    for (const r of [1, 2, 3] as RoundNumber[]) {
      if (codeByRound[r] > 0 || labCountByRound[r] > 0) participated.push(r);
    }
    if (participated.length === 0) participated.push(1);

    const currentAsSeed: SeedContestant = {
      id: state.profile.id,
      fullName: state.profile.fullName,
      nickname: state.profile.nickname,
      schoolId: state.profile.schoolId,
      schoolName: state.profile.schoolName,
      province: state.profile.province,
      region: state.profile.region,
      grade: state.profile.grade,
      className: state.profile.className,
      companion: state.profile.companion,
      roundCodeScores: codeByRound,
      roundShareScores: shareByRound,
      roundPenalties: penaltyByRound,
      roundBossSolved: bossByRound,
      roundUduScores: uduByRound,
      roundAiotScores: aiotByRound,
      labAcceptedByRound: labCountByRound,
      roundsParticipated: participated,
      awardsCount: seasonT >= 150 ? 1 : 0,
      isNewSchoolRepresentative: true,
      lastAcceptedMinuteByRound: { 1: 45, 2: 52, 3: 60 },
    };

    // Also reflect outreach adjustments on seed contestants dynamically
    const adjustedSeeds = state.seedContestants.map((sc) => {
      const bonusByRound = { ...sc.roundShareScores };
      for (const r of [1, 2, 3] as RoundNumber[]) {
        const items = state.outreachQueue.filter((o) => o.contestantId === sc.id && o.round === r);
        if (items.length > 0) {
          const sumApproved = items
            .filter((o) => o.status === 'APPROVED')
            .reduce((acc, o) => acc + o.pointsAwarded, 0);
          bonusByRound[r] = Math.min(10, sumApproved);
        }
      }
      const codeScores = { ...sc.roundCodeScores };
      for (const r of [1, 2, 3] as RoundNumber[]) {
        if (state.article4AppliedRounds[r] && sc.roundsParticipated.includes(r)) {
          codeScores[r] = Math.min(100, codeScores[r] + 6);
        }
      }
      return { ...sc, roundShareScores: bonusByRound, roundCodeScores: codeScores };
    });

    // Người đang dùng chỉ lên bảng khi đã có hồ sơ và đã làm được ít nhất một bài; chưa thi thì không có hạng.
    const hasResult = ([1, 2, 3] as RoundNumber[]).some((r) => codeByRound[r] > 0 || labCountByRound[r] > 0 || shareByRound[r] > 0);
    // Có máy chủ thì bảng xếp hạng lấy từ kết quả máy chủ đã ghi; không thì dùng kết quả trên trình duyệt này.
    const localBoard = state.profile.isRegistered && hasResult ? [...adjustedSeeds, currentAsSeed] : adjustedSeeds;
    const allContestants = apiEnabled ? boardEntries : localBoard;
    // Bảng Vòng của máy chủ chỉ gồm người đã nộp bài thi ở vòng đó.
    const inRound = (r: RoundNumber) => {
      const source = officialBoards[`ROUND_${r}` as BoardScope] ?? allContestants;
      return apiEnabled ? source.filter((c) => c.roundsParticipated.includes(r)) : source;
    };
    const myBoardId = apiEnabled ? state.profile.shareCode : state.profile.id;

    const roundRankings: Record<RoundNumber, ReturnType<typeof rankRoundLeaderboard>> = {
      1: rankRoundLeaderboard(inRound(1), 1, myBoardId),
      2: rankRoundLeaderboard(inRound(2), 2, myBoardId),
      3: rankRoundLeaderboard(inRound(3), 3, myBoardId),
    };
    // Bảng đã công bố chính thức dùng dữ liệu máy chủ chốt lúc phê duyệt, không đổi theo bài nộp sau đó.
    const seasonRankings = rankSeasonLeaderboard(officialBoards.SEASON ?? allContestants, myBoardId);
    const schoolRankings = rankSchoolCollective(officialBoards.SCHOOL ?? allContestants);

    return {
      codeByRound,
      shareByRound,
      riByRound,
      seasonT,
      honorRank,
      litZones: Array.from(litZoneSet),
      cluesCount,
      labCountByRound,
      allContestants,
      roundRankings,
      seasonRankings,
      schoolRankings,
    };
  }, [state, boardEntries, officialBoards]);

  const value: ArenaContextValue = {
    publication,
    serverNotice,
    dismissServerNotice: () => setServerNotice(null),
    submissionTick,
    hydrated,
    state: { ...state, activeTab },
    currentUserCodeScoreByRound: derived.codeByRound,
    currentUserShareScoreByRound: derived.shareByRound,
    currentUserRiByRound: derived.riByRound,
    currentUserSeasonT: derived.seasonT,
    currentUserHonorRank: derived.honorRank,
    litZones: derived.litZones,
    cluesCount: derived.cluesCount,
    labCountByRound: derived.labCountByRound,
    allContestantsForRankings: derived.allContestants,
    roundRankings: derived.roundRankings,
    seasonRankings: derived.seasonRankings,
    schoolRankings: derived.schoolRankings,

    setActiveTab: go,
    setRole: (role) => setState((prev) => ({ ...prev, role })),

    jumpToZoneChallenge: (zoneId, round = 1, mode = 'contest') => {
      go(round === 1 ? 'round1' : round === 2 ? 'round2' : 'round3');
      setState((prev) => {
        if (round === 1) {
          return {
            ...prev,
            activeTab: 'round1',
            selectedRound1Zone: zoneId,
            selectedRound1Mode: mode,
          };
        }
        if (round === 2) {
          return {
            ...prev,
            activeTab: 'round2',
            selectedRound2Zone: zoneId,
            selectedRound2Mode: mode,
          };
        }
        return {
          ...prev,
          activeTab: 'round3',
          selectedRound3Zone: zoneId,
          selectedRound3Mode: mode,
        };
      });
    },

    setRound1Selection: (zone, mode, labId) =>
      setState((prev) => ({
        ...prev,
        selectedRound1Zone: zone,
        selectedRound1Mode: mode ?? prev.selectedRound1Mode,
        selectedRound1LabId: labId ?? prev.selectedRound1LabId,
      })),

    setRound2Selection: (zone, mode) =>
      setState((prev) => ({
        ...prev,
        selectedRound2Zone: zone,
        selectedRound2Mode: mode ?? prev.selectedRound2Mode,
      })),

    setRound3Selection: (zone, mode) =>
      setState((prev) => ({
        ...prev,
        selectedRound3Zone: zone,
        selectedRound3Mode: mode ?? prev.selectedRound3Mode,
      })),

    saveProfile: (partial) => {
      setState((prev) => {
        const merged = { ...prev.profile, ...partial };
        const compliance = evaluateAgeCompliance(
          merged.dob,
          '2027-01-01',
          merged.parentConsentApproved
        );
        const updatedProfile: ContestantProfile = {
          ...merged,
          age: compliance.age,
          ageStatus: compliance.status,
          isRegistered: true,
        };
        return {
          ...prev,
          profile: updatedProfile,
          auditLogs: appendLog(
            prev.auditLogs,
            'Hệ thống Đăng ký',
            'UPDATE_PROFILE',
            updatedProfile.fullName,
            `Cập nhật hồ sơ (${updatedProfile.schoolName}, Khối ${updatedProfile.grade}, Zalo: ${updatedProfile.zaloVerificationMethod}, Luật 91: ${updatedProfile.ageStatus}).`
          ),
        };
      });
    },

    clearProfile: () => {
      dirtyDrafts.current.clear();
      setState((prev) => ({
        ...prev,
        // Có máy chủ thì tiến độ thuộc về tài khoản: đăng xuất là dọn khỏi máy này, để người đăng nhập sau không thấy bài của người trước.
        ...(apiEnabled
          ? { contestProgress: {}, labAcceptedIds: [], solvedCiphers: [], xpPoints: 0, careerQuizDone: false, codeDrafts: {}, blocklyDrafts: {}, outreachQueue: [], appeals: [] }
          : {}),
        profile: {
          ...DEFAULT_PROFILE,
          fullName: '',
          nickname: '',
          dob: '',
          schoolId: '',
          schoolName: '',
          className: '',
          email: '',
          zaloPhone: '',
          zaloVerified: false,
          zaloVerificationMethod: 'PENDING',
          isRegistered: false,
          consentStatus: undefined,
        },
      }));
    },

    approveParentConsent: () => {
      setState((prev) => {
        const compliance = evaluateAgeCompliance(prev.profile.dob, '2027-01-01', true);
        return {
          ...prev,
          profile: {
            ...prev.profile,
            parentConsentApproved: true,
            age: compliance.age,
            ageStatus: compliance.status,
          },
          auditLogs: appendLog(
            prev.auditLogs,
            'Tổ Thí sinh (TS)',
            'APPROVE_PARENT_CONSENT',
            prev.profile.fullName,
            'Xác nhận phiếu đồng ý của phụ huynh theo Điều 2 (Luật 91/2025/QH15) — mở khóa vào Đêm Đấu trường.'
          ),
        };
      });
    },

    verifySchoolInAdmin: (normalizedName, normalizedId) => {
      setState((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          schoolName: normalizedName,
          schoolId: normalizedId,
          unverifiedSchool: false,
        },
        auditLogs: appendLog(
          prev.auditLogs,
          'Tổ Thí sinh (TS)',
          'NORMALIZE_SCHOOL',
          prev.profile.fullName,
          `Chuẩn hóa mã trường UNVERIFIED_SCHOOL → ${normalizedName} (${normalizedId}) phục vụ tính điểm Tập thể S.`
        ),
      }));
    },

    recordContestSubmission: (problemId, accepted, language, accuracy, source) => {
      const now = Date.now();
      const prob = CONTEST_PROBLEMS.find((p) => p.id === problemId);
      // Enforce 15s Rate Limit only on Round 3 contest submissions
      if (prob?.round === 3 && state.lastSubmitTimestamp > 0) {
        const diffSec = Math.floor((now - state.lastSubmitTimestamp) / 1000);
        if (diffSec < 15) {
          return { rateLimited: true, waitSeconds: 15 - diffSec };
        }
      }

      setState((prev) => {
        if (!prob) return prev;
        const existing = prev.contestProgress[problemId] ?? {
          accepted: false,
          pointsEarned: 0,
          wrongAttempts: 0,
          penaltyMinutes: 0,
        };
        const alreadyAccepted = existing.accepted;
        const wrongAttempts =
          accepted || source?.compileError ? existing.wrongAttempts : existing.wrongAttempts + 1;
        const elapsedMin = 14 + Object.keys(prev.contestProgress).length * 4;
        const penaltyMinutes = accepted
          ? alreadyAccepted
            ? existing.penaltyMinutes
            : elapsedMin + existing.wrongAttempts * 5
          : existing.penaltyMinutes;

        return {
          ...prev,
          lastSubmitTimestamp: prob.round === 3 ? now : prev.lastSubmitTimestamp,
          contestProgress: {
            ...prev.contestProgress,
            [problemId]: {
              accepted: alreadyAccepted || accepted,
              pointsEarned: alreadyAccepted || accepted ? prob.points : 0,
              wrongAttempts,
              penaltyMinutes,
              bestAccuracy:
                accuracy !== undefined
                  ? Math.max(existing.bestAccuracy ?? 0, accuracy)
                  : existing.bestAccuracy,
              lastLanguage: language,
              acceptedAt: accepted ? nowStamp() : existing.acceptedAt,
            },
          },
        };
      });

      if (prob) {
        sendSubmission({
          problemId,
          mode: 'CONTEST',
          verdict: accepted ? 'AC' : source?.compileError ? 'CE' : 'WA',
          accuracyPercent: accuracy,
          ...submitPayload(language, source),
        });
      }
      return { rateLimited: false, waitSeconds: 0 };
    },

    reportLabAttempt: (labId, accepted, language, source) => {
      if (accepted) value.recordLabAccepted(labId);
      sendSubmission({ problemId: labId, mode: 'LAB', verdict: accepted ? 'AC' : 'WA', ...submitPayload(language, source) });
    },

    recordLabAccepted: (labId) => {
      setState((prev) => {
        if (prev.labAcceptedIds.includes(labId)) return prev;
        const lab = LAB_PROBLEMS.find((l) => l.id === labId);
        return {
          ...prev,
          labAcceptedIds: [...prev.labAcceptedIds, labId],
          xpPoints: prev.xpPoints + (lab?.xpReward ?? 3),
        };
      });
    },

    claimCareerQuiz: async (answers) => {
      if (state.careerQuizDone) return 0;
      let xp = 10;
      if (online()) {
        try {
          const res = await api.careerQuiz(answers);
          if (!res.passed) return 0;
          xp = res.xpAwarded;
        } catch {
          return 0;
        }
      }
      setState((prev) => (prev.careerQuizDone ? prev : { ...prev, careerQuizDone: true, xpPoints: prev.xpPoints + xp }));
      return xp;
    },

    solveCipher: (round) => {
      if (online() && !state.solvedCiphers.includes(round)) api.solveCipher(round).catch(() => undefined);
      setState((prev) => {
        if (prev.solvedCiphers.includes(round)) return prev;
        return {
          ...prev,
          solvedCiphers: [...prev.solvedCiphers, round],
          xpPoints: prev.xpPoints + 10,
        };
      });
    },

    saveCodeDraft: (key, code) => {
      queueDraft('code', key, code);
      setState((prev) => ({
        ...prev,
        codeDrafts: { ...prev.codeDrafts, [key]: code },
      }));
    },

    saveBlocklyDraft: (key, jsonText) => {
      queueDraft('blockly', key, jsonText);
      setState((prev) => ({
        ...prev,
        blocklyDrafts: { ...prev.blocklyDrafts, [key]: jsonText },
      }));
    },

    setArenaWindowState: (mode) =>
      setState((prev) => ({ ...prev, arenaWindowState: mode })),

    toggleNetworkOffline: () =>
      setState((prev) => ({
        ...prev,
        networkOfflineSimulated: !prev.networkOfflineSimulated,
      })),

    triggerSingleSessionDemo: () =>
      setState((prev) => ({
        ...prev,
        singleSessionAlert: true,
        auditLogs: appendLog(
          prev.auditLogs,
          'Hệ thống Auth (Single Session)',
          'CONCURRENT_LOGIN_DETECTED',
          prev.profile.fullName,
          'Phát hiện đăng nhập từ thiết bị thứ 2 (Edge Case #2) trong Đêm Đấu trường Vòng 3 — đã tự động đăng xuất phiên cũ và ghi nhận đối chiếu.'
        ),
      })),

    dismissSingleSessionAlert: () =>
      setState((prev) => ({ ...prev, singleSessionAlert: false })),

    submitOutreach: async ({ round, type, url, captionOrEssay, imageProofName, imageFile }) => {
      if (online()) {
        try {
          if (imageFile && !['image/png', 'image/jpeg', 'image/webp'].includes(imageFile.type)) {
            return { ok: false, error: 'Ảnh minh chứng cần là tệp PNG, JPG hoặc WebP.' };
          }
          if (imageFile && imageFile.size > 3 * 1024 * 1024) {
            return { ok: false, error: 'Ảnh minh chứng tối đa 3 MB. Bạn chụp lại hoặc giảm kích thước ảnh.' };
          }
          const imageHash = imageFile ? await sha256Hex(imageFile) : undefined;
          const { proof } = await api.submitProof({
            roundNo: round,
            proofType: type,
            publicUrl: url.trim(),
            contentText: captionOrEssay.trim(),
            imageHash,
            imageName: imageFile?.name,
          });
          pullProofs();
          if (imageFile) {
            try {
              await api.uploadProofImage(proof.id, imageFile);
            } catch (err) {
              // Minh chứng đã được ghi nhận; chỉ ảnh chưa lên. Nộp lại sẽ bị chặn trùng nên báo rõ để thí sinh không nộp lại.
              const why = err instanceof ApiError ? err.message : 'lỗi chưa rõ';
              return { ok: false, error: `Minh chứng đã được ghi nhận nhưng ảnh chưa tải lên được (${why}). Bạn không cần nộp lại; Giám khảo sẽ kiểm tra qua đường dẫn bài viết.` };
            }
          }
          return { ok: true };
        } catch (err) {
          return { ok: false, error: err instanceof ApiError ? err.message : 'Không gửi được minh chứng. Bạn thử lại.' };
        }
      }
      const normalizedUrl = url.trim().toLowerCase();
      if (!normalizedUrl) {
        return { ok: false, error: 'Vui lòng nhập đường dẫn công khai của bài viết.' };
      }
      const duplicate = state.outreachQueue.some(
        (o) => o.url.trim().toLowerCase() === normalizedUrl
      );
      if (duplicate) {
        return {
          ok: false,
          error: 'Đường dẫn minh chứng đã tồn tại trên hệ thống (chặn trùng URL tự động).',
        };
      }
      if (type === 'VIEWPOINT_10') {
        const wordCount = captionOrEssay.trim().split(/\s+/).filter(Boolean).length;
        if (wordCount < 25) {
          return {
            ok: false,
            error: `Bài "Góc nhìn của tôi" cần đủ nội dung cảm nhận (demo yêu cầu tối thiểu 25 từ; thể lệ thực tế ≥ 150 chữ). Hiện có ${wordCount} từ.`,
          };
        }
      } else if (!captionOrEssay.includes(state.profile.shareCode)) {
        return {
          ok: false,
          error: `Lời dẫn chia sẻ bắt buộc chứa Mã dự thi của bạn: ${state.profile.shareCode}`,
        };
      }

      const newItem: OutreachSubmission = {
        id: `out-${Date.now()}`,
        contestantId: state.profile.id,
        contestantName: state.profile.fullName,
        schoolName: state.profile.schoolName,
        round,
        type,
        url: url.trim(),
        captionOrEssay: captionOrEssay.trim(),
        imageProofName: imageProofName || 'minh_chung_chia_se.png',
        shareCodeUsed: state.profile.shareCode,
        submittedAt: nowStamp(),
        status: 'PENDING',
        pointsAwarded: 0,
      };

      setState((prev) => ({
        ...prev,
        outreachQueue: [newItem, ...prev.outreachQueue],
        auditLogs: appendLog(
          prev.auditLogs,
          'Thí sinh',
          'SUBMIT_OUTREACH',
          `${prev.profile.fullName} (Vòng ${round})`,
          `Nộp minh chứng ${type === 'SHARE_5' ? 'Chia sẻ 5đ' : 'Góc nhìn 10đ'} — chờ Giám khảo duyệt.`
        ),
      }));
      return { ok: true };
    },

    reviewOutreach: (id, action, reason) => {
      setState((prev) => {
        const target = prev.outreachQueue.find((o) => o.id === id);
        if (!target) return prev;
        const pts = target.type === 'VIEWPOINT_10' ? 10 : 5;
        const updatedQueue = prev.outreachQueue.map((item) => {
          if (item.id !== id) return item;
          if (action === 'APPROVE') {
            return {
              ...item,
              status: 'APPROVED' as const,
              pointsAwarded: pts,
              reviewerNote: reason || 'Hợp lệ theo SOP 5.',
            };
          }
          if (action === 'REJECT') {
            return {
              ...item,
              status: 'REJECTED' as const,
              pointsAwarded: 0,
              reviewerNote: reason,
            };
          }
          return {
            ...item,
            status: 'REVOKED' as const,
            pointsAwarded: 0,
            reviewerNote: reason || 'Kiểm tra lần 2: bài viết đã bị gỡ/ẩn trước khi công bố chính thức (Edge Case #6).',
          };
        });

        const actionCode =
          action === 'APPROVE'
            ? 'APPROVE_OUTREACH'
            : action === 'REJECT'
              ? 'REJECT_OUTREACH'
              : 'REVOKE_OUTREACH_SECOND_CHECK';
        const actionDesc =
          action === 'APPROVE'
            ? `Duyệt minh chứng (+${pts}đ vào BXH Vòng R${target.round}).`
            : action === 'REJECT'
              ? `Từ chối minh chứng. Lý do: ${reason}`
              : `Kiểm tra lần 2 (Edge Case #6) — Hủy điểm (-${pts}đ) bài đã gỡ và tính lại BXH Vòng R${target.round}. Lý do: ${reason || 'Bài đã ẩn/gỡ'}`;

        return {
          ...prev,
          outreachQueue: updatedQueue,
          auditLogs: appendLog(
            prev.auditLogs,
            'Giám khảo / Tổ TS (RBAC)',
            actionCode,
            `${target.contestantName} (${target.id})`,
            actionDesc
          ),
        };
      });
    },

    submitAppeal: async (round, category, reason) => {
      if (online()) {
        try {
          await api.submitAppeal({ roundNo: round, category: APPEAL_TO_SERVER[category], description: reason });
          pullAppeals();
          return { ok: true };
        } catch (err) {
          return { ok: false, error: err instanceof ApiError ? err.message : 'Không gửi được khiếu nại. Bạn thử lại.' };
        }
      }
      setState((prev) => {
        const ticket: AppealTicket = {
          id: `KN-${Date.now().toString().slice(-5)}`,
          contestantName: prev.profile.fullName,
          round,
          category,
          reason,
          createdAt: nowStamp(),
          status: 'OPEN',
        };
        return {
          ...prev,
          appeals: [ticket, ...prev.appeals],
          auditLogs: appendLog(
            prev.auditLogs,
            'Thí sinh',
            'SUBMIT_APPEAL_48H',
            ticket.id,
            `Gửi khiếu nại Vòng ${round} (${category}) trong cửa sổ 48 giờ: ${reason}`
          ),
        };
      });
      return { ok: true };
    },

    adminAddExtraTime: (minutes) => {
      setState((prev) => ({
        ...prev,
        arenaExtraMinutes: prev.arenaExtraMinutes + minutes,
        auditLogs: appendLog(
          prev.auditLogs,
          'Tổ Kỹ thuật & Ban Điều hành',
          'ARENA_EXTRA_TIME',
          'Đêm Đấu trường Vòng 3',
          `Kích hoạt Bù giờ toàn phòng thi +${minutes} phút theo Điều 4 (gián đoạn hệ thống ≤ 30 phút). Tổng bù giờ: +${prev.arenaExtraMinutes + minutes} phút.`
        ),
      }));
    },

    adminRejudgeRound: (round) => {
      setState((prev) => ({
        ...prev,
        auditLogs: appendLog(
          prev.auditLogs,
          'Tổ Chuyên môn & Tổ KT',
          'BATCH_REJUDGE',
          `Toàn bộ bài nộp Vòng ${round}`,
          `Thực thi POST /api/rejudge hàng loạt trên cody.ript.vn sau khi hiệu chỉnh test case (Edge Case #4).`
        ),
      }));
    },

    adminApplyArticle4Bonus: (round) => {
      setState((prev) => {
        const nextVal = !prev.article4AppliedRounds[round];
        return {
          ...prev,
          article4AppliedRounds: {
            ...prev.article4AppliedRounds,
            [round]: nextVal,
          },
          auditLogs: appendLog(
            prev.auditLogs,
            'Ban Chỉ đạo & Tổ CM',
            nextVal ? 'APPLY_ARTICLE_4_BONUS_6PT' : 'REVERT_ARTICLE_4_BONUS',
            `Đêm Đấu trường Vòng ${round}`,
            nextVal
              ? `Áp dụng Điều 4 Thể lệ: Cộng tròn +06 điểm và miễn phạt bài lỗi cho toàn bộ thí sinh dự Vòng ${round}.`
              : `Hoàn tác thử nghiệm cộng tròn 06 điểm Điều 4 cho Vòng ${round}.`
          ),
        };
      });
    },

    addAuditLog: (actorRole, action, target, detail) => {
      setState((prev) => ({
        ...prev,
        auditLogs: appendLog(prev.auditLogs, actorRole, action, target, detail),
      }));
    },

    resetDemoState: () => {
      localStorage.removeItem(STORAGE_KEY);
      setState(createInitialState());
    },
  };

  return <ArenaContext.Provider value={value}>{children}</ArenaContext.Provider>;
};

export function useArena(): ArenaContextValue {
  const ctx = useContext(ArenaContext);
  if (!ctx) throw new Error('useArena must be used inside ArenaProvider');
  return ctx;
}
