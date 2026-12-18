// Lucian UX/UI Prompt #260 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#260
"use client";

import { useEffect, useRef } from "react";
import "./story-sentence.css";

// Đoạn giữa hai dấu * là từ khoá được tô màu nhấn.
const TEXT =
  "Sáu giờ sáng, cả ngôi trường *mất điều khiển:* đèn không tắt, cổng không mở, cảm biến báo sai. Bạn chọn một nhân vật đồng hành và *dùng lập trình* để đưa trường hoạt động trở lại.";

const WORDS = TEXT.split("*").flatMap((chunk, ci) =>
  chunk
    .split(" ")
    .filter(Boolean)
    .map((w) => ({ w, em: ci % 2 === 1 })),
);

export function StorySentence() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = ref.current!;
    const run = root.querySelector<HTMLElement>(".u260-run")!;
    const bar = root.querySelector<HTMLElement>(".u260-pg i")!;
    const words = Array.from(root.querySelectorAll<HTMLElement>(".u260-w"));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduced) {
      words.forEach((w) => w.style.setProperty("--f", "1"));
      root.classList.add("is-done");
      return;
    }

    let raf = 0;
    const draw = () => {
      raf = 0;
      const rect = run.getBoundingClientRect();
      const max = rect.height - window.innerHeight;
      const t = max > 0 ? Math.max(0, Math.min(1, -rect.top / max)) : 0;
      const f = t * 1.15 * words.length;
      words.forEach((w, i) => {
        const v = Math.max(0, Math.min(1, f - i));
        w.style.setProperty("--f", v.toFixed(2));
      });
      bar.style.transform = `scaleY(${Math.min(1, t * 1.15).toFixed(3)})`;
      root.classList.toggle("is-done", t * 1.15 >= 1);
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
    <section ref={ref} className="ux u260" aria-label="Câu chuyện của cuộc thi">
      <div className="u260-run">
        <div className="u260-pin">
          <p className="u260-k">Chuyện bắt đầu thế này</p>
          <p className="u260-p">
            {WORDS.map((x, i) => (
              <span key={i}>
                {i > 0 && " "}
                <span className={x.em ? "u260-w em" : "u260-w"}>{x.w}</span>
              </span>
            ))}
          </p>
          <button
            className="u260-nx"
            type="button"
            onClick={() => document.getElementById("thu")?.scrollIntoView()}
          >
            Sửa thử chiếc quạt đầu tiên
          </button>
          <span className="u260-pg" aria-hidden="true">
            <i />
          </span>
        </div>
      </div>
    </section>
  );
}
