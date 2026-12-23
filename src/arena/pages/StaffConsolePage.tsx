'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  FileCheck2,
  Inbox,
  Lock,
  LockOpen,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  SearchX,
  ShieldAlert,
  Shuffle,
  Trash2,
} from 'lucide-react';
import {
  ApiError,
  adminApi,
  api,
  getStaffToken,
  type AdminContestant,
  type AdminOverview,
  type AdminProblem,
  type AuditEntry,
  type InteractionType,
  type PendingSchool,
  type ProofStatus,
  type ReviewProof,
  type ProblemDifficulty,
  type ProblemInput,
  type ProblemMode,
  type ProblemSetCheck,
  type ProblemTrack,
  type RoundCommand,
  type ServerRound,
  type ServerRoundStatus,
  type StaffAccount,
  type StaffRole,
} from '../api/client';
import { useArena } from '../context/ArenaContext';
import { ResultsTab } from './staff/ResultsTab';
import { SystemTab } from './staff/SystemTab';
import { ROUND_LIST, applyServerRounds, vnDateLabel, vnTimeLabel } from '../data/schedule';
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
import { TableCard, TableScroll, rowClass, tdClass, textareaClass, thClass } from './rankings/parts';
import { DatePicker } from '@/components/DatePicker';
import { Select } from '@/components/Select';

/** Thể lệ: thao tác quản trị nào cũng phải ghi lý do, ít nhất 20 ký tự. */
const MIN_REASON = 20;

const ROLE_LABEL: Record<StaffRole, string> = {
  judge: 'Giám khảo',
  coordinator: 'Điều phối',
  problem_admin: 'Quản trị Đề',
  sys_admin: 'Quản trị Hệ thống',
};

type TabKey = 'arena' | 'contestants' | 'outreach' | 'results' | 'problems' | 'system' | 'audit';
const TABS: { key: TabKey; label: string; roles: StaffRole[] }[] = [
  {
    key: 'arena',
    label: 'Đêm thi',
    roles: ['judge', 'coordinator', 'problem_admin', 'sys_admin'],
  },
  {
    key: 'contestants',
    label: 'Thí sinh',
    roles: ['coordinator', 'sys_admin'],
  },
  {
    key: 'outreach',
    label: 'Minh chứng',
    roles: ['judge', 'coordinator', 'sys_admin'],
  },
  {
    key: 'results',
    label: 'Kết quả',
    roles: ['coordinator', 'sys_admin'],
  },
  {
    key: 'problems',
    label: 'Ngân hàng đề',
    roles: ['problem_admin', 'sys_admin'],
  },
  { key: 'system', label: 'Hệ thống', roles: ['sys_admin'] },
  { key: 'audit', label: 'Nhật ký', roles: ['sys_admin'] },
];

const ROUND_STATUS: Record<ServerRoundStatus, { label: string; tone: Tone }> = {
  UPCOMING: { label: 'Chưa tới giờ', tone: 'neutral' },
  OPEN: { label: 'Đang mở nộp bài', tone: 'success' },
  LOCKED: { label: 'Đang khóa cổng', tone: 'danger' },
  CLOSED: { label: 'Đã kết thúc', tone: 'neutral' },
};

const CONSENT: Record<AdminContestant['consentStatus'], { label: string; tone: Tone }> = {
  not_required: { label: 'Không cần phiếu', tone: 'neutral' },
  pending: { label: 'Chờ duyệt phiếu', tone: 'warn' },
  confirmed: { label: 'Đã đồng ý', tone: 'success' },
  rejected: { label: 'Đã từ chối', tone: 'danger' },
};

const MODE_LABEL: Record<ProblemMode, string> = {
  CONTEST: 'Đề chính',
  BACKUP: 'Đề dự phòng',
  LAB: 'Bài Lab',
};
const MODE_SLOTS: Record<ProblemMode, number> = {
  CONTEST: 10,
  BACKUP: 10,
  LAB: 15,
};
const DIFFICULTY_LABEL: Record<ProblemDifficulty, string> = {
  INTRO: 'Làm quen',
  BASIC: 'Cơ bản',
  CHALLENGE: 'Nâng cao',
  BOSS: 'Trùm cuối',
};
const INTERACTION_LABEL: Record<InteractionType, string> = {
  PUZZLE: 'Ghép cặp',
  MAZE: 'Mê cung',
  BIRD: 'Drone tọa độ',
  TURTLE: 'Bút vẽ',
  IFTTT: 'Nếu–thì cảm biến',
  UDU_APP: 'Ứng dụng UDU',
  DEBUG: 'Sửa lỗi',
  CODE: 'Viết mã',
};

const ACTION_LABEL: Record<string, string> = {
  EXTEND_TIME: 'Bù giờ',
  LOCK_GATE: 'Khóa cổng nộp bài',
  OPEN_GATE: 'Mở cổng nộp bài',
  SWITCH_BACKUP: 'Chuyển đề dự phòng',
  UPDATE_SCHEDULE: 'Đổi lịch vòng thi',
  APPROVE_CONSENT: 'Duyệt phiếu phụ huynh',
  REJECT_CONSENT: 'Từ chối phiếu phụ huynh',
  MERGE_SCHOOL: 'Gộp trường',
  SAVE_PROBLEM: 'Lưu bài',
  VERIFY_PROBLEM: 'Ghi nhận kiểm thử',
  DELETE_PROBLEM: 'Xóa bài',
  APPROVE_SHARE: 'Duyệt minh chứng',
  REJECT_SHARE: 'Từ chối minh chứng',
  REVOKE_SHARE: 'Hủy điểm minh chứng',
  CONFIRM_SHARE: 'Kiểm tra lần 2: giữ điểm',
  SESSION_KICK: 'Đá phiên cũ',
  PUBLISH_BXH: 'Công bố bảng xếp hạng',
  RESOLVE_APPEAL: 'Trả lời khiếu nại',
  ARTICLE4_BONUS_6: 'Cộng 6 điểm theo Điều 4',
  MANUAL_ZALO_VERIFY: 'Cấp mã Zalo thủ công',
  EXPORT_DATA: 'Xuất tệp CSV',
  BACKUP_DATA: 'Sao lưu dữ liệu',
  REJUDGE: 'Tính lại điểm bài thi',
  ISSUE_CERTIFICATES: 'Cấp giấy chứng nhận',
};

const errorText = (err: unknown) =>
  err instanceof ApiError ? err.message : 'Có lỗi chưa rõ nguyên nhân. Bạn thử lại.';

const dateTime = (iso: string) => {
  const ms = new Date(iso).getTime();
  return `${vnTimeLabel(ms)} ${vnDateLabel(ms)}`;
};

/* ---------- Hộp ghi lý do: dùng chung cho mọi thao tác ---------- */

interface PendingAction {
  title: string;
  body: React.ReactNode;
  confirmLabel: string;
  danger?: boolean;
  run: (reason: string) => Promise<string>;
}

function ReasonModal({
  action,
  onClose,
  onDone,
}: {
  action: PendingAction | null;
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const left = MIN_REASON - reason.trim().length;

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReason('');
    setError('');
    setBusy(false);
  }, [action]);

  if (!action) return null;
  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      onDone(await action.run(reason.trim()));
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      title={action.title}
      onClose={busy ? () => undefined : onClose}
      testId="staff-reason-modal"
      footer={
        <>
          <Button onClick={onClose} disabled={busy}>
            Thôi
          </Button>
          <Button
            variant={action.danger ? 'danger' : 'primary'}
            disabled={left > 0 || busy}
            onClick={submit}
            data-testid="staff-reason-confirm"
          >
            {busy ? 'Đang gửi…' : action.confirmLabel}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="text-sm leading-relaxed text-slate-600">{action.body}</div>
        <Field
          label="Lý do"
          htmlFor="staff-reason"
          required
          hint={
            left > 0
              ? `Cần thêm ${left} ký tự. Lý do được ghi vào nhật ký và không sửa được.`
              : 'Lý do được ghi vào nhật ký và không sửa được.'
          }
        >
          <textarea
            id="staff-reason"
            data-testid="staff-reason-input"
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className={textareaClass}
            placeholder="Ví dụ: Mất kết nối toàn phòng từ 20:15 đến 20:27"
            autoFocus
          />
        </Field>
        {error && <Notice tone="danger">{error}</Notice>}
      </div>
    </Modal>
  );
}

