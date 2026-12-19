// Cầu nối tới máy chủ RIPT Tech Arena. Chưa đặt NEXT_PUBLIC_API_URL thì app chạy ở chế độ mô phỏng trên trình duyệt.
const BASE = (process.env.NEXT_PUBLIC_API_URL ?? '').replace(/\/$/, '');

export const apiEnabled = BASE !== '';

const SESSION_KEY = 'ript_tech_arena_session_token';
/** Phát ra mỗi khi phiên đăng nhập trên máy này đổi, để thanh điều hướng cập nhật ngay. */
export const SESSION_EVENT = 'ript-session-change';

export const getSessionToken = (): string | null =>
  typeof window === 'undefined' ? null : window.localStorage.getItem(SESSION_KEY);

export function setSessionToken(token: string | null) {
  if (token) window.localStorage.setItem(SESSION_KEY, token);
  else window.localStorage.removeItem(SESSION_KEY);
  window.dispatchEvent(new Event(SESSION_EVENT));
}

const STAFF_KEY = 'ript_tech_arena_staff_token';

export const getStaffToken = (): string | null =>
  typeof window === 'undefined' ? null : window.localStorage.getItem(STAFF_KEY);

export function setStaffToken(token: string | null) {
  if (token) window.localStorage.setItem(STAFF_KEY, token);
  else window.localStorage.removeItem(STAFF_KEY);
  window.dispatchEvent(new Event(SESSION_EVENT));
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

async function call<T>(method: string, path: string, opts: { body?: unknown; token?: string | null } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers: {
        ...(opts.body !== undefined ? { 'content-type': 'application/json' } : {}),
        ...(opts.token ? { authorization: `Bearer ${opts.token}` } : {}),
      },
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'NETWORK', 'Không kết nối được máy chủ. Bạn kiểm tra mạng rồi thử lại.');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const e = data?.error;
    throw new ApiError(res.status, e?.code ?? 'UNKNOWN', e?.message ?? 'Máy chủ gặp lỗi. Bạn thử lại sau.', e?.details);
  }
  return data as T;
}

export interface ServerContestant {
  code: string;
  fullName: string;
  nickname: string;
  birthDate: string;
  email: string;
  phone: string;
  province: string;
  school: { id: string | null; name: string; status: 'listed' | 'pending' };
  grade: 10 | 11 | 12;
  className: string;
  companion: 'byte' | 'lua' | 'cu_dem' | 'mach';
  guardian: { name: string; phone: string; email?: string | null } | null;
  consentStatus: 'not_required' | 'pending' | 'confirmed' | 'rejected';
  consentRejectionReason?: string | null;
  representativeRequired: boolean;
  canCompete: boolean;
}

export interface OtpTicket {
  expiresIn: number;
  resendIn: number;
  sendsLeftToday: number;
}

/** Bốn vai nội bộ theo ma trận phân quyền của tài liệu bàn giao. */
export type StaffRole = 'judge' | 'coordinator' | 'problem_admin' | 'sys_admin';

export interface StaffAccount {
  email: string;
  name: string;
  role: StaffRole;
}

export type ServerRoundStatus = 'UPCOMING' | 'OPEN' | 'LOCKED' | 'CLOSED';
export interface ServerRound {
  roundNo: 1 | 2 | 3;
  startsAt: string;
  endsAt: string;
  scheduledEndsAt: string;
  extraMinutes: number;
  gateLocked: boolean;
  usingBackup: boolean;
  article4Bonus?: boolean;
  status: ServerRoundStatus;
}

export type RoundCommand =
  | { action: 'EXTEND_TIME'; extraMinutes: number; reason: string }
  | { action: 'LOCK_GATE' | 'OPEN_GATE' | 'SWITCH_BACKUP'; reason: string }
  | { action: 'UPDATE_SCHEDULE'; startsAt: string; endsAt: string; reason: string };

