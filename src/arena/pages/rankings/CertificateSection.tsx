'use client';

import React, { useMemo, useState } from 'react';
import { FileSearch, ShieldCheck } from 'lucide-react';
import { CERT_RECORDS } from '../../data/mockContestData';
import { Badge, Button, Card, CardTitle, EmptyState, Field, cx, inputClass } from '../../ui';

const CertQrVector: React.FC<{ seed: string }> = ({ seed }) => {
  // Deterministic crisp SVG QR-like matrix for verification display
  const cells: boolean[] = [];
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  for (let i = 0; i < 81; i++) {
    const r = Math.floor(i / 9);
    const c = i % 9;
    const corner =
      (r < 3 && c < 3) || (r < 3 && c >= 6) || (r >= 6 && c < 3);
    if (corner) {
      const border =
        r === 0 || r === 2 || r === 6 || r === 8 || c === 0 || c === 2 || c === 6 || c === 8;
      const center = (r === 1 && c === 1) || (r === 1 && c === 7) || (r === 7 && c === 1);
      cells.push(border || center);
    } else {
      hash = Math.imul(hash ^ i, 2654435761);
      cells.push((hash >>> 0) % 2 === 0);
    }
  }
  return (
    <svg
      viewBox="0 0 90 90"
      role="img"
      aria-label={`Mã QR của chứng nhận ${seed}`}
      className="h-24 w-24 rounded-lg border border-slate-200 bg-white p-1.5"
    >
      {cells.map((filled, idx) =>
        filled ? (
          <rect
            key={idx}
            x={(idx % 9) * 10}
            y={Math.floor(idx / 9) * 10}
            width={9}
            height={9}
            fill="#0F2942"
          />
        ) : null
      )}
    </svg>
  );
};

export const CertificateSection: React.FC = () => {
  // Cert Lookup
  const [certQuery, setCertQuery] = useState('RIPT-2027-0001-SPEC');
  const foundCert = useMemo(
    () =>
      CERT_RECORDS.find(
        (c) => c.certId.toLowerCase() === certQuery.trim().toLowerCase()
      ) ?? null,
    [certQuery]
  );

  const trimmed = certQuery.trim();
  const wrongFormat = trimmed.length > 0 && !/^RIPT-2027-/i.test(trimmed);

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
      <Card className="min-w-0 space-y-4 lg:col-span-5">
        <CardTitle>Tra cứu chứng nhận</CardTitle>
        <p className="text-sm leading-relaxed text-slate-600">
          Nhập mã in trên chứng nhận điện tử của Viện Công nghệ Thông tin và Truyền thông – PTIT
          (RIPT) để kiểm tra. Kết quả không hiện số điện thoại, email hay ngày sinh.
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
            value={certQuery}
            onChange={(e) => setCertQuery(e.target.value)}
            className={cx(inputClass, 'font-mono')}
            placeholder="RIPT-2027-XXXXXX"
            autoComplete="off"
            spellCheck={false}
          />
        </Field>

        {CERT_RECORDS.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Badge>Dữ liệu mẫu</Badge>
            Bấm một mã để xem thử
          </div>
          <div className="flex flex-wrap gap-2">
            {CERT_RECORDS.map((c) => (
              <Button
                key={c.certId}
                size="sm"
                variant={certQuery === c.certId ? 'primary' : 'outline'}
                onClick={() => setCertQuery(c.certId)}
                className="font-mono"
              >
                {c.certId}
              </Button>
            ))}
          </div>
        </div>
        )}
      </Card>

      <div className="min-w-0 lg:col-span-7">
        {foundCert ? (
          <Card data-testid="cert-verified-card" className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-500">
                  Viện Công nghệ Thông tin và Truyền thông – PTIT (RIPT)
                </p>
                <h2 className="mt-1 text-lg font-bold text-[#0F2942]">Chứng nhận thành tích điện tử</h2>
                <p className="mt-0.5 text-sm text-slate-600">
                  Cuộc thi RIPT Tech Arena 2026–2027 · “Giải cứu Trường Thông Minh”
                </p>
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
                  <p className="text-xl font-bold tracking-[-0.02em] text-[#0F2942] sm:text-2xl">
                    {foundCert.fullName}
                  </p>
                  <p className="mt-1 text-sm text-slate-700">
                    {foundCert.schoolName} · {foundCert.gradeClass}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Danh hiệu</p>
                  <p className="text-base font-bold text-[#0F2942]">{foundCert.awardTitle}</p>
                </div>
                <dl className="grid grid-cols-3 gap-3 border-t border-slate-100 pt-3 text-sm">
                  <div>
                    <dt className="text-xs text-slate-500">Điểm toàn mùa</dt>
                    <dd className="font-mono font-semibold tabular-nums text-[#0F2942]">
                      {foundCert.seasonScore}/300
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Bậc</dt>
                    <dd className="font-semibold text-[#0F2942]">{foundCert.honorRank}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Số vòng dự</dt>
                    <dd className="font-mono font-semibold tabular-nums text-[#0F2942]">
                      {foundCert.roundsCount}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="flex shrink-0 items-center gap-3 sm:flex-col sm:items-end">
                <CertQrVector seed={foundCert.certId} />
                <div className="font-mono text-xs tabular-nums text-slate-500 sm:text-right">
                  <div>{foundCert.certId}</div>
                  <div>Cấp ngày {foundCert.issuedDate}</div>
                </div>
              </div>
            </div>
          </Card>
        ) : (
          <Card>
            <EmptyState
              icon={<FileSearch className="h-6 w-6" strokeWidth={1.75} />}
              title={trimmed ? 'Không tìm thấy chứng nhận này' : 'Nhập mã để tra cứu'}
              description={
                trimmed
                  ? `Không có chứng nhận nào mang mã ${trimmed}. Kiểm tra lại từng ký tự trên chứng nhận.`
                  : 'Mã chứng nhận có dạng RIPT-2027-XXXXXX.'
              }
            />
          </Card>
        )}
      </div>
    </div>
  );
};
