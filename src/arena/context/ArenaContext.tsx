'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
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

const STORAGE_KEY = 'ript_tech_arena_2026_state_v2';

export interface ArenaPersistedState {
  profile: ContestantProfile;
  role: UserRole;
  contestProgress: Record<string, SubmissionProgress>;
  labAcceptedIds: string[];
  solvedCiphers: RoundNumber[];
  xpPoints: number;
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

const DEFAULT_PROFILE: ContestantProfile = {
  id: 'current-user',
  fullName: 'Nguyễn Minh Quân',
  nickname: 'QuanPTIT',
  dob: '2010-04-12', // 16 tuổi tại 01/01/2027 -> GUARDIAN_AWARD_NOTICE
  age: 16,
  ageStatus: 'GUARDIAN_AWARD_NOTICE',
  parentConsentApproved: false,
  registeredAt: '2027-01-05 09:30:00',
  province: 'Hà Nội',
  schoolId: 'hn-cva',
  schoolName: 'THPT Chu Văn An',
  region: 'BAC',
  unverifiedSchool: false,
  grade: '11',
  className: '11A1',
  email: 'minhquan.11a1@example.edu.vn',
  zaloPhone: '0912345678',
  zaloVerified: true,
  zaloVerificationMethod: 'OTP',
  companion: 'byte',
  shareCode: 'RTA-2027-MQ11',
  isRegistered: true,
};

function createInitialState(): ArenaPersistedState {
  return {
    profile: DEFAULT_PROFILE,
    role: 'student',
    // Seed 2 already-solved problems (1 in R1, 1 in R2) so the demo looks alive right away
    // while leaving 8+ zones and all marquee challenges ready to play & solve live!
    contestProgress: {
      'r1-bai-xe': {
        accepted: true,
        pointsEarned: 6,
        wrongAttempts: 0,
        penaltyMinutes: 8,
        lastLanguage: 'python',
        acceptedAt: '2027-01-17 20:08',
      },
      'r2-lop-hoc': {
        accepted: true,
        pointsEarned: 6,
        wrongAttempts: 0,
        penaltyMinutes: 11,
        lastLanguage: 'python',
        acceptedAt: '2027-01-31 20:11',
      },
    },
    labAcceptedIds: ['lab-r1-03', 'lab-r1-04', 'lab-r1-05'],
    solvedCiphers: [],
    xpPoints: 24,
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
    accuracy?: number
  ) => { rateLimited: boolean; waitSeconds: number };
  recordLabAccepted: (labId: string) => void;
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
  }) => { ok: boolean; error?: string };
  reviewOutreach: (
    id: string,
    action: 'APPROVE' | 'REJECT' | 'REVOKE_SECOND_CHECK',
    reason: string
  ) => void;
  submitAppeal: (round: RoundNumber, category: AppealTicket['category'], reason: string) => void;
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
      if (state.article4AppliedRounds[r]) {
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

    const allContestants = [...adjustedSeeds, currentAsSeed];

    const roundRankings: Record<RoundNumber, ReturnType<typeof rankRoundLeaderboard>> = {
      1: rankRoundLeaderboard(allContestants, 1, state.profile.id),
      2: rankRoundLeaderboard(allContestants, 2, state.profile.id),
      3: rankRoundLeaderboard(allContestants, 3, state.profile.id),
    };
    const seasonRankings = rankSeasonLeaderboard(allContestants, state.profile.id);
    const schoolRankings = rankSchoolCollective(allContestants);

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
  }, [state]);

  const value: ArenaContextValue = {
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

    clearProfile: () =>
      setState((prev) => ({
        ...prev,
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
      })),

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

    recordContestSubmission: (problemId, accepted, language, accuracy) => {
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
        const wrongAttempts = accepted
          ? existing.wrongAttempts
          : existing.wrongAttempts + 1;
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

      return { rateLimited: false, waitSeconds: 0 };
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

    solveCipher: (round) => {
      setState((prev) => {
        if (prev.solvedCiphers.includes(round)) return prev;
        return {
          ...prev,
          solvedCiphers: [...prev.solvedCiphers, round],
          xpPoints: prev.xpPoints + 10,
        };
      });
    },

    saveCodeDraft: (key, code) =>
      setState((prev) => ({
        ...prev,
        codeDrafts: { ...prev.codeDrafts, [key]: code },
      })),

    saveBlocklyDraft: (key, jsonText) =>
      setState((prev) => ({
        ...prev,
        blocklyDrafts: { ...prev.blocklyDrafts, [key]: jsonText },
      })),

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

    submitOutreach: ({ round, type, url, captionOrEssay, imageProofName }) => {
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

    submitAppeal: (round, category, reason) => {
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
