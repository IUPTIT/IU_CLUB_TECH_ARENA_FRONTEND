'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  MessageSquare,
  School,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { ApiError, api, apiEnabled, getSessionToken, setSessionToken, type ServerContestant } from '../api/client';
import { useArena } from '../context/ArenaContext';
import { COMPANIONS, HIGH_SCHOOLS, PROVINCES } from '../data/schools';
import { evaluateAgeCompliance } from '../utils/compliance';
import { CompanionAvatar } from '../components/CompanionAvatar';
import type { CompanionId, ContestantProfile } from '../types';
import { LoadingButton } from '../motion/LoadingButton';
import { FormSkeleton } from '../motion/skeletons';
import {
  Badge,
  Button,
  Card,
  CardTitle,
  Field,
  Notice,
  Page,
  PageHeader,
  buttonClass,
  cx,
  inputClass,
} from '../ui';
import { DatePicker } from '@/components/DatePicker';
import { Select } from '@/components/Select';

const OTP_LENGTH = 6;
const OTP_TTL_SECONDS = 300;
const OTP_RESEND_SECONDS = 60;
const OTP_MAX_SENDS = 3;
// Chưa có máy chủ gửi tin Zalo: bản dựng thử nhận một mã cố định.
const SAMPLE_OTP = '123456';
// Số đã có người đăng ký, dùng để thử thông báo trùng.
const SAMPLE_TAKEN_PHONE = '0999999999';
const OTHER_SCHOOL = 'OTHER';

const SCHEDULE = [
  { date: '01/01 – 15/01/2027', title: 'Mở đăng ký', detail: 'Sau 15/01 vẫn đăng ký được trước 12:00 ngày thi của các vòng sau' },
  { date: 'Chủ nhật 17/01/2027', title: 'Đêm thi Vòng 1', detail: '20:00–21:30 · Thắp Sáng Sân Trường' },
  { date: 'Chủ nhật 31/01/2027', title: 'Đêm thi Vòng 2', detail: '20:00–21:30 · Săn Bóng Ma 0 Giờ' },
  { date: '05/02 – 14/02/2027', title: 'Nghỉ Tết Đinh Mùi', detail: 'Không có đêm thi' },
  { date: 'Chủ nhật 28/02/2027', title: 'Đêm thi Vòng 3', detail: '20:00–21:30 · Đại Chiến Bộ Não' },
  { date: 'Chủ nhật 07/03/2027', title: 'Kết quả toàn mùa', detail: 'Công bố chính thức và cấp giấy chứng nhận' },
];

const plain = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();

