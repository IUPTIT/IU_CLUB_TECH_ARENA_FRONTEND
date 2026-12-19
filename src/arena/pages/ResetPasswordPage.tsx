'use client';

import React, { useId, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertTriangle } from 'lucide-react';
import { BrandMark } from '@/components/BrandMark';
import { ApiError, api, apiEnabled, setSessionToken } from '../api/client';
import { useArena } from '../context/ArenaContext';
import { Button, Field, Notice, Page, buttonClass, cx, inputClass } from '../ui';
import { fromServer } from './HomeRegisterPage';

const PASSWORD_MIN = 8;

/** Đích của đường dẫn trong thư đặt lại mật khẩu: nhập mật khẩu mới rồi vào luôn. */
export function ResetPasswordScreen() {
  const token = useSearchParams().get('token') ?? '';
  const router = useRouter();
  const { saveProfile } = useArena();
  const uid = useId();
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const usable = apiEnabled && token.length > 20;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (password.length < PASSWORD_MIN) return setError(`Mật khẩu mới cần ít nhất ${PASSWORD_MIN} ký tự.`);
    if (password !== again) return setError('Hai lần nhập mật khẩu chưa giống nhau.');
    setBusy(true);
    setError('');
    try {
      const session = await api.resetPasswordByEmail(token, password);
      setSessionToken(session.sessionToken);
      saveProfile(fromServer(session.contestant));
      router.push('/tong-quan');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Có lỗi xảy ra. Bạn thử lại.');
      setBusy(false);
    }
  };

  return (
    <Page>
      <section className="arena-card fx-rise-self mx-auto mt-2 max-w-lg rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
        <BrandMark className="mb-4 h-14 w-14" />
        <h1 className="text-3xl font-extrabold tracking-[-0.03em] text-[#0F2942]">Đặt mật khẩu mới</h1>
        {!usable ? (
          <div className="mt-6 space-y-4" data-testid="reset-invalid">
            <Notice tone="danger" icon={<AlertTriangle className="h-4 w-4" strokeWidth={1.75} />}>
              Đường dẫn này không đúng hoặc thiếu mã. Bạn mở lại đường dẫn trong thư, hoặc yêu cầu gửi thư mới.
            </Notice>
            <Link href="/dang-nhap" className={cx(buttonClass('primary'), 'w-full')}>
              Về trang Đăng nhập
            </Link>
          </div>
        ) : (
          <form className="mt-6 space-y-4" noValidate onSubmit={submit}>
            <p className="text-sm text-slate-600">Đường dẫn có hiệu lực 30 phút và chỉ dùng được một lần.</p>
            <Field label="Mật khẩu mới" htmlFor={`${uid}-new`} required hint={`Ít nhất ${PASSWORD_MIN} ký tự.`}>
              <input
                id={`${uid}-new`}
                data-testid="reset-password"
                type="password"
                className={inputClass}
                autoComplete="new-password"
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </Field>
            <Field label="Nhập lại mật khẩu mới" htmlFor={`${uid}-again`} required>
              <input
                id={`${uid}-again`}
                data-testid="reset-password-again"
                type="password"
                className={inputClass}
                autoComplete="new-password"
                value={again}
                onChange={(e) => setAgain(e.target.value)}
              />
            </Field>
            {error && (
              <div data-testid="reset-error">
                <Notice tone="danger" icon={<AlertTriangle className="h-4 w-4" strokeWidth={1.75} />}>
                  {error}
                </Notice>
              </div>
            )}
            <Button type="submit" variant="primary" className="w-full" data-testid="reset-submit" disabled={busy}>
              {busy ? 'Đang xử lý' : 'Đặt mật khẩu và đăng nhập'}
            </Button>
            <p className="text-center text-sm text-slate-500">
              <Link href="/dang-nhap" className="font-semibold text-[#0F2942] underline underline-offset-4">
                Về trang Đăng nhập
              </Link>
            </p>
          </form>
        )}
      </section>
    </Page>
  );
}
