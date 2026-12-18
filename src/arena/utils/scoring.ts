import type { Region, RoundNumber, SeedContestant } from '../types';

export const MAX_CODE_SCORE_PER_ROUND = 100;
export const MAX_SHARE_SCORE_PER_ROUND = 10;
export const MAX_ROUND_TOTAL_RI = 110;
export const MAX_SEASON_SCORE_T = 300;
export const MIN_ROUNDS_FOR_SEASON = 2;
export const MIN_LAB_FOR_DILIGENCE = 5;

export interface RoundRankingRow {
  rank: number;
  contestantId: string;
  fullName: string;
  nickname: string;
  schoolName: string;
  gradeClass: string;
  region: Region;
  codeScore: number;
  shareScore: number;
  totalRi: number;
  uduScore: number;
  aiotScore: number;
  penaltyMinutes: number;
  bossSolved: number;
  labAccepted: number;
  lastAcceptedMinute: number;
  isCurrentUser?: boolean;
  projectedAward?: string;
}

export interface SeasonRankingRow {
  rank: number;
  contestantId: string;
  fullName: string;
  nickname: string;
  schoolName: string;
  region: Region;
  gradeClass: string;
  r1Code: number;
  r2Code: number;
  r3Code: number;
  totalT: number;
  totalPenalty: number;
  totalBossSolved: number;
  roundsCount: number;
  eligibleForSeason: boolean;
  honorRank: string;
  isCurrentUser?: boolean;
  projectedAward?: string;
  isNewSchoolRepresentative?: boolean;
}

export interface SchoolCollectiveRow {
  rank: number;
  schoolId: string;
  schoolName: string;
  province: string;
  region: Region;
  validEntries: number;
  awardsCount: number;
  scoreS: number;
}

/**
 * Tính điểm BXH định kỳ 2 tuần/lần: Ri = Code_i (≤100) + Share_i (≤10) ≤ 110đ.
 */
export function computeRoundScoreRi(codeScore: number, rawShareScore: number): {
  codeScore: number;
  shareScore: number;
  totalRi: number;
} {
  const safeCode = Math.max(0, Math.min(MAX_CODE_SCORE_PER_ROUND, Math.round(codeScore)));
  const safeShare = Math.max(0, Math.min(MAX_SHARE_SCORE_PER_ROUND, Math.round(rawShareScore)));
  return {
    codeScore: safeCode,
    shareScore: safeShare,
    totalRi: safeCode + safeShare,
  };
}

/**
 * Tính điểm BXH Toàn mùa: T = Code_1 + Code_2 + Code_3 ≤ 300đ.
 * TUYỆT ĐỐI KHÔNG cộng điểm chia sẻ hoặc XP.
 */
export function computeSeasonScoreT(r1Code: number, r2Code: number, r3Code: number): number {
  const c1 = Math.max(0, Math.min(MAX_CODE_SCORE_PER_ROUND, Math.round(r1Code)));
  const c2 = Math.max(0, Math.min(MAX_CODE_SCORE_PER_ROUND, Math.round(r2Code)));
  const c3 = Math.max(0, Math.min(MAX_CODE_SCORE_PER_ROUND, Math.round(r3Code)));
  return Math.min(MAX_SEASON_SCORE_T, c1 + c2 + c3);
}

/**
 * Bậc hạng danh dự theo Điểm Code tích lũy cả mùa (thang 300đ).
 */
export function getHonorRank(totalT: number): string {
  if (totalT >= 220) return 'Kiến Trúc Sư';
  if (totalT >= 150) return 'Kỹ Sư';
  if (totalT >= 80) return 'Thợ Máy';
  return 'Tập Sự';
}

/**
 * Công thức Giải Tập thể Trường THPT Tiên phong:
 * S = (Lượt thí sinh dự thi hợp lệ × 1) + (Tổng số giải cá nhân × 10)
 */
export function computeSchoolCollectiveScoreS(validEntries: number, awardsCount: number): number {
  return Math.max(0, Math.round(validEntries)) * 1 + Math.max(0, Math.round(awardsCount)) * 10;
}

/**
 * Luật phá hòa BXH Vòng (Giải Tháng):
 * 1. Tổng điểm Ri cao hơn; bằng nhau xét Điểm Code cao hơn
 * 2. Thời gian phạt / hoàn thành thấp hơn
 * 3. Số bài Trùm cuối giải đúng nhiều hơn
 * 4. Thời điểm nộp bài đúng cuối cùng sớm hơn
 */
