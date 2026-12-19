'use client';

import React, { useId, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertTriangle } from 'lucide-react';
import { BrandMark } from '@/components/BrandMark';
import { Net3D } from '@/components/Net3D';
import { ApiError, api, apiEnabled, setSessionToken, setStaffToken } from '../api/client';
import { useArena } from '../context/ArenaContext';
import { useNow, useSignedIn } from '../hooks/session';
import { Button, Field, Notice, Page, buttonClass, cx, inputClass } from '../ui';
import { fromServer } from './HomeRegisterPage';

const PHONE = /^0[35789]\d{8}$/;
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const PASSWORD_MIN = 8;
const SAMPLE_OTP = '123456';

/**
 * Một form đăng nhập cho mọi người: tài khoản (số Zalo hoặc email) và mật khẩu.
 * Máy chủ xem tài khoản thuộc vai nào rồi đưa vào Tổng quan hoặc khu quản trị; người dùng không phải chọn vai.
 * Thí sinh quên mật khẩu thì xác thực lại số Zalo bằng mã OTP, hoặc nhận đường dẫn đặt lại qua email đã đăng ký.
 */
export function LoginPage() {
  const router = useRouter();
  const { saveProfile, setRole, state } = useArena();
  const signedIn = useSignedIn();
  const isStaff = state.role === 'admin';
  const now = useNow();
  const uid = useId();

  const [mode, setMode] = useState<'login' | 'reset'>('login');
  const [account, setAccount] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [mailedTo, setMailedTo] = useState('');
  const [resendAt, setResendAt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const phoneToken = useRef<string | null>(null);

  const value = account.trim();
  const byEmail = value.includes('@');
  const wait = Math.max(0, Math.ceil((resendAt - now) / 1000));
  const fail = (err: unknown) => setError(err instanceof ApiError ? err.message : 'Có lỗi xảy ra. Bạn thử lại.');
  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    try {
      await work();
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const signIn = () => {
    if (!byEmail && !PHONE.test(value)) {
      return setError('Nhập số Zalo 10 chữ số (bắt đầu bằng 03, 05, 07, 08 hoặc 09) hoặc email bạn đã đăng ký.');
    }
    if (byEmail && !EMAIL.test(value)) return setError('Email chưa đúng định dạng.');
    if (!password) return setError('Bạn chưa nhập mật khẩu.');

    if (!apiEnabled) {
      // Chưa nối máy chủ thì không có tài khoản thật để đối chiếu: hồ sơ lưu trên máy này vào với vai thí sinh.
      if (state.profile.isRegistered && (value === state.profile.zaloPhone || value.toLowerCase() === state.profile.email.toLowerCase())) {
        router.push('/tong-quan');
      } else setError('Tài khoản này chưa có hồ sơ dự thi trên máy này. Bạn đăng ký trước.');
      return;
    }
    run(async () => {
      const result = await api.login(value, password);
      if (result.role === 'admin') {
        setStaffToken(result.staffToken);
        setRole('admin');
        router.push('/quan-tri');
      } else {
        setSessionToken(result.sessionToken);
        saveProfile(fromServer(result.contestant));
        router.push('/tong-quan');
      }
    });
  };

  const sendResetMail = () => {
    if (!EMAIL.test(value)) return setError('Email chưa đúng định dạng.');
    if (!apiEnabled) return setError('Bản dựng thử chưa nối máy chủ nên chưa gửi được thư. Bạn dùng số Zalo.');
    run(async () => {
      await api.forgotPassword(value);
      setMailedTo(value);
    });
  };

  const sendCode = () => {
    if (byEmail) return sendResetMail();
    if (!PHONE.test(value)) return setError('Nhập số Zalo 10 chữ số hoặc email bạn đã dùng khi đăng ký.');
    if (!apiEnabled) return setSent(true);
    run(async () => {
      try {
        const ticket = await api.requestOtp(value);
        setResendAt(Date.now() + ticket.resendIn * 1000);
      } catch (err) {
        const retryIn = err instanceof ApiError ? (err.details as { retryIn?: number } | undefined)?.retryIn : undefined;
        if (!retryIn) throw err;
        setResendAt(Date.now() + retryIn * 1000);
        fail(err);
      }
      phoneToken.current = null;
      setCode('');
      setSent(true);
    });
  };

  const resetPassword = () => {
    if (code.length !== 6) return setError('Mã gồm 6 chữ số.');
    if (password.length < PASSWORD_MIN) return setError(`Mật khẩu mới cần ít nhất ${PASSWORD_MIN} ký tự.`);
    if (!apiEnabled) {
      if (code !== SAMPLE_OTP) return setError('Mã chưa đúng.');
      if (!state.profile.isRegistered) return setError('Số này chưa có hồ sơ dự thi. Bạn đăng ký trước.');
      router.push('/tong-quan');
      return;
    }
    run(async () => {
      // Mã chỉ dùng được một lần: nếu bước đặt mật khẩu lỗi thì lần bấm sau dùng lại vé đã nhận.
      phoneToken.current ??= (await api.verifyOtp(value, code)).phoneToken;
      const session = await api.resetPassword(phoneToken.current, password);
      setSessionToken(session.sessionToken);
      saveProfile(fromServer(session.contestant));
      router.push('/tong-quan');
    });
  };

  const switchMode = (next: 'login' | 'reset') => {
    setMode(next);
    setError('');
    setPassword('');
    setCode('');
    setSent(false);
    setMailedTo('');
    phoneToken.current = null;
  };

  const already = isStaff || signedIn;
  const resetting = mode === 'reset';

  return (
    <Page>
      <section className="arena-card fx-rise-self relative isolate mx-auto mt-2 max-w-lg overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
        <Net3D variant="ico" className="login-solid" />
        <BrandMark className="mb-4 h-14 w-14" />
        <h1 className="text-3xl font-extrabold tracking-[-0.03em] text-[#0F2942]">
          {resetting ? 'Đặt lại mật khẩu' : 'Đăng nhập'}
        </h1>
        <p className="mt-2 max-w-[38ch] text-sm text-slate-600">
          {resetting
            ? 'Nhập số Zalo để nhận mã 6 chữ số, hoặc nhập email đã đăng ký để nhận đường dẫn đặt mật khẩu mới.'
            : 'Dùng số Zalo hoặc email của tài khoản, cùng mật khẩu.'}
        </p>

        {already ? (
          <div className="mt-6 space-y-4">
            <Notice tone="success">
              {isStaff
                ? 'Bạn đang đăng nhập bằng tài khoản Ban Tổ chức.'
                : `Bạn đang đăng nhập với hồ sơ ${state.profile.nickname || state.profile.fullName}.`}
            </Notice>
            <Link href={isStaff ? '/quan-tri' : '/tong-quan'} className={cx(buttonClass('primary'), 'w-full')}>
              {isStaff ? 'Vào khu quản trị' : 'Vào Tổng quan'}
            </Link>
          </div>
        ) : (
          <form
            className="mt-6 space-y-4"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              if (busy) return;
              setError('');
              if (!resetting) signIn();
              else if (sent) resetPassword();
              else sendCode();
            }}
          >
            <Field label="Số Zalo hoặc email" htmlFor={`${uid}-account`} required>
              <input
                id={`${uid}-account`}
                data-testid="login-account"
                className={inputClass}
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="0912345678 hoặc ten@email.com"
                value={account}
                onChange={(e) => {
                  setAccount(e.target.value.slice(0, 200));
                  setSent(false);
                  setMailedTo('');
                  setError('');
                }}
              />
            </Field>

            {resetting && mailedTo && (
              <div data-testid="login-mail-sent">
                <Notice tone="success" title="Bạn kiểm tra hộp thư">
                  Nếu {mailedTo} đã đăng ký dự thi, thư có đường dẫn đặt mật khẩu mới sẽ tới trong ít phút. Đường dẫn có
                  hiệu lực 30 phút. Không thấy thư thì bạn xem cả mục thư rác.
                </Notice>
              </div>
            )}

            {resetting && sent && (
              <Field
                label="Mã xác thực 6 chữ số"
                htmlFor={`${uid}-code`}
                required
                hint={apiEnabled ? 'Mã gửi qua Zalo, có hiệu lực 5 phút.' : `Bản dựng thử chưa nối Zalo. Nhập ${SAMPLE_OTP} để đi tiếp.`}
              >
                <input
                  id={`${uid}-code`}
                  data-testid="login-code"
                  className={cx(inputClass, 'font-mono text-lg tracking-[0.4em] tabular-nums')}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  autoFocus
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                    phoneToken.current = null;
                  }}
                />
              </Field>
            )}

            {(!resetting || sent) && (
              <Field
                label={resetting ? 'Mật khẩu mới' : 'Mật khẩu'}
                htmlFor={`${uid}-password`}
                required
                hint={
                  resetting
                    ? `Ít nhất ${PASSWORD_MIN} ký tự.`
                    : apiEnabled
                      ? undefined
                      : 'Bản dựng thử chưa nối máy chủ nên mật khẩu chưa được kiểm tra.'
                }
              >
                <input
                  id={`${uid}-password`}
                  data-testid="login-password"
                  type="password"
                  className={inputClass}
                  autoComplete={resetting ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </Field>
            )}

            {error && (
              <Notice tone="danger" icon={<AlertTriangle className="h-4 w-4" strokeWidth={1.75} />}>
                {error}
              </Notice>
            )}

            <Button type="submit" variant="primary" className="w-full" data-testid="login-submit" disabled={busy}>
              {busy
                ? 'Đang xử lý'
                : !resetting
                  ? 'Đăng nhập'
                  : sent
                    ? 'Đặt mật khẩu và đăng nhập'
                    : byEmail
                      ? mailedTo
                        ? 'Gửi lại thư'
                        : 'Gửi đường dẫn qua email'
                      : 'Gửi mã qua Zalo'}
            </Button>

            <div className="flex items-center justify-between gap-3 text-sm font-medium text-slate-500">
              {resetting ? (
                <>
                  <button type="button" className="hover:text-[#0F2942]" onClick={() => switchMode('login')}>
                    Quay lại đăng nhập
                  </button>
                  {sent && (
                    <button
                      type="button"
                      className="hover:text-[#0F2942] disabled:cursor-not-allowed"
                      disabled={busy || wait > 0}
                      onClick={() => {
                        setError('');
                        sendCode();
                      }}
                    >
                      {wait > 0 ? `Gửi lại mã sau ${wait} giây` : 'Gửi lại mã'}
                    </button>
                  )}
                </>
              ) : (
                <button type="button" data-testid="login-forgot" className="hover:text-[#0F2942]" onClick={() => switchMode('reset')}>
                  Quên mật khẩu?
                </button>
              )}
            </div>

            <p className="border-t border-slate-100 pt-4 text-center text-sm text-slate-500">
              Chưa có hồ sơ dự thi?{' '}
              <Link href="/dang-ky" className="font-semibold text-[#0F2942] underline underline-offset-4">
                Đăng ký
              </Link>
            </p>
          </form>
        )}
      </section>
    </Page>
  );
}
