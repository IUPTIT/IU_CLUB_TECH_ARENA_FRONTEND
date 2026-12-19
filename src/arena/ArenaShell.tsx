'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { ShieldAlert, Smartphone } from 'lucide-react';
import { ApiError, api, apiEnabled, getSessionToken, getStaffToken, setSessionToken, setStaffToken } from './api/client';
import { fromServer } from './pages/HomeRegisterPage';
import { applyServerRounds } from './data/schedule';
import { ArenaProvider, useArena } from './context/ArenaContext';
import { TopBar } from './components/TopBar';
import { PointerFx } from '@/components/PointerFx';
import { Scene3D, type SceneStage } from '@/components/Scene3D';
import { QuickTourModal } from './components/QuickTourModal';

// Mỗi trang trong app có một cảnh 3D riêng; đổi trang thì đám điểm bay từ hình cũ sang hình mới.
const ROUTE_SCENES: [string, SceneStage][] = [
  ['/tong-quan', { shape: 'globe', x: 0.72, y: -0.2, scale: 1.1 }],
  ['/ban-do', { shape: 'ring', x: -0.74, y: 0.3, scale: 1.1, color: '45, 212, 191' }],
  ['/vong-1', { shape: 'cube', x: 0.74, y: 0.2, scale: 0.85 }],
  ['/vong-2', { shape: 'octa', x: -0.74, y: 0.15, scale: 0.95, color: '45, 212, 191' }],
  ['/vong-3', { shape: 'ico', x: 0.74, y: 0.1, scale: 0.95, color: '255, 194, 51' }],
  ['/bang-xep-hang', { shape: 'wave', x: 0, y: 0.55, scale: 1.7 }],
  ['/dang-ky', { shape: 'helix', x: 0.8, y: 0, scale: 1.1 }],
  ['/dang-nhap', { shape: 'ico', x: -0.5, y: 0.1, scale: 1.1 }],
];
const FALLBACK_SCENE: SceneStage = { shape: 'field', scale: 1.25 };
const routeScene = (pathname: string) => ROUTE_SCENES.find(([path]) => pathname.startsWith(path))?.[1] ?? FALLBACK_SCENE;

const TourContext = createContext<() => void>(() => {});
/** Mở hướng dẫn nhanh từ bất kỳ màn nào trong khung app. */
export const useOpenTour = () => useContext(TourContext);

