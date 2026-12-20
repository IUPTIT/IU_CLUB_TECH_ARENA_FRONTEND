'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronDown, LogOut, User } from 'lucide-react';
import { useArena } from '../context/ArenaContext';
import { setSessionToken } from '../api/client';
import { CompanionAvatar } from './CompanionAvatar';
import { cx } from '../ui';

/** Nút mang tên thí sinh trên thanh trên cùng. Rê chuột hoặc bấm vào thì mở ra "Hồ sơ của tôi" và "Đăng xuất". */
export const AccountMenu: React.FC = () => {
  const { state, clearProfile } = useArena();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const closing = useRef<number | undefined>(undefined);
  const name = state.profile.nickname || state.profile.fullName || 'Tài khoản';

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  useEffect(() => () => window.clearTimeout(closing.current), []);

  // Chỉ mở theo rê chuột với chuột thật; trên màn cảm ứng thì bấm để mở.
  const hoverIn = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    window.clearTimeout(closing.current);
    setOpen(true);
  };
  const hoverOut = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    closing.current = window.setTimeout(() => setOpen(false), 180);
  };

  const signOut = () => {
    setOpen(false);
    setSessionToken(null);
    clearProfile();
    router.push('/dang-nhap');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const item = 'flex h-11 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm font-semibold whitespace-nowrap hover:bg-slate-100';

  return (
    <div ref={root} className="relative" onPointerEnter={hoverIn} onPointerLeave={hoverOut}>
      <button
        type="button"
        data-testid="account-menu-btn"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-9 max-w-[220px] items-center gap-2 rounded-full border border-slate-200 py-0 pr-2.5 pl-1 text-[13px] font-semibold text-[#0F2942] hover:bg-slate-100"
      >
        <CompanionAvatar companion={state.profile.companion} size={26} />
        <span className="max-w-[9rem] truncate">{name}</span>
        <ChevronDown className={cx('h-4 w-4 shrink-0 transition-transform', open && 'rotate-180')} strokeWidth={1.75} />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Tài khoản"
          data-testid="account-menu"
          className="absolute top-full right-0 z-50 mt-1.5 min-w-[200px] rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg"
        >
          <Link
            href="/dang-ky"
            role="menuitem"
            data-testid="profile-link"
            onClick={() => setOpen(false)}
            className={cx(item, 'text-[#0F2942]')}
          >
            <User className="h-4 w-4" strokeWidth={1.75} />
            Hồ sơ của tôi
          </Link>
          <button type="button" role="menuitem" data-testid="sign-out-menu-btn" onClick={signOut} className={cx(item, 'text-rose-700')}>
            <LogOut className="h-4 w-4" strokeWidth={1.75} />
            Đăng xuất
          </button>
        </div>
      )}
    </div>
  );
};
