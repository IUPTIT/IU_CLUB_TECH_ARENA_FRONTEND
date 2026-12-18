'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import Link from 'next/link';
import { ShieldAlert, Smartphone } from 'lucide-react';
import { ApiError, api, apiEnabled, getStaffToken, setStaffToken } from './api/client';
import { ArenaProvider, useArena } from './context/ArenaContext';
import { TopBar } from './components/TopBar';
import { PointerFx } from '@/components/PointerFx';
import { Net3D } from '@/components/Net3D';
import { QuickTourModal } from './components/QuickTourModal';

const TourContext = createContext<() => void>(() => {});
/** Mở hướng dẫn nhanh từ bất kỳ màn nào trong khung app. */
export const useOpenTour = () => useContext(TourContext);

const Shell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { state, dismissSingleSessionAlert, setActiveTab, setRole } = useArena();
  const [tourOpen, setTourOpen] = useState(false);
  const openTour = () => setTourOpen(true);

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
        <Net3D variant="field" count={220} className="fx-backdrop" />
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
        <QuickTourModal open={tourOpen} onClose={() => setTourOpen(false)} />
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
