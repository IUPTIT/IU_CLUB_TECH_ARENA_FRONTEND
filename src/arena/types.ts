export type Track = 'UDU' | 'AIoT';
export type RoundNumber = 1 | 2 | 3;
export type DifficultyTier = 'WARMUP' | 'CHALLENGE' | 'BOSS';
export type LabStage = 'INTRO' | 'BASIC' | 'ADVANCED' | 'BOSS_PRACTICE';
export type CodeLanguage = 'python' | 'c' | 'cpp';
export type CompanionId = 'byte' | 'lua' | 'cu_dem' | 'mach';
export type Region = 'BAC' | 'TRUNG' | 'NAM';

export type ZoneId =
  | 'cong_truong'
  | 'bai_xe'
  | 'lop_hoc'
  | 'san_truong'
  | 'thu_vien'
  | 'cang_tin'
  | 'phong_may'
  | 'vuon_truong'
  | 'hoi_truong'
  | 'tram_dien';

export type InteractiveEngineType =
  | 'blockly_puzzle'
  | 'blockly_maze'
  | 'blockly_bird'
  | 'blockly_turtle'
  | 'blockly_ifttt'
  | 'blockly_udu'
  | 'code_debug'
  | 'code_fill'
  | 'code_write';

export type AgeGateStatus =
  | 'ACTIVE'
  | 'GUARDIAN_AWARD_NOTICE'
  | 'PENDING_PARENT_CONSENT';

export type AppTab =
  | 'home'
  | 'map'
  | 'round1'
  | 'round2'
  | 'round3'
  | 'rankings';

export type UserRole = 'student' | 'admin';

export type ContestWindowState = 'LOCKED' | 'ACTIVE' | 'GRACE_5S';

export interface SchoolItem {
  id: string;
  name: string;
  province: string;
  region: Region;
}

export interface CompanionDef {
  id: CompanionId;
  name: string;
  role: string;
  specialty: string;
  accentColor: string;
  description: string;
}

export interface ZoneDef {
  id: ZoneId;
  name: string;
  track: Track;
  slotLabel: string;
  tier: DifficultyTier;
  points: 6 | 10 | 18;
  x: number; // SVG coordinate x (0..960)
  y: number; // SVG coordinate y (0..540)
  shortDesc: string;
}

export interface TestCase {
  id: string;
  label: string;
  input: string;
  expectedOutput: string;
  isEdgeCase?: boolean;
  isHidden?: boolean;
}

export interface ProblemDef {
  id: string;
  round: RoundNumber;
  zoneId: ZoneId;
  track: Track;
  tier: DifficultyTier;
  points: 6 | 10 | 18;
  title: string;
  storyContext: string;
  statement: string;
  inputSpec: string;
  outputSpec: string;
  engineType: InteractiveEngineType;
  previewType?: 'ifttt_classroom' | 'ifttt_garden' | 'udu_card' | 'udu_bus' | 'udu_canteen' | 'udu_schedule' | 'none';
  hints: [string, string, string];
  testCases: TestCase[];
  buggyLine?: Partial<Record<CodeLanguage, number>>;
  starterCode: Record<CodeLanguage, string>;
  solutionCode: Record<CodeLanguage, string>;
  maxBlocks?: number;
  turtlePresetId?: 'square' | 'hexagon' | 'star';
  blocklyMode?: 'puzzle' | 'maze' | 'bird' | 'turtle' | 'ifttt_fan' | 'udu_card' | 'udu_bus' | 'ifttt_garden';
}

export interface LabProblemDef {
  id: string;
  round: RoundNumber;
  stage: LabStage;
  zoneId: ZoneId;
  track: Track;
  title: string;
  summary: string;
  engineType: InteractiveEngineType;
  linkedContestProblemId?: string;
  xpReward: number;
}

export interface ContestantProfile {
  id: string;
  fullName: string;
  nickname: string;
  dob: string; // YYYY-MM-DD
  age: number;
  ageStatus: AgeGateStatus;
  parentConsentApproved: boolean;
  registeredAt: string;
  province: string;
  schoolId: string;
  schoolName: string;
  region: Region;
  unverifiedSchool: boolean;
  grade: '10' | '11' | '12';
  className: string;
  email: string;
  zaloPhone: string;
  zaloVerified: boolean;
  zaloVerificationMethod: 'OTP' | 'ZALO_OA' | 'PENDING';
  companion: CompanionId;
  shareCode: string;
  isRegistered: boolean;
  /** Người xác nhận cho thí sinh dưới 16 tuổi. */
  guardianName?: string;
  guardianPhone?: string;
  guardianEmail?: string;
  /** Đã đồng ý Thể lệ và việc xử lý dữ liệu cá nhân. */
  acceptedTerms?: boolean;
  /** Trạng thái đồng ý của phụ huynh do máy chủ trả về (chỉ có khi nối API). */
  consentStatus?: 'not_required' | 'pending' | 'confirmed' | 'rejected';
  /** Lý do Ban Tổ chức từ chối phiếu đồng ý, nếu có. */
  consentRejectionReason?: string | null;
}

export interface SubmissionProgress {
  accepted: boolean;
  pointsEarned: number;
  wrongAttempts: number;
  penaltyMinutes: number;
  bestAccuracy?: number;
  lastLanguage?: CodeLanguage;
  acceptedAt?: string;
}

export interface OutreachSubmission {
  id: string;
  contestantId: string;
  contestantName: string;
  schoolName: string;
  round: RoundNumber;
  type: 'SHARE_5' | 'VIEWPOINT_10';
  url: string;
  captionOrEssay: string;
  imageProofName: string;
  shareCodeUsed: string;
  submittedAt: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'REVOKED';
  pointsAwarded: number;
  reviewerNote?: string;
}

export interface AppealTicket {
  id: string;
  contestantName: string;
  round: RoundNumber;
  category: 'SCORE' | 'OUTREACH' | 'TECHNICAL';
  reason: string;
  createdAt: string;
  status: 'OPEN' | 'RESOLVED';
  response?: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorRole: string;
  action: string;
  target: string;
  detail: string;
}

export interface SeedContestant {
  id: string;
  fullName: string;
  nickname: string;
  schoolId: string;
  schoolName: string;
  province: string;
  region: Region;
  grade: '10' | '11' | '12';
  className: string;
  companion: CompanionId;
  roundCodeScores: Record<RoundNumber, number>;
  roundShareScores: Record<RoundNumber, number>;
  roundPenalties: Record<RoundNumber, number>;
  roundBossSolved: Record<RoundNumber, number>;
  roundUduScores: Record<RoundNumber, number>;
  roundAiotScores: Record<RoundNumber, number>;
  labAcceptedByRound: Record<RoundNumber, number>;
  roundsParticipated: RoundNumber[];
  awardsCount: number;
  isNewSchoolRepresentative?: boolean;
  lastAcceptedMinuteByRound: Record<RoundNumber, number>;
}

export interface CertRecord {
  certId: string;
  fullName: string;
  schoolName: string;
  gradeClass: string;
  awardTitle: string;
  seasonScore: number;
  honorRank: string;
  roundsCount: number;
  issuedDate: string;
}

export interface ComicChapter {
  round: RoundNumber;
  title: string;
  subtitle: string;
  frames: [
    { caption: string; scene: string; detail: string },
    { caption: string; scene: string; detail: string },
    { caption: string; scene: string; detail: string }
  ];
  cipherHint: string;
  cipherAnswer: string;
  epilogue: string;
}
