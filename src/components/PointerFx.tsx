'use client';

import { useEffect } from 'react';

const CARD = '.arena-card, .fx-tilt, .landing .bg-surface.border, .arena-shell [data-testid^="companion-"]';
const TILT = '.arena-stat, .fx-tilt, .landing .bg-surface.border.rounded-2xl, .arena-shell [data-testid^="companion-"]';
const MAX_TILT = 5;

/**
 * Hiệu ứng theo con trỏ cho mọi thẻ: quầng sáng đi theo chuột, và thẻ nhỏ nghiêng nhẹ trong không gian ba chiều.
 * Chỉ ghi biến CSS (--mx, --my, --rx, --ry); phần vẽ nằm ở globals.css. Tắt trên màn cảm ứng và khi người dùng tắt chuyển động.
 */
export function PointerFx() {
  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let frame = 0;
    let last: HTMLElement | null = null;
    let event: PointerEvent | null = null;

    const clear = (el: HTMLElement) => {
      el.style.removeProperty('--rx');
      el.style.removeProperty('--ry');
      el.style.removeProperty('--mx');
      el.style.removeProperty('--my');
    };

    const apply = () => {
      frame = 0;
      if (!event) return;
      // Vị trí con trỏ trên cả trang (-1..1) cho các lớp trôi theo chiều sâu.
      const rootStyle = document.documentElement.style;
      rootStyle.setProperty('--px', (event.clientX / window.innerWidth - 0.5).toFixed(3));
      rootStyle.setProperty('--py', (event.clientY / window.innerHeight - 0.5).toFixed(3));
      const target = event.target instanceof Element ? (event.target.closest(CARD) as HTMLElement | null) : null;
      if (last && last !== target) clear(last);
      last = target;
      if (!target) return;
      const box = target.getBoundingClientRect();
      const x = event.clientX - box.left;
      const y = event.clientY - box.top;
      target.style.setProperty('--mx', `${x}px`);
      target.style.setProperty('--my', `${y}px`);
      if (target.matches(TILT)) {
        target.style.setProperty('--ry', `${((x / box.width - 0.5) * 2 * MAX_TILT).toFixed(2)}deg`);
        target.style.setProperty('--rx', `${(-(y / box.height - 0.5) * 2 * MAX_TILT).toFixed(2)}deg`);
      }
    };

    const onMove = (e: PointerEvent) => {
      event = e;
      if (!frame) frame = requestAnimationFrame(apply);
    };
    const onLeave = () => {
      if (last) clear(last);
      last = null;
    };

    document.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      if (last) clear(last);
    };
  }, []);

  return null;
}
