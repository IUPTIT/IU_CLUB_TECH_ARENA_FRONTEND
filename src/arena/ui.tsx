'use client';

import { Net3D } from '@/components/Net3D';

// Bộ nguyên tố dùng chung cho mọi màn trong khung app. Màn nào cũng ráp từ đây,
// không tự nặn biến thể riêng: một nút, một badge, một ô nhập trông như nhau ở mọi nơi.
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import './motion/segmented.css';

type Cx = string | false | null | undefined;
export const cx = (...parts: Cx[]) => parts.filter(Boolean).join(' ');

/* ---------- Khung trang ---------- */

export function Page({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cx('arena-page mx-auto w-full max-w-[1320px] px-4 sm:px-6 py-6 sm:py-8 space-y-6', className)}>
      {children}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <header className="night arena-header relative overflow-hidden rounded-3xl border border-slate-200 bg-white px-5 py-6 sm:px-8 sm:py-7">
      <Net3D variant="globe" count={150} className="arena-header-net" />
      <div className="relative z-[1] flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-[28px] font-extrabold leading-tight tracking-[-0.03em] text-[#0F2942]">
            {title}
          </h1>
          {description && (
            <p className="mt-2 max-w-[72ch] text-sm leading-relaxed text-slate-600">{description}</p>
          )}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
      </div>
    </header>
  );
}

/* ---------- Card ---------- */

export function Card({
  children,
  className,
  as: Tag = 'section',
  ...rest
}: React.HTMLAttributes<HTMLElement> & { as?: 'section' | 'div' | 'article' | 'aside' }) {
  return (
    <Tag className={cx('arena-card rounded-2xl border border-slate-200 bg-white p-4 sm:p-5', className)} {...rest}>
      {children}
    </Tag>
  );
}

export function CardTitle({
  children,
  hint,
  icon,
}: {
  children: React.ReactNode;
  hint?: React.ReactNode;
  icon?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <h2 className="flex items-center gap-2 text-base font-bold text-[#0F2942]">
        {icon}
        {children}
      </h2>
      {hint && <div className="shrink-0 text-xs text-slate-500">{hint}</div>}
    </div>
  );
}

/* ---------- Nút ---------- */

type ButtonVariant = 'primary' | 'accent' | 'outline' | 'ghost' | 'danger';
type ButtonSize = 'md' | 'sm';

const BUTTON_VARIANT: Record<ButtonVariant, string> = {
  // Nền navy: việc chính của một khối.
  primary: 'bg-[#0F2942] text-white hover:bg-[#173a5c] shadow-[0_8px_18px_-10px_rgba(15,41,66,0.7)]',
  // Nền đỏ: chỉ cho một việc quan trọng nhất của màn (nộp bài, đăng ký).
  accent: 'bg-[#C8102E] text-white hover:bg-[#a60d26] shadow-[0_10px_22px_-10px_rgba(200,16,46,0.75)]',
  outline: 'border border-slate-200 bg-white text-[#0F2942] hover:bg-slate-100',
  ghost: 'text-slate-600 hover:bg-slate-100 hover:text-[#0F2942]',
  danger: 'bg-rose-500/10 text-rose-700 hover:bg-rose-500/15',
};

export const buttonClass = (variant: ButtonVariant = 'outline', size: ButtonSize = 'md') =>
  cx(
    'inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold',
    'arena-btn disabled:cursor-not-allowed disabled:opacity-50',
    size === 'md' ? 'h-10 rounded-xl px-4 text-sm' : 'h-8 rounded-lg px-3 text-[13px]',
    BUTTON_VARIANT[variant],
  );