const mmss = (seconds: number) =>
  `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

type Errors = Partial<
  Record<
    | 'fullName'
    | 'dob'
    | 'email'
    | 'password'
    | 'passwordAgain'
    | 'school'
    | 'className'
    | 'zaloPhone'
    | 'otp'
    | 'guardianName'
    | 'guardianPhone'
    | 'guardianEmail'
    | 'terms',
    string
  >
>;

/** Đổi hồ sơ máy chủ trả về sang dạng app đang dùng. */
export function fromServer(c: ServerContestant): Partial<ContestantProfile> {
  return {
    fullName: c.fullName,
    nickname: c.nickname || c.fullName.split(' ').pop() || 'Thí sinh',
    dob: c.birthDate,
    province: c.province,
    schoolId: c.school.id ?? 'unverified-server',
    schoolName: c.school.name,
    region: PROVINCES.find((p) => p.name === c.province)?.region ?? 'BAC',
    unverifiedSchool: c.school.status === 'pending',
    grade: String(c.grade) as '10' | '11' | '12',
    className: c.className,
    email: c.email,
    zaloPhone: c.phone,
    zaloVerified: true,
    zaloVerificationMethod: 'OTP',
    companion: c.companion,
    guardianName: c.guardian?.name,
    guardianPhone: c.guardian?.phone,
    guardianEmail: c.guardian?.email ?? undefined,
    acceptedTerms: true,
    parentConsentApproved: c.consentStatus === 'confirmed',
    consentStatus: c.consentStatus,
    consentRejectionReason: c.consentRejectionReason ?? null,
    shareCode: c.code,
  };
}

const PASSWORD_MIN = 8;
const todayIso = () => new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);

/** Khi nối API: nạp hồ sơ từ máy chủ trước khi dựng form; chưa đăng nhập thì form trống. */
export const HomeRegisterPage: React.FC = () => {
  const { state, saveProfile, clearProfile } = useArena();
  const [phase, setPhase] = useState<'loading' | 'ready' | 'offline'>(apiEnabled ? 'loading' : 'ready');
  const [version, setVersion] = useState(0);
  const registered = state.profile.isRegistered;

  useEffect(() => {
    if (!apiEnabled || phase !== 'loading') return;
    let alive = true;
    (async () => {
      if (!getSessionToken()) {
        if (registered) clearProfile();
        if (alive) setPhase('ready');
        return;
      }
      try {
        const { contestant } = await api.me();
        if (!alive) return;
        saveProfile(fromServer(contestant));
        setPhase('ready');
      } catch (err) {
        if (!alive) return;
        if (err instanceof ApiError && err.status === 401) {
          setSessionToken(null);
          clearProfile();
          setPhase('ready');
        } else setPhase('offline');
      }
    })();
    return () => {
      alive = false;
    };
    // Chỉ chạy lại khi bấm thử lại (phase quay về loading).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  if (phase === 'loading') return <FormSkeleton />;
  if (phase === 'offline')
    return (
      <Page>
        <PageHeader title="Hồ sơ của bạn" />
        <Notice tone="danger" icon={<AlertTriangle className="h-4 w-4" strokeWidth={1.75} />} title="Không kết nối được máy chủ">
          <p>Hồ sơ của bạn chưa tải được. Bạn kiểm tra mạng rồi thử lại.</p>
          <Button size="sm" className="mt-2" onClick={() => setPhase('loading')}>
            Thử lại
          </Button>
        </Notice>
      </Page>
    );
  return <RegisterForm key={version} onAccountLoaded={() => setVersion((v) => v + 1)} />;
};

const RegisterForm: React.FC<{ onAccountLoaded: () => void }> = ({ onAccountLoaded }) => {
  const { state, saveProfile, approveParentConsent, clearProfile } = useArena();
  const phoneToken = useRef<string | null>(null);
  const [locked, setLocked] = useState(() => apiEnabled && getSessionToken() !== null);
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const profile = state.profile;
  const uid = useId();
  const id = (name: string) => `${uid}-${name}`;

  const [fullName, setFullName] = useState(profile.fullName);
  const [nickname, setNickname] = useState(profile.nickname);
  const [dob, setDob] = useState(profile.dob);
  const [email, setEmail] = useState(profile.email);
  const [password, setPassword] = useState('');
  const [passwordAgain, setPasswordAgain] = useState('');
  const [province, setProvince] = useState(profile.province);
  const [schoolId, setSchoolId] = useState(profile.unverifiedSchool ? OTHER_SCHOOL : profile.schoolId);
  const [schoolQuery, setSchoolQuery] = useState(profile.unverifiedSchool ? '' : profile.schoolName);
  const [schoolOpen, setSchoolOpen] = useState(false);
  const [schoolCursor, setSchoolCursor] = useState(0);
  const [customSchoolName, setCustomSchoolName] = useState(
    profile.unverifiedSchool ? profile.schoolName : '',
  );
  const [grade, setGrade] = useState<'10' | '11' | '12'>(profile.grade);
  const [className, setClassName] = useState(profile.className);
  const [companion, setCompanion] = useState<CompanionId>(profile.companion);
  const [guardianName, setGuardianName] = useState(profile.guardianName ?? '');
  const [guardianPhone, setGuardianPhone] = useState(profile.guardianPhone ?? '');
  const [guardianEmail, setGuardianEmail] = useState(profile.guardianEmail ?? '');
  const [acceptedTerms, setAcceptedTerms] = useState(Boolean(profile.acceptedTerms));

  const [zaloPhone, setZaloPhone] = useState(profile.zaloPhone);
  const [verifiedPhone, setVerifiedPhone] = useState(profile.zaloVerified ? profile.zaloPhone : '');
  const [zaloMethod, setZaloMethod] = useState<'OTP' | 'ZALO_OA' | 'PENDING'>(
    profile.zaloVerificationMethod,
  );
  const [otpSends, setOtpSends] = useState(0);
  const [otpCode, setOtpCode] = useState('');
  const [otpExpiresIn, setOtpExpiresIn] = useState(0);
  const [otpResendIn, setOtpResendIn] = useState(0);
  const [otpSent, setOtpSent] = useState(false);

  const [errors, setErrors] = useState<Errors>({});
  const [saved, setSaved] = useState(false);

  const zaloVerified = verifiedPhone !== '' && verifiedPhone === zaloPhone.trim();
  const ticking = otpExpiresIn > 0 || otpResendIn > 0;

  useEffect(() => {
    if (!ticking) return;
    const t = window.setInterval(() => {
      setOtpExpiresIn((s) => Math.max(0, s - 1));
      setOtpResendIn((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [ticking]);

  const age = useMemo(
    // Nối API thì tính tuổi theo hôm nay cho khớp máy chủ; chế độ mô phỏng dùng mốc mở đăng ký.
    () => evaluateAgeCompliance(dob, apiEnabled ? todayIso() : '2027-01-01', profile.parentConsentApproved),
    [dob, profile.parentConsentApproved],
  );
  const dobValid = dob !== '' && !Number.isNaN(new Date(`${dob}T00:00:00Z`).getTime());
  const under16 = dobValid && age.age < 16;
  const under18 = dobValid && age.age >= 16 && age.age < 18;

  const schoolOptions = useMemo(() => {
    const q = plain(schoolQuery.trim());
    const inProvince = HIGH_SCHOOLS.filter((s) => s.province === province);
    const selected = HIGH_SCHOOLS.find((s) => s.id === schoolId);
    // Ô đang hiện đúng tên trường đã chọn thì coi như chưa gõ gì, hiện cả danh sách.
    const matches =
      q === '' || (selected && plain(selected.name) === q)
        ? inProvince
        : inProvince.filter((s) => plain(s.name).includes(q));
    return [
      ...matches.map((s) => ({ id: s.id, name: s.name })),
      { id: OTHER_SCHOOL, name: 'Trường của tôi không có trong danh sách' },
    ];
  }, [province, schoolQuery, schoolId]);

  const pickSchool = (optionId: string, name: string) => {
    setSchoolId(optionId);
    setSchoolQuery(optionId === OTHER_SCHOOL ? '' : name);
    setSchoolOpen(false);
    setErrors((e) => ({ ...e, school: undefined }));
  };

  const touch = (key: keyof Errors) => {
    setSaved(false);
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const sendOtp = () => {
    const phone = zaloPhone.trim();
    if (!/^0\d{9}$/.test(phone)) {
      setErrors((e) => ({ ...e, zaloPhone: 'Số điện thoại cần 10 chữ số và bắt đầu bằng 0.' }));
      return;
    }
    if (apiEnabled) {
      if (busy || otpResendIn > 0) return;
      setBusy(true);
      api
        .requestOtp(phone)
        .then((t) => {
          setOtpSent(true);
          setOtpSends(OTP_MAX_SENDS - t.sendsLeftToday);
          setOtpCode('');
          setOtpExpiresIn(t.expiresIn);
          setOtpResendIn(t.resendIn);
          setErrors((e) => ({ ...e, zaloPhone: undefined, otp: undefined }));
        })
        .catch((err: ApiError) => {
          const retryIn = (err.details as { retryIn?: number } | undefined)?.retryIn;
          if (err.code === 'OTP_RESEND_WAIT' && retryIn) setOtpResendIn(retryIn);
          if (err.code === 'OTP_DAILY_LIMIT') setOtpSends(OTP_MAX_SENDS);
          setErrors((e) => ({ ...e, zaloPhone: err.message }));
        })
        .finally(() => setBusy(false));
      return;
    }
    if (phone === SAMPLE_TAKEN_PHONE) {
      setErrors((e) => ({ ...e, zaloPhone: 'Số này đã được dùng để đăng ký một tài khoản khác.' }));
      return;
    }
    if (otpSends >= OTP_MAX_SENDS || otpResendIn > 0) return;
    setOtpSent(true);
    setOtpSends((n) => n + 1);
    setOtpCode('');
    setOtpExpiresIn(OTP_TTL_SECONDS);
    setOtpResendIn(OTP_RESEND_SECONDS);
    setErrors((e) => ({ ...e, zaloPhone: undefined, otp: undefined }));
  };

  const verifyOtp = () => {
    if (otpExpiresIn <= 0) {
      setErrors((e) => ({ ...e, otp: 'Mã đã hết hạn. Bạn gửi lại mã mới nhé.' }));
      return;
    }
    if (apiEnabled) {
      if (busy) return;
      const phone = zaloPhone.trim();
      setBusy(true);
      (async () => {
        try {
          const ticket = await api.verifyOtp(phone, otpCode);
          phoneToken.current = ticket.phoneToken;
          if (ticket.registered) {
            phoneToken.current = null;
            setOtpSent(false);
            setErrors((e) => ({ ...e, otp: undefined, zaloPhone: 'Số Zalo này đã có hồ sơ. Bạn bấm Đăng nhập ở đầu trang để vào bằng số này.' }));
            return;
          }
          setVerifiedPhone(phone);
          setZaloMethod('OTP');
          setOtpSent(false);
          setErrors((e) => ({ ...e, otp: undefined, zaloPhone: undefined }));
        } catch (err) {
          setErrors((e) => ({ ...e, otp: (err as ApiError).message }));
        } finally {
          setBusy(false);
        }
      })();
      return;
    }
    if (otpCode !== SAMPLE_OTP) {
      setErrors((e) => ({ ...e, otp: 'Mã chưa đúng. Bạn xem lại tin nhắn Zalo.' }));
      return;
    }
    setVerifiedPhone(zaloPhone.trim());
    setZaloMethod('OTP');
    setOtpSent(false);
    setErrors((e) => ({ ...e, otp: undefined, zaloPhone: undefined }));
  };

  const verifyViaZaloOa = () => {
    setVerifiedPhone(zaloPhone.trim());
    setZaloMethod('ZALO_OA');
    setOtpSent(false);
    setErrors((e) => ({ ...e, otp: undefined, zaloPhone: undefined }));
  };

  const submit = async (): Promise<boolean> => {
    setSaved(false);
    setFormError('');
    const next: Errors = {};
    const isOther = schoolId === OTHER_SCHOOL;
    const foundSchool = HIGH_SCHOOLS.find((s) => s.id === schoolId && s.province === province);

    if (fullName.trim().length < 2) next.fullName = 'Bạn nhập họ và tên như trên giấy tờ.';
    if (!dobValid) next.dob = 'Bạn chọn ngày sinh.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Email chưa đúng dạng ten@truong.edu.vn.';
    if (!locked && !registered) {
      if (password.length < PASSWORD_MIN) next.password = `Mật khẩu cần ít nhất ${PASSWORD_MIN} ký tự.`;
      else if (password.length > 72) next.password = 'Mật khẩu dài tối đa 72 ký tự.';
      if (passwordAgain !== password) next.passwordAgain = 'Hai lần nhập chưa giống nhau.';
    }
    if (isOther ? customSchoolName.trim().length < 3 : !foundSchool)
      next.school = isOther ? 'Bạn nhập tên trường.' : 'Bạn chọn trường trong danh sách.';
    if (!className.trim()) next.className = 'Bạn nhập tên lớp, ví dụ 11A1.';
    if (!/^0\d{9}$/.test(zaloPhone.trim())) next.zaloPhone = 'Số điện thoại cần 10 chữ số và bắt đầu bằng 0.';
    else if (!apiEnabled && zaloPhone.trim() === SAMPLE_TAKEN_PHONE)
      next.zaloPhone = 'Số này đã được dùng để đăng ký một tài khoản khác.';
    else if (!zaloVerified) next.zaloPhone = 'Bạn cần xác thực số Zalo này trước khi đăng ký.';
    if (under16) {
      if (guardianName.trim().length < 2) next.guardianName = 'Bạn nhập họ tên phụ huynh hoặc người giám hộ.';
      if (!/^0\d{9}$/.test(guardianPhone.trim()))
        next.guardianPhone = 'Số điện thoại cần 10 chữ số và bắt đầu bằng 0.';
      else if (guardianPhone.trim() === zaloPhone.trim())
        next.guardianPhone = 'Số của phụ huynh phải khác số của bạn.';
      const gMail = guardianEmail.trim().toLowerCase();
      if (gMail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(gMail)) next.guardianEmail = 'Email của phụ huynh chưa đúng định dạng.';
      else if (gMail && gMail === email.trim().toLowerCase()) next.guardianEmail = 'Email của phụ huynh phải khác email của bạn.';
    }
    if (!acceptedTerms) next.terms = 'Bạn cần đồng ý với Thể lệ để đăng ký.';

    setErrors(next);
    if (Object.keys(next).length > 0) return false;

    if (apiEnabled) {
      try {
        if (locked) {
          const { contestant } = await api.updateMe({ nickname: nickname.trim(), className: className.trim(), companion });
          saveProfile(fromServer(contestant));
        } else {
          if (!phoneToken.current) {
            setErrors({ zaloPhone: 'Bạn cần xác thực số Zalo này trước khi đăng ký.' });
            return false;
          }
          const session = await api.register(phoneToken.current, {
            fullName: fullName.trim(),
            password,
            nickname: nickname.trim() || undefined,
            birthDate: dob,
            email: email.trim(),
            province,
            ...(isOther ? { customSchoolName: customSchoolName.trim() } : { schoolId: foundSchool!.id }),
            grade: Number(grade),
            className: className.trim(),
            companion,
            acceptedTerms: true,
            ...(under16
              ? { guardianName: guardianName.trim(), guardianPhone: guardianPhone.trim(), guardianEmail: guardianEmail.trim() || undefined }
              : {}),
          });
          setSessionToken(session.sessionToken);
          saveProfile(fromServer(session.contestant));
          setLocked(true);
        }
        setSaved(true);
        return true;
      } catch (err) {
        const e = err as ApiError;
        const byCode: Partial<Record<string, keyof Errors>> = {
          PHONE_TAKEN: 'zaloPhone',
          EMAIL_TAKEN: 'email',
          GUARDIAN_REQUIRED: 'guardianName',
          GUARDIAN_PHONE_SAME: 'guardianPhone',
          GUARDIAN_EMAIL_SAME: 'guardianEmail',
          SCHOOL_UNKNOWN: 'school',
          BIRTHDATE_INVALID: 'dob',
        };
        const byField: Partial<Record<string, keyof Errors>> = {
          fullName: 'fullName', birthDate: 'dob', email: 'email', schoolId: 'school', customSchoolName: 'school',
          className: 'className', guardianName: 'guardianName', guardianPhone: 'guardianPhone', guardianEmail: 'guardianEmail', acceptedTerms: 'terms',
        };
        const mapped: Errors = {};
        if (byCode[e.code]) mapped[byCode[e.code]!] = e.message;
        if (e.code === 'VALIDATION' && Array.isArray(e.details)) {
          for (const d of e.details as { field: string; message: string }[]) {
            const key = byField[d.field];
            if (key) mapped[key] = d.message;
          }
        }
        if (e.code === 'UNAUTHENTICATED' || e.code === 'SESSION_REPLACED') {
          setSessionToken(null);
          phoneToken.current = null;
          setVerifiedPhone('');
        }
        if (Object.keys(mapped).length > 0) setErrors(mapped);
        else setFormError(e.message);
        return false;
      }
    }

    const provObj = PROVINCES.find((p) => p.name === province);
    saveProfile({
      fullName: fullName.trim(),
      nickname: nickname.trim() || fullName.trim().split(' ').pop() || 'Thí sinh',
      dob,
      province,
      schoolId: isOther
        ? profile.unverifiedSchool
          ? profile.schoolId
          : `unverified-${Date.now()}`
        : foundSchool!.id,
      schoolName: isOther ? customSchoolName.trim() : foundSchool!.name,
      region: foundSchool?.region ?? provObj?.region ?? 'BAC',
      unverifiedSchool: isOther,
      grade,
      className: className.trim(),
      email: email.trim(),
      zaloPhone: zaloPhone.trim(),
      zaloVerified: true,
      zaloVerificationMethod: zaloMethod,
      companion,
      guardianName: under16 ? guardianName.trim() : undefined,
      guardianPhone: under16 ? guardianPhone.trim() : undefined,
      guardianEmail: under16 ? guardianEmail.trim() || undefined : undefined,
      acceptedTerms: true,
    });
    setSaved(true);
    return true;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submit();
  };

  const registered = profile.isRegistered;
  const waitingParent =
    registered && (apiEnabled ? profile.consentStatus === 'pending' : profile.ageStatus === 'PENDING_PARENT_CONSENT');

  const signOut = () => {
    setSessionToken(null);
    clearProfile();
    onAccountLoaded();
    // Đăng xuất xong đưa về đầu trang, để người dùng thấy ngay ô đăng nhập và đăng ký.
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
  const errorCount = Object.values(errors).filter(Boolean).length;
  const sendsLeft = OTP_MAX_SENDS - otpSends;

  return (
    <Page className="fx-rise">
      <PageHeader
        title={registered ? 'Hồ sơ của bạn' : 'Đăng ký dự thi'}
        description="Miễn phí cho học sinh lớp 10–12 trên cả nước. Số Zalo, email và ngày sinh của bạn không bao giờ hiện trên bảng xếp hạng."
        actions={
          !registered ? (
            <Link href="/dang-nhap" className={buttonClass('outline', 'sm')}>
              Đã có hồ sơ? Đăng nhập
            </Link>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <form onSubmit={handleSubmit} noValidate className="space-y-4 lg:col-span-8">
          <Card>
            <CardTitle icon={<UserRound className="h-4 w-4 text-slate-500" strokeWidth={1.75} />}>
              Thông tin của bạn
            </CardTitle>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Họ và tên" htmlFor={id('name')} required error={errors.fullName}>
                <input
                  id={id('name')}
                  disabled={locked}
                  className={inputClass}
                  value={fullName}
                  autoComplete="name"
                  onChange={(e) => {
                    setFullName(e.target.value);
                    touch('fullName');
                  }}
                />
              </Field>
              <Field
                label="Biệt danh"
                htmlFor={id('nick')}
                hint={apiEnabled ? 'Tên hiện trên bảng xếp hạng. Để trống thì bảng hiện mã dự thi của bạn.' : 'Tên hiện trên bảng xếp hạng. Để trống thì dùng tên của bạn.'}
              >
                <input
                  id={id('nick')}
                  className={inputClass}
                  value={nickname}
                  maxLength={24}
                  onChange={(e) => {
                    setNickname(e.target.value);
                    setSaved(false);
                  }}
                />
              </Field>
              <Field label="Ngày sinh" htmlFor={id('dob')} required error={errors.dob}>
                <DatePicker
                  id={id('dob')}
                  disabled={locked}
                  data-testid="dob-picker"
                  className={cx(inputClass, 'font-mono tabular-nums')}
                  value={dob}
                  min="2005-01-01"
                  max="2013-12-31"
                  placeholder="Chọn ngày sinh"
                  onChange={(v) => {
                    setDob(v);
                    touch('dob');
                  }}
                />
              </Field>
              <Field label="Email" htmlFor={id('email')} required error={errors.email}>
                <input
                  id={id('email')}
                  disabled={locked}
                  type="email"
                  className={inputClass}
                  value={email}
                  autoComplete="email"
                  onChange={(e) => {
                    setEmail(e.target.value);
                    touch('email');
                  }}
                />
              </Field>
              {!locked && !registered && (
                <>
                  <Field
                    label="Mật khẩu"
                    htmlFor={id('password')}
                    required
                    error={errors.password}
                    hint={`Ít nhất ${PASSWORD_MIN} ký tự. Bạn dùng mật khẩu này cùng số Zalo để đăng nhập.`}
                  >
                    <input
                      id={id('password')}
                      data-testid="reg-password"
                      type="password"
                      className={inputClass}
                      value={password}
                      autoComplete="new-password"
                      onChange={(e) => {
                        setPassword(e.target.value);
                        touch('password');
                      }}
                    />
                  </Field>
                  <Field label="Nhập lại mật khẩu" htmlFor={id('password-again')} required error={errors.passwordAgain}>
                    <input
                      id={id('password-again')}
                      data-testid="reg-password-again"
                      type="password"
                      className={inputClass}
                      value={passwordAgain}
                      autoComplete="new-password"
                      onChange={(e) => {
                        setPasswordAgain(e.target.value);
                        touch('passwordAgain');
                      }}
                    />
                  </Field>
                </>
              )}
            </div>

            {under16 && (
              <div className="mt-4 space-y-4" data-testid="guardian-section">
                <Notice
                  tone="warn"
                  icon={<ShieldCheck className="h-4 w-4" strokeWidth={1.75} />}
                  title="Bạn chưa đủ 16 tuổi nên cần phụ huynh đồng ý"
                >
                  Sau khi đăng ký, phụ huynh hoặc người giám hộ nhận đường dẫn xác nhận qua Zalo hoặc email. Tài khoản chỉ
                  vào thi được sau khi có xác nhận. Quá 7 ngày chưa xác nhận thì hồ sơ bị xoá, hệ
                  thống gửi email nhắc bạn vào ngày thứ 6.
                </Notice>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field
                    label="Họ tên phụ huynh hoặc người giám hộ"
                    htmlFor={id('gname')}
                    required
                    error={errors.guardianName}
                  >
                    <input
                      id={id('gname')}
                      disabled={locked}
                      className={inputClass}
                      value={guardianName}
                      onChange={(e) => {
                        setGuardianName(e.target.value);
                        touch('guardianName');
                      }}
                    />
                  </Field>
                  <Field
                    label="Số Zalo của phụ huynh"
                    htmlFor={id('gphone')}
                    required
                    error={errors.guardianPhone}
                  >
                    <input
                      id={id('gphone')}
                      disabled={locked}
                      inputMode="numeric"
                      className={cx(inputClass, 'font-mono tabular-nums')}
                      value={guardianPhone}
                      maxLength={10}
                      onChange={(e) => {
                        setGuardianPhone(e.target.value.replace(/\D/g, ''));
                        touch('guardianPhone');
                      }}
                    />
                  </Field>
                  <Field
                    label="Email của phụ huynh"
                    htmlFor={id('gemail')}
                    hint="Không bắt buộc. Có email thì đường dẫn xác nhận được gửi thêm qua thư."
                    error={errors.guardianEmail}
                  >
                    <input
                      id={id('gemail')}
                      type="email"
                      autoComplete="off"
                      disabled={locked}
                      className={inputClass}
                      value={guardianEmail}
                      onChange={(e) => {
                        setGuardianEmail(e.target.value);
                        touch('guardianEmail');
                      }}
                    />
                  </Field>
                </div>
              </div>
            )}
            {under18 && (
              <Notice
                className="mt-4"
                icon={<ShieldCheck className="h-4 w-4 text-[#1D4ED8]" strokeWidth={1.75} />}
              >
                Bạn luyện tập và thi bình thường. Khi nhận giải hoặc khi Ban Tổ chức muốn đăng hình
                ảnh của bạn, người đại diện của bạn cần xác nhận trước.
              </Notice>
            )}
          </Card>

          <Card>
            <CardTitle icon={<School className="h-4 w-4 text-slate-500" strokeWidth={1.75} />}>
              Trường và lớp
            </CardTitle>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Tỉnh, thành phố" htmlFor={id('province')} required>
                <Select
                  id={id('province')}
                  disabled={locked}
                  className={inputClass}
                  value={province}
                  onChange={(e) => {
                    setProvince(e.target.value);
                    setSchoolId('');
                    setSchoolQuery('');
                    setSaved(false);
                  }}
                >
                  {PROVINCES.map((p) => (
                    <option key={p.name} value={p.name}>
                      {p.name}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field
                label="Trường THPT"
                htmlFor={id('school')}
                required
                error={schoolId === OTHER_SCHOOL ? undefined : errors.school}
                hint="Gõ vài chữ trong tên trường rồi chọn."
              >
                <div className="relative">
                  <input
                    id={id('school')}
                    disabled={locked}
                    role="combobox"
                    aria-expanded={schoolOpen}
                    aria-controls={id('school-list')}
                    aria-autocomplete="list"
                    autoComplete="off"
                    className={inputClass}
                    data-testid="school-combobox"
                    placeholder={schoolId === OTHER_SCHOOL ? 'Không có trong danh sách' : 'Tìm trường'}
                    value={schoolQuery}
                    onFocus={() => {
                      setSchoolOpen(true);
                      setSchoolCursor(0);
                    }}
                    onBlur={() => window.setTimeout(() => setSchoolOpen(false), 120)}
                    onChange={(e) => {
                      setSchoolQuery(e.target.value);
                      setSchoolId('');
                      setSchoolOpen(true);
                      setSchoolCursor(0);
                      setSaved(false);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowDown') {
                        e.preventDefault();
                        setSchoolOpen(true);
                        setSchoolCursor((c) => Math.min(schoolOptions.length - 1, c + 1));
                      } else if (e.key === 'ArrowUp') {
                        e.preventDefault();
                        setSchoolCursor((c) => Math.max(0, c - 1));
                      } else if (e.key === 'Enter' && schoolOpen) {
                        e.preventDefault();
                        const o = schoolOptions[schoolCursor];
                        if (o) pickSchool(o.id, o.name);
                      } else if (e.key === 'Escape') {
                        setSchoolOpen(false);
                      }
                    }}
                  />
                  {schoolOpen && (
                    <ul
                      id={id('school-list')}
                      role="listbox"
                      className="absolute left-0 right-0 top-full z-20 mt-1 max-h-60 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-lg"
                    >
                      {schoolOptions.map((o, i) => (
                        <li
                          key={o.id}
                          role="option"
                          aria-selected={o.id === schoolId}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            pickSchool(o.id, o.name);
                          }}
                          onMouseEnter={() => setSchoolCursor(i)}
                          className={cx(
                            'flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm',
                            i === schoolCursor ? 'bg-slate-100' : undefined,
                            o.id === OTHER_SCHOOL ? 'text-slate-600' : 'text-[#0F2942]',
                          )}
                        >
                          <span>{o.name}</span>
                          {o.id === schoolId && <Check className="h-4 w-4 shrink-0" strokeWidth={1.75} />}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </Field>

              {schoolId === OTHER_SCHOOL && (
                <div className="sm:col-span-2">
                  <Field
                    label="Tên trường của bạn"
                    htmlFor={id('custom-school')}
                    required
                    error={errors.school}
                    hint="Ban Tổ chức sẽ kiểm tra và chuẩn hoá tên trường này."
                  >
                    <input
                      id={id('custom-school')}
                      disabled={locked}
                      className={inputClass}
                      data-testid="custom-school-input"
                      value={customSchoolName}
                      onChange={(e) => {
                        setCustomSchoolName(e.target.value);
                        touch('school');
                      }}
                    />
                  </Field>
                </div>
              )}

              <Field label="Khối" htmlFor={id('grade')} required>
                <Select
                  id={id('grade')}
                  disabled={locked}
                  className={inputClass}
                  value={grade}
                  onChange={(e) => {
                    setGrade(e.target.value as '10' | '11' | '12');
                    setSaved(false);
                  }}
                >
                  <option value="10">Khối 10</option>
                  <option value="11">Khối 11</option>
                  <option value="12">Khối 12</option>
                </Select>
              </Field>
              <Field label="Lớp" htmlFor={id('class')} required error={errors.className}>
                <input
                  id={id('class')}
                  className={inputClass}
                  value={className}
                  maxLength={12}
                  placeholder="11A1"
                  onChange={(e) => {
                    setClassName(e.target.value);
                    touch('className');
                  }}
                />
              </Field>
            </div>
          </Card>

          <Card>
            <CardTitle
              icon={<MessageSquare className="h-4 w-4 text-slate-500" strokeWidth={1.75} />}
              hint={
                zaloVerified ? (
                  <Badge tone="success">
                    <Check className="h-3.5 w-3.5" strokeWidth={2} />
                    Đã xác thực
                  </Badge>
                ) : (
                  <Badge tone="warn">Chưa xác thực</Badge>
                )
              }
            >
              Xác thực số Zalo
            </CardTitle>

            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start">
              <div className="flex-1">
                <Field
                  label="Số điện thoại Zalo"
                  htmlFor={id('zalo')}
                  required
                  error={errors.zaloPhone}
                  hint="Mỗi số chỉ đăng ký được một tài khoản."
                >
                  <input
                    id={id('zalo')}
                    disabled={locked}
                    inputMode="numeric"
                    autoComplete="tel"
                    className={cx(inputClass, 'font-mono tabular-nums')}
                    data-testid="zalo-phone-input"
                    value={zaloPhone}
                    maxLength={10}
                    onChange={(e) => {
                      setZaloPhone(e.target.value.replace(/\D/g, ''));
                      setOtpSent(false);
                      touch('zaloPhone');
                    }}
                  />
                </Field>
              </div>
              {!zaloVerified && (
                <Button
                  variant="primary"
                  className="sm:mt-[26px]"
                  data-testid="send-otp-btn"
                  onClick={sendOtp}
                  disabled={sendsLeft <= 0 || otpResendIn > 0}
                >
                  {otpSends === 0
                    ? 'Gửi mã qua Zalo'
                    : otpResendIn > 0
                      ? `Gửi lại sau ${otpResendIn} giây`
                      : 'Gửi lại mã'}
                </Button>
              )}
            </div>

            {!zaloVerified && otpSent && (
              <div className="mt-4 space-y-3 rounded-xl bg-slate-50 p-4">
                <Field
                  label={`Mã ${OTP_LENGTH} chữ số`}
                  htmlFor={id('otp')}
                  error={errors.otp}
                  hint={
                    otpExpiresIn > 0 ? (
                      <>
                        Mã còn hiệu lực{' '}
                        <span className="font-mono tabular-nums">{mmss(otpExpiresIn)}</span>. Còn{' '}
                        {sendsLeft} lần gửi lại trong hôm nay.
                      </>
                    ) : (
                      'Mã đã hết hạn.'
                    )
                  }
                >
                  <div className="flex gap-2">
                    <input
                      id={id('otp')}
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      className={cx(inputClass, 'max-w-[11rem] font-mono text-base tracking-[0.3em] tabular-nums')}
                      data-testid="otp-input"
                      value={otpCode}
                      maxLength={OTP_LENGTH}
                      onChange={(e) => {
                        setOtpCode(e.target.value.replace(/\D/g, ''));
                        if (errors.otp) setErrors((x) => ({ ...x, otp: undefined }));
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          if (otpCode.length === OTP_LENGTH) verifyOtp();
                        }
                      }}
                    />
                    <Button
                      variant="primary"
                      data-testid="verify-otp-btn"
                      onClick={verifyOtp}
                      disabled={otpCode.length !== OTP_LENGTH}
                    >
                      Xác nhận
                    </Button>
                  </div>
                </Field>
                {apiEnabled ? (
                  <p className="text-xs text-slate-500">
                    Số đã có hồ sơ thì không đăng ký lại được: bạn bấm Đăng nhập ở đầu trang.
                  </p>
                ) : (
                  <p className="text-xs text-slate-500">
                    Bản dựng thử chưa nối Zalo nên không có tin nhắn thật. Nhập{' '}
                    <span className="font-mono font-semibold text-[#0F2942]">{SAMPLE_OTP}</span> để đi
                    tiếp.
                  </p>
                )}
              </div>
            )}

            {!zaloVerified && sendsLeft <= 0 && (
              <Notice
                className="mt-4"
                tone="warn"
                icon={<AlertTriangle className="h-4 w-4" strokeWidth={1.75} />}
                title="Bạn đã dùng hết 3 lần gửi mã hôm nay"
              >
                <p>
                  Nhắn tin cho Zalo OA chính thức của Ban Tổ chức để được xác minh thay cho mã.
                </p>
                {!apiEnabled && (
                  <Button size="sm" className="mt-2" data-testid="zalo-oa-btn" onClick={verifyViaZaloOa}>
                    Tôi đã nhắn Zalo OA
                  </Button>
                )}
              </Notice>
            )}
          </Card>

          <Card>
            <CardTitle hint="Không ảnh hưởng tới điểm">Bạn đồng hành</CardTitle>
            <div role="radiogroup" aria-label="Bạn đồng hành" className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {COMPANIONS.map((c) => {
                const selected = companion === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    data-testid={`companion-${c.id}`}
                    onClick={() => {
                      setCompanion(c.id);
                      setSaved(false);
                    }}
                    className={cx(
                      'flex items-center gap-3.5 rounded-2xl border p-3.5 text-left',
                      selected
                        ? 'border-[#0F2942] bg-slate-50 shadow-[inset_0_0_0_1px_#0F2942]'
                        : 'border-slate-200 bg-white hover:bg-slate-50',
                    )}
                  >
                    <CompanionAvatar companion={c.id} size={48} className="shrink-0" />
                    <span className="min-w-0">
                      <span className="block text-sm font-bold text-[#0F2942]">
                        {c.name}{' '}
                        <span className="font-medium text-slate-500">· {c.role}</span>
                      </span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-slate-600">
                        {c.description}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </Card>

          <Card>
            <label className="flex cursor-pointer items-start gap-3 text-sm text-[#0F2942]">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 shrink-0 accent-[#0F2942]"
                data-testid="terms-checkbox"
                checked={acceptedTerms}
                onChange={(e) => {
                  setAcceptedTerms(e.target.checked);
                  touch('terms');
                }}
              />
              <span>
                Tôi đã đọc và đồng ý với Thể lệ cuộc thi, và đồng ý để Ban Tổ chức dùng thông tin
                trên cho việc tổ chức cuộc&nbsp;thi.<span className="text-rose-600">&nbsp;*</span>
              </span>
            </label>
            {errors.terms && (
              <p className="mt-2 pl-7 text-xs text-rose-700" role="alert">
                {errors.terms}
              </p>
            )}

            {errorCount > 0 && (
              <Notice
                className="mt-4"
                tone="danger"
                icon={<AlertTriangle className="h-4 w-4" strokeWidth={1.75} />}
              >
                Còn {errorCount} chỗ cần sửa ở phía trên.
              </Notice>
            )}
            {formError && (
              <Notice className="mt-4" tone="danger" icon={<AlertTriangle className="h-4 w-4" strokeWidth={1.75} />}>
                {formError}
              </Notice>
            )}
            {locked && (
              <p className="mt-4 text-xs text-slate-500">
                Họ tên, ngày sinh, email, trường và số Zalo đã chốt khi đăng ký. Bạn chỉ sửa được biệt danh, lớp và bạn
                đồng hành; cần sửa mục khác thì liên hệ Ban Tổ chức.
              </p>
            )}
            {saved && (
              <div data-testid="save-notice">
                <Notice
                  className="mt-4"
                  tone="success"
                  icon={<CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />}
                >
                  {(apiEnabled ? profile.consentStatus === 'pending' : under16 && !profile.parentConsentApproved)
                    ? 'Đã lưu hồ sơ. Tài khoản chờ phụ huynh xác nhận.'
                    : 'Đã lưu hồ sơ. Bạn vào Tổng quan để xem lịch mở của từng vòng.'}
                </Notice>
              </div>
            )}

            <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              {locked && (
                <Button data-testid="sign-out-btn" onClick={signOut}>
                  Đăng xuất
                </Button>
              )}
              {registered && (
                <Link href="/tong-quan" className={buttonClass('outline')}>
                  Về Tổng quan
                </Link>
              )}
              <LoadingButton
                run={submit}
                tone={registered ? 'navy' : 'accent'}
                busyLabel="Đang lưu hồ sơ"
                doneLabel="Đã lưu hồ sơ"
                data-testid="register-submit-btn"
              >
                {registered ? 'Lưu thay đổi' : 'Hoàn tất đăng ký'}
              </LoadingButton>
            </div>
          </Card>
        </form>

        <aside className="space-y-4 lg:sticky lg:top-20 lg:col-span-4">
          <Card as="div">
            <CardTitle>Trạng thái tài khoản</CardTitle>
            <dl className="mt-3 divide-y divide-slate-100 text-sm">
              <StatusRow label="Hồ sơ">
                {registered ? <Badge tone="success">Đã đăng ký</Badge> : <Badge>Chưa đăng ký</Badge>}
              </StatusRow>
              <StatusRow label="Số Zalo">
                {profile.zaloVerified ? (
                  <Badge tone="success">
                    {profile.zaloVerificationMethod === 'ZALO_OA' ? 'Xác minh qua Zalo OA' : 'Đã xác thực'}
                  </Badge>
                ) : (
                  <Badge tone="warn">Chưa xác thực</Badge>
                )}
              </StatusRow>
              <StatusRow label="Trường">
                {profile.unverifiedSchool ? (
                  <Badge tone="warn">Chờ kiểm tra tên trường</Badge>
                ) : (
                  <Badge tone="success">Có trong danh mục</Badge>
                )}
              </StatusRow>
              <StatusRow label="Quyền vào thi">
                {waitingParent || (!apiEnabled && profile.ageStatus === 'PENDING_PARENT_CONSENT') ? (
                  <Badge tone="danger">Chờ phụ huynh xác nhận</Badge>
                ) : apiEnabled && profile.consentStatus === 'rejected' ? (
                  <Badge tone="danger">Phiếu phụ huynh bị từ chối</Badge>
                ) : (
                  <Badge tone="success">Được vào thi</Badge>
                )}
              </StatusRow>
            </dl>

            {waitingParent && apiEnabled && (
              <p className="mt-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                Đường dẫn xác nhận đã được gửi tới số của phụ huynh. Hồ sơ chưa được xác nhận sau 7 ngày sẽ bị xóa.
              </p>
            )}
            {waitingParent && !apiEnabled && (
              <div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                <p>
                  Bản dựng thử chưa gửi được lời mời cho phụ huynh. Bấm nút dưới để xem tài khoản sau
                  khi phụ huynh đồng ý.
                </p>
                <Button size="sm" data-testid="approve-parent-btn" onClick={approveParentConsent}>
                  Xác nhận thay phụ huynh
                </Button>
              </div>
            )}
          </Card>

          <Card as="div">
            <CardTitle icon={<CalendarDays className="h-4 w-4 text-slate-500" strokeWidth={1.75} />}>
              Lịch mùa thi
            </CardTitle>
            <ol className="mt-3 space-y-3">
              {SCHEDULE.map((e) => (
                <li key={e.title} className="grid grid-cols-[auto_1fr] gap-x-3">
                  <span className="mt-1.5 h-2 w-2 rounded-full bg-slate-300" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0F2942]">{e.title}</p>
                    <p className="font-mono text-xs tabular-nums text-slate-600">{e.date}</p>
                    <p className="text-xs text-slate-500">{e.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-4 flex items-start gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
              <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              Giờ thi tính theo giờ Việt Nam. Phòng thi mở đúng 20:00 và đóng lúc 21:30.
            </p>
          </Card>

          <Link href="/#giai-thuong" className={cx(buttonClass('outline'), 'w-full')}>
            Xem 92 giải thưởng
          </Link>
        </aside>
      </div>
    </Page>
  );
};

function StatusRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <dt className="text-slate-600">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
