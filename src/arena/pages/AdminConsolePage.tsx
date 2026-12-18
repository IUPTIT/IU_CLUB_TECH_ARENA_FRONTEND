'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Clock,
  Download,
  Inbox,
  Lock,
  RotateCcw,
  Search,
  SearchX,
  ShieldAlert,
  X,
} from 'lucide-react';
import { apiEnabled } from '../api/client';
import { useArena } from '../context/ArenaContext';
import { HIGH_SCHOOLS } from '../data/schools';
import { downloadCsvFile } from '../utils/csvExport';
import type { AgeGateStatus, ContestWindowState, RoundNumber } from '../types';
import {
  Badge,
  Button,
  Card,
  CardTitle,
  EmptyState,
  Field,
  Modal,
  Notice,
  Page,
  PageHeader,
  Segmented,
  Stat,
  buttonClass,
  cx,
  inputClass,
  type Tone,
} from '../ui';
import {
  APPEAL_CATEGORY_LABEL,
  AppealStatusBadge,
  OUTREACH_TYPE_LABEL,
  OutreachStatusBadge,
  REGION_LABEL,
  TableCard,
  TableScroll,
  rowClass,
  tdClass,
  textareaClass,
  thClass,
} from './rankings/parts';
import { Select } from '@/components/Select';

/** Thể lệ: mọi thao tác đổi điểm hoặc không hoàn tác được phải ghi lý do, ít nhất 20 ký tự. */
const MIN_REASON = 20;

const WINDOW_STATE: Record<ContestWindowState, { label: string; tone: Tone }> = {
  LOCKED: { label: 'Đang khóa nộp bài', tone: 'neutral' },
  ACTIVE: { label: 'Đang mở nộp bài', tone: 'success' },
  GRACE_5S: { label: 'Đang trong 5 giây chờ cuối giờ', tone: 'warn' },
};

const AGE_STATUS: Record<AgeGateStatus, { label: string; tone: Tone; note: string }> = {
  ACTIVE: { label: 'Đủ điều kiện', tone: 'success', note: 'Thí sinh dự thi và nhận thưởng bình thường.' },
  GUARDIAN_AWARD_NOTICE: {
    label: 'Được dự thi',
    tone: 'neutral',
    note: 'Từ 16 đến dưới 18 tuổi: cần người đại diện xác nhận trước khi công khai hình ảnh hoặc nhận thưởng.',
  },
  PENDING_PARENT_CONSENT: {
    label: 'Chờ phụ huynh đồng ý',
    tone: 'warn',
    note: 'Dưới 16 tuổi: chưa vào thi được cho đến khi phiếu đồng ý được duyệt.',
  },
};

interface PendingAction {
  title: string;
  body: React.ReactNode;
  confirmLabel: string;
  danger: boolean;
  /** Đối tượng ghi vào nhật ký cùng lý do. */
  auditTarget: string;
  /** Lý do đã nhập sẵn ở chỗ khác (hàng đợi lan tỏa); có thì hộp thoại không hỏi lại. */
  fixedReason?: string;
  run: () => void;
}

const roundSegOptions = [
  { value: '1' as const, label: 'Vòng 1' },
  { value: '2' as const, label: 'Vòng 2' },
  { value: '3' as const, label: 'Vòng 3' },
];

