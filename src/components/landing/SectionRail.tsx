'use client';

import { useEffect, useState } from 'react';

export interface RailItem {
  /** Khớp với thuộc tính data-scene của phần trên trang. */
  at: string;
  label: string;
}

/**
 * Thanh mốc dọc ở mép trái trang chủ: mỗi chấm là một phần của trang, chấm của phần đang xem sáng lên kèm tên,
 * đoạn dây phía trên nó được tô màu. Bấm một chấm để cuộn tới phần đó. Chỉ hiện trên màn hình rộng.
 */
export function SectionRail({ items }: { items: RailItem[] }) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    let raf = 0;
    const measure = () => {
      raf = 0;
      const mid = window.innerHeight / 2;
      let current = 0;
      items.forEach((item, i) => {
        const el = document.querySelector(`[data-scene="${item.at}"]`);
        if (el && el.getBoundingClientRect().top <= mid) current = i;
      });
      setActive(current);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [items]);

  const go = (at: string) => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelector(`[data-scene="${at}"]`)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  };

  return (
    <nav className="rail" aria-label="Các phần của trang" style={{ '--rail-fill': items.length > 1 ? active / (items.length - 1) : 0 } as React.CSSProperties}>
      <ol>
        {items.map((item, i) => (
          <li key={item.at} className={i === active ? 'is-active' : i < active ? 'is-past' : undefined}>
            <button type="button" onClick={() => go(item.at)} aria-current={i === active ? 'true' : undefined}>
              <span className="rail-dot" aria-hidden="true" />
              <span className="rail-label">{item.label}</span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