export interface AdminOverview {
  contestants: number;
  pendingConsents: number;
  pendingSchools: number;
  problems: number;
  auditLogs: number;
}

export interface AdminContestant {
  code: string;
  fullName: string;
  nickname: string;
  birthDate: string;
  age: number;
  email: string;
  phone: string;
  province: string;
  school: { id: string | null; name: string; status: 'listed' | 'pending' };
  grade: 10 | 11 | 12;
  className: string;
  guardian: { name: string; phone: string; email?: string | null } | null;
  consentStatus: ServerContestant['consentStatus'];
  consentDeadline: string | null;
  consentRejectionReason: string | null;
  representativeRequired: boolean;
  registeredAt: string;
}

export interface PendingSchool {
  name: string;
  province: string;
  contestants: number;
}

export type ProblemMode = 'LAB' | 'CONTEST' | 'BACKUP';
export type ProblemTrack = 'UDU' | 'AIOT';
export type ProblemDifficulty = 'INTRO' | 'BASIC' | 'CHALLENGE' | 'BOSS';
export type InteractionType = 'PUZZLE' | 'MAZE' | 'BIRD' | 'TURTLE' | 'IFTTT' | 'UDU_APP' | 'DEBUG' | 'CODE';

export interface ProblemInput {
  roundNo: 1 | 2 | 3;
  mode: ProblemMode;
  order: number;
  title: string;
  statement: string;
  track: ProblemTrack;
  zoneCode: number;
  difficulty: ProblemDifficulty;
  points: 0 | 6 | 10 | 18;
  interactionType: InteractionType;
  maxBlocks: number | null;
  codyProblemId: string;
}

export interface AdminProblem extends ProblemInput {
  id: string;
  verifiedAt: string | null;
  verifiedBy: string;
  isLocked: boolean;
  updatedBy: string;
  updatedAt: string;
}

export interface ProblemSetCheck {
  total: number;
  need: number;
  issues: string[];
  ready: boolean;
}

export interface AuditEntry {
  id: string;
  at: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  reason: string;
  before: unknown;
  after: unknown;
}

export type ServerLanguage = 'BLOCKLY_PY' | 'PYTHON3' | 'C' | 'CPP17';
export type ServerVerdict = 'AC' | 'WA' | 'TLE' | 'CE' | 'RE';
export type SubmitMode = 'LAB' | 'CONTEST';

/** Kết quả gộp của mình trên một bài, do máy chủ tính (điểm, số lần sai, phút phạt). */
export interface ServerStanding {
  accepted: boolean;
  pointsEarned: number;
  wrongAttempts: number;
  penaltyMinutes: number;
  bestAccuracy?: number;
  lastLanguage?: ServerLanguage;
  acceptedAt?: string;
}

export interface ServerSubmission {
  id: string;
  problemId: string;
  mode: SubmitMode;
  language: ServerLanguage;
  verdict: ServerVerdict;
  score: number;
  penaltyMinutes: number;
  accuracyPercent: number | null;
  submittedAt: string;
}

export interface ServerProgress {
  contestProgress: Record<string, ServerStanding>;
  labAcceptedIds: string[];
  solvedCiphers: (1 | 2 | 3)[];
  xpPoints: number;
  careerQuizDone?: boolean;
  codeDrafts: Record<string, string>;
  blocklyDrafts: Record<string, string>;
}

type ByRound = Record<'1' | '2' | '3', number>;
/** Một dòng dữ liệu bảng xếp hạng công khai: không có họ tên, email, số điện thoại. */
export interface BoardEntry {
  id: string;
  nickname: string;
  schoolId: string;
  schoolName: string;
  schoolVerified: boolean;
  province: string;
  grade: 10 | 11 | 12;
  companion: string;
  roundCodeScores: ByRound;
  roundShareScores: ByRound;
  roundPenalties: ByRound;
  roundBossSolved: ByRound;
  roundUduScores: ByRound;
  roundAiotScores: ByRound;
  lastAcceptedMinuteByRound: ByRound;
  labAcceptedByRound: ByRound;
  roundsParticipated: (1 | 2 | 3)[];
}

