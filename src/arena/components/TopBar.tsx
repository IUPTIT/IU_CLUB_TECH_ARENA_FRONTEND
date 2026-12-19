'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Compass, LogOut, Menu, User, X } from 'lucide-react';
import { useArena } from '../context/ArenaContext';
import { CompanionAvatar } from './CompanionAvatar';
import { setStaffToken } from '../api/client';
import { useSignedIn } from '../hooks/session';
import { BrandMark } from '@/components/BrandMark';
import { cx } from '../ui';

// Các vòng thi không nằm trên menu: mỗi vòng mở vào một ngày riêng và đi vào từ trang Tổng quan.
const NAV_ITEMS = [
  { href: '/tong-quan', label: 'Tổng quan' },
  { href: '/ban-do', label: 'Bản đồ' },
  { href: '/on-tap', label: 'Ôn tập' },
  { href: '/bang-xep-hang', label: 'Xếp hạng' },
  { href: '/kham-pha-nganh', label: 'Khám phá ngành' },
];
const GUEST_ITEMS = [
  { href: '/on-tap', label: 'Ôn tập' },
  { href: '/bang-xep-hang', label: 'Xếp hạng' },
  { href: '/kham-pha-nganh', label: 'Khám phá ngành' },
];
const ADMIN_ITEM = { href: '/quan-tri', label: 'Quản trị' };

interface TopBarProps {
  onOpenTour?: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ onOpenTour }) => {
  const { state, setRole, cluesCount, currentUserSeasonT } = useArena();
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  const isAdmin = state.role === 'admin';
  const signedIn = useSignedIn();
  const base = signedIn ? NAV_ITEMS : GUEST_ITEMS;
  const items = isAdmin ? [...base, ADMIN_ITEM] : base;
  const inRound = pathname.startsWith('/vong-');

  const leaveAdmin = () => {
    setStaffToken(null);
    setRole('student');
    if (pathname === ADMIN_ITEM.href) router.push('/dang-nhap');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  return (
    <header className="night sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-[1320px] items-center gap-4 px-4 sm:px-6">
        <Link
          href="/"
          rel="home"
          className="flex shrink-0 items-center gap-2.5 whitespace-nowrap"
          aria-label="Về trang chủ RIPT Tech Arena"
        >
          <BrandMark className="h-9 w-9 shrink-0" />
          <span className="hidden text-[15px] font-bold tracking-[-0.02em] text-[#0F2942] sm:inline">
            RIPT Tech Arena
          </span>
        </Link>

        <nav aria-label="Điều hướng chính" className="hidden items-center gap-1 md:flex">
          {items.map((item) => {
            const active = pathname === item.href || (item.href === '/tong-quan' && inRound);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cx(
                  'arena-nav relative flex h-9 items-center rounded-lg px-3 text-sm whitespace-nowrap',
                  active
                    ? 'is-active font-semibold text-[#0F2942]'
                    : 'font-medium text-slate-600 hover:bg-slate-50 hover:text-[#0F2942]',
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2">
          <div className={cx("hidden items-center gap-2.5 pr-1 text-xs text-slate-600", signedIn && "xl:flex")}>
            <CompanionAvatar companion={state.profile.companion} size={28} />
            <span className="max-w-[120px] truncate text-sm font-semibold text-[#0F2942]">
              {state.profile.nickname || state.profile.fullName}
            </span>
            <span className="font-mono tabular-nums" title="Mảnh manh mối đã thu thập">
              {cluesCount}/15 mảnh
            </span>
            <span className="font-mono font-semibold tabular-nums text-[#0F2942]" title="Tổng điểm code toàn mùa">
              {currentUserSeasonT} điểm
            </span>
          </div>

          {/* Hướng dẫn dành cho thí sinh và khách; tài khoản Ban Tổ chức không cần. */}
          {onOpenTour && !isAdmin && (
            <button
              type="button"
              data-testid="open-quick-tour-btn"
              onClick={onOpenTour}
              className="hidden h-9 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-semibold text-slate-600 hover:bg-slate-100 hover:text-[#0F2942] sm:inline-flex"
            >
              <Compass className="h-4 w-4" strokeWidth={1.75} />
              Hướng dẫn
            </button>
          )}

          {isAdmin ? (
            <button
              type="button"
              onClick={leaveAdmin}
              data-testid="leave-admin-btn"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 px-3 text-[13px] font-semibold whitespace-nowrap text-[#0F2942] hover:bg-slate-100"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.75} />
              Đăng xuất
            </button>
          ) : (
            <>
            {!signedIn && pathname !== '/dang-nhap' && (
              <Link
                href="/dang-nhap"
                data-testid="login-link"
                className="inline-flex h-9 items-center rounded-full px-3 text-[13px] font-semibold whitespace-nowrap text-slate-600 hover:bg-slate-100 hover:text-[#0F2942]"
              >
                Đăng nhập
              </Link>
            )}
            <Link
              href="/dang-ky"
              data-testid="profile-link"
              aria-current={pathname === '/dang-ky' ? 'page' : undefined}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 px-3 text-[13px] font-semibold whitespace-nowrap text-[#0F2942] hover:bg-slate-100"
            >
              <User className="h-4 w-4" strokeWidth={1.75} />
              {signedIn ? 'Hồ sơ' : 'Đăng ký'}
            </Link>
            </>
          )}

          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#0F2942] hover:bg-slate-100 md:hidden"
            aria-label={menuOpen ? 'Đóng menu' : 'Mở menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? <X className="h-5 w-5" strokeWidth={1.75} /> : <Menu className="h-5 w-5" strokeWidth={1.75} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav aria-label="Điều hướng chính" className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          <ul className="flex flex-col gap-1">
            {items.map((item) => {
              const active = pathname === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setMenuOpen(false)}
                    className={cx(
                      'flex h-11 items-center rounded-lg px-3 text-sm',
                      active ? 'bg-slate-100 font-semibold text-[#0F2942]' : 'font-medium text-slate-600',
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </header>
  );
};
