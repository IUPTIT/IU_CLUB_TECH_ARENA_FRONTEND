'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { AlertTriangle, CheckCircle2, ShieldCheck } from 'lucide-react';
import { ApiError, api, apiEnabled } from '../api/client';
import { Button, Card, CardTitle, Notice, Page, PageHeader } from '../ui';

/** Trang phụ huynh mở từ đường dẫn được gửi tới số của mình để đồng ý cho con dự thi. */
export function GuardianConsentScreen() {
  const token = useSearchParams().get('token') ?? '';
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [name, setName] = useState('');

  const confirm = async () => {
    setState('busy');
    try {
      const { contestant } = await api.confirmConsent(token);
      setName(contestant.fullName);
      setState('done');
    } catch (err) {
      setMessage((err as ApiError).message);
      setState('error');
    }
  };

  return (
    <Page>
      <PageHeader
        title="Phụ huynh xác nhận cho con dự thi"
        description="Thí sinh dưới 16 tuổi chỉ được thi khi phụ huynh hoặc người giám hộ đồng ý."
      />
      <Card className="mx-auto max-w-xl">
        <CardTitle icon={<ShieldCheck className="h-4 w-4 text-slate-500" strokeWidth={1.75} />}>
          Đồng ý cho con tham gia RIPT Tech Arena 2026–2027
        </CardTitle>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          Cuộc thi miễn phí, thi trực tuyến tại nhà vào ba tối Chủ nhật. Ban Tổ chức dùng họ tên, ngày sinh, trường,
          lớp, email và số điện thoại của con để tổ chức thi và trao giải; các thông tin liên lạc không hiện trên bảng
          xếp hạng.
        </p>
        {state === 'done' ? (
          <Notice className="mt-4" tone="success" icon={<CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />}>
            Đã ghi nhận đồng ý cho thí sinh {name}. Con có thể vào thi.
          </Notice>
        ) : !apiEnabled || !token ? (
          <Notice className="mt-4" tone="danger" icon={<AlertTriangle className="h-4 w-4" strokeWidth={1.75} />}>
            Đường dẫn chưa đầy đủ. Phụ huynh mở lại đúng đường dẫn trong tin nhắn.
          </Notice>
        ) : (
          <>
            {state === 'error' && (
              <Notice className="mt-4" tone="danger" icon={<AlertTriangle className="h-4 w-4" strokeWidth={1.75} />}>
                {message}
              </Notice>
            )}
            <Button
              variant="accent"
              className="mt-4"
              data-testid="guardian-confirm-btn"
              disabled={state === 'busy'}
              onClick={confirm}
            >
              {state === 'busy' ? 'Đang ghi nhận' : 'Tôi đồng ý'}
            </Button>
          </>
        )}
      </Card>
    </Page>
  );
}