export function rankRoundLeaderboard(
  contestants: SeedContestant[],
  round: RoundNumber,
  currentUserId?: string
): RoundRankingRow[] {
  const rows: RoundRankingRow[] = contestants
    .filter((c) => c.roundsParticipated.includes(round) || c.id === currentUserId)
    .map((c) => {
      const { codeScore, shareScore, totalRi } = computeRoundScoreRi(
        c.roundCodeScores[round] ?? 0,
        c.roundShareScores[round] ?? 0
      );
      return {
        rank: 0,
        contestantId: c.id,
        fullName: c.fullName,
        nickname: c.nickname,
        schoolName: c.schoolName,
        gradeClass: `Khối ${c.grade} · ${c.className}`,
        region: c.region,
        codeScore,
        shareScore,
        totalRi,
        uduScore: c.roundUduScores[round] ?? 0,
        aiotScore: c.roundAiotScores[round] ?? 0,
        penaltyMinutes: c.roundPenalties[round] ?? 0,
        bossSolved: c.roundBossSolved[round] ?? 0,
        labAccepted: c.labAcceptedByRound[round] ?? 0,
        lastAcceptedMinute: c.lastAcceptedMinuteByRound[round] ?? 90,
        isCurrentUser: c.id === currentUserId,
      };
    });

  rows.sort((a, b) => {
    if (b.totalRi !== a.totalRi) return b.totalRi - a.totalRi;
    if (b.codeScore !== a.codeScore) return b.codeScore - a.codeScore;
    if (a.penaltyMinutes !== b.penaltyMinutes) return a.penaltyMinutes - b.penaltyMinutes;
    if (b.bossSolved !== a.bossSolved) return b.bossSolved - a.bossSolved;
    return a.lastAcceptedMinute - b.lastAcceptedMinute;
  });

  // Gán thứ hạng & dự kiến giải theo thứ tự xét từ cao xuống thấp
  const assigned = new Set<string>();
  rows.forEach((row, idx) => {
    row.rank = idx + 1;
  });

  if (rows.length > 0) {
    rows[0].projectedAward = 'Quán quân Tháng (2.000.000đ)';
    assigned.add(rows[0].contestantId);
  }
  const topUdu = rows
    .filter((r) => !assigned.has(r.contestantId))
    .sort((a, b) => b.uduScore - a.uduScore || a.rank - b.rank)[0];
  if (topUdu && topUdu.uduScore > 0) {
    topUdu.projectedAward = 'Á quân UDU (1.000.000đ)';
    assigned.add(topUdu.contestantId);
  }
  const topAiot = rows
    .filter((r) => !assigned.has(r.contestantId))
    .sort((a, b) => b.aiotScore - a.aiotScore || a.rank - b.rank)[0];
  if (topAiot && topAiot.aiotScore > 0) {
    topAiot.projectedAward = 'Á quân AIoT (1.000.000đ)';
    assigned.add(topAiot.contestantId);
  }

  let thirdCount = 0;
  let encourageCount = 0;
  let diligenceCount = 0;
  for (const row of rows) {
    if (assigned.has(row.contestantId)) continue;
    if (thirdCount < 3) {
      row.projectedAward = 'Giải Ba Tháng (500.000đ)';
      assigned.add(row.contestantId);
      thirdCount += 1;
    } else if (encourageCount < 10) {
      row.projectedAward = 'Khuyến khích (200.000đ)';
      assigned.add(row.contestantId);
      encourageCount += 1;
    } else if (diligenceCount < 10 && row.labAccepted >= MIN_LAB_FOR_DILIGENCE && row.shareScore > 0) {
      row.projectedAward = 'Chuyên cần Lab & Lan tỏa (200.000đ)';
      assigned.add(row.contestantId);
      diligenceCount += 1;
    }
  }

  return rows;
}

/**
 * Luật phá hòa BXH Toàn mùa (đủ 4 tầng theo Thể lệ):
 * 1. Tổng Điểm Code tích lũy T cao hơn (KHÔNG cộng điểm chia sẻ)
 * 2. Tổng thời gian phạt thấp hơn
 * 3. Tổng số bài Trùm cuối giải đúng nhiều hơn
 * 4. Ưu tiên cân bằng vùng miền / đại diện trường mới
 */
