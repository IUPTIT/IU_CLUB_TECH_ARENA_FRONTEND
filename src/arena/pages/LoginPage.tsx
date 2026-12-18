'use client';

import React, { useId, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertTriangle, ShieldCheck } from 'lucide-react';
import { Net3D } from '@/components/Net3D';
import { ApiError, api, apiEnabled, setSessionToken } from '../api/client';
import { useArena } from '../context/ArenaContext';
import { useNow, useSignedIn } from '../hooks/session';
import { Button, Field, Notice, Page, Segmented, buttonClass, cx, inputClass } from '../ui';
import { fromServer } from './HomeRegisterPage';

type Who = 'student' | 'staff';
const PHONE = /^0[35789]\d{8}$/;
const SAMPLE_OTP = '123456';

/** Đăng nhập cho thí sinh (số Zalo và mã OTP) và lối vào của Ban Tổ chức. */
export function LoginPage() {
  const router = useRouter();
  const params = useSearchParams();
  const { saveProfile, setRole, state } = useArena();
  const signedIn = useSignedIn();
  const now = useNow();
  const uid = useId();

  const [who, setWho] = useState<Who>(params.get('vai') === 'btc' ? 'staff' : 'student');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [resendAt, setResendAt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [unknown, setUnknown] = useState(false);

  const wait = Math.max(0, Math.ceil((resendAt - now) / 1000));
  const fail = (err: unknown) => setError(err instanceof ApiError ? err.message : 'Có lỗi xảy ra. Bạn thử lại.');

  const sendCode = async () => {
    const p = phone.trim();
    setError('');
    setUnknown(false);
    if (!PHONE.test(p)) {
      setError('Số điện thoại gồm 10 chữ số, bắt đầu bằng 03, 05, 07, 08 hoặc 09.');
      return;
    }
    if (!apiEnabled) {
      setSent(true);
      return;
    }
    setBusy(true);
    try {
      const ticket = await api.requestOtp(p);
      setSent(true);
      setCode('');
      setResendAt(Date.now() + ticket.resendIn * 1000);
    } catch (err) {
      const retryIn = err instanceof ApiError ? (err.details as { retryIn?: number } | undefined)?.retryIn : undefined;
      if (retryIn) {
        setSent(true);
        setResendAt(Date.now() + retryIn * 1000);
      }
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const signIn = async () => {
    setError('');
    setUnknown(false);
    if (!apiEnabled) {
      if (code !== SAMPLE_OTP) {
        setError('Mã chưa đúng.');
        return;
      }
      if (!state.profile.isRegistered) {
        setUnknown(true);
        return;
      }
      router.push('/tong-quan');
      return;
    }
    setBusy(true);
    try {
      const { phoneToken } = await api.verifyOtp(phone.trim(), code);
      const session = await api.login(phoneToken);
      setSessionToken(session.sessionToken);
      saveProfile(fromServer(session.contestant));
      router.push('/tong-quan');
    } catch (err) {
      if (err instanceof ApiError && err.code === 'NOT_REGISTERED') setUnknown(true);
      else fail(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page>
      <section className="arena-card fx-rise-self relative isolate mx-auto mt-2 max-w-lg overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
        <Net3D variant="ico" className="login-solid" />
        <h1 className="text-3xl font-extrabold tracking-[-0.03em] text-[#0F2942]">Đăng nhập</h1>
        <p className="mt-2 text-sm text-slate-600">Thí sinh đăng nhập bằng số Zalo đã dùng khi đăng ký.</p>

        <div className="mt-5">
          <Segmented<Who>
            label="Bạn là ai"
            value={who}
            onChange={(v) => {
              setWho(v);
              setError('');
            }}
            options={[
              { value: 'student', label: 'Thí sinh', testId: 'login-tab-student' },
              { value: 'staff', label: 'Ban Tổ chức', testId: 'login-tab-staff' },
            ]}
          />
        </div>

        {who === 'student' && signedIn && (
          <div className="mt-6 space-y-4">
            <Notice tone="success">
              Bạn đang đăng nhập với hồ sơ {state.profile.nickname || state.profile.fullName}.
            </Notice>
            <Link href="/tong-quan" className={cx(buttonClass('primary'), 'w-full')}>
              Vào Tổng quan
            </Link>
          </div>
        )}

        {who === 'student' && !signedIn && (
          <form
            className="mt-6 space-y-4"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              if (sent) signIn();
              else sendCode();
            }}
          >
            <Field label="Số điện thoại Zalo" htmlFor={`${uid}-phone`} required>
              <input
                id={`${uid}-phone`}
                data-testid="login-phone"
                className={cx(inputClass, 'font-mono tabular-nums')}
                inputMode="numeric"
                autoComplete="tel"
                placeholder="0912345678"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value.replace(/\D/g, '').slice(0, 10));
                  setSent(false);
                }}
              />
            </Field>

            {sent && (
              <Field
                label="Mã xác thực 6 chữ số"
                htmlFor={`${uid}-code`}
                required
                hint={apiEnabled ? 'Mã có hiệu lực 5 phút.' : `Bản dựng thử chưa nối Zalo. Nhập ${SAMPLE_OTP} để đi tiếp.`}
              >
                <input
                  id={`${uid}-code`}
                  data-testid="login-code"
                  className={cx(inputClass, 'font-mono text-lg tracking-[0.4em] tabular-nums')}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  autoFocus
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                />
              </Field>
            )}

            {error && (
              <Notice tone="danger" icon={<AlertTriangle className="h-4 w-4" strokeWidth={1.75} />}>
                {error}
              </Notice>
            )}
            {unknown && (
              <Notice tone="warn" title="Số này chưa có hồ sơ dự thi">
                <Link href="/dang-ky" className="font-semibold underline underline-offset-4">
                  Đăng ký dự thi
                </Link>
              </Notice>
            )}

            {sent ? (
              <div className="space-y-3">
                <Button type="submit" variant="primary" className="w-full" data-testid="login-submit" disabled={busy || code.length !== 6}>
                  {busy ? 'Đang kiểm tra' : 'Đăng nhập'}
                </Button>
                <button
                  type="button"
                  onClick={sendCode}
                  disabled={busy || wait > 0}
                  className="w-full text-center text-sm font-medium text-slate-500 hover:text-[#0F2942] disabled:cursor-not-allowed"
                >
                  {wait > 0 ? `Gửi lại mã sau ${wait} giây` : 'Gửi lại mã'}
                </button>
              </div>
            ) : (
              <Button type="submit" variant="primary" className="w-full" data-testid="login-send" disabled={busy}>
                {busy ? 'Đang gửi' : 'Gửi mã qua Zalo'}
              </Button>
            )}

            <p className="border-t border-slate-100 pt-4 text-center text-sm text-slate-500">
              Chưa có hồ sơ?{' '}
              <Link href="/dang-ky" className="font-semibold text-[#0F2942] underline underline-offset-4">
                Đăng ký dự thi
              </Link>
            </p>
          </form>
        )}

        {who === 'staff' && (
          <div className="mt-6 space-y-4">
            <Notice tone="warn" icon={<ShieldCheck className="h-4 w-4" strokeWidth={1.75} />} title="Tài khoản Ban Tổ chức chưa nối máy chủ">
              Máy chủ chưa có phần cấp tài khoản và phân quyền cho Ban Tổ chức. Hiện tại bạn vào khu quản trị ở chế độ
              xem thử với dữ liệu mẫu.
            </Notice>
            <Button
              variant="primary"
              className="w-full"
              data-testid="login-staff-demo"
              onClick={() => {
                setRole('admin');
                router.push('/quan-tri');
              }}
            >
              Vào khu quản trị (xem thử)
            </Button>
          </div>
        )}
      </section>
    </Page>
  );
}