const Shell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { state, dismissSingleSessionAlert, setActiveTab, setRole, saveProfile, serverNotice, dismissServerNotice } = useArena();
  const [tourOpen, setTourOpen] = useState(false);
  const openTour = () => setTourOpen(true);
  const pathname = usePathname();

  // Có phiên thí sinh mà máy này chưa có hồ sơ (vừa xóa dữ liệu trình duyệt, hoặc bản lưu cũ bị bỏ): nạp lại hồ sơ từ máy chủ.
  const registered = state.profile.isRegistered;
  useEffect(() => {
    if (!apiEnabled || registered || !getSessionToken()) return;
    let alive = true;
    api
      .me()
      .then(({ contestant }) => alive && saveProfile(fromServer(contestant)))
      .catch((err) => {
        if (alive && err instanceof ApiError && err.status === 401) setSessionToken(null);
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [registered]);

  // Lịch và trạng thái vòng thi lấy từ máy chủ, làm mới mỗi phút để theo kịp lệnh bù giờ hoặc khóa cổng.
  useEffect(() => {
    if (!apiEnabled) return;
    let alive = true;
    const pull = () =>
      api
        .rounds()
        .then(({ rounds }) => alive && applyServerRounds(rounds))
        .catch(() => undefined);
    pull();
    const timer = window.setInterval(pull, 60_000);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, []);

  // Khi nối API, vai Ban Tổ chức phải đi kèm một phiên đăng nhập còn hiệu lực trên máy chủ.
  const role = state.role;
  useEffect(() => {
    if (!apiEnabled) return;
    let alive = true;
    if (!getStaffToken()) {
      if (role === 'admin') setRole('student');
      return;
    }
    api
      .staffMe()
      .then(() => alive && role !== 'admin' && setRole('admin'))
      .catch((err) => {
        if (!alive || !(err instanceof ApiError) || err.status !== 401) return;
        setStaffToken(null);
        setRole('student');
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role]);

  return (
    <TourContext.Provider value={openTour}>
      <div className="arena-shell night min-h-screen flex flex-col text-[#0F2942] overflow-x-hidden">
        <PointerFx />
        <Scene3D stages={[routeScene(pathname)]} className="fx-backdrop" />
        <TopBar onOpenTour={openTour} />

        <main className="flex-1">{children}</main>

        <footer className="night mt-10 border-t border-slate-200 bg-white">
          <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-500">
            <div>
              <strong className="text-[#0F2942]">RIPT Tech Arena 2026–2027</strong> · Giải cứu Trường
              Thông Minh · Viện Khoa học Kỹ thuật Bưu điện (RIPT) – PTIT, IU CLUB &amp; Liên chi Đoàn
              Viện.
            </div>
            <div className="flex items-center gap-4">
              <span className="font-mono text-[11px] text-slate-500 tabular-nums">92 giải · 52.000.000 VNĐ</span>
            </div>
          </div>
        </footer>

        {serverNotice && (
          <div
            role="alert"
            data-testid="server-notice"
            className="fixed inset-x-3 bottom-4 z-50 mx-auto flex max-w-xl items-start gap-3 rounded-xl border border-amber-300/40 bg-[#1c1a12] p-4 text-sm text-amber-100 shadow-xl"
          >
            <p className="min-w-0 flex-1 leading-relaxed">{serverNotice}</p>
            <button
              type="button"
              onClick={dismissServerNotice}
              className="shrink-0 rounded-md px-2 py-1 font-semibold text-amber-200 hover:bg-white/10"
            >
              Đã hiểu
            </button>
          </div>
        )}

        {state.singleSessionAlert && (
          <div
            role="dialog"
            aria-modal="true"
            data-testid="single-session-modal"
            className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
          >
            <div className="bg-white border border-slate-200 rounded-[12px] max-w-md w-full p-5 space-y-4 shadow-xl">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-[8px] bg-red-50 text-[#C8102E] flex items-center justify-center shrink-0">
                  <Smartphone className="w-5 h-5" strokeWidth={1.75} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#0F2942]">
                    Tài khoản vừa đăng nhập ở thiết bị khác
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed mt-1.5">
                    Trong giờ thi, mỗi tài khoản chỉ được mở một phiên. Phiên cũ của{' '}
                    <strong>{state.profile.fullName}</strong> đã bị đăng xuất và sự kiện được ghi vào
                    nhật ký hệ thống để Ban Tổ chức đối chiếu.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    dismissSingleSessionAlert();
                    setRole('admin');
                    setActiveTab('rankings');
                  }}
                  className="h-10 px-3 rounded-[8px] border border-slate-200 hover:bg-slate-50 text-sm font-semibold text-[#0F2942] inline-flex items-center gap-1.5"
                >
                  <ShieldAlert className="w-4 h-4 text-[#C8102E]" strokeWidth={1.75} />
                  Xem nhật ký
                </button>
                <button
                  type="button"
                  data-testid="dismiss-single-session-btn"
                  onClick={dismissSingleSessionAlert}
                  className="h-10 px-4 rounded-[8px] bg-[#0F2942] hover:bg-[#173a5c] text-white text-sm font-semibold"
                >
                  Giữ phiên này
                </button>
              </div>
            </div>
          </div>
        )}
        <QuickTourModal open={tourOpen && role !== 'admin'} onClose={() => setTourOpen(false)} />
      </div>
    </TourContext.Provider>
  );
};

export default function ArenaShell({ children }: { children: React.ReactNode }) {
  return (
    <ArenaProvider>
      <Shell>{children}</Shell>
    </ArenaProvider>
  );
}
