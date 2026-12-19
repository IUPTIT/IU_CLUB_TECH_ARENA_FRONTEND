'use client';

import { useSyncExternalStore } from 'react';
import { SESSION_EVENT, apiEnabled, getSessionToken } from '../api/client';
import { useArena } from '../context/ArenaContext';

/** Đồng hồ nhảy mỗi giây. Trên máy chủ trả 0 để lần vẽ đầu ở trình duyệt khớp với HTML đã gửi. */
const tick = (onChange: () => void) => {
  const id = window.setInterval(onChange, 1000);
  return () => window.clearInterval(id);
};
export const useNow = () =>
  useSyncExternalStore(
    tick,
    () => Math.floor(Date.now() / 1000) * 1000,
    () => 0,
  );

const watchSession = (onChange: () => void) => {
  window.addEventListener('storage', onChange);
  window.addEventListener(SESSION_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(SESSION_EVENT, onChange);
  };
};

/** Người đang xem đã có hồ sơ thí sinh chưa. Khi nối API còn cần phiên đăng nhập trên máy này. */
export function useSignedIn() {
  const { state } = useArena();
  const token = useSyncExternalStore(watchSession, getSessionToken, () => null);
  return state.profile.isRegistered && (!apiEnabled || token !== null);
}

/**
 * Thí sinh dưới 16 tuổi chưa có phụ huynh đồng ý (đang chờ hoặc bị từ chối) thì chưa vào đêm thi được.
 * Khi nối API lấy theo trạng thái phiếu máy chủ trả về, vì máy chủ cũng từ chối bài nộp của các hồ sơ này.
 */
export function useConsentLocked() {
  const { profile } = useArena().state;
  return apiEnabled
    ? profile.consentStatus === 'pending' || profile.consentStatus === 'rejected'
    : profile.ageStatus === 'PENDING_PARENT_CONSENT';
}

// Xem trước phòng thi khi chưa tới ngày: chỉ giữ trong phiên trình duyệt này.
const PREVIEW_KEY = 'ript_tech_arena_round_preview';
const PREVIEW_EVENT = 'ript-round-preview';
const watchPreview = (onChange: () => void) => {
  window.addEventListener(PREVIEW_EVENT, onChange);
  return () => window.removeEventListener(PREVIEW_EVENT, onChange);
};
export const useRoundPreview = () =>
  useSyncExternalStore(
    watchPreview,
    () => window.sessionStorage.getItem(PREVIEW_KEY) === '1',
    () => false,
  );
export function setRoundPreview(on: boolean) {
  if (on) window.sessionStorage.setItem(PREVIEW_KEY, '1');
  else window.sessionStorage.removeItem(PREVIEW_KEY);
  window.dispatchEvent(new Event(PREVIEW_EVENT));
}
