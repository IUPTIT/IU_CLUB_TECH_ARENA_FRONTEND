// Lucian UX/UI Prompt #426 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#426
"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import "./prize-stats.css";

const STATS = [
  { value: "92", label: "giải thưởng" },
  { value: "52", label: "triệu đồng" },
  { value: "0", label: "đồng lệ phí" },
];

const DIGITS = "01234567890123456789".split("");

export function PrizeStats() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current!;
    const cells = Array.from(root.querySelectorAll<HTMLElement>(".u426-c"));
    const stats = cells.map((li) =>
      Array.from(li.querySelectorAll<HTMLElement>(".u426-col > span")),
    );
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const target = (c: HTMLElement) => Number(c.dataset.d) + 10;

    const roll = (cols: HTMLElement[], from: number | null) => {
      cols.forEach((c) => {
        c.style.transition = "none";
        c.style.setProperty("--d", String(from === null ? Number(c.dataset.d) : from));
      });
      void root.offsetWidth;
      cols.forEach((c) => {
        c.style.transition = "";
        c.style.setProperty("--d", String(target(c)));
      });
    };

    let shown = false;
    const reveal = () => {
      if (shown) return;
      shown = true;
      if (reduced) {
        stats.forEach((cols) => cols.forEach((c) => c.style.setProperty("--d", String(target(c)))));
        return;
      }
      stats.forEach((cols) => roll(cols, 0));
    };

    const offs = cells.map((li, i) => {
      let busy = 0;
      const onEnter = () => {
        if (!shown || reduced || Date.now() - busy < 900) return;
        busy = Date.now();
        roll(stats[i], null);
      };
      li.addEventListener("pointerenter", onEnter);
      return () => li.removeEventListener("pointerenter", onEnter);
    });

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          reveal();
          io.disconnect();
        }
      },
      { threshold: 0.5 },
    );
    io.observe(root);

    return () => {
      io.disconnect();
      offs.forEach((off) => off());
    };
  }, []);

  return (
    <div ref={ref} className="ux u426">
      <ul className="u426-cd">
        {STATS.map((s) => (
          <li key={s.label} className="u426-c" aria-label={`${s.value} ${s.label}`}>
            <span className="u426-n" aria-hidden="true">
              {s.value.split("").map((ch, k) => (
                <span key={k} className="u426-col">
                  <span data-d={ch} style={{ "--k": k } as CSSProperties}>
                    {DIGITS.map((d, j) => (
                      <b key={j}>{d}</b>
                    ))}
                  </span>
                </span>
              ))}
            </span>
            <small>{s.label}</small>
          </li>
        ))}
      </ul>
    </div>
  );
}