function ControlRow({
  title,
  description,
  children,
}: {
  title: React.ReactNode;
  description: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 md:flex-row md:items-center md:justify-between">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-[#0F2942]">{title}</p>
        <p className="mt-0.5 max-w-[60ch] text-sm leading-relaxed text-slate-600">{description}</p>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

export const AdminConsolePage: React.FC = () => {
  const {
    state,
    roundRankings,
    seasonRankings,
    setRole,
    reviewOutreach,
    approveParentConsent,
    verifySchoolInAdmin,
    setArenaWindowState,
    adminAddExtraTime,
    adminRejudgeRound,
    adminApplyArticle4Bonus,
    addAuditLog,
    resetDemoState,
  } = useArena();

  const [selectedRound, setSelectedRound] = useState<RoundNumber>(1);
  const [extraMinutes, setExtraMinutes] = useState(10);

  // Admin Rejection Reason per outreach item
  const [rejectReasons, setRejectReasons] = useState<Record<string, string>>({});
  const [reasonErrors, setReasonErrors] = useState<Record<string, boolean>>({});
  const [adminToast, setAdminToast] = useState<string | null>(null);
  const [normalizeSchoolId, setNormalizeSchoolId] = useState(HIGH_SCHOOLS[0].id);

  // Xác nhận + lý do cho thao tác đổi điểm hoặc không hoàn tác được
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [reason, setReason] = useState('');

  // Trả lời khiếu nại: dữ liệu dùng chung chưa có chỗ lưu nên giữ tại màn này
  const [appealDrafts, setAppealDrafts] = useState<Record<string, string>>({});
  const [appealAnswers, setAppealAnswers] = useState<Record<string, string>>({});

  const [logQuery, setLogQuery] = useState('');

  const currentRoundRows = roundRankings[selectedRound];

  const filteredLogs = useMemo(() => {
    const q = logQuery.trim().toLowerCase();
    if (!q) return state.auditLogs;
    return state.auditLogs.filter((log) =>
      [log.timestamp, log.actorRole, log.action, log.target, log.detail].some((v) =>
        v.toLowerCase().includes(q)
      )
    );
  }, [state.auditLogs, logQuery]);

  const openConfirm = (action: PendingAction) => {
    setReason('');
    setPending(action);
  };

  const reasonOk = Boolean(pending?.fixedReason) || reason.trim().length >= MIN_REASON;

  const confirmPending = () => {
    if (!pending || !reasonOk) return;
    pending.run();
    if (!pending.fixedReason) {
      addAuditLog('Ban Tổ chức', 'ACTION_REASON', pending.auditTarget, `Lý do: ${reason.trim()}`);
    }
    setPending(null);
  };

  const handleAdminReview = (
    id: string,
    action: 'APPROVE' | 'REJECT' | 'REVOKE_SECOND_CHECK'
  ) => {
    const reason = (rejectReasons[id] ?? '').trim();
    if (action === 'REJECT' && !reason) {
      setAdminToast('Hãy nhập lý do cụ thể trước khi từ chối.');
      return;
    }
    reviewOutreach(
      id,
      action,
      reason ||
        (action === 'APPROVE'
          ? 'Hợp lệ đầy đủ hashtag, mã dự thi và ảnh chụp công khai.'
          : 'Kiểm tra lần 2 (Edge Case #6): bài viết đã bị ẩn/gỡ trước khi công bố.')
    );
    setAdminToast(
      action === 'APPROVE'
        ? 'Đã duyệt minh chứng. Điểm lan tỏa đã cộng vào Bảng Vòng.'
        : action === 'REJECT'
          ? 'Đã từ chối minh chứng và ghi lý do vào nhật ký.'
          : 'Đã hủy điểm của bài này. Bảng Vòng đã được tính lại.'
    );
  };

  const requestReview = (
    id: string,
    contestantName: string,
    action: 'REJECT' | 'REVOKE_SECOND_CHECK'
  ) => {
    const typed = (rejectReasons[id] ?? '').trim();
    if (typed.length < MIN_REASON) {
      setReasonErrors((prev) => ({ ...prev, [id]: true }));
      setAdminToast(`Hãy nhập lý do ít nhất ${MIN_REASON} ký tự trước khi từ chối hoặc hủy điểm.`);
      return;
    }
    openConfirm({
      title: action === 'REJECT' ? 'Từ chối minh chứng này?' : 'Hủy điểm của bài này?',
      body:
        action === 'REJECT' ? (
          <>Minh chứng của {contestantName} sẽ không được cộng điểm. Thí sinh thấy lý do bạn ghi.</>
        ) : (
          <>
            Điểm lan tỏa đã cộng cho {contestantName} từ bài này sẽ bị trừ và Bảng Vòng được tính
            lại. Chỉ dùng khi bài đã bị gỡ hoặc ẩn trước ngày công bố chính thức.
          </>
        ),
      confirmLabel: action === 'REJECT' ? 'Từ chối' : 'Hủy điểm',
      danger: true,
      auditTarget: id,
      fixedReason: typed,
      run: () => handleAdminReview(id, action),
    });
  };

  // Admin RBAC CSV Export Handlers (UTF-8 BOM Excel-safe, zero PII)
  const handleExportRoundCsv = () => {
    const filename = `ript_bxh_vong_${selectedRound}_Ri.csv`;
    downloadCsvFile(
      filename,
      [
        'Hạng',
        'Họ và tên',
        'Biệt danh',
        'Trường THPT',
        'Khối/Lớp',
        'Vùng miền',
        'Điểm Code (<=100)',
        'Điểm Lan tỏa (<=10)',
        `Tổng R${selectedRound} (<=110)`,
        'Phạt (phút)',
        'Lab đạt (/5)',
        'Dự kiến Giải Tháng',
      ],
      currentRoundRows.map((r) => [
        r.rank,
        r.fullName,
        r.nickname,
        r.schoolName,
        r.gradeClass,
        REGION_LABEL[r.region] ?? r.region,
        r.codeScore,
        r.shareScore,
        r.totalRi,
        r.penaltyMinutes,
        r.labAccepted,
        r.projectedAward ?? '',
      ])
    );
    addAuditLog(
      'Ban Điều hành (RBAC)',
      'EXPORT_CSV_REPORT',
      filename,
      `Xuất báo cáo BXH Vòng ${selectedRound} (${currentRoundRows.length} thí sinh, không PII, chuẩn UTF-8 BOM).`
    );
    setAdminToast(`Đã xuất tệp ${filename} (${currentRoundRows.length} dòng) và ghi vào nhật ký.`);
  };

  const handleExportSeasonCsv = () => {
    const filename = 'ript_bxh_toan_mua_top11_T.csv';
    downloadCsvFile(
      filename,
      [
        'Hạng',
        'Họ và tên',
        'Biệt danh',
        'Trường THPT',
        'Khối/Lớp',
        'Vùng miền',
        'Vòng 1',
        'Vòng 2',
        'Vòng 3',
        'Tổng T (<=300)',
        'Tổng phạt (phút)',
        'Số bài Trùm',
        'Số vòng thi',
        'Đủ >=2 vòng',
        'Bậc danh dự',
        'Dự kiến Top 11',
      ],
      seasonRankings.map((r) => [
        r.rank,
        r.fullName,
        r.nickname,
        r.schoolName,
        r.gradeClass,
        REGION_LABEL[r.region] ?? r.region,
        r.r1Code,
        r.r2Code,
        r.r3Code,
        r.totalT,
        r.totalPenalty,
        r.totalBossSolved,
        r.roundsCount,
        r.eligibleForSeason ? 'Đạt' : 'Chưa đủ',
        r.honorRank,
        r.projectedAward ?? '',
      ])
    );
    addAuditLog(
      'Ban Điều hành (RBAC)',
      'EXPORT_CSV_REPORT',
      filename,
      `Xuất báo cáo BXH Toàn mùa Top 11 (${seasonRankings.length} thí sinh, không PII, chuẩn UTF-8 BOM).`
    );
    setAdminToast(`Đã xuất tệp ${filename} (${seasonRankings.length} dòng) và ghi vào nhật ký.`);
  };

  const handleExportOutreachCsv = () => {
    const filename = 'ript_minh_chung_lan_toa.csv';
    downloadCsvFile(
      filename,
      [
        'Mã hồ sơ',
        'Thí sinh',
        'Trường THPT',
        'Vòng thi',
        'Hạng mục',
        'Trạng thái',
        'Đường dẫn công khai',
        'Mã dự thi',
        'Ảnh minh chứng',
        'Ghi chú Giám khảo',
      ],
      state.outreachQueue.map((item) => [
        item.id,
        item.contestantName,
        item.schoolName,
        `Vòng ${item.round}`,
        item.type === 'SHARE_5' ? '+5đ Chia sẻ' : '+10đ Góc nhìn',
        item.status,
        item.url,
        item.shareCodeUsed,
        item.imageProofName,
        item.reviewerNote ?? '',
      ])
    );
    addAuditLog(
      'Tổ Giám khảo (RBAC)',
      'EXPORT_CSV_REPORT',
      filename,
      `Xuất hàng đợi minh chứng Lan tỏa (${state.outreachQueue.length} hồ sơ, chuẩn UTF-8 BOM).`
    );
    setAdminToast(
      `Đã xuất tệp ${filename} (${state.outreachQueue.length} hồ sơ) và ghi vào nhật ký.`
    );
  };

  const handleExportAuditCsv = () => {
    const filename = 'ript_audit_log.csv';
    downloadCsvFile(
      filename,
      ['Mã bản ghi', 'Thời gian', 'Vai trò', 'Hành động', 'Đối tượng', 'Chi tiết'],
      state.auditLogs.map((log) => [
        log.id,
        log.timestamp,
        log.actorRole,
        log.action,
        log.target,
        log.detail,
      ])
    );
    addAuditLog(
      'Ban Điều hành (RBAC)',
      'EXPORT_CSV_REPORT',
      filename,
      `Xuất Nhật ký Kiểm toán Audit Log (${state.auditLogs.length} bản ghi, chuẩn UTF-8 BOM).`
    );
    setAdminToast(`Đã xuất tệp ${filename} (${state.auditLogs.length} bản ghi) và ghi vào nhật ký.`);
  };

  const sendAppealAnswer = (id: string) => {
    const answer = (appealDrafts[id] ?? '').trim();
    if (answer.length < MIN_REASON) return;
    setAppealAnswers((prev) => ({ ...prev, [id]: answer }));
    addAuditLog('Ban Tổ chức', 'ANSWER_APPEAL', id, `Trả lời khiếu nại: ${answer}`);
    setAdminToast(`Đã trả lời khiếu nại ${id} và ghi vào nhật ký.`);
  };

  /* ---------- Không phải Ban Tổ chức ---------- */

  if (state.role !== 'admin') {
    return (
      <Page>
        <PageHeader title="Ban Tổ chức" />
        <Card className="mx-auto max-w-xl">
          <EmptyState
            icon={<Lock className="h-6 w-6" strokeWidth={1.75} />}
            title="Trang này dành cho Ban Tổ chức"
            description="Bạn cần đăng nhập bằng tài khoản Ban Tổ chức để mở phần điều hành, duyệt bài và nhật ký."
            action={
              <div className="flex flex-wrap items-center justify-center gap-2">
                {apiEnabled ? (
                  <Link href="/dang-nhap" data-testid="admin-login-link" className={buttonClass('primary')}>
                    Đăng nhập
                  </Link>
                ) : (
                  <Button data-testid="enter-admin-rbac-btn" onClick={() => setRole('admin')}>
                    Xem với vai Ban Tổ chức
                  </Button>
                )}
                <Link href="/bang-xep-hang" className={buttonClass('outline')}>
                  Về bảng xếp hạng
                </Link>
              </div>
            }
          />
        </Card>
      </Page>
    );
  }

  /* ---------- Bảng điều hành ---------- */

  const windowState = WINDOW_STATE[state.arenaWindowState];
  const article4On = state.article4AppliedRounds[selectedRound];
  const pendingOutreach = state.outreachQueue.filter((o) => o.status === 'PENDING').length;
  const isAnswered = (id: string, status: string) => status === 'RESOLVED' || Boolean(appealAnswers[id]);
  const openAppeals = state.appeals.filter((a) => !isAnswered(a.id, a.status)).length;
  const ageStatus = AGE_STATUS[state.profile.ageStatus];

  return (
    <Page>
      <PageHeader
        title="Ban Tổ chức"
        description="Điều hành đêm thi, duyệt minh chứng lan tỏa, xử lý hồ sơ và khiếu nại, xuất dữ liệu. Mọi thao tác ở đây đều được ghi vào nhật ký."
      />

      {adminToast && (
        <div
          data-testid="admin-toast"
          role="status"
          className="sticky top-16 z-30 flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm leading-relaxed text-emerald-900"
        >
          <span className="min-w-0">{adminToast}</span>
          <button
            type="button"
            onClick={() => setAdminToast(null)}
            aria-label="Đóng thông báo"
            className="shrink-0 rounded-md p-0.5 text-emerald-800 hover:bg-emerald-100"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Minh chứng chờ duyệt" value={pendingOutreach} hint={`Trên ${state.outreachQueue.length} hồ sơ`} />
        <Stat label="Khiếu nại chưa trả lời" value={openAppeals} hint="Hạn trả lời: 2 ngày làm việc" />
        <Stat label="Đã bù giờ Vòng 3" value={`+${state.arenaExtraMinutes} phút`} />
        <Stat label="Bản ghi nhật ký" value={state.auditLogs.length} />
      </div>

      {/* Đêm thi */}
      <Card>
        <CardTitle hint={<Badge tone={windowState.tone}>{windowState.label}</Badge>}>Đêm thi</CardTitle>
        <div className="mt-4 divide-y divide-slate-100">
          <ControlRow
            title="Cổng nộp bài"
            description="Đêm thi diễn ra 20:00–21:30. Khóa cổng thì thí sinh không nộp được bài mới; bài đang chờ vẫn được chấm hết."
          >
            <Button
              disabled={state.arenaWindowState === 'ACTIVE'}
              onClick={() =>
                openConfirm({
                  title: 'Mở cổng nộp bài?',
                  body: 'Mọi thí sinh trong phòng thi sẽ nộp được bài ngay.',
                  confirmLabel: 'Mở cổng',
                  danger: false,
                  auditTarget: 'Cổng nộp bài',
                  run: () => {
                    setArenaWindowState('ACTIVE');
                    setAdminToast('Đã mở cổng nộp bài.');
                  },
                })
              }
            >
              Mở cổng
            </Button>
            <Button
              variant="danger"
              disabled={state.arenaWindowState === 'LOCKED'}
              onClick={() =>
                openConfirm({
                  title: 'Khóa cổng nộp bài?',
                  body: 'Thí sinh sẽ không nộp được bài mới cho đến khi bạn mở lại.',
                  confirmLabel: 'Khóa cổng',
                  danger: true,
                  auditTarget: 'Cổng nộp bài',
                  run: () => {
                    setArenaWindowState('LOCKED');
                    setAdminToast('Đã khóa cổng nộp bài.');
                  },
                })
              }
            >
              Khóa cổng
            </Button>
          </ControlRow>

          <ControlRow
            title="Bù giờ cho cả phòng thi"
            description={
              <>
                Dùng khi hệ thống gián đoạn không quá 30 phút: bù đúng số phút đã mất. Gián đoạn lâu
                hơn hoặc mất bài thì tổ chức thi lại bằng đề dự phòng trong 7 ngày. Đã bù:{' '}
                <span className="font-mono tabular-nums">+{state.arenaExtraMinutes} phút</span>.
              </>
            }
          >
            <Select
              value={extraMinutes}
              onChange={(e) => setExtraMinutes(Number(e.target.value))}
              aria-label="Số phút bù"
              className={cx(inputClass, 'w-28')}
            >
              {[5, 10, 15, 20, 30].map((m) => (
                <option key={m} value={m}>
                  {m} phút
                </option>
              ))}
            </Select>
            <Button
              data-testid="admin-extra-time-btn"
              onClick={() =>
                openConfirm({
                  title: `Bù ${extraMinutes} phút cho cả phòng thi?`,
                  body: 'Đồng hồ của mọi thí sinh Vòng 3 sẽ được cộng thêm số phút này.',
                  confirmLabel: `Bù ${extraMinutes} phút`,
                  danger: false,
                  auditTarget: 'Đêm Đấu trường Vòng 3',
                  run: () => {
                    adminAddExtraTime(extraMinutes);
                    setAdminToast(`Đã bù ${extraMinutes} phút cho cả phòng thi Vòng 3 và ghi vào nhật ký.`);
                  },
                })
              }
            >
              <Clock className="h-4 w-4" strokeWidth={1.75} />
              Bù giờ
            </Button>
          </ControlRow>

          <ControlRow
            title="Vòng đang xử lý"
            description="Chấm lại và cộng điểm theo Điều 4 Thể lệ bên dưới áp dụng cho vòng này."
          >
            <Segmented<'1' | '2' | '3'>
              label="Chọn vòng để xử lý"
              value={String(selectedRound) as '1' | '2' | '3'}
              onChange={(v) => setSelectedRound(Number(v) as RoundNumber)}
              options={roundSegOptions}
            />
          </ControlRow>

          <ControlRow
            title={`Chấm lại toàn bộ bài nộp Vòng ${selectedRound}`}
            description="Dùng sau khi đã sửa đề hoặc bộ test bị lỗi. Điểm và thứ hạng của vòng có thể thay đổi."
          >
            <Button
              variant="danger"
              data-testid="admin-rejudge-btn"
              onClick={() =>
                openConfirm({
                  title: `Chấm lại toàn bộ bài nộp Vòng ${selectedRound}?`,
                  body: 'Mọi bài nộp của vòng sẽ được chấm lại với bộ test hiện tại. Điểm của thí sinh có thể tăng hoặc giảm.',
                  confirmLabel: 'Chấm lại',
                  danger: true,
                  auditTarget: `Toàn bộ bài nộp Vòng ${selectedRound}`,
                  run: () => {
                    adminRejudgeRound(selectedRound);
                    setAdminToast(`Đã gửi yêu cầu chấm lại toàn bộ bài nộp Vòng ${selectedRound}.`);
                  },
                })
              }
            >
              <RotateCcw className="h-4 w-4" strokeWidth={1.75} />
              Chấm lại Vòng {selectedRound}
            </Button>
          </ControlRow>

          <ControlRow
            title={
              <>
                Cộng 6 điểm theo Điều 4 Thể lệ, Vòng {selectedRound}
                {article4On && (
                  <Badge tone="warn" className="ml-2 align-middle">
                    Đang áp dụng
                  </Badge>
                )}
              </>
            }
            description="Chỉ dùng khi một bài thi hoặc bộ test lỗi không thể chấm công bằng: cộng tròn 6 điểm và miễn thời gian phạt bài đó cho mọi thí sinh dự đêm thi."
          >
            <Button
              variant="danger"
              data-testid="admin-article4-btn"
              onClick={() =>
                openConfirm({
                  title: article4On
                    ? `Hoàn tác 6 điểm Điều 4 Thể lệ ở Vòng ${selectedRound}?`
                    : `Cộng 6 điểm cho mọi thí sinh Vòng ${selectedRound}?`,
                  body: article4On
                    ? 'Mọi thí sinh dự vòng này sẽ bị trừ lại 6 điểm đã cộng và Bảng Vòng được tính lại.'
                    : 'Mọi thí sinh dự vòng này được cộng 6 điểm và miễn thời gian phạt của bài lỗi. Bảng Vòng và Bảng Toàn mùa được tính lại.',
                  confirmLabel: article4On ? 'Hoàn tác 6 điểm' : 'Cộng 6 điểm',
                  danger: true,
                  auditTarget: `Đêm Đấu trường Vòng ${selectedRound}`,
                  run: () => {
                    adminApplyArticle4Bonus(selectedRound);
                    setAdminToast(
                      article4On
                        ? `Đã hoàn tác 6 điểm Điều 4 Thể lệ ở Vòng ${selectedRound}.`
                        : `Đã cộng 6 điểm và miễn phạt bài lỗi cho mọi thí sinh Vòng ${selectedRound}.`
                    );
                  },
                })
              }
            >
              {article4On ? `Hoàn tác 6 điểm (Vòng ${selectedRound})` : `Cộng 6 điểm (Vòng ${selectedRound})`}
            </Button>
          </ControlRow>
        </div>
      </Card>

      {/* Hàng đợi lan tỏa */}
      <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="space-y-1 px-4 py-3.5 sm:px-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#0F2942]">Duyệt minh chứng lan tỏa</h2>
            <span className="flex items-center gap-2 text-xs text-slate-500">
              <span className="font-mono tabular-nums">{state.outreachQueue.length} hồ sơ</span>
            </span>
          </div>
          <p className="max-w-[80ch] text-sm leading-relaxed text-slate-600">
            Duyệt trong 3 ngày làm việc. Từ chối phải ghi lý do. Trước khi công bố chính thức, mở
            lại đường dẫn; bài đã gỡ hoặc ẩn thì hủy điểm.
          </p>
        </div>

        {state.outreachQueue.length === 0 ? (
          <div className="border-t border-slate-100">
            <EmptyState
              icon={<Inbox className="h-6 w-6" strokeWidth={1.75} />}
              title="Chưa có minh chứng nào"
              description="Bài thí sinh nộp sẽ xuất hiện ở đây để duyệt."
            />
          </div>
        ) : (
          <ul>
            {state.outreachQueue.map((item) => {
              const typed = rejectReasons[item.id] ?? '';
              return (
                <li
                  key={item.id}
                  data-testid={`outreach-item-${item.id}`}
                  className="flex flex-col gap-4 border-t border-slate-100 px-4 py-4 sm:px-5 lg:flex-row lg:items-start lg:justify-between"
                >
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[#0F2942]">{item.contestantName}</span>
                      <span className="text-sm text-slate-500">{item.schoolName}</span>
                      <OutreachStatusBadge status={item.status} />
                    </div>
                    <p className="text-xs text-slate-500">
                      <span className="font-mono">{item.id}</span> · Vòng {item.round} ·{' '}
                      {OUTREACH_TYPE_LABEL[item.type]} · nộp lúc{' '}
                      <span className="font-mono tabular-nums">{item.submittedAt}</span>
                    </p>
                    <p className="text-sm leading-relaxed text-slate-700">{item.captionOrEssay}</p>
                    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs text-slate-500">
                      <dt>Đường dẫn</dt>
                      <dd className="break-all font-mono text-slate-700">{item.url}</dd>
                      <dt>Ảnh</dt>
                      <dd className="break-all font-mono text-slate-700">{item.imageProofName}</dd>
                      <dt>Mã dự thi</dt>
                      <dd className="font-mono text-slate-700">{item.shareCodeUsed}</dd>
                    </dl>
                    {item.reviewerNote && (
                      <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-600">
                        Ghi chú của người duyệt: {item.reviewerNote}
                      </p>
                    )}
                  </div>

                  <div className="shrink-0 space-y-2.5 lg:w-[340px]">
                    <Field
                      label="Lý do"
                      htmlFor={`outreach-reason-${item.id}`}
                      hint={`Bắt buộc khi từ chối hoặc hủy điểm, ít nhất ${MIN_REASON} ký tự.`}
                      error={
                        reasonErrors[item.id] && typed.trim().length < MIN_REASON
                          ? `Lý do cần ít nhất ${MIN_REASON} ký tự (đang có ${typed.trim().length}).`
                          : null
                      }
                    >
                      <input
                        id={`outreach-reason-${item.id}`}
                        type="text"
                        value={typed}
                        onChange={(e) =>
                          setRejectReasons((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                        placeholder="Ví dụ: lời dẫn thiếu mã dự thi của thí sinh"
                        className={inputClass}
                      />
                    </Field>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="primary"
                        data-testid={`approve-outreach-${item.id}`}
                        disabled={item.status === 'APPROVED'}
                        onClick={() => handleAdminReview(item.id, 'APPROVE')}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Duyệt
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        data-testid={`reject-outreach-${item.id}`}
                        disabled={item.status === 'REJECTED'}
                        onClick={() => requestReview(item.id, item.contestantName, 'REJECT')}
                      >
                        Từ chối
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        data-testid={`revoke-outreach-${item.id}`}
                        disabled={item.status !== 'APPROVED'}
                        title={
                          item.status !== 'APPROVED'
                            ? 'Chỉ hủy điểm được với bài đã duyệt'
                            : undefined
                        }
                        onClick={() => requestReview(item.id, item.contestantName, 'REVOKE_SECOND_CHECK')}
                      >
                        Kiểm tra lần 2: hủy điểm
                      </Button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        {/* Hồ sơ thí sinh */}
        <Card className="min-w-0">
          <CardTitle>Hồ sơ thí sinh</CardTitle>
          {!state.profile.isRegistered ? (
            <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-600">
              Chưa có hồ sơ nào cần xử lý. Phiếu đồng ý của phụ huynh và trường do thí sinh tự nhập sẽ hiện ở đây.
            </p>
          ) : (
          <div className="mt-4 divide-y divide-slate-100">
            <div className="space-y-2.5 pb-4">
              <p className="text-sm font-semibold text-[#0F2942]">Đồng ý của phụ huynh</p>
              <p className="text-sm leading-relaxed text-slate-600">
                Thí sinh dưới 16 tuổi chỉ được thi khi phụ huynh hoặc người giám hộ đã đồng ý. Hồ
                sơ chờ quá 7 ngày sẽ bị xóa.
              </p>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-3">
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-semibold text-[#0F2942]">
                    {state.profile.fullName} ·{' '}
                    <span className="font-mono tabular-nums">{state.profile.age}</span> tuổi
                  </p>
                  <Badge tone={ageStatus.tone}>{ageStatus.label}</Badge>
                  <p className="text-xs leading-relaxed text-slate-600">{ageStatus.note}</p>
                </div>
                {state.profile.ageStatus === 'PENDING_PARENT_CONSENT' && (
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => {
                      approveParentConsent();
                      setAdminToast('Đã duyệt phiếu đồng ý của phụ huynh. Thí sinh vào thi được.');
                    }}
                  >
                    Duyệt phiếu phụ huynh
                  </Button>
                )}
              </div>
            </div>

            <div className="space-y-2.5 pt-4">
              <p className="text-sm font-semibold text-[#0F2942]">Chuẩn hóa tên trường</p>
              <p className="text-sm leading-relaxed text-slate-600">
                Trường do thí sinh tự nhập cần được gộp vào một trường trong danh mục chuẩn thì mới
                tính đúng điểm Bảng Trường.
              </p>
              <div className="space-y-3 rounded-xl bg-slate-50 p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-[#0F2942]">{state.profile.schoolName}</span>
                  <Badge tone={state.profile.unverifiedSchool ? 'warn' : 'success'}>
                    {state.profile.unverifiedSchool ? 'Chưa đối chiếu' : 'Đã khớp danh mục'}
                  </Badge>
                </div>
                {state.profile.unverifiedSchool && (
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Select
                      value={normalizeSchoolId}
                      onChange={(e) => setNormalizeSchoolId(e.target.value)}
                      aria-label="Trường trong danh mục chuẩn"
                      className={cx(inputClass, 'min-w-0 flex-1')}
                    >
                      {HIGH_SCHOOLS.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.province})
                        </option>
                      ))}
                    </Select>
                    <Button
                      variant="primary"
                      className="shrink-0"
                      onClick={() => {
                        const found = HIGH_SCHOOLS.find((s) => s.id === normalizeSchoolId);
                        if (found) {
                          verifySchoolInAdmin(found.name, found.id);
                          setAdminToast(`Đã gộp trường của thí sinh vào ${found.name}.`);
                        }
                      }}
                    >
                      Chuẩn hóa
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
          )}
        </Card>

        {/* Khiếu nại */}
        <Card className="min-w-0">
          <CardTitle hint={state.appeals.length > 0 ? `${openAppeals} chưa trả lời` : undefined}>
            Khiếu nại
          </CardTitle>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
            Thí sinh gửi trong 48 giờ sau khi công bố kết quả tạm thời. Trả lời trong 2 ngày làm
            việc; người trả lời phải khác người duyệt lần đầu.
          </p>
          {state.appeals.length === 0 ? (
            <EmptyState
              icon={<Inbox className="h-6 w-6" strokeWidth={1.75} />}
              title="Chưa có khiếu nại nào"
              description="Phiếu thí sinh gửi sẽ hiện ở đây."
            />
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {state.appeals.map((a) => {
                const answered = isAnswered(a.id, a.status);
                const answer = a.response ?? appealAnswers[a.id];
                const draft = appealDrafts[a.id] ?? '';
                return (
                  <li key={a.id} className="space-y-2 py-3.5 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#0F2942]">
                        <span className="font-mono">{a.id}</span> · {a.contestantName}
                      </span>
                      <AppealStatusBadge resolved={answered} />
                    </div>
                    <p className="text-xs text-slate-500">
                      Vòng {a.round} · {APPEAL_CATEGORY_LABEL[a.category]} · gửi lúc{' '}
                      <span className="font-mono tabular-nums">{a.createdAt}</span>
                    </p>
                    <p className="text-sm leading-relaxed text-slate-700">{a.reason}</p>
                    {answered ? (
                      answer && (
                        <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-600">
                          Đã trả lời: {answer}
                        </p>
                      )
                    ) : (
                      <div className="space-y-2">
                        <Field
                          label="Trả lời thí sinh"
                          htmlFor={`appeal-answer-${a.id}`}
                          hint={`Ít nhất ${MIN_REASON} ký tự, nêu rõ kết quả đối chiếu.`}
                        >
                          <textarea
                            id={`appeal-answer-${a.id}`}
                            rows={2}
                            value={draft}
                            onChange={(e) =>
                              setAppealDrafts((prev) => ({ ...prev, [a.id]: e.target.value }))
                            }
                            className={textareaClass}
                          />
                        </Field>
                        <Button
                          size="sm"
                          variant="primary"
                          disabled={draft.trim().length < MIN_REASON}
                          onClick={() => sendAppealAnswer(a.id)}
                        >
                          Gửi trả lời
                        </Button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      {/* Xuất dữ liệu */}
      <Card>
        <CardTitle>Xuất dữ liệu</CardTitle>
        <p className="mt-1.5 max-w-[80ch] text-sm leading-relaxed text-slate-600">
          Tệp CSV mở được ngay trên Excel. Tệp bảng xếp hạng không chứa số điện thoại, email hay
          ngày sinh. Mỗi lần tải đều được ghi vào nhật ký.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <span className="text-sm text-slate-600">Bảng Vòng muốn xuất</span>
          <Segmented<'1' | '2' | '3'>
            label="Chọn vòng để xuất"
            value={String(selectedRound) as '1' | '2' | '3'}
            onChange={(v) => setSelectedRound(Number(v) as RoundNumber)}
            options={roundSegOptions}
          />
        </div>
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <Button data-testid="export-csv-round" onClick={handleExportRoundCsv}>
            <Download className="h-4 w-4" strokeWidth={1.75} />
            Bảng Vòng {selectedRound}
          </Button>
          <Button data-testid="export-csv-season" onClick={handleExportSeasonCsv}>
            <Download className="h-4 w-4" strokeWidth={1.75} />
            Bảng Toàn mùa
          </Button>
          <Button data-testid="export-csv-outreach" onClick={handleExportOutreachCsv}>
            <Download className="h-4 w-4" strokeWidth={1.75} />
            Minh chứng lan tỏa
          </Button>
          <Button data-testid="export-csv-audit" onClick={handleExportAuditCsv}>
            <Download className="h-4 w-4" strokeWidth={1.75} />
            Nhật ký hệ thống
          </Button>
        </div>
      </Card>

      {/* Nhật ký */}
      <TableCard
        title="Nhật ký hệ thống"
        hint={
          <>
            <span className="font-mono tabular-nums">
              {filteredLogs.length}/{state.auditLogs.length} bản ghi
            </span>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                strokeWidth={1.75}
              />
              <input
                type="search"
                value={logQuery}
                onChange={(e) => setLogQuery(e.target.value)}
                placeholder="Tìm trong nhật ký"
                aria-label="Tìm trong nhật ký"
                className="h-8 w-44 rounded-lg border border-slate-200 bg-white pl-8 pr-2 text-[13px] text-[#0F2942] placeholder:text-slate-400 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/10"
              />
            </div>
          </>
        }
      >
        <TableScroll minWidth={860} className="max-h-[420px] overflow-y-auto">
          <thead className="sticky top-0 bg-white">
            <tr>
              <th className={thClass}>Thời gian</th>
              <th className={thClass}>Người thực hiện</th>
              <th className={thClass}>Việc đã làm</th>
              <th className={thClass}>Đối tượng</th>
              <th className={thClass}>Chi tiết</th>
            </tr>
          </thead>
          <tbody>
            {filteredLogs.length === 0 ? (
              <tr className="border-t border-slate-100">
                <td colSpan={5}>
                  <EmptyState
                    icon={<SearchX className="h-6 w-6" strokeWidth={1.75} />}
                    title={state.auditLogs.length === 0 ? 'Nhật ký đang trống' : 'Không có bản ghi nào khớp'}
                    description={
                      state.auditLogs.length === 0
                        ? 'Thao tác của Ban Tổ chức và thí sinh sẽ được ghi ở đây.'
                        : 'Thử tìm bằng từ khóa khác.'
                    }
                  />
                </td>
              </tr>
            ) : (
              filteredLogs.map((log) => (
                <tr key={log.id} className={rowClass()}>
                  <td className={cx(tdClass, 'whitespace-nowrap font-mono text-xs tabular-nums text-slate-500')}>
                    {log.timestamp}
                  </td>
                  <td className={cx(tdClass, 'text-[#0F2942]')}>{log.actorRole}</td>
                  <td className={cx(tdClass, 'font-mono text-xs text-slate-700')}>{log.action}</td>
                  <td className={cx(tdClass, 'text-slate-700')}>{log.target}</td>
                  <td className={cx(tdClass, 'text-slate-600')}>{log.detail}</td>
                </tr>
              ))
            )}
          </tbody>
        </TableScroll>
      </TableCard>

      {/* Xóa dữ liệu lưu trên trình duyệt */}
      <Card>
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-[#0F2942]">Xóa dữ liệu trên trình duyệt này</h2>
            <p className="mt-1 max-w-[70ch] text-sm leading-relaxed text-slate-600">
              Xóa hồ sơ, điểm, hàng đợi và nhật ký đang lưu trên trình duyệt này, đưa app về trạng thái trống. Dữ liệu trên máy chủ không bị ảnh hưởng. Không hoàn tác được.
            </p>
          </div>
          <Button
            variant="danger"
            className="shrink-0"
            onClick={() =>
              openConfirm({
                title: 'Xóa dữ liệu trên trình duyệt này?',
                body: 'Hồ sơ, bài đã nộp, minh chứng, khiếu nại và nhật ký lưu trên trình duyệt này sẽ bị xóa. Dữ liệu trên máy chủ không bị ảnh hưởng.',
                confirmLabel: 'Xóa',
                danger: true,
                auditTarget: 'Dữ liệu trên trình duyệt',
                run: () => {
                  resetDemoState();
                  setAdminToast('Đã xóa dữ liệu lưu trên trình duyệt này.');
                },
              })
            }
          >
            <RotateCcw className="h-4 w-4" strokeWidth={1.75} />
            Xóa dữ liệu trên máy này
          </Button>
        </div>
      </Card>

      {/* Xác nhận + lý do */}
      <Modal
        open={pending !== null}
        title={pending?.title ?? ''}
        onClose={() => setPending(null)}
        testId="admin-confirm-modal"
        footer={
          <>
            <Button onClick={() => setPending(null)}>Hủy</Button>
            <Button
              variant={pending?.danger ? 'danger' : 'primary'}
              data-testid="admin-confirm-btn"
              disabled={!reasonOk}
              onClick={confirmPending}
            >
              {pending?.confirmLabel}
            </Button>
          </>
        }
      >
        {pending && (
          <div className="space-y-4">
            {pending.danger && (
              <Notice tone="warn" icon={<ShieldAlert className="h-4 w-4" strokeWidth={1.75} />}>
                {pending.body}
              </Notice>
            )}
            {!pending.danger && <p>{pending.body}</p>}
            {pending.fixedReason ? (
              <div>
                <p className="text-sm font-semibold text-[#0F2942]">Lý do sẽ ghi lại</p>
                <p className="mt-1 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
                  {pending.fixedReason}
                </p>
              </div>
            ) : (
              <Field
                label="Lý do"
                htmlFor="admin-reason-input"
                required
                hint={`Ít nhất ${MIN_REASON} ký tự, đang có ${reason.trim().length}. Lý do được ghi vào nhật ký.`}
              >
                <textarea
                  id="admin-reason-input"
                  data-testid="admin-reason-input"
                  rows={3}
                  autoFocus
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className={textareaClass}
                />
              </Field>
            )}
          </div>
        )}
      </Modal>
    </Page>
  );
};
