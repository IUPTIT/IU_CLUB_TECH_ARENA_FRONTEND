// Lucian UX/UI Prompt #100 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#100
"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { ARENA } from "@/lib/arena";
import "./countdown.css";

const PHASES = [
  { until: Date.parse(ARENA.registrationOpens), label: "Cổng đăng ký mở sau" },
  { until: Date.parse(ARENA.firstNight), label: "Đêm thi đầu tiên bắt đầu sau" },
];
const UNITS = ["ngày", "giờ", "phút", "giây"];

interface Card {
  v: string;
  t: HTMLElement;
  b: HTMLElement;
  ft: HTMLElement;
  fb: HTMLElement;
}

export function Countdown() {
  const ref = useRef<HTMLDivElement>(null);
  // null: chưa biết giờ máy người xem; -1: cả hai mốc đã qua.
  const [phase, setPhase] = useState<number | null>(null);

  useEffect(() => {
    const root = ref.current!;
    const clk = root.querySelector<HTMLElement>(".u100-clk")!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cards: Card[] = Array.from(root.querySelectorAll<HTMLElement>(".u100-fl")).map((f) => ({
      v: "0",
      t: f.querySelector<HTMLElement>(".u100-t b")!,
      b: f.querySelector<HTMLElement>(".u100-b b")!,
      ft: f.querySelector<HTMLElement>(".u100-ft")!,
      fb: f.querySelector<HTMLElement>(".u100-fb")!,
    }));

    const flip = (c: Card, v: string) => {
      if (c.v === v) return;
      const old = c.v;
      c.v = v;
      c.t.textContent = v;
      c.ft.firstElementChild!.textContent = old;
      c.fb.firstElementChild!.textContent = v;
      if (reduced) {
        c.b.textContent = v;
        return;
      }
      c.b.textContent = old;
      c.ft.getAnimations().forEach((a) => a.cancel());
      c.fb.getAnimations().forEach((a) => a.cancel());
      c.ft.animate(
        [
          { transform: "perspective(320px) rotateX(0deg)", filter: "brightness(1)" },
          { transform: "perspective(320px) rotateX(-90deg)", filter: "brightness(.6)" },
        ],
        { duration: 240, easing: "cubic-bezier(.55,0,.9,.6)" },
      );
      const a = c.fb.animate(
        [
          { transform: "perspective(320px) rotateX(90deg)", filter: "brightness(1.5)" },
          { transform: "perspective(320px) rotateX(0deg)", filter: "brightness(1)" },
        ],
        { duration: 300, delay: 240, easing: "cubic-bezier(.2,.9,.3,1.25)", fill: "forwards" },
      );
      a.onfinish = () => {
        c.b.textContent = c.v;
        a.cancel();
      };
    };

    const pad = (n: number) => String(Math.min(99, n)).padStart(2, "0");
    let first = true;
    let current: number | null = null;

    const tick = () => {
      const now = Date.now();
      const next = PHASES.findIndex((p) => p.until > now);
      if (next !== current) {
        if (current !== null && !reduced) {
          clk.classList.remove("shake");
          void clk.offsetWidth;
          clk.classList.add("shake");
        }
        current = next;
        setPhase(next);
      }
      if (next === -1) {
        root.classList.remove("run", "warn");
        return;
      }
      const s = Math.ceil((PHASES[next].until - now) / 1000);
      const str =
        pad(Math.floor(s / 86400)) +
        pad(Math.floor((s % 86400) / 3600)) +
        pad(Math.floor((s % 3600) / 60)) +
        pad(s % 60);
      str.split("").forEach((ch, i) => {
        const c = cards[i];
        if (first) {
          c.v = ch;
          c.t.textContent = ch;
          c.b.textContent = ch;
        } else flip(c, ch);
      });
      first = false;
      root.classList.add("run");
      root.classList.toggle("warn", s <= 10);
      clk.setAttribute(
        "aria-label",
        `Còn ${Math.floor(s / 86400)} ngày ${Math.floor((s % 86400) / 3600)} giờ ${Math.floor((s % 3600) / 60)} phút`,
      );
    };

    tick();
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div ref={ref} className="ux u100" hidden={phase === -1}>
      <p className="mb-6 text-center text-lg font-semibold text-white/80">
        {phase === null || phase === -1 ? " " : PHASES[phase].label}
      </p>
      <div className="u100-clk" role="timer" aria-live="off">
        {UNITS.map((unit, g) => (
          <Fragment key={unit}>
            {g > 0 && (
              <div className="u100-co" aria-hidden="true">
                <i />
                <i />
              </div>
            )}
            <div className="u100-grp" aria-hidden="true">
              <div>
                {[0, 1].map((k) => (
                  <span key={k} className="u100-fl">
                    <span className="u100-t">
                      <b>0</b>
                    </span>
                    <span className="u100-b">
                      <b>0</b>
                    </span>
                    <span className="u100-ft">
                      <b>0</b>
                    </span>
                    <span className="u100-fb">
                      <b>0</b>
                    </span>
                  </span>
                ))}
              </div>
              <small>{unit}</small>
            </div>
          </Fragment>
        ))}
      </div>
    </div>
  );
}
