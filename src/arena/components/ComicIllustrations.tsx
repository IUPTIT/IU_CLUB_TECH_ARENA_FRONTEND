'use client';

import React from 'react';
import type { RoundNumber } from '../types';

interface ComicIllustrationProps {
  round: RoundNumber;
  frameIndex: 0 | 1 | 2;
}

/**
 * 09 tranh minh họa vector kiến trúc (Engineering Blueprint Comic) cho 03 chương truyện:
 * - Chương 1: Thắp Sáng Sân Trường (3 khung)
 * - Chương 2: Săn Bóng Ma 0 Giờ (3 khung)
 * - Chương 3: Đại Chiến Bộ Não (3 khung)
 */
export const ComicFrameIllustration: React.FC<ComicIllustrationProps> = ({
  round,
  frameIndex,
}) => {
  return (
    <svg
      viewBox="0 0 320 156"
      className="w-full h-auto rounded-[6px] border border-slate-200 bg-[#F8FAFC] block"
      role="img"
      aria-label={`Minh họa Chương ${round} Khung ${frameIndex + 1}`}
    >
      <defs>
        <pattern id={`grid-${round}-${frameIndex}`} width="16" height="16" patternUnits="userSpaceOnUse">
          <path d="M 16 0 L 0 0 0 16" fill="none" stroke="rgba(15,41,66,0.06)" strokeWidth="0.8" />
        </pattern>
      </defs>
      <rect width="320" height="156" fill={`url(#grid-${round}-${frameIndex})`} />

      {/* ================================================================= */}
      {/* CHƯƠNG 1: THẮP SÁNG SÂN TRƯỜNG                                     */}
      {/* ================================================================= */}
      {round === 1 && frameIndex === 0 && (
        <g>
          {/* Sunrise horizon */}
          <rect x="0" y="114" width="320" height="42" fill="#E2E8F0" />
          {/* Locked school gate pillars */}
          <rect x="34" y="42" width="24" height="84" rx="2" fill="#0F2942" />
          <rect x="194" y="42" width="24" height="84" rx="2" fill="#0F2942" />
          {/* Barrier & Red LED sign */}
          <rect x="58" y="48" width="136" height="24" rx="3" fill="#111827" stroke="#C8102E" strokeWidth="1.5" />
          <text x="126" y="64" textAnchor="middle" fontFamily="JetBrains Mono" fontSize="11" fontWeight="700" fill="#FCA5A5">
            ERR_AUTH_06 · LOCKED
          </text>
          {/* Closed Gate Bars */}
          {[76, 96, 116, 136, 156, 176].map((x) => (
            <line key={x} x1={x} y1="74" x2={x} y2="124" stroke="#64748B" strokeWidth="3" />
          ))}
          <rect x="58" y="96" width="136" height="6" fill="#C8102E" />
          {/* Spinning ceiling fan warning box on right */}
          <rect x="234" y="34" width="68" height="84" rx="6" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
          <circle cx="268" cy="66" r="18" fill="#FEF2F2" stroke="#C8102E" strokeWidth="1.5" strokeDasharray="3 2" />
          <path d="M268 52 L272 66 L264 66 Z M282 66 L268 70 L268 62 Z M268 80 L264 66 L272 66 Z M254 66 L268 62 L268 70 Z" fill="#C8102E" />
          <text x="268" y="102" textAnchor="middle" fontFamily="JetBrains Mono" fontSize="9" fontWeight="700" fill="#0F2942">
            06:00 AM
          </text>
          <text x="268" y="113" textAnchor="middle" fontFamily="JetBrains Mono" fontSize="8" fill="#C8102E">
            QUẠT LỖI
          </text>
        </g>
      )}

      {round === 1 && frameIndex === 1 && (
        <g>
          {/* Circuit board panel */}
          <rect x="132" y="20" width="166" height="114" rx="8" fill="#0F2942" stroke="#1E3A5F" strokeWidth="2" />
          {/* PCB traces */}
          <path d="M150 48 H200 V72 H240 M150 94 H188 V112 H276 M226 42 H276 V64" stroke="#0F766E" strokeWidth="2" fill="none" />
          <circle cx="150" cy="48" r="3" fill="#2DD4BF" />
          <circle cx="240" cy="72" r="3" fill="#2DD4BF" />
          <circle cx="276" cy="112" r="3" fill="#2DD4BF" />
          {/* Etched Cipher Plate */}
          <rect x="164" y="58" width="116" height="32" rx="4" fill="#111827" stroke="#2DD4BF" strokeWidth="1.5" />
          <text x="222" y="78" textAnchor="middle" fontFamily="JetBrains Mono" fontSize="12" fontWeight="700" fill="#5EEAD4">
            [RIPT2027]
          </text>
          {/* Robot Byte vector silhouette scanning */}
          <g transform="translate(36, 36)">
            <line x1="36" y1="6" x2="36" y2="18" stroke="#1D4ED8" strokeWidth="3" />
            <circle cx="36" cy="4" r="4" fill="#C8102E" />
            <rect x="12" y="18" width="48" height="38" rx="8" fill="#1D4ED8" stroke="#0F2942" strokeWidth="2" />
            <rect x="20" y="28" width="32" height="14" rx="4" fill="#EFF6FF" />
            <circle cx="29" cy="35" r="3" fill="#0F2942" />
            <circle cx="43" cy="35" r="3" fill="#0F2942" />
            <rect x="18" y="60" width="36" height="32" rx="6" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="2" />
            <path d="M60 40 L108 66 L108 82 L60 48 Z" fill="rgba(45,212,191,0.22)" />
          </g>
        </g>
      )}

      {round === 1 && frameIndex === 2 && (
        <g>
          {/* 10-Zone Blueprint Map Lighting Up */}
          <rect x="20" y="18" width="280" height="120" rx="8" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
          {/* Hub & lines */}
          {[
            [62, 46, '#1D4ED8'], [122, 46, '#1D4ED8'], [188, 46, '#0F766E'], [254, 46, '#0F766E'],
            [62, 108, '#1D4ED8'], [122, 108, '#1D4ED8'], [188, 108, '#0F766E'], [254, 108, '#0F766E'],
          ].map(([x, y, col], idx) => (
            <g key={idx}>
              <line x1="160" y1="78" x2={x as number} y2={y as number} stroke={col as string} strokeWidth="1.5" strokeDasharray="3 2" />
              <rect x={(x as number) - 18} y={(y as number) - 12} width="36" height="24" rx="4" fill={col === '#1D4ED8' ? '#EFF6FF' : '#F0FDFA'} stroke={col as string} strokeWidth="1.5" />
            </g>
          ))}
          <circle cx="160" cy="78" r="22" fill="#0F2942" />
          <text x="160" y="76" textAnchor="middle" fontFamily="JetBrains Mono" fontSize="9" fontWeight="700" fill="#FFFFFF">
            10 KHU
          </text>
          <text x="160" y="87" textAnchor="middle" fontFamily="JetBrains Mono" fontSize="8" fill="#5EEAD4">
            100 ĐIỂM
          </text>
        </g>
      )}

      {/* ================================================================= */}
      {/* CHƯƠNG 2: SĂN BÓNG MA 0 GIỜ                                        */}
      {/* ================================================================= */}
      {round === 2 && frameIndex === 0 && (
        <g>
          {/* Dark midnight telemetry dashboard */}
          <rect x="16" y="16" width="288" height="124" rx="8" fill="#111827" stroke="#334155" strokeWidth="1.5" />
          <text x="30" y="36" fontFamily="JetBrains Mono" fontSize="10" fontWeight="700" fill="#94A3B8">
            00:00:00 · SYSTEM ANOMALY MONITOR
          </text>
          {/* Anomaly cards */}
          <rect x="30" y="48" width="124" height="76" rx="6" fill="#1F2937" stroke="#C8102E" strokeWidth="1.5" />
          <text x="42" y="68" fontFamily="JetBrains Mono" fontSize="9" fill="#FCA5A5">TEMP_SENSOR</text>
          <text x="42" y="96" fontFamily="JetBrains Mono" fontSize="22" fontWeight="700" fill="#F87171">99°C</text>
          <text x="42" y="114" fontFamily="JetBrains Mono" fontSize="8" fill="#94A3B8">OUT OF [0..50]</text>

          <rect x="166" y="48" width="124" height="76" rx="6" fill="#1F2937" stroke="#F59E0B" strokeWidth="1.5" />
          <text x="178" y="68" fontFamily="JetBrains Mono" fontSize="9" fill="#FDE68A">CANTEEN_QUEUE</text>
          <text x="178" y="96" fontFamily="JetBrains Mono" fontSize="22" fontWeight="700" fill="#FBBF24">-6 HS</text>
          <text x="178" y="114" fontFamily="JetBrains Mono" fontSize="8" fill="#94A3B8">NEGATIVE OVERFLOW</text>
        </g>
      )}

      {round === 2 && frameIndex === 1 && (
        <g>
          {/* Code panel being inspected */}
          <rect x="18" y="18" width="186" height="120" rx="8" fill="#111827" stroke="#334155" strokeWidth="1.5" />
          <text x="30" y="42" fontFamily="JetBrains Mono" fontSize="10" fill="#94A3B8">04  for x in arr:</text>
          <rect x="24" y="48" width="174" height="22" rx="3" fill="rgba(245,158,11,0.22)" />
          <text x="30" y="63" fontFamily="JetBrains Mono" fontSize="10" fontWeight="700" fill="#FCD34D">
            05    if x &gt;= 0 or x &lt;= 50:
          </text>
          <text x="30" y="84" fontFamily="JetBrains Mono" fontSize="10" fill="#94A3B8">06      s += x</text>
          <rect x="30" y="98" width="132" height="24" rx="4" fill="#1E293B" stroke="#F87171" strokeWidth="1.2" />
          <text x="96" y="114" textAnchor="middle" fontFamily="JetBrains Mono" fontSize="11" fontWeight="700" fill="#FCA5A5">
            [BONGMA0H]
          </text>
          {/* Fox Lửa + Magnifying glass */}
          <g transform="translate(222, 30)">
            <polygon points="12,24 24,6 34,24" fill="#C8102E" />
            <polygon points="46,24 56,6 68,24" fill="#C8102E" />
            <rect x="14" y="22" width="52" height="44" rx="12" fill="#C8102E" />
            <polygon points="22,42 40,64 58,42" fill="#FFFFFF" />
            <circle cx="30" cy="38" r="3" fill="#0F2942" />
            <circle cx="50" cy="38" r="3" fill="#0F2942" />
            <circle cx="14" cy="76" r="14" fill="rgba(255,255,255,0.85)" stroke="#0F2942" strokeWidth="3" />
            <line x1="25" y1="86" x2="36" y2="97" stroke="#0F2942" strokeWidth="4" strokeLinecap="round" />
          </g>
        </g>
      )}

      {round === 2 && frameIndex === 2 && (
        <g>
          {/* Multi-language Debug Shield */}
          <rect x="22" y="22" width="276" height="112" rx="8" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
          {[
            { x: 40, label: 'Python 3', color: '#0F766E', code: 'and' },
            { x: 126, label: 'C (GCC)', color: '#1D4ED8', code: '&&' },
            { x: 212, label: 'C++17', color: '#0F2942', code: 'max(0)' },
          ].map((b) => (
            <g key={b.label}>
              <rect x={b.x} y="42" width="70" height="72" rx="6" fill="#F8FAFC" stroke={b.color} strokeWidth="1.8" />
              <text x={b.x + 35} y="64" textAnchor="middle" fontFamily="JetBrains Mono" fontSize="10" fontWeight="700" fill={b.color}>
                {b.label}
              </text>
              <rect x={b.x + 12} y="76" width="46" height="22" rx="4" fill={b.color} />
              <text x={b.x + 35} y="91" textAnchor="middle" fontFamily="JetBrains Mono" fontSize="10" fontWeight="700" fill="#FFFFFF">
                {b.code}
              </text>
            </g>
          ))}
        </g>
      )}

      {/* ================================================================= */}
      {/* CHƯƠNG 3: ĐẠI CHIẾN BỘ NÃO                                         */}
      {/* ================================================================= */}
      {round === 3 && frameIndex === 0 && (
        <g>
          {/* Overloaded Power Substation Gauge */}
          <rect x="24" y="18" width="272" height="120" rx="8" fill="#0F172A" stroke="#C8102E" strokeWidth="1.5" />
          {/* Semi-circle gauge */}
          <path d="M84 106 A76 76 0 0 1 236 106" fill="none" stroke="#334155" strokeWidth="14" strokeLinecap="round" />
          <path d="M196 42 A76 76 0 0 1 236 106" fill="none" stroke="#C8102E" strokeWidth="14" strokeLinecap="round" />
          <line x1="160" y1="106" x2="218" y2="66" stroke="#F87171" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="160" cy="106" r="7" fill="#FFFFFF" />
          <text x="160" y="128" textAnchor="middle" fontFamily="JetBrains Mono" fontSize="10" fontWeight="700" fill="#FCA5A5">
            TRẠM ĐIỆN QUÁ TẢI · LEGACY OS HALT
          </text>
        </g>
      )}

      {round === 3 && frameIndex === 1 && (
        <g>
          {/* UDU + AIoT Telemetry Sync */}
          <rect x="18" y="20" width="90" height="50" rx="6" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="1.5" />
          <text x="63" y="42" textAnchor="middle" fontFamily="JetBrains Mono" fontSize="10" fontWeight="700" fill="#1D4ED8">UDU CORE</text>
          <text x="63" y="57" textAnchor="middle" fontFamily="JetBrains Mono" fontSize="8" fill="#475569">Lịch · KEY:VAL</text>

          <rect x="212" y="20" width="90" height="50" rx="6" fill="#F0FDFA" stroke="#0F766E" strokeWidth="1.5" />
          <text x="257" y="42" textAnchor="middle" fontFamily="JetBrains Mono" fontSize="10" fontWeight="700" fill="#0F766E">AIoT CORE</text>
          <text x="257" y="57" textAnchor="middle" fontFamily="JetBrains Mono" fontSize="8" fill="#475569">3 Cảm biến</text>

          <path d="M108 45 H212" stroke="#0F2942" strokeWidth="2" strokeDasharray="4 3" />
          <path d="M160 45 V86" stroke="#0F2942" strokeWidth="2" />

          <rect x="86" y="86" width="148" height="44" rx="8" fill="#0F2942" stroke="#2DD4BF" strokeWidth="1.8" />
          <text x="160" y="105" textAnchor="middle" fontFamily="JetBrains Mono" fontSize="9" fill="#94A3B8">ACTIVATION KEY</text>
          <text x="160" y="121" textAnchor="middle" fontFamily="JetBrains Mono" fontSize="12" fontWeight="700" fill="#5EEAD4">
            [BONAOMOI]
          </text>
        </g>
      )}

      {round === 3 && frameIndex === 2 && (
        <g>
          {/* Illuminated Smart Campus Skyline */}
          <rect x="16" y="16" width="288" height="124" rx="8" fill="#0F2942" />
          {/* Buildings */}
          <rect x="34" y="64" width="44" height="62" rx="2" fill="#1E3A5F" stroke="#38BDF8" strokeWidth="1.2" />
          <rect x="92" y="46" width="56" height="80" rx="2" fill="#1E3A5F" stroke="#2DD4BF" strokeWidth="1.5" />
          <rect x="164" y="34" width="60" height="92" rx="2" fill="#1E3A5F" stroke="#FBBF24" strokeWidth="1.5" />
          <rect x="238" y="58" width="48" height="68" rx="2" fill="#1E3A5F" stroke="#38BDF8" strokeWidth="1.2" />
          {/* Glowing windows */}
          {[44, 58, 104, 122, 176, 198, 250, 266].map((wx, idx) => (
            <g key={wx}>
              <rect x={wx} y={76 + (idx % 2) * 10} width="8" height="8" rx="1" fill="#FDE68A" />
              <rect x={wx} y={96 + (idx % 2) * 8} width="8" height="8" rx="1" fill="#5EEAD4" />
            </g>
          ))}
          <text x="160" y="29" textAnchor="middle" fontFamily="JetBrains Mono" fontSize="9" fontWeight="700" fill="#5EEAD4">
            ★ TRƯỜNG THÔNG MINH · 10/10 SÁNG RỰC ★
          </text>
        </g>
      )}
    </svg>
  );
};