export function rankSeasonLeaderboard(
  contestants: SeedContestant[],
  currentUserId?: string
): SeasonRankingRow[] {
  const regionDistribution: Record<Region, number> = { BAC: 0, TRUNG: 0, NAM: 0 };
  for (const c of contestants) {
    regionDistribution[c.region] += 1;
  }

  const rows: SeasonRankingRow[] = contestants.map((c) => {
    const r1Code = c.roundCodeScores[1] ?? 0;
    const r2Code = c.roundCodeScores[2] ?? 0;
    const r3Code = c.roundCodeScores[3] ?? 0;
    const totalT = computeSeasonScoreT(r1Code, r2Code, r3Code);
    const totalPenalty =
      (c.roundPenalties[1] ?? 0) + (c.roundPenalties[2] ?? 0) + (c.roundPenalties[3] ?? 0);
    const totalBossSolved =
      (c.roundBossSolved[1] ?? 0) + (c.roundBossSolved[2] ?? 0) + (c.roundBossSolved[3] ?? 0);
    const roundsCount = c.roundsParticipated.length;
    return {
      rank: 0,
      contestantId: c.id,
      fullName: c.fullName,
      nickname: c.nickname,
      schoolName: c.schoolName,
      region: c.region,
      gradeClass: `Khối ${c.grade} · ${c.className}`,
      r1Code,
      r2Code,
      r3Code,
      totalT,
      totalPenalty,
      totalBossSolved,
      roundsCount,
      eligibleForSeason: roundsCount >= MIN_ROUNDS_FOR_SEASON,
      honorRank: getHonorRank(totalT),
      isCurrentUser: c.id === currentUserId,
      isNewSchoolRepresentative: c.isNewSchoolRepresentative,
    };
  });

  rows.sort((a, b) => {
    // Ưu tiên thí sinh đủ điều kiện dự >= 2 vòng lên trước khi xét Top 11
    if (a.eligibleForSeason !== b.eligibleForSeason) {
      return a.eligibleForSeason ? -1 : 1;
    }
    // Tầng 1: Tổng Điểm Code T cao hơn
    if (b.totalT !== a.totalT) return b.totalT - a.totalT;
    // Tầng 2: Tổng thời gian phạt thấp hơn
    if (a.totalPenalty !== b.totalPenalty) return a.totalPenalty - b.totalPenalty;
    // Tầng 3: Tổng số bài Trùm cuối giải đúng nhiều hơn
    if (b.totalBossSolved !== a.totalBossSolved) return b.totalBossSolved - a.totalBossSolved;
    // Tầng 4: Ưu tiên cân bằng vùng miền (vùng ít đại diện hơn) và đại diện trường mới
    const newSchoolDiff =
      (b.isNewSchoolRepresentative ? 1 : 0) - (a.isNewSchoolRepresentative ? 1 : 0);
    if (newSchoolDiff !== 0) return newSchoolDiff;
    return regionDistribution[a.region] - regionDistribution[b.region];
  });

  let eligibleIdx = 0;
  rows.forEach((row, i) => {
    row.rank = i + 1;
    if (row.eligibleForSeason) {
      eligibleIdx += 1;
      if (eligibleIdx === 1) row.projectedAward = 'Giải Đặc biệt (5.000.000đ)';
      else if (eligibleIdx <= 3) row.projectedAward = 'Nhất Toàn mùa UDU/AIoT (3.000.000đ)';
      else if (eligibleIdx <= 6) row.projectedAward = 'Giải Nhì Toàn mùa (1.500.000đ)';
      else if (eligibleIdx <= 11) row.projectedAward = 'Giải Ba Toàn mùa (1.000.000đ)';
    }
  });

  return rows;
}

/**
 * Xếp hạng Giải Tập thể Trường THPT Tiên phong theo điểm S.
 */
export function rankSchoolCollective(contestants: SeedContestant[]): SchoolCollectiveRow[] {
  const bySchool = new Map<
    string,
    {
      schoolId: string;
      schoolName: string;
      province: string;
      region: Region;
      validEntries: number;
      awardsCount: number;
    }
  >();

  for (const c of contestants) {
    const existing = bySchool.get(c.schoolId);
    const entries = Math.max(1, c.roundsParticipated.length);
    if (existing) {
      existing.validEntries += entries;
      existing.awardsCount += c.awardsCount;
    } else {
      bySchool.set(c.schoolId, {
        schoolId: c.schoolId,
        schoolName: c.schoolName,
        province: c.province,
        region: c.region,
        validEntries: entries,
        awardsCount: c.awardsCount,
      });
    }
  }

  const rows: SchoolCollectiveRow[] = Array.from(bySchool.values()).map((s) => ({
    rank: 0,
    ...s,
    scoreS: computeSchoolCollectiveScoreS(s.validEntries, s.awardsCount),
  }));

  rows.sort((a, b) => {
    if (b.scoreS !== a.scoreS) return b.scoreS - a.scoreS;
    if (b.awardsCount !== a.awardsCount) return b.awardsCount - a.awardsCount;
    return b.validEntries - a.validEntries;
  });

  rows.forEach((row, idx) => {
    row.rank = idx + 1;
  });

  return rows;
}