export type ProofType = 'SHARE_5' | 'VIEWPOINT_10';
export type ProofStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'REVOKED_SECOND_CHECK';
export interface ServerProof {
  id: string;
  roundNo: 1 | 2 | 3;
  proofType: ProofType;
  publicUrl: string;
  imageName: string;
  contentText: string;
  status: ProofStatus;
  pointsAwarded: number;
  reviewNote: string;
  submittedAt: string;
}
/** Dòng trong hàng đợi duyệt: chỉ có mã dự thi, biệt danh và trường của thí sinh. */
export interface ReviewProof extends ServerProof {
  hasImage: boolean;
  /** Được chọn ngẫu nhiên (10%) để Điều phối kiểm tra lần 2. */
  sampled: boolean;
  reviewedBy: string;
  secondCheckedBy: string;
  contestant: { code: string; nickname: string; schoolName: string } | null;
}
export interface ProofInput {
  roundNo: number;
  proofType: ProofType;
  publicUrl: string;
  contentText: string;
  imageHash?: string;
  imageName?: string;
}

export type BoardScope = 'ROUND_1' | 'ROUND_2' | 'ROUND_3' | 'SEASON' | 'SCHOOL';
export interface Publication {
  status: 'PROVISIONAL' | 'OFFICIAL';
  versionNo: number;
  publishedAt: string;
  appealDeadlineAt: string | null;
}
export type PublicationState = Record<BoardScope, Publication | null>;

export type AppealCategory = 'SCORE' | 'SHARE' | 'TECHNICAL' | 'DISCIPLINE';
export interface ServerAppeal {
  id: string;
  roundNo: 1 | 2 | 3;
  category: AppealCategory;
  description: string;
  status: 'OPEN' | 'RESOLVED' | 'REJECTED';
  resolutionNote: string;
  createdAt: string;
  resolvedAt: string | null;
}
export interface ReviewAppeal extends ServerAppeal {
  handledBy: string;
  contestant: { code: string; nickname: string; schoolName: string } | null;
}
export interface ServerCertificate {
  certId: string;
  fullName: string;
  schoolName: string;
  gradeClass: string;
  awardTitle: string;
  seasonScore: number;
  roundsCount: number;
  issuedAt: string;
}
export interface BackupInfo {
  file: string;
  sizeKb: number;
  createdAt: string;
}
export interface SystemHealth {
  checkedAt: string;
  database: { state: string; pingMs: number };
  server: { uptimeSeconds: number; memoryMb: number };
  submissions: { lastMinute: number; last5Minutes: number; lastHour: number; judge: string };
  queues: { pendingProofs: number; secondChecks: number; openAppeals: number; pendingConsents: number };
  senders: { otp: string; email: string };
  backups: BackupInfo[];
}
export type ExportKind = 'leaderboard' | 'outreach' | 'lucky-draw' | 'audit';

export interface SubmitInput {
  problemId: string;
  mode: SubmitMode;
  language: ServerLanguage;
  verdict: ServerVerdict;
  sourceCode?: string;
  blocklyJson?: string;
  accuracyPercent?: number;
}

export type LoginResult =
  | { role: 'contestant'; contestant: ServerContestant; sessionToken: string }
  | { role: 'admin'; staff: StaffAccount; staffToken: string };

type WithSession = { contestant: ServerContestant; sessionToken: string };

