import Link from "next/link";
import type { CSSProperties } from "react";
import { CompanionFigure } from "@/components/CompanionFigure";
import { Net3D } from "@/components/Net3D";
import { SEASON_PRIZES, formatVnd } from "@/lib/arena";
import { EntryButton, GuestOnly } from "./EntryLinks";
import "./hero.css";

const WINDOW_X = [58, 98, 138, 256, 296, 336];
const WINDOW_Y = [132, 192];

function School() {
  return (
    <svg viewBox="0 0 424 300" role="img" aria-label="Ngôi trường có cửa sổ sáng tắt chập chờn">
      <line x1="8" y1="270" x2="412" y2="270" stroke="#DCE7FA" strokeWidth="2.2" strokeLinecap="round" />
      {/* Hai dãy nhà */}
      <rect x="40" y="112" width="340" height="158" fill="#14161C" stroke="#DCE7FA" strokeWidth="2.2" />
      <line x1="40" y1="176" x2="380" y2="176" stroke="#DCE7FA" strokeWidth="1.4" opacity=".35" />
      {/* Tháp đồng hồ */}
      <path d="M172 62L210 30L248 62Z" fill="#E5173F" stroke="#DCE7FA" strokeWidth="2.2" strokeLinejoin="round" />
      <rect x="180" y="62" width="60" height="208" fill="#14161C" stroke="#DCE7FA" strokeWidth="2.2" />
      <circle cx="210" cy="92" r="16" fill="#FFFFFF" stroke="#DCE7FA" strokeWidth="2.2" />
      <line className="school-clock-hand" x1="210" y1="92" x2="210" y2="80" stroke="#C8102E" strokeWidth="2.4" strokeLinecap="round" />
      <line x1="210" y1="92" x2="217" y2="96" stroke="#0F2942" strokeWidth="2.4" strokeLinecap="round" />
      {/* Cửa sổ */}
      {WINDOW_Y.flatMap((y, row) =>
        WINDOW_X.map((x, col) => {
          const i = row * WINDOW_X.length + col;
          return (
            <g key={`${x}-${y}`}>
              <rect x={x} y={y} width="26" height="30" rx="2" fill="#09090B" />
              <rect
                className="school-win"
                x={x}
                y={y}
                width="26"
                height="30"
                rx="2"
                style={
                  {
                    "--dur": `${3.1 + ((i * 7) % 5) * 0.7}s`,
                    "--delay": `${-((i * 13) % 9) * 0.45}s`,
                    "--still": i % 3 === 0 ? 1 : 0,
                  } as CSSProperties
                }
              />
              <line x1={x + 13} y1={y} x2={x + 13} y2={y + 30} stroke="#14161C" strokeWidth="1.6" />
            </g>
          );
        }),
      )}
      {/* Cổng */}
      <rect x="195" y="222" width="30" height="48" fill="#FFC233" stroke="#DCE7FA" strokeWidth="2.2" />
      <rect className="school-gate" x="195" y="222" width="30" height="48" fill="#09090B" />
      {/* Cột cờ */}
      <line x1="398" y1="270" x2="398" y2="150" stroke="#DCE7FA" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M398 152H418L412 161L418 170H398Z" fill="#E5173F" />
    </svg>
  );
}

// Giải cao nhất lấy từ bảng giải cuối mùa, để con số ở đầu trang luôn khớp với bảng bên dưới.
const TOP_PRIZE = SEASON_PRIZES[0];
const PRIZE_FACTS = [
  { value: "92", label: "giải thưởng" },
  { value: "52", label: "triệu tiền thưởng" },
  { value: "3", label: "đêm thi" },
];

export function Hero() {
  return (
    <section className="ts-peek">
      <Net3D variant="ridge" count={420} className="hero-net" />
      <h1 className="title">
        Giải cứu <em>Trường Thông Minh</em>
      </h1>
      <p className="context">Cuộc thi lập trình trực tuyến, miễn phí cho học sinh lớp 10–12 cả nước.</p>
      {/* Giải thưởng là lý do đáng chú ý nhất với người mới tới: đưa thành ba con số lớn, bấm để xem cơ cấu giải. */}
      <Link className="prizes" href="/#giai-thuong" aria-label={`Giải ${TOP_PRIZE.name} ${formatVnd(TOP_PRIZE.each)} đồng. 92 giải thưởng, tổng 52 triệu đồng, thi trong 3 đêm. Xem cơ cấu giải thưởng`}>
        <span className="top">
          <span>{TOP_PRIZE.name}</span>
          <b className="num">{formatVnd(TOP_PRIZE.each)} đ</b>
        </span>
        <span className="facts">
          {PRIZE_FACTS.map((f) => (
            <span key={f.label} className="prize">
              <b className="num">{f.value}</b>
              <span>{f.label}</span>
            </span>
          ))}
        </span>
      </Link>
      <div className="work">
        <CompanionFigure id="byte" lookUp onDark />
      </div>
      <div className="action">
        <EntryButton />
        <GuestOnly>
          <small>
            Mở đăng ký <span className="num">01/01 – 15/01/2027</span>
          </small>
        </GuestOnly>
      </div>
      <div className="other">
        <School />
      </div>
    </section>
  );
}
