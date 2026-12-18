import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeRoundScoreRi,
  computeSchoolCollectiveScoreS,
  computeSeasonScoreT,
  getHonorRank,
  rankRoundLeaderboard,
  rankSeasonLeaderboard,
} from './scoring';
import { getProblemsByRound } from '../data/problems';
import type { SeedContestant } from '../types';

test('each round has exactly 10 problems totaling 100 Code points (50 UDU + 50 AIoT)', () => {
  for (const round of [1, 2, 3] as const) {
    const problems = getProblemsByRound(round);
    assert.equal(problems.length, 10, `Round ${round} must have 10 problems`);
    const total = problems.reduce((acc, p) => acc + p.points, 0);
    const udu = problems.filter((p) => p.track === 'UDU').reduce((acc, p) => acc + p.points, 0);
    const aiot = problems.filter((p) => p.track === 'AIoT').reduce((acc, p) => acc + p.points, 0);
    assert.equal(total, 100, `Round ${round} must sum to 100 points`);
    assert.equal(udu, 50, `Round ${round} UDU must sum to 50 points`);
    assert.equal(aiot, 50, `Round ${round} AIoT must sum to 50 points`);
  }
});

test('Ri caps share score at 10 and total at 110; T never includes share score', () => {
  const ri = computeRoundScoreRi(94, 25);
  assert.equal(ri.codeScore, 94);
  assert.equal(ri.shareScore, 10);
  assert.equal(ri.totalRi, 104);

  assert.equal(computeRoundScoreRi(100, 10).totalRi, 110);
  assert.equal(computeSeasonScoreT(100, 94, 90), 284);
  assert.equal(getHonorRank(220), 'Kiến Trúc Sư');
  assert.equal(getHonorRank(150), 'Kỹ Sư');
  assert.equal(getHonorRank(80), 'Thợ Máy');
  assert.equal(getHonorRank(79), 'Tập Sự');
});

test('collective school formula S = entries*1 + awards*10', () => {
  assert.equal(computeSchoolCollectiveScoreS(18, 4), 58);
  assert.equal(computeSchoolCollectiveScoreS(5, 0), 5);
});

test('4-tier season tie-breaker: T -> penalty -> bossSolved -> region/newSchool & requires >=2 rounds', () => {
  const base = (id: string, overrides: Partial<SeedContestant>): SeedContestant => ({
    id,
    fullName: id,
    nickname: id,
    schoolId: `s-${id}`,
    schoolName: `School ${id}`,
    province: 'Hà Nội',
    region: 'BAC',
    grade: '11',
    className: '11A1',
    companion: 'byte',
    roundCodeScores: { 1: 80, 2: 80, 3: 0 },
    roundShareScores: { 1: 10, 2: 10, 3: 0 },
    roundPenalties: { 1: 50, 2: 50, 3: 0 },
    roundBossSolved: { 1: 1, 2: 1, 3: 0 },
    roundUduScores: { 1: 40, 2: 40, 3: 0 },
    roundAiotScores: { 1: 40, 2: 40, 3: 0 },
    labAcceptedByRound: { 1: 6, 2: 6, 3: 0 },
    roundsParticipated: [1, 2],
    awardsCount: 0,
    lastAcceptedMinuteByRound: { 1: 50, 2: 50, 3: 90 },
    ...overrides,
  });

  const list: SeedContestant[] = [
    base('one_round_only', {
      roundCodeScores: { 1: 100, 2: 0, 3: 0 },
      roundsParticipated: [1],
    }),
    base('tie_more_penalty', {
      roundPenalties: { 1: 60, 2: 60, 3: 0 },
    }),
    base('tie_fewer_boss', {
      roundBossSolved: { 1: 0, 2: 1, 3: 0 },
    }),
    base('tie_bac_old', {
      region: 'BAC',
      isNewSchoolRepresentative: false,
    }),
    base('tie_trung_new', {
      region: 'TRUNG',
      isNewSchoolRepresentative: true,
    }),
  ];

  const ranked = rankSeasonLeaderboard(list);
  assert.equal(ranked[0].contestantId, 'tie_trung_new');
  assert.equal(ranked[1].contestantId, 'tie_bac_old');
  assert.equal(ranked[2].contestantId, 'tie_fewer_boss');
  assert.equal(ranked[3].contestantId, 'tie_more_penalty');
  assert.equal(ranked[4].contestantId, 'one_round_only');
  assert.equal(ranked[4].eligibleForSeason, false);
});

test('Edge Case #6: revoking share score lowers Ri and re-ranks round leaderboard', () => {
  const c1: SeedContestant = {
    id: 'a',
    fullName: 'A',
    nickname: 'A',
    schoolId: 's1',
    schoolName: 'S1',
    province: 'Hà Nội',
    region: 'BAC',
    grade: '11',
    className: '11A',
    companion: 'byte',
    roundCodeScores: { 1: 80, 2: 0, 3: 0 },
    roundShareScores: { 1: 10, 2: 0, 3: 0 },
    roundPenalties: { 1: 50, 2: 0, 3: 0 },
    roundBossSolved: { 1: 1, 2: 0, 3: 0 },
    roundUduScores: { 1: 40, 2: 0, 3: 0 },
    roundAiotScores: { 1: 40, 2: 0, 3: 0 },
    labAcceptedByRound: { 1: 5, 2: 0, 3: 0 },
    roundsParticipated: [1],
    awardsCount: 0,
    lastAcceptedMinuteByRound: { 1: 50, 2: 90, 3: 90 },
  };
  const c2: SeedContestant = {
    ...c1,
    id: 'b',
    fullName: 'B',
    roundCodeScores: { 1: 86, 2: 0, 3: 0 },
    roundShareScores: { 1: 0, 2: 0, 3: 0 },
  };

  // Before revoke: A has 80+10=90 > B has 86
  const before = rankRoundLeaderboard([c1, c2], 1);
  assert.equal(before[0].contestantId, 'a');
  assert.equal(before[0].totalRi, 90);

  // After Edge Case #6 revoke (-5 pts): A has 80+5=85 < B has 86
  const c1Revoked = { ...c1, roundShareScores: { 1: 5, 2: 0, 3: 0 } };
  const after = rankRoundLeaderboard([c1Revoked, c2], 1);
  assert.equal(after[0].contestantId, 'b');
  assert.equal(after[1].totalRi, 85);
});