export const api = {
  requestOtp: (phone: string) => call<OtpTicket>('POST', '/auth/otp/request', { body: { phone } }),
  verifyOtp: (phone: string, code: string) =>
    call<{ phoneToken: string; registered: boolean }>('POST', '/auth/otp/verify', { body: { phone, code } }),
  /** Một cửa đăng nhập: máy chủ xem tài khoản thuộc vai nào rồi trả phiên tương ứng. */
  login: (account: string, password: string) =>
    call<LoginResult>('POST', '/auth/login', { body: { account, password } }),
  resetPassword: (phoneToken: string, password: string) =>
    call<WithSession>('POST', '/auth/password/reset', { token: phoneToken, body: { password } }),
  forgotPassword: (email: string) => call<{ ok: boolean }>('POST', '/auth/password/forgot', { body: { email } }),
  resetPasswordByEmail: (token: string, password: string) =>
    call<WithSession>('POST', '/auth/password/reset-by-email', { body: { token, password } }),
  register: (phoneToken: string, body: Record<string, unknown>) =>
    call<WithSession>('POST', '/contestants', { token: phoneToken, body }),
  me: () => call<{ contestant: ServerContestant }>('GET', '/me', { token: getSessionToken() }),
  updateMe: (body: Record<string, unknown>) =>
    call<{ contestant: ServerContestant }>('PATCH', '/me', { token: getSessionToken(), body }),
  staffLogin: (email: string, password: string) =>
    call<{ staff: StaffAccount; staffToken: string }>('POST', '/auth/staff/login', { body: { email, password } }),
  staffMe: () => call<{ staff: StaffAccount }>('GET', '/staff/me', { token: getStaffToken() }),
  /** Gửi lại đường dẫn đồng ý cho phụ huynh. Mảng rỗng nghĩa là chưa kênh nào gửi được. */
  resendConsent: () => call<{ channels: ('zalo' | 'email')[] }>('POST', '/me/consent/resend', { token: getSessionToken() }),
  confirmConsent: (token: string) =>
    call<{ contestant: { fullName: string; consentStatus: string } }>('POST', '/consent/confirm', { body: { token } }),
  rounds: () => call<{ serverTime: string; rounds: ServerRound[] }>('GET', '/rounds'),
  progress: () => call<ServerProgress>('GET', '/me/progress', { token: getSessionToken() }),
  careerQuiz: (answers: number[]) =>
    call<{ passed: boolean; wrong: number[]; xpAwarded: number }>('POST', '/me/career-quiz', {
      token: getSessionToken(),
      body: { answers },
    }),
  submit: (body: SubmitInput) =>
    call<{ submission: ServerSubmission; standing: ServerStanding }>('POST', '/submissions', { token: getSessionToken(), body }),
  submissions: (problemId: string, mode: SubmitMode) =>
    call<{ submissions: ServerSubmission[] }>(
      'GET',
      `/submissions?problemId=${encodeURIComponent(problemId)}&mode=${mode}`,
      { token: getSessionToken() },
    ),
  saveDraft: (key: string, kind: 'code' | 'blockly', content: string) =>
    call<{ savedAt: string }>('PUT', `/drafts/${encodeURIComponent(key)}`, { token: getSessionToken(), body: { kind, content } }),
  solveCipher: (roundNo: number) => call<null>('POST', '/me/ciphers', { token: getSessionToken(), body: { roundNo } }),
  submitProof: (body: ProofInput) => call<{ proof: ServerProof }>('POST', '/outreach', { token: getSessionToken(), body }),
  myProofs: () => call<{ proofs: ServerProof[] }>('GET', '/outreach/mine', { token: getSessionToken() }),
  /** Tải ảnh chụp bài chia sẻ lên máy chủ; ảnh phải đúng tệp đã băm lúc nộp. */
  uploadProofImage: async (id: string, file: File) => {
    const res = await fetch(`${BASE}/outreach/${id}/image`, {
      method: 'PUT',
      headers: { authorization: `Bearer ${getSessionToken()}`, 'content-type': file.type },
      body: file,
    }).catch(() => null);
    if (!res) throw new ApiError(0, 'NETWORK', 'Không kết nối được máy chủ. Bạn kiểm tra mạng rồi thử lại.');
    if (!res.ok) {
      const e = (await res.json().catch(() => null))?.error;
      throw new ApiError(res.status, e?.code ?? 'UNKNOWN', e?.message ?? 'Không tải được ảnh lên.');
    }
  },
  verifyCertificate: (certId: string) =>
    call<{ certificate: ServerCertificate }>('GET', `/certificates/verify/${encodeURIComponent(certId)}`),
  myCertificate: () =>
    call<{ certificate: ServerCertificate | null }>('GET', '/me/certificate', { token: getSessionToken() }),
  publication: () =>
    call<{ state: PublicationState; official: Partial<Record<BoardScope, BoardEntry[]>> }>('GET', '/leaderboards/publication'),
  submitAppeal: (body: { roundNo: number; category: AppealCategory; description: string }) =>
    call<{ appeal: ServerAppeal }>('POST', '/appeals', { token: getSessionToken(), body }),
  myAppeals: () => call<{ appeals: ServerAppeal[] }>('GET', '/appeals/mine', { token: getSessionToken() }),
  leaderboardEntries: () => call<{ entries: BoardEntry[] }>('GET', '/leaderboards/entries'),
};

