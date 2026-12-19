'use client';

import React, { useEffect, useState } from 'react';
import { Award, Download, Inbox, KeyRound } from 'lucide-react';
import {
  ApiError,
  adminApi,
  api,
  type BoardScope,
  type ExportKind,
  type PublicationState,
  type ReviewAppeal,
  type StaffAccount,
} from '../../api/client';
import { Badge, Button, Card, CardTitle, EmptyState, Field, Notice, cx, inputClass } from '../../ui';
import { Select } from '@/components/Select';

interface PendingAction {
  title: string;
  body: React.ReactNode;
  confirmLabel: string;
  danger?: boolean;
  run: (reason: string) => Promise<string>;
}

const SCOPES: { scope: BoardScope; label: string }[] = [
  { scope: 'ROUND_1', label: 'Bảng Vòng 1' },
  { scope: 'ROUND_2', label: 'Bảng Vòng 2' },
  { scope: 'ROUND_3', label: 'Bảng Vòng 3' },
  { scope: 'SEASON', label: 'Bảng Tổng mùa' },
  { scope: 'SCHOOL', label: 'Bảng Tập thể trường' },
];
const CATEGORY: Record<ReviewAppeal['category'], string> = {
  SCORE: 'Điểm bài thi',
  SHARE: 'Điểm lan tỏa',
  TECHNICAL: 'Sự cố kỹ thuật',
  DISCIPLINE: 'Kỷ luật',
};
const APPEAL_FILTERS = [
  { value: 'OPEN', label: 'Chờ xử lý' },
  { value: 'RESOLVED', label: 'Đã giải quyết' },
  { value: 'REJECTED', label: 'Không chấp nhận' },
  { value: '', label: 'Tất cả' },
];
const EXPORTS: { kind: ExportKind; label: string; hint: string; roles: StaffAccount['role'][] }[] = [
  { kind: 'leaderboard', label: 'Bảng xếp hạng', hint: 'Điểm Code, lan tỏa, phạt từng vòng', roles: ['coordinator', 'sys_admin'] },
  { kind: 'outreach', label: 'Minh chứng lan tỏa', hint: 'Đường dẫn, trạng thái, người duyệt', roles: ['coordinator', 'sys_admin'] },
  { kind: 'lucky-draw', label: 'Danh sách quay số', hint: 'Thí sinh đủ 15/15 mảnh manh mối', roles: ['coordinator', 'sys_admin'] },
  { kind: 'audit', label: 'Nhật ký thao tác', hint: 'Toàn bộ thao tác của Ban Tổ chức', roles: ['sys_admin'] },
];

const errorText = (err: unknown) => (err instanceof ApiError ? err.message : 'Có lỗi chưa rõ nguyên nhân. Bạn thử lại.');
const when = (iso: string) =>
  new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(iso));

