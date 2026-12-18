// Lucian UX/UI Prompt #044 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#044
"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { FAQ } from "@/lib/arena";
import "./faq.css";

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  const uid = useId();
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (e: KeyboardEvent, i: number) => {
    const n =
      e.key === "ArrowDown"
        ? i + 1
        : e.key === "ArrowUp"
          ? i - 1
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? FAQ.length - 1
              : -2;
    if (n === -2) return;
    e.preventDefault();
    buttons.current[(n + FAQ.length) % FAQ.length]?.focus();
  };

  return (
    <div className="ux u044">
      {FAQ.map((item, i) => {
        const isOpen = open === i;
        return (
          <div key={item.q} className={isOpen ? "u044-it open" : "u044-it"}>
            <h3 className="m-0">
              <button
                ref={(el) => {
                  buttons.current[i] = el;
                }}
                id={`${uid}-q${i}`}
                className="u044-q"
                type="button"
                aria-expanded={isOpen}
                aria-controls={`${uid}-a${i}`}
                onClick={() => setOpen(isOpen ? null : i)}
                onKeyDown={(e) => onKeyDown(e, i)}
              >
                <span className="u044-t">{item.q}</span>
                <span className="u044-pm" aria-hidden="true" />
              </button>
            </h3>
            <div
              id={`${uid}-a${i}`}
              className="u044-body"
              role="region"
              aria-labelledby={`${uid}-q${i}`}
            >
              <div>
                <div className="u044-a">
                  <p>{item.a}</p>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