export function Button({
  variant = 'outline',
  size = 'md',
  className,
  type = 'button',
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <button type={type} className={cx(buttonClass(variant, size), className)} {...rest} />;
}

/* ---------- Badge ---------- */

export type Tone = 'neutral' | 'udu' | 'aiot' | 'success' | 'warn' | 'danger' | 'navy';

const TONE: Record<Tone, string> = {
  neutral: 'bg-slate-100 text-slate-700',
  udu: 'bg-blue-50 text-[#1D4ED8]',
  aiot: 'bg-teal-50 text-[#0F766E]',
  success: 'bg-emerald-50 text-emerald-700',
  warn: 'bg-amber-50 text-amber-800',
  danger: 'bg-rose-50 text-rose-700',
  navy: 'bg-[#0F2942] text-white',
};

export function Badge({
  tone = 'neutral',
  children,
  className,
}: {
  tone?: Tone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cx(
        'inline-flex h-6 items-center gap-1 rounded-md px-2 text-xs font-semibold whitespace-nowrap',
        TONE[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Nhãn nhánh UDU / AIoT, một hình duy nhất cho cả app. */
export function TrackBadge({ track }: { track: 'UDU' | 'AIoT' }) {
  return <Badge tone={track === 'UDU' ? 'udu' : 'aiot'}>{track}</Badge>;
}

/* ---------- Ô nhập ---------- */

export const inputClass =
  'h-11 md:h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-[#0F2942] ' +
  'placeholder:text-slate-400 focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/10 ' +
  'disabled:bg-slate-50 disabled:text-slate-500';

export function Field({
  label,
  htmlFor,
  required,
  hint,
  error,
  children,
}: {
  label: string;
  htmlFor: string;
  required?: boolean;
  hint?: React.ReactNode;
  error?: string | null;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-semibold text-[#0F2942]">
        {label}
        {required && <span className="text-rose-600"> *</span>}
      </label>
      {children}
      {error ? (
        <p className="text-xs text-rose-700" role="alert">
          {error}
        </p>
      ) : (
        hint && <p className="text-xs text-slate-500">{hint}</p>
      )}
    </div>
  );
}

/* ---------- Chuyển chế độ / tab ---------- */

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: React.ReactNode; testId?: string }[];
  label: string;
}) {
  // Con trượt của Lucian #416: đo vị trí tab đang chọn, mép dẫn đi nhanh, mép sau đuổi theo.
  const listRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLSpanElement>(null);
  const prevIndex = useRef(-1);
  const index = options.findIndex((o) => o.value === value);

  useLayoutEffect(() => {
    const list = listRef.current;
    const thumb = thumbRef.current;
    if (!list || !thumb) return;
    const place = (animate: boolean) => {
      const tab = list.querySelectorAll<HTMLElement>('[role="tab"]')[index];
      if (!tab) return;
      const dir = index > prevIndex.current ? 1 : -1;
      thumb.classList.toggle('is-instant', !animate);
      thumb.style.setProperty('--tl', dir > 0 ? '.62s' : '.38s');
      thumb.style.setProperty('--tr', dir > 0 ? '.38s' : '.62s');
      thumb.style.setProperty('--l', `${tab.offsetLeft}px`);
      thumb.style.setProperty('--w', `${tab.offsetWidth}px`);
    };
    place(prevIndex.current !== -1 && prevIndex.current !== index);
    prevIndex.current = index;
    const ro = new ResizeObserver(() => place(false));
    ro.observe(list);
    return () => ro.disconnect();
  }, [index, options.length]);

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={label}
      className="u416-tl"
      onKeyDown={(e) => {
        const n = options.length;
        const to =
          e.key === 'ArrowRight' ? index + 1 : e.key === 'ArrowLeft' ? index - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : null;
        if (to === null) return;
        e.preventDefault();
        const next = options[(to + n) % n];
        onChange(next.value);
        listRef.current?.querySelectorAll<HTMLElement>('[role="tab"]')[(to + n) % n]?.focus({ preventScroll: true });
      }}
    >
      <span ref={thumbRef} className="u416-th is-instant" aria-hidden="true" />
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            data-testid={o.testId}
            onClick={() => onChange(o.value)}
            className="u416-tab"
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/* ---------- Thông báo trong trang ---------- */

const NOTICE: Record<'info' | 'success' | 'warn' | 'danger', string> = {
  info: 'border-blue-100 bg-blue-50/70 text-[#0F2942]',
  success: 'border-emerald-100 bg-emerald-50/70 text-emerald-900',
  warn: 'border-amber-200 bg-amber-50 text-amber-900',
  danger: 'border-rose-200 bg-rose-50 text-rose-900',
};

export function Notice({
  tone = 'info',
  icon,
  title,
  children,
  className,
}: {
  tone?: keyof typeof NOTICE;
  icon?: React.ReactNode;
  title?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cx('flex gap-3 rounded-xl border p-3.5 text-sm leading-relaxed', NOTICE[tone], className)}>
      {icon && <span className="mt-0.5 shrink-0">{icon}</span>}
      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={cx(title ? 'mt-0.5' : undefined)}>{children}</div>}
      </div>
    </div>
  );
}

/* ---------- Số liệu ---------- */

/** Số chạy từ 0 lên giá trị thật khi thẻ hiện ra; chữ quanh số giữ nguyên. */
function CountUp({ text }: { text: string }) {
  const [shown, setShown] = useState(text);
  const from = useRef<number[] | null>(null);

  useEffect(() => {
    const targets = (text.match(/\d+/g) ?? []).map(Number);
    if (targets.length === 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setShown(text);
      return;
    }
    const start = from.current && from.current.length === targets.length ? from.current : targets.map(() => 0);
    const t0 = performance.now();
    let raf = 0;
    const frame = (now: number) => {
      const p = Math.min(1, (now - t0) / 900);
      const e = 1 - Math.pow(1 - p, 3);
      let i = 0;
      setShown(
        text.replace(/\d+/g, (m) => {
          const v = Math.round(start[i] + (targets[i] - start[i]) * e);
          i += 1;
          return String(v).padStart(m.length, '0');
        }),
      );
      if (p < 1) raf = requestAnimationFrame(frame);
      else from.current = targets;
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [text]);

  return <>{shown}</>;
}

export function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
}) {
  return (
    <div className="arena-card arena-stat rounded-2xl border border-slate-200 bg-white p-4">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#0F2942] sm:text-2xl">
        {typeof value === 'string' || typeof value === 'number' ? <CountUp text={String(value)} /> : value}
      </p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

/* ---------- Trạng thái rỗng ---------- */

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
      {icon && <div className="text-slate-400">{icon}</div>}
      <p className="text-sm font-semibold text-[#0F2942]">{title}</p>
      {description && <p className="max-w-[44ch] text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/* ---------- Hộp thoại ---------- */

export function Modal({
  open,
  title,
  onClose,
  children,
  footer,
  testId,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  testId?: string;
}) {
  // Phím Esc đóng hộp thoại kể cả khi con trỏ không nằm trong hộp (hộp chỉ có ảnh, không có ô nhập).
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      data-testid={testId}
      className="arena-overlay fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="arena-dialog w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
        <h2 className="text-base font-bold text-[#0F2942]">{title}</h2>
        <div className="mt-3 text-sm leading-relaxed text-slate-600">{children}</div>
        {footer && <div className="mt-5 flex items-center justify-end gap-2">{footer}</div>}
      </div>
    </div>
  );
}