/** Công bố bảng xếp hạng, xử lý khiếu nại, cấp mã Zalo thủ công và xuất tệp. */
export function ResultsTab({
  ask,
  version,
  onToast,
  me,
}: {
  ask: (action: PendingAction) => void;
  version: number;
  onToast: (message: string) => void;
  me: StaffAccount;
}) {
  const [pub, setPub] = useState<Partial<PublicationState>>({});
  const [status, setStatus] = useState('OPEN');
  const [appeals, setAppeals] = useState<{ total: number; appeals: ReviewAppeal[] } | null>(null);
  const [error, setError] = useState('');
  const [phone, setPhone] = useState('');
  const [issued, setIssued] = useState<{ phone: string; code: string } | null>(null);
  const [exporting, setExporting] = useState('');
  const [certTotal, setCertTotal] = useState<number | null>(null);
  const isAdmin = me.role === 'sys_admin';

  useEffect(() => {
    let alive = true;
    Promise.all([api.publication(), adminApi.appeals({ status: status || undefined }), adminApi.certificateCount()])
      .then(([p, a, c]) => {
        if (!alive) return;
        setPub(p.state);
        setAppeals(a);
        setCertTotal(c.total);
        setError('');
      })
      .catch((err) => alive && setError(errorText(err)));
    return () => {
      alive = false;
    };
  }, [status, version]);

  const publish = (scope: BoardScope, label: string, official: boolean) =>
    ask({
      title: official ? `Công bố chính thức ${label}?` : `Công bố tạm thời ${label}?`,
      body: official
        ? 'Kết quả được chốt tại thời điểm này để trao giải và không công bố lại được. Chỉ làm khi đã hết 48 giờ và không còn khiếu nại nào đang mở.'
        : 'Thí sinh sẽ thấy bảng ở trạng thái Tạm thời và có 48 giờ để gửi khiếu nại. Công bố lại sẽ tính lại 48 giờ.',
      confirmLabel: official ? 'Công bố chính thức' : 'Công bố tạm thời',
      danger: official,
      run: async (reason) => {
        await adminApi.publish(scope, official ? 'OFFICIAL' : 'PROVISIONAL', reason);
        return official ? `${label} đã công bố chính thức.` : `${label} đã công bố tạm thời, nhận khiếu nại trong 48 giờ.`;
      },
    });

  const resolve = (appeal: ReviewAppeal, accept: boolean) =>
    ask({
      title: accept ? 'Ghi nhận đã giải quyết khiếu nại?' : 'Không chấp nhận khiếu nại?',
      body: (
        <>
          {appeal.contestant?.code} · Vòng {appeal.roundNo} · {CATEGORY[appeal.category]}. Nội dung bạn ghi ở ô Lý do sẽ
          được gửi cho thí sinh làm câu trả lời.
        </>
      ),
      confirmLabel: accept ? 'Đã giải quyết' : 'Không chấp nhận',
      danger: !accept,
      run: async (reason) => {
        await adminApi.resolveAppeal(appeal.id, accept ? 'RESOLVED' : 'REJECTED', reason);
        return accept ? 'Đã ghi nhận giải quyết khiếu nại.' : 'Đã trả lời không chấp nhận khiếu nại.';
      },
    });

  const issue = () =>
    ask({
      title: 'Cấp mã xác thực thủ công?',
      body: `Dùng khi thí sinh không nhận được mã qua Zalo. Mã cho số ${phone} có hiệu lực 15 phút và dùng được một lần; bạn gửi mã cho thí sinh qua Zalo OA của cuộc thi.`,
      confirmLabel: 'Cấp mã',
      run: async (reason) => {
        const res = await adminApi.manualZaloCode(phone, reason);
        setIssued({ phone, code: res.code });
        setPhone('');
        return 'Đã cấp mã. Mã chỉ hiện một lần ở bên dưới.';
      },
    });

  const issueCerts = () =>
    ask({
      title: 'Cấp giấy chứng nhận?',
      body: 'Cấp cho mọi thí sinh dự từ 2 đêm thi theo Bảng Tổng mùa đã công bố chính thức; 11 hạng đầu nhận danh hiệu giải Toàn mùa. Ai đã có chứng nhận thì giữ nguyên mã. Chứng nhận đã cấp không thu hồi được ở đây.',
      confirmLabel: 'Cấp chứng nhận',
      run: async (reason) => {
        const res = await adminApi.issueCertificates(reason);
        return res.issued > 0
          ? `Đã cấp ${res.issued} chứng nhận mới, tổng cộng ${res.total}.`
          : `Không có ai cần cấp thêm. Đang có ${res.total} chứng nhận.`;
      },
    });

  const download = async (kind: ExportKind) => {
    setExporting(kind);
    try {
      await adminApi.exportCsv(kind);
      onToast('Đã tải tệp CSV. Lần xuất này được ghi vào nhật ký.');
    } catch (err) {
      setError(errorText(err));
    }
    setExporting('');
  };

  return (
    <div className="space-y-5">
      {error && <Notice tone="danger">{error}</Notice>}

      <Card>
        <CardTitle hint="Tạm thời → 48 giờ khiếu nại → Chính thức">Công bố bảng xếp hạng</CardTitle>
        <ul className="mt-3 divide-y divide-slate-100">
          {SCOPES.map(({ scope, label }) => {
            const p = pub[scope];
            return (
              <li
                key={scope}
                data-testid={`publish-row-${scope}`}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0F2942]">{label}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {!p
                      ? 'Chưa công bố. Thí sinh vẫn thấy điểm cập nhật theo bài nộp.'
                      : p.status === 'OFFICIAL'
                        ? `Công bố chính thức lúc ${when(p.publishedAt)}`
                        : `Công bố tạm thời lúc ${when(p.publishedAt)}${p.appealDeadlineAt ? `, nhận khiếu nại tới ${when(p.appealDeadlineAt)}` : ''}`}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={!p ? 'neutral' : p.status === 'OFFICIAL' ? 'success' : 'warn'}>
                    {!p ? 'Chưa công bố' : p.status === 'OFFICIAL' ? 'Chính thức' : 'Tạm thời'}
                  </Badge>
                  {p?.status !== 'OFFICIAL' && (
                    <Button size="sm" data-testid={`publish-provisional-${scope}`} onClick={() => publish(scope, label, false)}>
                      {p ? 'Công bố tạm thời lại' : 'Công bố tạm thời'}
                    </Button>
                  )}
                  {isAdmin && p?.status === 'PROVISIONAL' && (
                    <Button
                      size="sm"
                      variant="primary"
                      data-testid={`publish-official-${scope}`}
                      onClick={() => publish(scope, label, true)}
                    >
                      Công bố chính thức
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <CardTitle>Giấy chứng nhận</CardTitle>
            <p className="mt-1 text-sm leading-relaxed text-slate-600" data-testid="cert-count">
              Đã cấp {certTotal ?? 0} chứng nhận.{' '}
              {pub.SEASON?.status === 'OFFICIAL'
                ? 'Bảng Tổng mùa đã chính thức, có thể cấp.'
                : 'Cấp được sau khi Bảng Tổng mùa công bố chính thức.'}
            </p>
          </div>
          {isAdmin && (
            <Button data-testid="cert-issue" disabled={pub.SEASON?.status !== 'OFFICIAL'} onClick={issueCerts}>
              <Award className="h-4 w-4" strokeWidth={1.75} />
              Cấp chứng nhận
            </Button>
          )}
        </div>
      </Card>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle>Khiếu nại của thí sinh</CardTitle>
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs tabular-nums text-slate-500">{appeals?.total ?? 0} phiếu</span>
            <Select
              className={cx(inputClass, 'h-9 !w-44')}
              aria-label="Lọc khiếu nại theo trạng thái"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              {APPEAL_FILTERS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </Select>
          </div>
        </div>
        {appeals && appeals.appeals.length === 0 ? (
          <EmptyState
            icon={<Inbox className="h-6 w-6" strokeWidth={1.75} />}
            title={status === 'OPEN' ? 'Không có khiếu nại nào chờ xử lý' : 'Chưa có khiếu nại nào'}
            description="Thí sinh gửi khiếu nại ở trang Bảng xếp hạng trong 48 giờ sau khi bảng được công bố tạm thời."
          />
        ) : (
          <ul className="mt-3 divide-y divide-slate-100">
            {appeals?.appeals.map((a) => (
              <li key={a.id} data-testid="appeal-row" className="space-y-2 py-3 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[#0F2942]">
                    <span className="font-mono">{a.contestant?.code ?? 'Đã xóa hồ sơ'}</span>
                    {a.contestant ? ` · @${a.contestant.nickname}` : ''} · Vòng {a.roundNo} · {CATEGORY[a.category]}
                  </p>
                  <Badge tone={a.status === 'OPEN' ? 'warn' : a.status === 'RESOLVED' ? 'success' : 'danger'}>
                    {a.status === 'OPEN' ? 'Chờ xử lý' : a.status === 'RESOLVED' ? 'Đã giải quyết' : 'Không chấp nhận'}
                  </Badge>
                </div>
                <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-700">{a.description}</p>
                <p className="font-mono text-xs text-slate-500">Gửi lúc {when(a.createdAt)}</p>
                {a.status !== 'OPEN' && (
                  <p className="text-xs leading-relaxed text-slate-600">
                    Trả lời ({a.handledBy}): {a.resolutionNote}
                  </p>
                )}
                {a.status === 'OPEN' && (
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="primary" data-testid={`appeal-resolve-${a.id}`} onClick={() => resolve(a, true)}>
                      Đã giải quyết
                    </Button>
                    <Button size="sm" data-testid={`appeal-reject-${a.id}`} onClick={() => resolve(a, false)}>
                      Không chấp nhận
                    </Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        <Card>
          <CardTitle>Cấp mã xác thực thủ công</CardTitle>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Thí sinh không nhận được mã qua Zalo thì nhắn Zalo OA. Bạn đối chiếu rồi cấp một mã dùng một lần cho số đó.
          </p>
          <div className="mt-4 flex flex-wrap items-end gap-3">
            <div className="min-w-0 flex-1">
              <Field label="Số điện thoại Zalo" htmlFor="manual-phone">
                <input
                  id="manual-phone"
                  data-testid="manual-phone"
                  inputMode="numeric"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/[^\d+ ]/g, '').slice(0, 14))}
                  placeholder="09xx xxx xxx"
                  className={inputClass}
                />
              </Field>
            </div>
            <Button data-testid="manual-issue" disabled={phone.replace(/\D/g, '').length < 10} onClick={issue}>
              <KeyRound className="h-4 w-4" strokeWidth={1.75} />
              Cấp mã
            </Button>
          </div>
          {issued && (
            <Notice tone="success" className="mt-4" title={`Mã cho số ${issued.phone}`}>
              <span data-testid="manual-code" className="font-mono text-lg font-bold tracking-[0.3em]">
                {issued.code}
              </span>
              <span className="mt-1 block">Hiệu lực 15 phút. Mã không hiện lại sau khi bạn rời trang này.</span>
            </Notice>
          )}
        </Card>

        <Card>
          <CardTitle hint="Mỗi lần xuất được ghi vào nhật ký">Xuất dữ liệu CSV</CardTitle>
          <ul className="mt-3 divide-y divide-slate-100">
            {EXPORTS.filter((e) => e.roles.includes(me.role)).map((e) => (
              <li key={e.kind} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0F2942]">{e.label}</p>
                  <p className="text-xs text-slate-500">{e.hint}</p>
                </div>
                <Button size="sm" data-testid={`export-${e.kind}`} disabled={exporting === e.kind} onClick={() => download(e.kind)}>
                  <Download className="h-4 w-4" strokeWidth={1.75} />
                  Tải CSV
                </Button>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs leading-relaxed text-slate-500">
            Tệp không chứa số điện thoại, email hay ngày sinh của thí sinh.
          </p>
        </Card>
      </div>
    </div>
  );
}
