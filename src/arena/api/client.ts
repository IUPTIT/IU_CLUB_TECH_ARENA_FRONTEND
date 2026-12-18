// Cầu nối tới máy chủ RIPT Tech Arena. Chưa đặt NEXT_PUBLIC_API_URL thì app chạy ở chế độ mô phỏng trên trình duyệt.
const BASE = (process.env.NEXT_PUBLIC_API_URL ?? '').replace(/\/$/, '');

export const apiEnabled = BASE !== '';

const SESSION_KEY = 'ript_tech_arena_session_token';
/** Phát ra mỗi khi phiên đăng nhập trên máy này đổi, để thanh điều hướng cập nhật ngay. */
export const SESSION_EVENT = 'ript-session-change';

export const getSessionToken = (): string | null =>
  typeof window === 'undefined' ? null : window.localStorage.getItem(SESSION_KEY);

export function setSessionToken(token: string | null) {
  if (token) window.localStorage.setItem(SESSION_KEY, token);
  else window.localStorage.removeItem(SESSION_KEY);
  window.dispatchEvent(new Event(SESSION_EVENT));
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

async function call<T>(method: string, path: string, opts: { body?: unknown; token?: string | null } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers: {
        ...(opts.body !== undefined ? { 'content-type': 'application/json' } : {}),
        ...(opts.token ? { authorization: `Bearer ${opts.token}` } : {}),
      },
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'NETWORK', 'Không kết nối được máy chủ. Bạn kiểm tra mạng rồi thử lại.');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const e = data?.error;
    throw new ApiError(res.status, e?.code ?? 'UNKNOWN', e?.message ?? 'Máy chủ gặp lỗi. Bạn thử lại sau.', e?.details);
  }
  return data as T;
}

export interface ServerContestant {
  code: string;
  fullName: string;
  nickname: string;
  birthDate: string;
  email: string;
  phone: string;
  province: string;
  school: { id: string | null; name: string; status: 'listed' | 'pending' };
  grade: 10 | 11 | 12;
  className: string;
  companion: 'byte' | 'lua' | 'cu_dem' | 'mach';
  guardian: { name: string; phone: string } | null;
  consentStatus: 'not_required' | 'pending' | 'confirmed';
  representativeRequired: boolean;
  canCompete: boolean;
}

export interface OtpTicket {
  expiresIn: number;
  resendIn: number;
  sendsLeftToday: number;
}

type WithSession = { contestant: ServerContestant; sessionToken: string };

export const api = {
  requestOtp: (phone: string) => call<OtpTicket>('POST', '/auth/otp/request', { body: { phone } }),
  verifyOtp: (phone: string, code: string) =>
    call<{ phoneToken: string }>('POST', '/auth/otp/verify', { body: { phone, code } }),
  login: (phoneToken: string) => call<WithSession>('POST', '/auth/session', { token: phoneToken }),
  register: (phoneToken: string, body: Record<string, unknown>) =>
    call<WithSession>('POST', '/contestants', { token: phoneToken, body }),
  me: () => call<{ contestant: ServerContestant }>('GET', '/me', { token: getSessionToken() }),
  updateMe: (body: Record<string, unknown>) =>
    call<{ contestant: ServerContestant }>('PATCH', '/me', { token: getSessionToken(), body }),
  confirmConsent: (token: string) =>
    call<{ contestant: { fullName: string; consentStatus: string } }>('POST', '/consent/confirm', { body: { token } }),
};