type Ask = (action: PendingAction) => void;
/** Lệnh điều hành chưa kèm lý do; lý do được hộp xác nhận điền vào. */
type CommandBody = RoundCommand extends infer C ? (C extends unknown ? Omit<C, 'reason'> : never) : never;

/* ---------- Đêm thi ---------- */

const pad = (n: number) => String(n).padStart(2, '0');
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const vnDate = (iso: string) => new Date(new Date(iso).getTime() + VN_OFFSET_MS).toISOString().slice(0, 10);
const TIME_OPTIONS = Array.from({ length: 48 }, (_, i) => `${pad(Math.floor(i / 2))}:${i % 2 ? '30' : '00'}`);

function ScheduleEditor({ round, ask, onClose }: { round: ServerRound; ask: Ask; onClose: () => void }) {
  const [day, setDay] = useState(vnDate(round.startsAt));
  const [from, setFrom] = useState(vnTimeLabel(new Date(round.startsAt).getTime()));
  const [to, setTo] = useState(vnTimeLabel(new Date(round.scheduledEndsAt).getTime()));
  const times = useMemo(() => [...new Set([...TIME_OPTIONS, from, to])].sort(), [from, to]);
  const valid = Boolean(day) && to > from;

  return (
    <div className="mt-4 space-y-3 rounded-xl bg-slate-50 p-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <Field label="Ngày thi" htmlFor={`sch-day-${round.roundNo}`}>
            <DatePicker id={`sch-day-${round.roundNo}`} value={day} onChange={setDay} className={inputClass} />
          </Field>
        </div>
        <Field label="Giờ mở" htmlFor={`sch-from-${round.roundNo}`}>
          <Select
            className={inputClass}
            id={`sch-from-${round.roundNo}`}
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          >
            {times.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          label="Giờ đóng"
          htmlFor={`sch-to-${round.roundNo}`}
          error={valid ? undefined : 'Giờ đóng phải sau giờ mở.'}
        >
          <Select
            className={inputClass}
            id={`sch-to-${round.roundNo}`}
            value={to}
            onChange={(e) => setTo(e.target.value)}
          >
            {times.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <p className="text-xs leading-relaxed text-slate-500">
        Giờ theo múi giờ Việt Nam. Đổi lịch sẽ xóa số phút đã bù, mở lại cổng và quay về đề chính của vòng này.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="primary"
          size="sm"
          disabled={!valid}
          data-testid={`round-${round.roundNo}-schedule-save`}
          onClick={() =>
            ask({
              title: `Đổi lịch Vòng ${round.roundNo}?`,
              body: (
                <>
                  Lịch mới:{' '}
                  <strong>
                    {from}–{to}
                  </strong>{' '}
                  ngày <strong>{day.split('-').reverse().join('/')}</strong>. Thí sinh thấy lịch mới trong vòng một
                  phút.
                </>
              ),
              confirmLabel: 'Đổi lịch',
              run: async (reason) => {
                await adminApi.controlRound(round.roundNo, {
                  action: 'UPDATE_SCHEDULE',
                  startsAt: `${day}T${from}:00+07:00`,
                  endsAt: `${day}T${to}:00+07:00`,
                  reason,
                });
                onClose();
                return `Đã đổi lịch Vòng ${round.roundNo}.`;
              },
            })
          }
        >
          Lưu lịch mới
        </Button>
        <Button size="sm" onClick={onClose}>
          Thôi
        </Button>
      </div>
    </div>
  );
}

function ArenaTab({ rounds, canControl, ask }: { rounds: ServerRound[]; canControl: boolean; ask: Ask }) {
  const [extra, setExtra] = useState<Record<number, string>>({});
  const [editing, setEditing] = useState<number | null>(null);

  const send = (round: ServerRound, command: CommandBody, done: string) => async (reason: string) => {
    await adminApi.controlRound(round.roundNo, {
      ...command,
      reason,
    } as RoundCommand);
    return done;
  };

  return (
    <div className="space-y-5">
      {!canControl && (
        <Notice tone="info">
          Vai của bạn chỉ theo dõi đêm thi. Bù giờ, khóa cổng và chuyển đề dự phòng do Quản trị Hệ thống thực hiện.
        </Notice>
      )}
      <div className="grid gap-5 xl:grid-cols-3">
        {rounds.map((round) => {
          const info = ROUND_LIST[round.roundNo - 1];
          const status = ROUND_STATUS[round.status];
          const minutes = Number(extra[round.roundNo] ?? '10');
          const leftExtra = 30 - round.extraMinutes;
          return (
            <Card
              key={round.roundNo}
              data-testid={`round-card-${round.roundNo}`}
              className="fx-next relative isolate min-w-0 overflow-hidden"
              style={{ '--glow': info.rgb } as React.CSSProperties}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-mono text-xs text-slate-500">VÒNG {round.roundNo}</p>
                  <h2 className="mt-1 text-lg font-extrabold tracking-[-0.02em] text-[#0F2942]">{info.name}</h2>
                </div>
                <Badge tone={status.tone}>{status.label}</Badge>
              </div>

              <dl className="mt-4 space-y-2 text-sm">
                <div className="flex items-center gap-2 text-slate-600">
                  <CalendarClock className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                  <span>
                    {vnTimeLabel(new Date(round.startsAt).getTime())}–{vnTimeLabel(new Date(round.endsAt).getTime())}{' '}
                    {vnDateLabel(new Date(round.startsAt).getTime())}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge tone={round.extraMinutes ? 'warn' : 'neutral'}>Đã bù {round.extraMinutes}/30 phút</Badge>
                  <Badge tone={round.usingBackup ? 'warn' : 'neutral'}>
                    {round.usingBackup ? 'Đang dùng đề dự phòng' : 'Đề chính'}
                  </Badge>
                  {round.article4Bonus && <Badge tone="success">Đã cộng 6 điểm Điều 4</Badge>}
                </div>
              </dl>

              {canControl && (
                <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Select
                      aria-label={`Số phút bù cho Vòng ${round.roundNo}`}
                      value={String(minutes)}
                      onChange={(e) =>
                        setExtra((prev) => ({
                          ...prev,
                          [round.roundNo]: e.target.value,
                        }))
                      }
                      className={cx(inputClass, 'h-9 !w-[7.5rem]')}
                      disabled={leftExtra <= 0}
                    >
                      {[5, 10, 15, 20, 30].map((m) => (
                        <option key={m} value={m} disabled={m > leftExtra}>
                          {m} phút
                        </option>
                      ))}
                    </Select>
                    <Button
                      size="sm"
                      disabled={leftExtra <= 0 || minutes > leftExtra || round.status === 'CLOSED'}
                      data-testid={`round-${round.roundNo}-extend`}
                      onClick={() =>
                        ask({
                          title: `Bù ${minutes} phút cho Vòng ${round.roundNo}?`,
                          body: 'Giờ đóng nộp bài của cả phòng thi lùi lại đúng số phút này. Tổng bù giờ một đêm không quá 30 phút.',
                          confirmLabel: 'Bù giờ',
                          run: send(
                            round,
                            { action: 'EXTEND_TIME', extraMinutes: minutes },
                            `Đã bù ${minutes} phút cho Vòng ${round.roundNo}.`,
                          ),
                        })
                      }
                    >
                      <Clock className="h-4 w-4" strokeWidth={1.75} />
                      Bù giờ
                    </Button>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {round.gateLocked ? (
                      <Button
                        size="sm"
                        data-testid={`round-${round.roundNo}-open`}
                        onClick={() =>
                          ask({
                            title: `Mở lại cổng nộp bài Vòng ${round.roundNo}?`,
                            body: 'Thí sinh nộp bài lại được ngay nếu còn trong giờ thi.',
                            confirmLabel: 'Mở cổng',
                            run: send(round, { action: 'OPEN_GATE' }, `Đã mở cổng nộp bài Vòng ${round.roundNo}.`),
                          })
                        }
                      >
                        <LockOpen className="h-4 w-4" strokeWidth={1.75} />
                        Mở cổng
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="danger"
                        data-testid={`round-${round.roundNo}-lock`}
                        onClick={() =>
                          ask({
                            title: `Khóa cổng nộp bài Vòng ${round.roundNo}?`,
                            body: 'Thí sinh không nộp được bài mới cho tới khi mở lại. Đồng hồ đêm thi vẫn chạy.',
                            confirmLabel: 'Khóa cổng',
                            danger: true,
                            run: send(round, { action: 'LOCK_GATE' }, `Đã khóa cổng nộp bài Vòng ${round.roundNo}.`),
                          })
                        }
                      >
                        <Lock className="h-4 w-4" strokeWidth={1.75} />
                        Khóa cổng
                      </Button>
                    )}
                    <Button
                      size="sm"
                      disabled={round.usingBackup}
                      data-testid={`round-${round.roundNo}-backup`}
                      onClick={() =>
                        ask({
                          title: `Chuyển Vòng ${round.roundNo} sang đề dự phòng?`,
                          body: 'Dùng khi gián đoạn quá 30 phút hoặc đề chính bị lộ. Thí sinh sẽ nhận bộ đề dự phòng; muốn quay lại đề chính phải đổi lịch vòng.',
                          confirmLabel: 'Chuyển đề dự phòng',
                          danger: true,
                          run: send(
                            round,
                            { action: 'SWITCH_BACKUP' },
                            `Vòng ${round.roundNo} đã chuyển sang đề dự phòng.`,
                          ),
                        })
                      }
                    >
                      <Shuffle className="h-4 w-4" strokeWidth={1.75} />
                      Đề dự phòng
                    </Button>
                    <Button
                      size="sm"
                      disabled={Boolean(round.article4Bonus)}
                      data-testid={`round-${round.roundNo}-article4`}
                      onClick={() =>
                        ask({
                          title: `Cộng 6 điểm theo Điều 4 cho Vòng ${round.roundNo}?`,
                          body: 'Dùng khi một bài bị lỗi do Ban Tổ chức. Mọi thí sinh đã nộp bài thi ở vòng này được cộng tròn 6 điểm, không tính phạt, tổng điểm Code của vòng không quá 100. Thao tác này không hoàn lại được.',
                          confirmLabel: 'Cộng 6 điểm',
                          danger: true,
                          run: async (reason) => {
                            await adminApi.article4(round.roundNo, reason);
                            return `Đã cộng 6 điểm theo Điều 4 cho Vòng ${round.roundNo}.`;
                          },
                        })
                      }
                    >
                      <Plus className="h-4 w-4" strokeWidth={1.75} />
                      Cộng 6 điểm
                    </Button>
                    <Button
                      size="sm"
                      data-testid={`round-${round.roundNo}-schedule`}
                      onClick={() => setEditing(editing === round.roundNo ? null : round.roundNo)}
                    >
                      <Pencil className="h-4 w-4" strokeWidth={1.75} />
                      Đổi lịch
                    </Button>
                  </div>
                  {editing === round.roundNo && (
                    <ScheduleEditor round={round} ask={ask} onClose={() => setEditing(null)} />
                  )}
                </div>
              )}
            </Card>
          );
        })}
      </div>
      <Notice tone="info" title="Chưa có trên máy chủ">
        Chấm lại lời giải hàng loạt cần hệ thống chấm bài (cody.ript.vn) nối xong mới dùng được. Tính lại điểm từ lịch sử nộp có ở thẻ Hệ thống.
      </Notice>
    </div>
  );
}

/* ---------- Thí sinh ---------- */

function MergeSchool({ school, ask }: { school: PendingSchool; ask: Ask }) {
  const [q, setQ] = useState('');
  const [options, setOptions] = useState<{ id: string; name: string; province: string }[]>([]);
  const [target, setTarget] = useState('');

  useEffect(() => {
    let alive = true;
    const timer = window.setTimeout(() => {
      adminApi
        .searchSchools(q)
        .then((res) => alive && setOptions(res.schools))
        .catch(() => undefined);
    }, 250);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [q]);

  const chosen = options.find((o) => o.id === target);
  return (
    <li className="space-y-3 rounded-xl bg-slate-50 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="min-w-0 text-sm font-semibold text-[#0F2942]">
          {school.name} <span className="font-normal text-slate-500">· {school.province}</span>
        </p>
        <Badge tone="warn">{school.contestants} hồ sơ</Badge>
      </div>
      <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className={inputClass}
          placeholder="Tìm trường chuẩn"
          aria-label={`Tìm trường chuẩn để gộp ${school.name}`}
        />
        <Select
          className={inputClass}
          value={target}
          onChange={(e) => setTarget(e.target.value)}
          placeholder="Chọn trường chuẩn"
          aria-label="Trường chuẩn"
        >
          {options.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name} · {o.province}
            </option>
          ))}
        </Select>
        <Button
          size="sm"
          variant="primary"
          disabled={!chosen}
          onClick={() =>
            chosen &&
            ask({
              title: 'Gộp trường?',
              body: (
                <>
                  {school.contestants} hồ sơ đang ghi <strong>{school.name}</strong> sẽ chuyển sang{' '}
                  <strong>{chosen.name}</strong>. Điểm Bảng Trường tính theo trường chuẩn.
                </>
              ),
              confirmLabel: 'Gộp trường',
              run: async (reason) => {
                const res = await adminApi.mergeSchool({
                  sourceName: school.name,
                  province: school.province,
                  targetSchoolId: chosen.id,
                  reason,
                });
                return `Đã gộp ${res.merged} hồ sơ vào ${res.target.name}.`;
              },
            })
          }
        >
          Gộp
        </Button>
      </div>
    </li>
  );
}

function ContestantsTab({ ask, version }: { ask: Ask; version: number }) {
  const [q, setQ] = useState('');
  const [consent, setConsent] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{
    total: number;
    pageSize: number;
    contestants: AdminContestant[];
  } | null>(null);
  const [schools, setSchools] = useState<PendingSchool[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    const timer = window.setTimeout(() => {
      Promise.all([adminApi.contestants({ q, consent, page }), adminApi.pendingSchools()])
        .then(([list, pending]) => {
          if (!alive) return;
          setData(list);
          setSchools(pending.schools);
          setError('');
        })
        .catch((err) => alive && setError(errorText(err)));
    }, 250);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [q, consent, page, version]);

  const review = (c: AdminContestant, action: 'APPROVE' | 'REJECT') =>
    ask({
      title: action === 'APPROVE' ? 'Duyệt phiếu phụ huynh?' : 'Từ chối phiếu phụ huynh?',
      body:
        action === 'APPROVE' ? (
          <>
            <strong>{c.fullName}</strong> ({c.age} tuổi) sẽ vào thi được ngay. Người đại diện:{' '}
            {c.guardian?.name || 'chưa khai'}
            {c.guardian?.phone ? `, ${c.guardian.phone}` : ''}.
          </>
        ) : (
          <>
            <strong>{c.fullName}</strong> chưa vào thi được và sẽ thấy lý do bạn ghi. Hồ sơ vẫn bị xóa đúng hạn 7 ngày
            nếu không có phiếu hợp lệ.
          </>
        ),
      confirmLabel: action === 'APPROVE' ? 'Duyệt phiếu' : 'Từ chối',
      danger: action === 'REJECT',
      run: async (reason) => {
        await adminApi.reviewConsent(c.code, action, reason);
        return action === 'APPROVE' ? `Đã duyệt phiếu của ${c.fullName}.` : `Đã từ chối phiếu của ${c.fullName}.`;
      },
    });

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="space-y-5">
      {error && <Notice tone="danger">{error}</Notice>}
      <Card>
        <div className="grid gap-3 sm:grid-cols-[1fr_14rem]">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              strokeWidth={1.75}
            />
            <input
              data-testid="staff-contestant-search"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              className={cx(inputClass, 'pl-9')}
              placeholder="Tìm theo tên, mã dự thi, số Zalo, email, trường"
              aria-label="Tìm thí sinh"
            />
          </div>
          <Select
            className={inputClass}
            value={consent}
            aria-label="Lọc theo phiếu phụ huynh"
            onChange={(e) => {
              setConsent(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Mọi trạng thái phiếu</option>
            <option value="pending">Chờ duyệt phiếu</option>
            <option value="rejected">Đã từ chối</option>
            <option value="confirmed">Đã đồng ý</option>
            <option value="not_required">Không cần phiếu</option>
          </Select>
        </div>
      </Card>

      <TableCard
        title="Thí sinh"
        hint={<span className="font-mono text-xs tabular-nums text-slate-500">{data?.total ?? 0} hồ sơ</span>}
        footer={
          pages > 1 ? (
            <div className="flex items-center justify-between gap-3 text-xs text-slate-500">
              <span className="font-mono tabular-nums">
                Trang {page}/{pages}
              </span>
              <div className="flex gap-2">
                <Button size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                  Trước
                </Button>
                <Button size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>
                  Sau
                </Button>
              </div>
            </div>
          ) : undefined
        }
      >
        <TableScroll minWidth={980}>
          <thead>
            <tr>
              <th className={thClass}>Mã dự thi</th>
              <th className={thClass}>Thí sinh</th>
              <th className={thClass}>Trường, lớp</th>
              <th className={thClass}>Liên hệ</th>
              <th className={thClass}>Phiếu phụ huynh</th>
            </tr>
          </thead>
          <tbody>
            {data && data.contestants.length === 0 ? (
              <tr className="border-t border-slate-100">
                <td colSpan={5}>
                  <EmptyState
                    icon={
                      q || consent ? (
                        <SearchX className="h-6 w-6" strokeWidth={1.75} />
                      ) : (
                        <Inbox className="h-6 w-6" strokeWidth={1.75} />
                      )
                    }
                    title={q || consent ? 'Không có hồ sơ nào khớp' : 'Chưa có thí sinh đăng ký'}
                    description={q || consent ? 'Thử từ khóa khác hoặc bỏ bộ lọc.' : 'Hồ sơ mới đăng ký sẽ hiện ở đây.'}
                  />
                </td>
              </tr>
            ) : (
              data?.contestants.map((c) => {
                const consentInfo = CONSENT[c.consentStatus];
                const canReview = c.consentStatus === 'pending' || c.consentStatus === 'rejected';
                return (
                  <tr key={c.code} className={rowClass()} data-testid={`staff-contestant-${c.code}`}>
                    <td className={cx(tdClass, 'whitespace-nowrap font-mono text-xs text-slate-600')}>{c.code}</td>
                    <td className={tdClass}>
                      <div className="font-semibold text-[#0F2942]">{c.fullName}</div>
                      <div className="text-xs text-slate-500">
                        {c.nickname ? `@${c.nickname} · ` : ''}
                        {c.age} tuổi
                      </div>
                    </td>
                    <td className={tdClass}>
                      <div className="text-slate-700">{c.school.name}</div>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                        Lớp {c.className} · {c.province}
                        {c.school.status === 'pending' && <Badge tone="warn">Trường tự nhập</Badge>}
                      </div>
                    </td>
                    <td className={cx(tdClass, 'text-xs text-slate-600')}>
                      <div className="font-mono">{c.phone}</div>
                      <div className="break-all">{c.email}</div>
                    </td>
                    <td className={tdClass}>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={consentInfo.tone}>{consentInfo.label}</Badge>
                        {c.representativeRequired && <Badge tone="neutral">Cần người đại diện nhận thưởng</Badge>}
                      </div>
                      {c.guardian && (
                        <p className="mt-1 text-xs text-slate-500">
                          {c.guardian.name || 'Chưa khai tên'} ·{' '}
                          <span className="font-mono">{c.guardian.phone || 'chưa có số'}</span>
                        </p>
                      )}
                      {canReview && c.consentDeadline && (
                        <p className="mt-1 text-xs text-slate-500">Hạn xóa hồ sơ: {dateTime(c.consentDeadline)}</p>
                      )}
                      {c.consentRejectionReason && (
                        <p className="mt-1 text-xs text-rose-700">Lý do từ chối: {c.consentRejectionReason}</p>
                      )}
                      {canReview && (
                        <div className="mt-2 flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            variant="primary"
                            data-testid={`consent-approve-${c.code}`}
                            onClick={() => review(c, 'APPROVE')}
                          >
                            <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                            Duyệt
                          </Button>
                          {c.consentStatus === 'pending' && (
                            <Button
                              size="sm"
                              variant="danger"
                              data-testid={`consent-reject-${c.code}`}
                              onClick={() => review(c, 'REJECT')}
                            >
                              Từ chối
                            </Button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </TableScroll>
      </TableCard>

      <Card>
        <CardTitle hint={<Badge tone={schools.length ? 'warn' : 'success'}>{schools.length} trường chờ gộp</Badge>}>
          Chuẩn hóa tên trường
        </CardTitle>
        <p className="mt-1 max-w-[72ch] text-sm leading-relaxed text-slate-600">
          Trường do thí sinh tự nhập phải gộp vào một trường trong danh mục chuẩn thì mới tính đúng điểm Bảng Trường.
        </p>
        {schools.length === 0 ? (
          <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
            Mọi hồ sơ đều đã khớp danh mục trường.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {schools.map((s) => (
              <MergeSchool key={`${s.province}|${s.name}`} school={s} ask={ask} />
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

/* ---------- Ngân hàng đề ---------- */

const blankProblem = (roundNo: 1 | 2 | 3, mode: ProblemMode, order: number): ProblemInput => ({
  roundNo,
  mode,
  order,
  title: '',
  statement: '',
  track: order % 2 ? 'UDU' : 'AIOT',
  zoneCode: Math.min(order, 10),
  difficulty: mode === 'LAB' ? 'INTRO' : order <= 4 ? 'BASIC' : order <= 8 ? 'CHALLENGE' : 'BOSS',
  points: mode === 'LAB' ? 0 : order <= 4 ? 6 : order <= 8 ? 10 : 18,
  interactionType: roundNo === 2 ? 'DEBUG' : roundNo === 3 ? 'CODE' : 'MAZE',
  maxBlocks: null,
  codyProblemId: '',
});

function ProblemEditor({
  draft,
  isNew,
  onClose,
  onSaved,
}: {
  draft: ProblemInput | null;
  isNew: boolean;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [form, setForm] = useState<ProblemInput | null>(draft);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setForm(draft);
    setReason('');
    setError('');
    setBusy(false);
  }, [draft]);

  if (!form) return null;
  const set = <K extends keyof ProblemInput>(key: K, value: ProblemInput[K]) => setForm({ ...form, [key]: value });
  const left = MIN_REASON - reason.trim().length;
  const ready = form.title.trim().length >= 2 && left <= 0 && !busy;

  const save = async () => {
    setBusy(true);
    setError('');
    try {
      await adminApi.saveProblem(
        {
          ...form,
          title: form.title.trim(),
          codyProblemId: form.codyProblemId.trim(),
        },
        reason.trim(),
      );
      onSaved(`Đã lưu bài ${form.order} · ${MODE_LABEL[form.mode]} Vòng ${form.roundNo}.`);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      title={`${isNew ? 'Soạn' : 'Sửa'} bài ${form.order} · ${MODE_LABEL[form.mode]} Vòng ${form.roundNo}`}
      onClose={busy ? () => undefined : onClose}
      testId="problem-editor"
      footer={
        <>
          <Button onClick={onClose} disabled={busy}>
            Thôi
          </Button>
          <Button variant="primary" disabled={!ready} onClick={save} data-testid="problem-save">
            {busy ? 'Đang lưu…' : 'Lưu bài'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Tên bài" htmlFor="pb-title" required>
          <input
            id="pb-title"
            data-testid="problem-title"
            value={form.title}
            onChange={(e) => set('title', e.target.value)}
            className={inputClass}
            maxLength={120}
          />
        </Field>
        <Field
          label="Đề bài"
          htmlFor="pb-statement"
          hint="Phần thí sinh đọc. Bộ test nằm ở máy chấm, không nhập ở đây."
        >
          <textarea
            id="pb-statement"
            rows={5}
            value={form.statement}
            onChange={(e) => set('statement', e.target.value)}
            className={textareaClass}
            maxLength={8000}
          />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Nhánh" htmlFor="pb-track">
            <Select
              className={inputClass}
              id="pb-track"
              value={form.track}
              onChange={(e) => set('track', e.target.value as ProblemTrack)}
            >
              <option value="UDU">UDU</option>
              <option value="AIOT">AIoT</option>
            </Select>
          </Field>
          <Field label="Khu trên bản đồ" htmlFor="pb-zone">
            <Select
              className={inputClass}
              id="pb-zone"
              value={String(form.zoneCode)}
              onChange={(e) => set('zoneCode', Number(e.target.value))}
            >
              {Array.from({ length: 10 }, (_, i) => i + 1).map((z) => (
                <option key={z} value={z}>
                  Khu {z}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Mức độ" htmlFor="pb-difficulty">
            <Select
              className={inputClass}
              id="pb-difficulty"
              value={form.difficulty}
              onChange={(e) => set('difficulty', e.target.value as ProblemDifficulty)}
            >
              {(Object.keys(DIFFICULTY_LABEL) as ProblemDifficulty[]).map((d) => (
                <option key={d} value={d}>
                  {DIFFICULTY_LABEL[d]}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            label="Điểm"
            htmlFor="pb-points"
            hint={form.mode === 'LAB' ? 'Bài Lab không tính điểm thi.' : undefined}
          >
            <Select
              className={inputClass}
              id="pb-points"
              value={String(form.points)}
              disabled={form.mode === 'LAB'}
              onChange={(e) => set('points', Number(e.target.value) as ProblemInput['points'])}
            >
              {(form.mode === 'LAB' ? [0] : [6, 10, 18]).map((p) => (
                <option key={p} value={p}>
                  {p} điểm
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Kiểu tương tác" htmlFor="pb-interaction">
            <Select
              className={inputClass}
              id="pb-interaction"
              value={form.interactionType}
              onChange={(e) => set('interactionType', e.target.value as InteractionType)}
            >
              {(Object.keys(INTERACTION_LABEL) as InteractionType[]).map((t) => (
                <option key={t} value={t}>
                  {INTERACTION_LABEL[t]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Số khối tối đa" htmlFor="pb-blocks" hint="Bỏ trống nếu không giới hạn.">
            <input
              id="pb-blocks"
              inputMode="numeric"
              value={form.maxBlocks ?? ''}
              onChange={(e) => {
                const n = Number(e.target.value.replace(/\D/g, ''));
                set('maxBlocks', n >= 1 ? Math.min(n, 500) : null);
              }}
              className={inputClass}
            />
          </Field>
        </div>
        <Field
          label="Mã bài trên máy chấm"
          htmlFor="pb-cody"
          hint="Ví dụ R1_Z03_TURTLE. Chưa có mã thì bài chưa kiểm thử được."
        >
          <input
            id="pb-cody"
            data-testid="problem-cody"
            value={form.codyProblemId}
            onChange={(e) => set('codyProblemId', e.target.value)}
            className={cx(inputClass, 'font-mono')}
            maxLength={100}
          />
        </Field>
        <Field
          label="Lý do"
          htmlFor="pb-reason"
          required
          hint={
            left > 0
              ? `Cần thêm ${left} ký tự. Sửa bài sẽ xóa dấu kiểm thử độc lập.`
              : 'Sửa bài sẽ xóa dấu kiểm thử độc lập.'
          }
        >
          <textarea
            id="pb-reason"
            data-testid="problem-reason"
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className={textareaClass}
          />
        </Field>
        {error && <Notice tone="danger">{error}</Notice>}
      </div>
    </Modal>
  );
}

function ProblemsTab({
  ask,
  version,
  onToast,
  me,
}: {
  ask: Ask;
  version: number;
  onToast: (m: string) => void;
  me: StaffAccount;
}) {
  const [roundNo, setRoundNo] = useState<'1' | '2' | '3'>('1');
  const [mode, setMode] = useState<ProblemMode>('CONTEST');
  const [problems, setProblems] = useState<AdminProblem[] | null>(null);
  const [check, setCheck] = useState<ProblemSetCheck | null>(null);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState<{
    input: ProblemInput;
    isNew: boolean;
  } | null>(null);
  const [localVersion, setLocalVersion] = useState(0);

  useEffect(() => {
    let alive = true;
    adminApi
      .problems(Number(roundNo), mode)
      .then((res) => {
        if (!alive) return;
        setProblems(res.problems);
        setCheck(res.check);
        setError('');
      })
      .catch((err) => alive && setError(errorText(err)));
    return () => {
      alive = false;
    };
  }, [roundNo, mode, version, localVersion]);

  const byOrder = useMemo(() => new Map((problems ?? []).map((p) => [p.order, p])), [problems]);
  const slots = Array.from({ length: MODE_SLOTS[mode] }, (_, i) => i + 1);
  const round = Number(roundNo) as 1 | 2 | 3;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label="Vòng"
          value={roundNo}
          onChange={setRoundNo}
          options={[
            { value: '1', label: 'Vòng 1' },
            { value: '2', label: 'Vòng 2' },
            { value: '3', label: 'Vòng 3' },
          ]}
        />
        <Segmented
          label="Loại đề"
          value={mode}
          onChange={setMode}
          options={(Object.keys(MODE_LABEL) as ProblemMode[]).map((m) => ({
            value: m,
            label: MODE_LABEL[m],
            testId: `problem-mode-${m}`,
          }))}
        />
      </div>

      {error && <Notice tone="danger">{error}</Notice>}
      {check &&
        (check.ready ? (
          <Notice tone="success" title={`${MODE_LABEL[mode]} Vòng ${roundNo} đã sẵn sàng`}>
            Đủ {check.need} bài, đúng cấu trúc và đã kiểm thử độc lập.
          </Notice>
        ) : (
          <Notice tone="warn" title={`${MODE_LABEL[mode]} Vòng ${roundNo} chưa sẵn sàng`}>
            <ul className="list-disc space-y-0.5 pl-5" data-testid="problem-check-issues">
              {check.issues.map((issue) => (
                <li key={issue}>{issue}</li>
              ))}
            </ul>
          </Notice>
        ))}

      <TableCard
        title={`${MODE_LABEL[mode]} · Vòng ${roundNo}`}
        hint={
          <span className="font-mono text-xs tabular-nums text-slate-500">
            {problems?.length ?? 0}/{MODE_SLOTS[mode]} bài
          </span>
        }
      >
        <TableScroll minWidth={900}>
          <thead>
            <tr>
              <th className={thClass}>Bài</th>
              <th className={thClass}>Tên bài</th>
              <th className={thClass}>Phân loại</th>
              <th className={thClass}>Máy chấm</th>
              <th className={thClass}>Kiểm thử độc lập</th>
              <th className={cx(thClass, 'text-right')}>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {slots.map((order) => {
              const p = byOrder.get(order);
              if (!p) {
                return (
                  <tr key={order} className={rowClass()}>
                    <td className={cx(tdClass, 'font-mono tabular-nums text-slate-500')}>{order}</td>
                    <td className={cx(tdClass, 'text-slate-500')} colSpan={4}>
                      Chưa có bài
                    </td>
                    <td className={cx(tdClass, 'text-right')}>
                      <Button
                        size="sm"
                        data-testid={`problem-new-${order}`}
                        onClick={() =>
                          setDraft({
                            input: blankProblem(round, mode, order),
                            isNew: true,
                          })
                        }
                      >
                        <Plus className="h-4 w-4" strokeWidth={1.75} />
                        Soạn
                      </Button>
                    </td>
                  </tr>
                );
              }
              return (
                <tr key={order} className={rowClass()} data-testid={`problem-row-${order}`}>
                  <td className={cx(tdClass, 'font-mono font-semibold tabular-nums text-[#0F2942]')}>{order}</td>
                  <td className={tdClass}>
                    <div className="font-semibold text-[#0F2942]">{p.title}</div>
                    <div className="text-xs text-slate-500">Sửa cuối: {p.updatedBy}</div>
                  </td>
                  <td className={tdClass}>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge tone={p.track === 'UDU' ? 'udu' : 'aiot'}>{p.track === 'UDU' ? 'UDU' : 'AIoT'}</Badge>
                      <Badge>{DIFFICULTY_LABEL[p.difficulty]}</Badge>
                      {p.points > 0 && <Badge tone="navy">{p.points} điểm</Badge>}
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      Khu {p.zoneCode} · {INTERACTION_LABEL[p.interactionType]}
                    </div>
                  </td>
                  <td className={cx(tdClass, 'font-mono text-xs text-slate-600')}>
                    {p.codyProblemId || <span className="text-amber-700">Chưa có mã</span>}
                  </td>
                  <td className={tdClass}>
                    {p.verifiedAt ? (
                      <>
                        <Badge tone="success">Đã kiểm thử</Badge>
                        <div className="mt-1 text-xs text-slate-500">
                          {p.verifiedBy} · {dateTime(p.verifiedAt)}
                        </div>
                      </>
                    ) : (
                      <Badge tone="warn">Chưa kiểm thử</Badge>
                    )}
                  </td>
                  <td className={cx(tdClass, 'text-right')}>
                    <div className="flex flex-wrap justify-end gap-2">
                      {!p.verifiedAt && (
                        <Button
                          size="sm"
                          disabled={p.updatedBy === me.email || !p.codyProblemId}
                          title={
                            p.updatedBy === me.email
                              ? 'Người kiểm thử phải khác người sửa bài lần cuối'
                              : !p.codyProblemId
                                ? 'Bài chưa có mã trên máy chấm'
                                : undefined
                          }
                          data-testid={`problem-verify-${order}`}
                          onClick={() =>
                            ask({
                              title: `Ghi nhận kiểm thử bài ${order}?`,
                              body: (
                                <>
                                  Bạn xác nhận đã tự giải <strong>{p.title}</strong> và qua toàn bộ bộ test trên máy
                                  chấm.
                                </>
                              ),
                              confirmLabel: 'Ghi nhận',
                              run: async (reason) => {
                                await adminApi.verifyProblem(p.id, reason);
                                setLocalVersion((v) => v + 1);
                                return `Đã ghi nhận kiểm thử bài ${order}.`;
                              },
                            })
                          }
                        >
                          <FileCheck2 className="h-4 w-4" strokeWidth={1.75} />
                          Kiểm thử
                        </Button>
                      )}
                      <Button
                        size="sm"
                        data-testid={`problem-edit-${order}`}
                        onClick={() => setDraft({ input: { ...p }, isNew: false })}
                      >
                        <Pencil className="h-4 w-4" strokeWidth={1.75} />
                        Sửa
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        aria-label={`Xóa bài ${order}`}
                        onClick={() =>
                          ask({
                            title: `Xóa bài ${order}?`,
                            body: (
                              <>
                                <strong>{p.title}</strong> sẽ bị gỡ khỏi {MODE_LABEL[mode].toLowerCase()} Vòng {roundNo}
                                . Không hoàn tác được.
                              </>
                            ),
                            confirmLabel: 'Xóa bài',
                            danger: true,
                            run: async (reason) => {
                              await adminApi.deleteProblem(p.id, reason);
                              setLocalVersion((v) => v + 1);
                              return `Đã xóa bài ${order}.`;
                            },
                          })
                        }
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </TableScroll>
      </TableCard>

      <ProblemEditor
        draft={draft?.input ?? null}
        isNew={draft?.isNew ?? true}
        onClose={() => setDraft(null)}
        onSaved={(message) => {
          setDraft(null);
          setLocalVersion((v) => v + 1);
          onToast(message);
        }}
      />
    </div>
  );
}

/* ---------- Nhật ký ---------- */

/* ---------- Minh chứng lan tỏa: Giám khảo duyệt, Điều phối kiểm tra lần 2 ---------- */

const PROOF_STATUS: Record<ProofStatus, { label: string; tone: Tone }> = {
  PENDING: { label: 'Chờ duyệt', tone: 'warn' },
  APPROVED: { label: 'Đã duyệt', tone: 'success' },
  REJECTED: { label: 'Từ chối', tone: 'danger' },
  REVOKED_SECOND_CHECK: { label: 'Đã hủy điểm', tone: 'danger' },
};
type ProofFilter = ProofStatus | 'SECOND' | '';
const PROOF_FILTERS: { value: ProofFilter; label: string }[] = [
  { value: 'PENDING', label: 'Chờ duyệt' },
  { value: 'APPROVED', label: 'Đã duyệt' },
  { value: 'REJECTED', label: 'Từ chối' },
  { value: 'REVOKED_SECOND_CHECK', label: 'Đã hủy điểm' },
  { value: 'SECOND', label: 'Cần kiểm tra lần 2' },
  { value: '', label: 'Tất cả' },
];

function OutreachTab({
  ask,
  version,
  onToast,
  me,
}: {
  ask: Ask;
  version: number;
  onToast: (message: string) => void;
  me: StaffAccount;
}) {
  const [status, setStatus] = useState<ProofFilter>(me.role === 'coordinator' ? 'SECOND' : 'PENDING');
  const [preview, setPreview] = useState<{ url: string; name: string } | null>(null);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ total: number; pageSize: number; proofs: ReviewProof[] } | null>(null);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const [busyId, setBusyId] = useState('');
  const canJudge = me.role === 'judge' || me.role === 'sys_admin';
  const canSecondCheck = me.role === 'coordinator' || me.role === 'sys_admin';

  useEffect(() => {
    let alive = true;
    adminApi
      .outreach(status === 'SECOND' ? { secondCheck: 'PENDING', page } : { status: status || undefined, page })
      .then((res) => {
        if (!alive) return;
        setData(res);
        setError('');
      })
      .catch((err) => alive && setError(errorText(err)));
    return () => {
      alive = false;
    };
  }, [status, page, version, reload]);

  const approve = async (proof: ReviewProof) => {
    setBusyId(proof.id);
    try {
      const res = await adminApi.reviewOutreach(proof.id, 'APPROVE');
      onToast(`Đã duyệt, cộng ${res.pointsAwarded} điểm lan tỏa Vòng ${proof.roundNo} cho ${proof.contestant?.code ?? 'thí sinh'}.`);
      setReload((n) => n + 1);
    } catch (err) {
      setError(errorText(err));
    }
    setBusyId('');
  };

  const openImage = async (proof: ReviewProof) => {
    setBusyId(proof.id);
    try {
      setPreview({ url: await adminApi.proofImage(proof.id), name: proof.imageName || 'Ảnh minh chứng' });
    } catch (err) {
      setError(errorText(err));
    }
    setBusyId('');
  };
  const closeImage = () => {
    if (preview) URL.revokeObjectURL(preview.url);
    setPreview(null);
  };
  const keepPoints = async (proof: ReviewProof) => {
    setBusyId(proof.id);
    try {
      await adminApi.reviewOutreach(proof.id, 'CONFIRM_SECOND_CHECK');
      onToast('Đã kiểm tra lần 2: giữ điểm.');
      setReload((n) => n + 1);
    } catch (err) {
      setError(errorText(err));
    }
    setBusyId('');
  };

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  return (
    <div className="space-y-5">
      {error && <Notice tone="danger">{error}</Notice>}
      <Notice tone="info">
        Mở đường dẫn để kiểm tra bài còn công khai và có Mã dự thi, rồi đối chiếu với ảnh thí sinh nộp. Ảnh trùng đã bị chặn
        ngay lúc nộp. Cứ 10 bài được duyệt thì khoảng 1 bài được chọn ngẫu nhiên vào hàng “Cần kiểm tra lần 2” của Điều phối.
      </Notice>
      <Modal
        open={Boolean(preview)}
        title={preview?.name ?? ''}
        onClose={closeImage}
        testId="outreach-image-modal"
        footer={
          <Button onClick={closeImage} autoFocus data-testid="outreach-image-close">
            Đóng
          </Button>
        }
      >
        {preview && (
          // Ảnh lấy từ máy chủ bằng phiên Ban Tổ chức nên dùng thẻ img với đường dẫn tạm.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview.url} alt={`Ảnh minh chứng ${preview.name}`} className="mx-auto max-h-[70vh] w-auto rounded-lg" />
        )}
      </Modal>
      <TableCard
        title="Minh chứng lan tỏa"
        hint={
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs tabular-nums text-slate-500">{data?.total ?? 0} minh chứng</span>
            <Select
              className={cx(inputClass, 'h-9 !w-40')}
              aria-label="Lọc theo trạng thái"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as ProofFilter);
                setPage(1);
              }}
            >
              {PROOF_FILTERS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </Select>
          </div>
        }
        footer={
          pages > 1 ? (
            <div className="flex items-center justify-between gap-3 text-xs text-slate-500">
              <span className="font-mono tabular-nums">
                Trang {page}/{pages}
              </span>
              <div className="flex gap-2">
                <Button size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                  Trước
                </Button>
                <Button size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>
                  Sau
                </Button>
              </div>
            </div>
          ) : undefined
        }
      >
        <TableScroll minWidth={920}>
          <thead>
            <tr>
              <th className={thClass}>Thí sinh</th>
              <th className={thClass}>Vòng, loại</th>
              <th className={thClass}>Bài viết</th>
              <th className={thClass}>Trạng thái</th>
              <th className={cx(thClass, 'text-right')}>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {data && data.proofs.length === 0 ? (
              <tr className="border-t border-slate-100">
                <td colSpan={5}>
                  <EmptyState
                    icon={<Inbox className="h-6 w-6" strokeWidth={1.75} />}
                    title={
                      status === 'PENDING'
                        ? 'Không còn minh chứng nào chờ duyệt'
                        : status === 'SECOND'
                          ? 'Không có bài nào cần kiểm tra lần 2'
                          : 'Chưa có minh chứng nào'
                    }
                    description="Minh chứng thí sinh nộp ở trang Bảng xếp hạng, mục Lan tỏa, sẽ xuất hiện ở đây."
                  />
                </td>
              </tr>
            ) : (
              data?.proofs.map((proof) => (
                <tr key={proof.id} className={rowClass()} data-testid="outreach-row">
                  <td className={tdClass}>
                    <div className="font-mono text-xs text-slate-700">{proof.contestant?.code ?? 'Hồ sơ đã xóa'}</div>
                    <div className="text-xs text-slate-500">
                      {proof.contestant ? `@${proof.contestant.nickname} · ${proof.contestant.schoolName}` : ''}
                    </div>
                  </td>
                  <td className={cx(tdClass, 'whitespace-nowrap')}>
                    <div>Vòng {proof.roundNo}</div>
                    <div className="text-xs text-slate-500">
                      {proof.proofType === 'SHARE_5' ? 'Chia sẻ (5 điểm)' : 'Góc nhìn (10 điểm)'}
                    </div>
                  </td>
                  <td className={cx(tdClass, 'max-w-[26rem]')}>
                    <a
                      href={proof.publicUrl}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="break-all text-sky-700 underline underline-offset-2"
                    >
                      {proof.publicUrl}
                    </a>
                    <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-slate-600">{proof.contentText}</p>
                    <p className="mt-1 font-mono text-[11px] text-slate-500">
                      {proof.hasImage ? `Ảnh: ${proof.imageName || 'không tên'}` : 'Chưa có ảnh trên máy chủ'} · nộp{' '}
                      {dateTime(proof.submittedAt)}
                    </p>
                    {proof.hasImage && (
                      <Button
                        size="sm"
                        className="mt-2"
                        disabled={busyId === proof.id}
                        data-testid={`outreach-image-${proof.id}`}
                        onClick={() => openImage(proof)}
                      >
                        Xem ảnh
                      </Button>
                    )}
                  </td>
                  <td className={tdClass}>
                    <Badge tone={PROOF_STATUS[proof.status].tone}>{PROOF_STATUS[proof.status].label}</Badge>
                    {proof.status !== 'PENDING' && (
                      <p className="mt-1 max-w-[14rem] text-xs text-slate-500">
                        {proof.status === 'APPROVED' ? `+${proof.pointsAwarded} điểm` : proof.reviewNote}
                      </p>
                    )}
                    {proof.status === 'APPROVED' && proof.sampled && !proof.secondCheckedBy && (
                      <div className="mt-1">
                        <Badge tone="warn">Mẫu kiểm tra lần 2</Badge>
                      </div>
                    )}
                    {proof.status === 'APPROVED' && proof.secondCheckedBy && (
                      <p className="mt-1 text-xs text-slate-500">Đã kiểm tra lần 2</p>
                    )}
                  </td>
                  <td className={cx(tdClass, 'text-right')}>
                    <div className="flex flex-wrap justify-end gap-2">
                      {proof.status === 'PENDING' && canJudge && (
                        <>
                          <Button
                            size="sm"
                            variant="primary"
                            disabled={busyId === proof.id}
                            data-testid={`outreach-approve-${proof.id}`}
                            onClick={() => approve(proof)}
                          >
                            Duyệt
                          </Button>
                          <Button
                            size="sm"
                            data-testid={`outreach-reject-${proof.id}`}
                            onClick={() =>
                              ask({
                                title: 'Từ chối minh chứng này?',
                                body: 'Thí sinh sẽ thấy lý do bạn ghi. Minh chứng bị từ chối không được cộng điểm.',
                                confirmLabel: 'Từ chối',
                                danger: true,
                                run: async (reason) => {
                                  await adminApi.reviewOutreach(proof.id, 'REJECT', reason);
                                  return 'Đã từ chối minh chứng.';
                                },
                              })
                            }
                          >
                            Từ chối
                          </Button>
                        </>
                      )}
                      {proof.status === 'APPROVED' && canSecondCheck && !proof.secondCheckedBy && (
                        <Button
                          size="sm"
                          variant="primary"
                          disabled={busyId === proof.id}
                          data-testid={`outreach-keep-${proof.id}`}
                          onClick={() => keepPoints(proof)}
                        >
                          Kiểm tra lần 2: giữ điểm
                        </Button>
                      )}
                      {proof.status === 'APPROVED' && canSecondCheck && (
                        <Button
                          size="sm"
                          data-testid={`outreach-revoke-${proof.id}`}
                          onClick={() =>
                            ask({
                              title: 'Hủy điểm sau khi kiểm tra lần 2?',
                              body: `Dùng khi bài viết đã bị gỡ hoặc ẩn. Thí sinh mất ${proof.pointsAwarded} điểm lan tỏa của Vòng ${proof.roundNo}; Bảng Vòng tính lại ngay.`,
                              confirmLabel: 'Hủy điểm',
                              danger: true,
                              run: async (reason) => {
                                await adminApi.reviewOutreach(proof.id, 'REVOKE_SECOND_CHECK', reason);
                                return 'Đã hủy điểm minh chứng.';
                              },
                            })
                          }
                        >
                          Kiểm tra lần 2: hủy điểm
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </TableScroll>
      </TableCard>
    </div>
  );
}

function AuditTab({ version }: { version: number }) {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{
    total: number;
    pageSize: number;
    logs: AuditEntry[];
  } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    const timer = window.setTimeout(() => {
      adminApi
        .auditLogs({ q, page })
        .then((res) => {
          if (!alive) return;
          setData(res);
          setError('');
        })
        .catch((err) => alive && setError(errorText(err)));
    }, 250);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [q, page, version]);

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  return (
    <div className="space-y-5">
      {error && <Notice tone="danger">{error}</Notice>}
      <TableCard
        title="Nhật ký hệ thống"
        hint={
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs tabular-nums text-slate-500">{data?.total ?? 0} bản ghi</span>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                strokeWidth={1.75}
              />
              <input
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(1);
                }}
                className={cx(inputClass, 'h-9 w-48 pl-9')}
                placeholder="Tìm trong nhật ký"
                aria-label="Tìm trong nhật ký"
              />
            </div>
          </div>
        }
        footer={
          pages > 1 ? (
            <div className="flex items-center justify-between gap-3 text-xs text-slate-500">
              <span className="font-mono tabular-nums">
                Trang {page}/{pages}
              </span>
              <div className="flex gap-2">
                <Button size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                  Trước
                </Button>
                <Button size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>
                  Sau
                </Button>
              </div>
            </div>
          ) : undefined
        }
      >
        <TableScroll minWidth={860}>
          <thead>
            <tr>
              <th className={thClass}>Thời gian</th>
              <th className={thClass}>Người thực hiện</th>
              <th className={thClass}>Việc đã làm</th>
              <th className={thClass}>Đối tượng</th>
              <th className={thClass}>Lý do</th>
            </tr>
          </thead>
          <tbody>
            {data && data.logs.length === 0 ? (
              <tr className="border-t border-slate-100">
                <td colSpan={5}>
                  <EmptyState
                    icon={<SearchX className="h-6 w-6" strokeWidth={1.75} />}
                    title={q ? 'Không có bản ghi nào khớp' : 'Nhật ký đang trống'}
                    description={
                      q ? 'Thử từ khóa khác.' : 'Mọi thao tác quản trị sẽ được ghi ở đây và không sửa, không xóa được.'
                    }
                  />
                </td>
              </tr>
            ) : (
              data?.logs.map((log) => (
                <tr key={log.id} className={rowClass()} data-testid="audit-row">
                  <td className={cx(tdClass, 'whitespace-nowrap font-mono text-xs text-slate-600')}>
                    {dateTime(log.at)}
                  </td>
                  <td className={tdClass}>
                    <div className="break-all text-slate-700">{log.actorEmail}</div>
                    <div className="text-xs text-slate-500">
                      {ROLE_LABEL[log.actorRole as StaffRole] ?? log.actorRole}
                    </div>
                  </td>
                  <td className={tdClass}>
                    <Badge>{ACTION_LABEL[log.action] ?? log.action}</Badge>
                  </td>
                  <td className={cx(tdClass, 'font-mono text-xs text-slate-600')}>
                    {log.targetType === 'round' ? `Vòng ${log.targetId}` : log.targetId}
                  </td>
                  <td className={cx(tdClass, 'max-w-[28rem] text-slate-700')}>{log.reason}</td>
                </tr>
              ))
            )}
          </tbody>
        </TableScroll>
      </TableCard>
    </div>
  );
}

/* ---------- Khung trang ---------- */

export const StaffConsolePage: React.FC = () => {
  const { state } = useArena();
  const [me, setMe] = useState<StaffAccount | null>(null);
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [rounds, setRounds] = useState<ServerRound[]>([]);
  const [tab, setTab] = useState<TabKey>('arena');
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);
  const signedIn = state.role === 'admin' && Boolean(getStaffToken());

  const refresh = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    if (!signedIn) return;
    let alive = true;
    Promise.all([api.staffMe(), adminApi.overview(), api.rounds()])
      .then(([who, counts, schedule]) => {
        if (!alive) return;
        setMe(who.staff);
        setOverview(counts);
        setRounds(schedule.rounds);
        applyServerRounds(schedule.rounds);
        setError('');
      })
      .catch((err) => alive && setError(errorText(err)));
    return () => {
      alive = false;
    };
  }, [signedIn, version]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  if (!signedIn) {
    return (
      <Page>
        <PageHeader title="Ban Tổ chức" />
        <Card className="mx-auto max-w-xl">
          <EmptyState
            icon={<Lock className="h-6 w-6" strokeWidth={1.75} />}
            title="Trang này dành cho Ban Tổ chức"
            description="Bạn cần đăng nhập bằng tài khoản Ban Tổ chức để mở phần điều hành, thí sinh, ngân hàng đề và nhật ký."
            action={
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Link href="/dang-nhap" data-testid="admin-login-link" className={buttonClass('primary')}>
                  Đăng nhập
                </Link>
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

  const tabs = me ? TABS.filter((t) => t.roles.includes(me.role)) : [];
  const active = tabs.some((t) => t.key === tab) ? tab : 'arena';

  return (
    <Page className="fx-rise">
      <PageHeader
        title="Ban Tổ chức"
        description="Điều hành đêm thi, quản lý thí sinh, soạn ngân hàng đề và xem nhật ký. Thao tác nào cũng phải ghi lý do và được lưu lại."
        actions={
          <>
            {me && (
              <Badge tone="navy" className="whitespace-nowrap">
                {ROLE_LABEL[me.role]}
              </Badge>
            )}
            <Button size="sm" onClick={refresh} data-testid="staff-refresh">
              <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
              Tải lại
            </Button>
          </>
        }
      />

      {error && (
        <Notice tone="danger" icon={<ShieldAlert className="h-5 w-5" strokeWidth={1.75} />}>
          {error}
        </Notice>
      )}
      {toast && (
        <Notice tone="success" icon={<CheckCircle2 className="h-5 w-5" strokeWidth={1.75} />}>
          <span data-testid="staff-toast" role="status">
            {toast}
          </span>
        </Notice>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Thí sinh đã đăng ký" value={String(overview?.contestants ?? 0)} />
        <Stat
          label="Phiếu phụ huynh chờ duyệt"
          value={String(overview?.pendingConsents ?? 0)}
          hint="Hồ sơ quá 7 ngày sẽ bị xóa"
        />
        <Stat label="Trường chờ gộp" value={String(overview?.pendingSchools ?? 0)} />
        <Stat label="Bài trong ngân hàng đề" value={`${overview?.problems ?? 0}/105`} hint="35 bài mỗi vòng" />
      </div>

      {me && tabs.length > 1 && (
        <Segmented
          label="Phần quản trị"
          value={active}
          onChange={setTab}
          options={tabs.map((t) => ({
            value: t.key,
            label: t.label,
            testId: `staff-tab-${t.key}`,
          }))}
        />
      )}

      {me && active === 'arena' && <ArenaTab rounds={rounds} canControl={me.role === 'sys_admin'} ask={setPending} />}
      {me && active === 'contestants' && <ContestantsTab ask={setPending} version={version} />}
      {me && active === 'problems' && <ProblemsTab ask={setPending} version={version} onToast={setToast} me={me} />}
      {me && active === 'outreach' && <OutreachTab ask={setPending} version={version} onToast={setToast} me={me} />}
      {me && active === 'results' && <ResultsTab ask={setPending} version={version} onToast={setToast} me={me} />}
      {me && active === 'system' && <SystemTab ask={setPending} version={version} />}
      {me && active === 'audit' && <AuditTab version={version} />}

      <ReasonModal
        action={pending}
        onClose={() => setPending(null)}
        onDone={(message) => {
          setPending(null);
          setToast(message);
          refresh();
        }}
      />
    </Page>
  );
};
