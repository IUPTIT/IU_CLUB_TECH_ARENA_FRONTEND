'use client';

// Lucian UX/UI Prompt #439 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#439
import React, { Suspense, useEffect, useState } from 'react';
import { useArena } from '../context/ArenaContext';
import './skeleton.css';

function Mounted({ onMount }: { onMount: () => void }) {
  useEffect(onMount, [onMount]);
  return null;
}

/**
 * Cổng mở trang: khung chờ đứng đúng chỗ nội dung, rồi nội dung thật hiện dần đè lên.
 * Khung chờ ở lại ít nhất `minMs` để không chớp tắt khi máy tải nhanh.
 */
export function Gate({
  skeleton,
  minMs = 600,
  children,
}: {
  skeleton: React.ReactNode;
  minMs?: number;
  children: React.ReactNode;
}) {
  const { hydrated } = useArena();
  const [minDone, setMinDone] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [phase, setPhase] = useState<'loading' | 'revealing' | 'settled'>('loading');

  useEffect(() => {
    const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t = window.setTimeout(() => setMinDone(true), rm ? 0 : minMs);
    return () => window.clearTimeout(t);
  }, [minMs]);

  const ready = hydrated && minDone && mounted;
  useEffect(() => {
    if (!ready) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPhase('revealing');
    const t = window.setTimeout(() => setPhase('settled'), 1100);
    return () => window.clearTimeout(t);
  }, [ready]);

  const onMount = React.useCallback(() => setMounted(true), []);

  return (
    <div
      className={
        'ux u439' + (phase === 'loading' ? ' is-loading' : '') + (phase === 'settled' ? ' is-settled' : '')
      }
      aria-busy={phase === 'loading'}
    >
      <div className="u439-real">
        {hydrated && (
          <Suspense fallback={null}>
            {children}
            <Mounted onMount={onMount} />
          </Suspense>
        )}
      </div>
      {phase !== 'settled' && (
        <div className="u439-sk" aria-hidden="true">
          {skeleton}
        </div>
      )}
      <p className="u439-live" role="status">
        {phase === 'loading' ? 'Đang tải' : ''}
      </p>
    </div>
  );
}
