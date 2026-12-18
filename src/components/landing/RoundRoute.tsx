// Lucian UX/UI Prompt #318 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#318
"use client";

import { useEffect, useRef } from "react";
import { MILESTONES } from "@/lib/arena";
import "./round-route.css";

const PTS: [number, number][] = [
  [70, 120],
  [220, 340],
  [80, 560],
  [215, 790],
  [110, 1040],
];

const PATH = PTS.slice(1).reduce((d, b, i) => {
  const a = PTS[i];
  const my = (a[1] + b[1]) / 2;
  return `${d} C${a[0]} ${my} ${b[0]} ${my} ${b[0]} ${b[1]}`;
}, `M${PTS[0][0]} ${PTS[0][1]}`);

export function RoundRoute() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const map = ref.current!;
    const route = map.querySelector<SVGPathElement>(".u318-route")!;
    const plane = map.querySelector<SVGPathElement>(".u318-pl")!;
    const dots = Array.from(map.querySelectorAll(".u318-dot"));
    const cores = Array.from(map.querySelectorAll(".u318-dotc"));
    const cards = Array.from(map.querySelectorAll(".u318-card"));

    const L = route.getTotalLength();
    route.style.strokeDasharray = `${L} ${L}`;
    const table: [number, number][] = [];
    for (let s = 0; s <= 200; s++) {
      const p = route.getPointAtLength((L * s) / 200);
      table.push([p.y, (L * s) / 200]);
    }
    const lenAt = (y: number) => {
      if (y <= table[0][0]) return 0;
      for (let i = 1; i < table.length; i++) {
        if (table[i][0] >= y) {
          const [y0, l0] = table[i - 1];
          const [y1, l1] = table[i];
          return l0 + ((l1 - l0) * (y - y0)) / Math.max(0.01, y1 - y0);
        }
      }
      return L;
    };
    const stopLen = PTS.map((pt, i) => (i === 0 ? 0 : lenAt(pt[1])));

    const paint = (len: number) => {
      route.style.strokeDashoffset = (L - len).toFixed(1);
      const p = route.getPointAtLength(len);
      const q = route.getPointAtLength(Math.min(L, len + 2));
      const ang = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI;
      plane.setAttribute(
        "transform",
        `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${ang.toFixed(1)})`,
      );
      stopLen.forEach((sl, i) => {
        const on = len >= sl - 2;
        dots[i].classList.toggle("on", on);
        cores[i].classList.toggle("on", on);
        cards[i].classList.toggle("on", on);
      });
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      paint(L);
      return;
    }

    let raf = 0;
    const draw = () => {
      raf = 0;
      const y = window.innerHeight * 0.55 - map.getBoundingClientRect().top;
      paint(Math.max(0, Math.min(L, lenAt(y))));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };

    draw();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={ref} className="ux u318-map">
      <svg viewBox="0 0 300 1180" aria-hidden="true">
        <path className="u318-guide" d={PATH} />
        <path className="u318-route" d={PATH} />
        <g>
          {PTS.map(([x, y]) => (
            <g key={y}>
              <circle className="u318-dot" cx={x} cy={y} r={10} />
              <circle className="u318-dotc" cx={x} cy={y} r={5} />
            </g>
          ))}
        </g>
        <path className="u318-pl" d="M12 0L-8 -8L-4 0L-8 8z" />
      </svg>
      <ol className="m-0 list-none p-0">
        {MILESTONES.map((m, i) => {
          const [x, y] = PTS[i];
          return (
            <li
              key={m.title}
              className="u318-card"
              style={{ top: y - 22, left: x > 150 ? x - 178 : x + 22 }}
            >
              <b>{m.title}</b>
              <span>{m.when}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
