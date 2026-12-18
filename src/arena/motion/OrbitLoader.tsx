'use client';

// Lucian UX/UI Prompt #080 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#080
import React, { useEffect, useRef } from 'react';
import './orbit.css';

// [bán kính, độ nghiêng, chu kỳ (giây), màu, cỡ hành tinh]: giữ nguyên số của bản gốc, màu đổi theo hai nhánh thi.
const ORBITS: [number, number, number, string, number][] = [
  [105, -18, 5.5, '#0F766E', 12],
  [75, 24, 3.6, '#C8102E', 10],
  [50, -58, 2.2, '#1D4ED8', 9],
];
const PLANETS = ORBITS.flatMap((o, i) => [0, Math.PI].map((ph, k) => ({ o, ph: ph + i, small: k === 1 })));

export function OrbitLoader({ title, sub }: { title: string; sub?: string }) {
  const sysRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sys = sysRef.current;
    if (!sys) return;
    const els = Array.from(sys.querySelectorAll<HTMLElement>('.u080-p'));
    const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let t = 0;
    let last = performance.now();
    let raf = 0;
    const frame = (now: number) => {
      if (!rm) t += (now - last) / 1000;
      last = now;
      PLANETS.forEach((p, i) => {
        const [r, tilt, period] = p.o;
        const a = p.ph + (t * Math.PI * 2) / period;
        const tl = (tilt * Math.PI) / 180;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r * 0.38;
        const rx = x * Math.cos(tl) - y * Math.sin(tl);
        const ry = x * Math.sin(tl) + y * Math.cos(tl);
        els[i].style.transform = `translate(${(115 + rx).toFixed(1)}px,${(100 + ry).toFixed(1)}px)`;
        els[i].style.zIndex = Math.sin(a) < 0 ? '0' : '2';
      });
      if (!rm) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="ux u080">
      <div className="u080-sys" ref={sysRef} aria-hidden="true">
        <div className="u080-o" style={{ '--d': '210px', '--t': '-18deg' } as React.CSSProperties} />
        <div className="u080-o" style={{ '--d': '150px', '--t': '24deg' } as React.CSSProperties} />
        <div className="u080-o" style={{ '--d': '100px', '--t': '-58deg' } as React.CSSProperties} />
        {PLANETS.map((p, i) => (
          <i
            key={i}
            className="u080-p"
            style={
              {
                '--c': p.o[3],
                '--s': `${p.small ? p.o[4] - 4 : p.o[4]}px`,
                opacity: p.small ? 0.7 : 1,
              } as React.CSSProperties
            }
          />
        ))}
        <span className="u080-core" />
      </div>
      <div className="u080-msg">
        <div className="u080-t">{title}</div>
        {sub && <p className="u080-sub">{sub}</p>}
      </div>
    </div>
  );
}
