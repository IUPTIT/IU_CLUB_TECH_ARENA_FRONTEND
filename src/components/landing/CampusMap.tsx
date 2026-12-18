"use client";

import { useEffect, useRef, useState } from "react";
import { ZONES, type Track } from "@/lib/arena";

const EDGES: [string, string][] = [
  ["cong_truong", "bai_xe"],
  ["bai_xe", "thu_vien"],
  ["thu_vien", "lop_hoc"],
  ["lop_hoc", "hoi_truong"],
  ["hoi_truong", "phong_may"],
  ["phong_may", "tram_dien"],
  ["tram_dien", "vuon_truong"],
  ["vuon_truong", "san_truong"],
  ["san_truong", "cang_tin"],
  ["cang_tin", "cong_truong"],
  ["san_truong", "hoi_truong"],
];

// Màu hai nhánh, làm sáng để đọc được trên nền tối.
const TINT: Record<Track, string> = { UDU: "#8AB4FF", AIoT: "#5FD4C4" };
const byId = Object.fromEntries(ZONES.map((z) => [z.id, z]));
const radius = (points: number) => (points === 18 ? 24 : points === 10 ? 18 : 14);

export function CampusMap() {
  const ref = useRef<HTMLElement>(null);
  const [lit, setLit] = useState(0);

  useEffect(() => {
    const root = ref.current!;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const id = requestAnimationFrame(() => setLit(ZONES.length));
      return () => cancelAnimationFrame(id);
    }

    let raf = 0;
    const draw = () => {
      raf = 0;
      const rect = root.getBoundingClientRect();
      const max = rect.height - window.innerHeight;
      const t = max > 0 ? Math.max(0, Math.min(1, -rect.top / max)) : 1;
      setLit(Math.min(ZONES.length, Math.floor(t * 12)));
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

  const points = ZONES.slice(0, lit).reduce((sum, z) => sum + z.points, 0);
  const isLit = (id: string) => ZONES.findIndex((z) => z.id === id) < lit;

  return (
    <section
      ref={ref}
      id="ban-do"
      className="relative h-[320vh] bg-[#06142b] text-white motion-reduce:h-auto"
    >
      <div className="sticky top-0 flex min-h-svh flex-col justify-center gap-8 px-5 py-20 motion-reduce:static sm:px-10 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,9fr)] lg:items-center lg:gap-10 lg:px-[clamp(2rem,5vw,6rem)]">
        <div>
          <h2 className="text-[clamp(1.75rem,3.6vw,3.5rem)] leading-[1.08] font-bold tracking-[-0.03em] text-balance">
            Mỗi bài giải đúng thắp sáng một khu
          </h2>
          <p className="mt-5 max-w-[38ch] text-lg leading-relaxed text-[#c7d4ea]">
            Mỗi đêm thi có 10 bài, gắn với 10 khu trong trường. Bạn tự chọn thứ tự giải.
          </p>
          <p className="num mt-6 text-2xl font-bold" aria-live="off">
            {lit}/10 khu đã sáng · {points}/100 điểm
          </p>
          <dl className="mt-6 hidden max-w-[42ch] gap-4 text-base leading-relaxed text-[#c7d4ea] sm:grid">
            <div>
              <dt className="font-bold" style={{ color: TINT.UDU }}>
                Nhánh UDU · 5 khu
              </dt>
              <dd>
                Công nghệ thông tin định hướng ứng dụng: kiểm tra mã thẻ, tính cước xe buýt, lọc thực
                đơn.
              </dd>
            </div>
            <div>
              <dt className="font-bold" style={{ color: TINT.AIoT }}>
                Nhánh AIoT · 5 khu
              </dt>
              <dd>Trí tuệ nhân tạo vạn vật: điều khiển quạt, đèn, cảnh báo tiếng ồn.</dd>
            </div>
          </dl>
        </div>

        {/* Màn hình rộng: bản đồ */}
        <svg
          viewBox="20 60 920 460"
          className="hidden w-full md:block"
          role="img"
          aria-label="Bản đồ 10 khu của Trường Thông Minh: 5 khu nhánh UDU và 5 khu nhánh AIoT"
        >
          {EDGES.map(([a, b]) => {
            const on = isLit(a) && isLit(b);
            return (
              <line
                key={`${a}-${b}`}
                x1={byId[a].x}
                y1={byId[a].y}
                x2={byId[b].x}
                y2={byId[b].y}
                stroke={on ? "#FFC233" : "#FFFFFF"}
                strokeOpacity={on ? 0.9 : 0.16}
                strokeWidth="2"
                strokeDasharray={on ? undefined : "3 7"}
                style={{ transition: "stroke 0.5s, stroke-opacity 0.5s" }}
              />
            );
          })}
          {ZONES.map((z) => {
            const on = isLit(z.id);
            const r = radius(z.points);
            return (
              <g key={z.id}>
                <circle
                  cx={z.x}
                  cy={z.y}
                  r={r}
                  fill={on ? TINT[z.track] : "#06142b"}
                  stroke={on ? TINT[z.track] : "#FFFFFF"}
                  strokeOpacity={on ? 1 : 0.35}
                  strokeWidth="2"
                  style={{
                    transformBox: "fill-box",
                    transformOrigin: "center",
                    transform: on ? "scale(1)" : "scale(0.82)",
                    transition: "transform 0.5s cubic-bezier(.34,1.45,.64,1), fill 0.4s, stroke 0.4s",
                  }}
                />
                <text
                  x={z.x}
                  y={z.y + 5}
                  textAnchor="middle"
                  fontSize="13"
                  fontWeight="700"
                  fontFamily="var(--font-jetbrains), monospace"
                  fill={on ? "#06142b" : "#FFFFFF"}
                  fillOpacity={on ? 1 : 0.5}
                >
                  {z.points}
                </text>
                <text
                  x={z.x}
                  y={z.y + r + 24}
                  textAnchor="middle"
                  fontSize="19" paintOrder="stroke" stroke="#06142b" strokeWidth="5" strokeLinejoin="round"
                  fontWeight="700"
                  fill="#FFFFFF"
                  fillOpacity={on ? 1 : 0.45}
                  style={{ transition: "fill-opacity 0.4s" }}
                >
                  {z.name}
                </text>
                <text
                  x={z.x}
                  y={z.y + r + 44}
                  textAnchor="middle"
                  fontSize="15" paintOrder="stroke" stroke="#06142b" strokeWidth="5" strokeLinejoin="round"
                  fill="#CBD5E1"
                  fillOpacity={on ? 1 : 0}
                  style={{ transition: "fill-opacity 0.4s" }}
                >
                  {z.task}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Điện thoại: danh sách 10 khu */}
        <ul className="grid grid-cols-2 gap-2 md:hidden">
          {ZONES.map((z) => {
            const on = isLit(z.id);
            return (
              <li
                key={z.id}
                className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-sm font-semibold transition-colors duration-500"
                style={{
                  borderColor: on ? TINT[z.track] : "rgba(255,255,255,.18)",
                  background: on ? TINT[z.track] : "transparent",
                  color: on ? "#06142b" : "rgba(255,255,255,.6)",
                }}
              >
                <span>{z.name}</span>
                <span className="num">{z.points}đ</span>
              </li>
            );
          })}
        </ul>
        <p className="text-sm text-[#c7d4ea] md:hidden">
          <span style={{ color: TINT.UDU }}>Xanh dương: nhánh UDU.</span>{" "}
          <span style={{ color: TINT.AIoT }}>Xanh ngọc: nhánh AIoT.</span>
        </p>
      </div>
    </section>
  );
}