const qs = (params: Record<string, string | number | undefined>) => {
  const out = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== '') out.set(k, String(v));
  const text = out.toString();
  return text ? `?${text}` : '';
};
const staff = <T,>(method: string, path: string, body?: unknown) => call<T>(method, path, { token: getStaffToken(), body });

/** Các lệnh của khu quản trị. Máy chủ kiểm tra vai; thao tác nào cũng phải kèm lý do. */
export const adminApi = {
  overview: () => staff<AdminOverview>('GET', '/admin/overview'),
  contestants: (params: { q?: string; consent?: string; school?: string; page?: number }) =>
    staff<{ total: number; page: number; pageSize: number; contestants: AdminContestant[] }>(
      'GET',
      `/admin/contestants${qs(params)}`,
    ),
  reviewConsent: (code: string, action: 'APPROVE' | 'REJECT', reason: string) =>
    staff<{ contestant: AdminContestant }>('POST', `/admin/contestants/${encodeURIComponent(code)}/consent`, { action, reason }),
  pendingSchools: () => staff<{ schools: PendingSchool[] }>('GET', '/admin/schools/pending'),
  searchSchools: (q: string) =>
    staff<{ schools: { id: string; name: string; province: string }[] }>('GET', `/admin/schools/search${qs({ q })}`),
  mergeSchool: (body: { sourceName: string; province: string; targetSchoolId: string; reason: string }) =>
    staff<{ merged: number; target: { id: string; name: string } }>('POST', '/admin/schools/merge', body),
  controlRound: (roundNo: number, command: RoundCommand) =>
    staff<{ actionApplied: string; round: ServerRound }>('POST', `/admin/arena/${roundNo}/control`, command),
  problems: (roundNo: number, mode: ProblemMode) =>
    staff<{ problems: AdminProblem[]; check: ProblemSetCheck }>('GET', `/admin/problems${qs({ roundNo, mode })}`),
  saveProblem: (input: ProblemInput, reason: string) =>
    staff<{ problem: AdminProblem }>('PUT', '/admin/problems', { ...input, reason }),
  verifyProblem: (id: string, reason: string) =>
    staff<{ problem: AdminProblem }>('POST', `/admin/problems/${id}/verify`, { reason }),
  deleteProblem: (id: string, reason: string) => staff<{ deleted: boolean }>('DELETE', `/admin/problems/${id}`, { reason }),
  /** Ảnh minh chứng, trả về đường dẫn tạm trong trình duyệt; gọi URL.revokeObjectURL khi xem xong. */
  proofImage: async (id: string) => {
    const res = await fetch(`${BASE}/admin/outreach/${id}/image`, { headers: { authorization: `Bearer ${getStaffToken()}` } }).catch(
      () => null,
    );
    if (!res) throw new ApiError(0, 'NETWORK', 'Không kết nối được máy chủ. Bạn kiểm tra mạng rồi thử lại.');
    if (!res.ok) {
      const e = (await res.json().catch(() => null))?.error;
      throw new ApiError(res.status, e?.code ?? 'UNKNOWN', e?.message ?? 'Không mở được ảnh.');
    }
    return URL.createObjectURL(await res.blob());
  },
  outreach: (params: { status?: string; roundNo?: number; secondCheck?: 'PENDING'; page?: number }) =>
    staff<{ total: number; page: number; pageSize: number; proofs: ReviewProof[] }>('GET', `/admin/outreach${qs(params)}`),
  reviewOutreach: (id: string, action: 'APPROVE' | 'REJECT' | 'REVOKE_SECOND_CHECK' | 'CONFIRM_SECOND_CHECK', reason = '') =>
    staff<{ status: ProofStatus; pointsAwarded: number; sampled: boolean }>('POST', `/admin/outreach/${id}/review`, { action, reason }),
  publish: (scope: BoardScope, status: 'PROVISIONAL' | 'OFFICIAL', reason: string) =>
    staff<{ scope: BoardScope; publication: Publication }>('POST', `/admin/leaderboards/${scope}/publish`, { status, reason }),
  appeals: (params: { status?: string; page?: number }) =>
    staff<{ total: number; page: number; pageSize: number; appeals: ReviewAppeal[] }>('GET', `/admin/appeals${qs(params)}`),
  resolveAppeal: (id: string, status: 'RESOLVED' | 'REJECTED', reason: string) =>
    staff<{ appeal: ServerAppeal }>('POST', `/admin/appeals/${id}/resolve`, { status, reason }),
  certificateCount: () => staff<{ total: number }>('GET', '/admin/certificates'),
  issueCertificates: (reason: string) =>
    staff<{ issued: number; total: number; eligible: number }>('POST', '/admin/certificates/issue', { reason }),
  systemHealth: () => staff<SystemHealth>('GET', '/admin/system/health'),
  backupNow: (reason: string) =>
    staff<{ backup: BackupInfo & { collections: number; documents: number } }>('POST', '/admin/system/backup', { reason }),
  rejudgeProblem: (problemId: string, reason: string) =>
    staff<{ problemId: string; contestants: number; submissions: number; changed: number }>(
      'POST',
      `/admin/problems/${problemId}/rejudge`,
      { reason },
    ),
  article4: (roundNo: number, reason: string) =>
    staff<{ round: ServerRound }>('POST', `/admin/arena/${roundNo}/article4`, { reason }),
  manualZaloCode: (phone: string, reason: string) =>
    staff<{ code: string; expiresIn: number }>('POST', '/admin/zalo/manual-code', { phone, reason }),
  /** Tải một tệp CSV về máy. Máy chủ ghi lại mỗi lần xuất vào nhật ký. */
  exportCsv: async (kind: ExportKind) => {
    const res = await fetch(`${BASE}/admin/exports/${kind}`, { headers: { authorization: `Bearer ${getStaffToken()}` } }).catch(() => null);
    if (!res) throw new ApiError(0, 'NETWORK', 'Không kết nối được máy chủ. Bạn kiểm tra mạng rồi thử lại.');
    if (!res.ok) {
      const e = (await res.json().catch(() => null))?.error;
      throw new ApiError(res.status, e?.code ?? 'UNKNOWN', e?.message ?? 'Không xuất được tệp.');
    }
    const url = URL.createObjectURL(await res.blob());
    const link = document.createElement('a');
    link.href = url;
    link.download = `ript-tech-arena-${kind}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  },
  auditLogs: (params: { q?: string; action?: string; page?: number }) =>
    staff<{ total: number; page: number; pageSize: number; logs: AuditEntry[] }>('GET', `/admin/audit-logs${qs(params)}`),
};
