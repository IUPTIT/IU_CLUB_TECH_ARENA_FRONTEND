'use client';

// Lucian UX/UI Prompt #438 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#438
import React, { useEffect, useRef, useState } from 'react';
import './loading-button.css';

type Phase = 'idle' | 'busy' | 'ok';

/**
 * Nút cho việc cần chờ: bấm thì co thành vòng xoay, `run` trả về true thì vẽ dấu tích rồi giãn lại.
 * `run` trả về false (ví dụ form còn lỗi) thì nút giãn lại ngay, không báo xong.
 */
export function LoadingButton({
  children,
  run,
  tone = 'accent',
  busyLabel,
  doneLabel,
  ...rest
}: {
  children: React.ReactNode;
  run: () => boolean | Promise<boolean>;
  tone?: 'accent' | 'navy';
  busyLabel: string;
  doneLabel: string;
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onClick' | 'children'>) {
  const btn = useRef<HTMLButtonElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const [grow, setGrow] = useState(false);
  const [width, setWidth] = useState<number | null>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  const click = async () => {
    if (phase !== 'idle') return;
    const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const full = Math.ceil(label.current?.getBoundingClientRect().width ?? 0);
    setWidth(full);
    setGrow(false);
    // Đợi một khung hình để trình duyệt có bề rộng bắt đầu cho chuyển động co lại.
    await new Promise((r) => requestAnimationFrame(() => r(null)));
    setPhase('busy');
    setWidth(44);
    const [ok] = await Promise.all([
      Promise.resolve().then(run),
      new Promise((r) => window.setTimeout(r, rm ? 300 : 900)),
    ]);
    const back = () => {
      setGrow(true);
      setPhase('idle');
      setWidth(full);
      later(() => {
        setGrow(false);
        setWidth(null);
      }, rm ? 0 : 700);
    };
    if (!ok) return back();
    setPhase('ok');
    later(back, rm ? 600 : 1000);
  };

  return (
    <>
      <button
        type="button"
        {...rest}
        ref={btn}
        className={'u438-b' + (grow ? ' is-grow' : '')}
        data-s={phase}
        aria-busy={phase === 'busy' || undefined}
        aria-disabled={phase !== 'idle' || undefined}
        style={
          {
            '--w': width === null ? 'auto' : `${width}px`,
            '--u438-bg': tone === 'navy' ? 'var(--navy)' : undefined,
          } as React.CSSProperties
        }
        onClick={click}
      >
        <span className="u438-l" ref={label}>
          {children}
        </span>
        <i className="u438-sp" aria-hidden="true" />
        <svg className="u438-ck" viewBox="0 0 24 24" aria-hidden="true">
          <path d="m5.5 12.5 4.5 4.5 8.5-9.5" />
        </svg>
        <i className="u438-ring" aria-hidden="true" />
      </button>
      <span className="sr-only" role="status">
        {phase === 'busy' ? busyLabel : phase === 'ok' ? doneLabel : ''}
      </span>
    </>
  );
}
