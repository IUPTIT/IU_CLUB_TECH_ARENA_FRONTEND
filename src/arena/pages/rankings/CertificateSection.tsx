'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Download, FileSearch, ShieldCheck } from 'lucide-react';
import { ApiError, api, apiEnabled, getSessionToken, type ServerCertificate } from '../../api/client';
import { getHonorRank } from '../../utils/scoring';
import { certificateUrl, downloadCertificatePdf } from '../../utils/certificatePdf';
import { Badge, Button, Card, CardTitle, EmptyState, Field, Notice, cx, inputClass } from '../../ui';

const CERT_FORMAT = /^RIPT-2027-[A-Z0-9]{6}$/;
const day = (iso: string) =>
  new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric' }).format(
    new Date(iso),
  );

/** Mã QR thật, dẫn về đúng cổng tra cứu này kèm mã chứng nhận. */
function CertQr({ certId }: { certId: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    QRCode.toCanvas(ref.current, certificateUrl(certId), {
      width: 112,
      margin: 1,
      color: { dark: '#0f2942', light: '#ffffff' },
    }).catch(() => undefined);
  }, [certId]);
  return <canvas ref={ref} role="img" aria-label={`Mã QR của chứng nhận ${certId}`} className="h-28 w-28 rounded-lg bg-white" />;
}

function CertificateCard({ cert, own }: { cert: ServerCertificate; own?: boolean }) {
  const [busy, setBusy] = useState(false);
  const download = async () => {
    setBusy(true);
    await downloadCertificatePdf(cert).catch(() => undefined);
    setBusy(false);
  };
  return (
    <Card data-testid={own ? 'cert-own-card' : 'cert-verified-card'} className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500">Viện Khoa học Kỹ thuật Bưu điện (RIPT) – PTIT</p>
          <h2 className="mt-1 text-lg font-bold text-[#0F2942]">
            {own ? 'Chứng nhận của bạn' : 'Chứng nhận thành tích điện tử'}
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">Cuộc thi RIPT Tech Arena 2026–2027 · “Giải cứu Trường Thông Minh”</p>
        </div>
        <Badge tone="success">
          <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
          Chứng nhận hợp lệ
        </Badge>
      </div>

      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-3">
          <div>
            <p className="text-xs text-slate-500">Cấp cho</p>
            <p className="break-words text-xl font-bold tracking-[-0.02em] text-[#0F2942] sm:text-2xl">{cert.fullName}</p>
            <p className="mt-1 text-sm text-slate-700">
              {cert.schoolName} · {cert.gradeClass}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Danh hiệu</p>
            <p className="text-base font-bold text-[#0F2942]">{cert.awardTitle}</p>
          </div>
          <dl className="grid grid-cols-3 gap-3 border-t border-slate-100 pt-3 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Điểm toàn mùa</dt>
              <dd className="font-mono font-semibold tabular-nums text-[#0F2942]">{cert.seasonScore}/300</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Bậc</dt>
              <dd className="font-semibold text-[#0F2942]">{getHonorRank(cert.seasonScore)}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Số vòng dự</dt>
              <dd className="font-mono font-semibold tabular-nums text-[#0F2942]">{cert.roundsCount}</dd>
            </div>
          </dl>
        </div>

        <div className="flex shrink-0 items-center gap-3 sm:flex-col sm:items-end">
          <CertQr certId={cert.certId} />
          <div className="font-mono text-xs tabular-nums text-slate-500 sm:text-right">
            <div data-testid="cert-id">{cert.certId}</div>
            <div>Cấp ngày {day(cert.issuedAt)}</div>
          </div>
        </div>
      </div>

      <Button variant={own ? 'primary' : 'outline'} disabled={busy} onClick={download} data-testid="cert-download">
        <Download className="h-4 w-4" strokeWidth={1.75} />
        {busy ? 'Đang tạo tệp…' : 'Tải bản PDF'}
      </Button>
    </Card>
  );
}

export const CertificateSection: React.FC = () => {
  const [query, setQuery] = useState('');
  const [searched, setSearched] = useState('');
  const [found, setFound] = useState<ServerCertificate | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [mine, setMine] = useState<ServerCertificate | null>(null);

  const lookup = useCallback(async (raw: string) => {
    const certId = raw.trim().toUpperCase();
    if (!certId) return;
    setSearched(certId);
    setFound(null);
    setError('');
    // Sai dạng mã thì chắc chắn không có, khỏi hỏi máy chủ.
    if (!apiEnabled || !CERT_FORMAT.test(certId)) return;
    setBusy(true);
    try {
      setFound((await api.verifyCertificate(certId)).certificate);
    } catch (err) {
      if (!(err instanceof ApiError && err.status === 404)) {
        setError(err instanceof ApiError ? err.message : 'Không tra cứu được. Bạn thử lại.');
      }
    }
    setBusy(false);
  }, []);

  useEffect(() => {
    // Mã QR trên chứng nhận dẫn về đây kèm ?cert=...
    const fromLink = new URLSearchParams(window.location.search).get('cert');
    if (fromLink) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setQuery(fromLink.toUpperCase());
      void lookup(fromLink);
    }
    if (apiEnabled && getSessionToken()) {
      api
        .myCertificate()
        .then(({ certificate }) => setMine(certificate))
        .catch(() => undefined);
    }
  }, [lookup]);

  const trimmed = query.trim();
  const wrongFormat = trimmed.length > 0 && !/^RIPT-2027-/i.test(trimmed);

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
      <Card className="min-w-0 lg:col-span-5">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void lookup(query);
          }}
        >
          <CardTitle>Tra cứu chứng nhận</CardTitle>
          <p className="text-sm leading-relaxed text-slate-600">
            Nhập mã in trên chứng nhận điện tử của Viện Khoa học Kỹ thuật Bưu điện (RIPT) hoặc quét mã QR trên đó. Kết
            quả không hiện số điện thoại, email hay ngày sinh.
          </p>

          <Field
            label="Mã chứng nhận"
            htmlFor="cert-id-input"
            hint="Mã có dạng RIPT-2027-XXXXXX."
            error={wrongFormat ? 'Mã chứng nhận bắt đầu bằng RIPT-2027-.' : null}
          >
            <input
              id="cert-id-input"
              data-testid="cert-search-input"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className={cx(inputClass, 'font-mono uppercase')}
              placeholder="RIPT-2027-XXXXXX"
              autoComplete="off"
              spellCheck={false}
              maxLength={24}
            />
          </Field>
          {error && <Notice tone="danger">{error}</Notice>}
          <Button type="submit" variant="primary" disabled={busy || !trimmed} data-testid="cert-search-btn">
            {busy ? 'Đang tra cứu…' : 'Tra cứu'}
          </Button>
        </form>
      </Card>

      <div className="min-w-0 space-y-5 lg:col-span-7">
        {mine && mine.certId !== found?.certId && <CertificateCard cert={mine} own />}
        {found ? (
          <CertificateCard cert={found} />
        ) : (
          <Card>
            <div data-testid="cert-empty">
              <EmptyState
                icon={<FileSearch className="h-6 w-6" strokeWidth={1.75} />}
                title={searched && !busy ? 'Mã chứng nhận không tồn tại' : 'Nhập mã để tra cứu'}
                description={
                  searched && !busy
                    ? `Không có chứng nhận nào mang mã ${searched}. Bạn kiểm tra lại từng ký tự trên chứng nhận.`
                    : 'Chứng nhận được cấp sau khi Bảng Tổng mùa công bố chính thức, cho thí sinh dự từ 2 đêm thi và thí sinh đạt giải.'
                }
              />
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};
