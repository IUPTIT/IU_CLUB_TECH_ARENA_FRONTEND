import type { CompanionId } from "@/lib/arena";

interface Props {
  id: CompanionId;
  size?: number;
  className?: string;
  /** Byte nhìn lên góc phải (dùng ở phần mở đầu trang chủ). */
  lookUp?: boolean;
  /** Đặt trên nền tối: nét viền đổi sang màu sáng. */
  onDark?: boolean;
}

/** Bốn nhân vật đồng hành, nét vẽ lấy từ bản demo của dự án. */
export function CompanionFigure({ id, size = 64, className, lookUp = false, onDark = false }: Props) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 64 64",
    fill: "none",
    className,
    "aria-hidden": true,
  } as const;

  if (id === "byte") {
    const dx = lookUp ? 1.4 : 0;
    const dy = lookUp ? -1.6 : 0;
    const line = onDark ? "#DCE7FA" : "#0F2942";
    return (
      <svg {...common}>
        <line x1="32" y1="11" x2="32" y2="19" stroke={line} strokeWidth="2.5" strokeLinecap="round" />
        <circle className="byte-antenna" cx="32" cy="10" r="3" fill={onDark ? "#E5173F" : "#C8102E"} />
        <rect x="16" y="19" width="32" height="24" rx="5" fill="#FFFFFF" stroke={line} strokeWidth="2.2" />
        <rect x="21" y="25" width="22" height="10" rx="3" fill="#0F2942" />
        <circle cx={27 + dx} cy={30 + dy} r="2.2" fill="#38BDF8" />
        <circle cx={37 + dx} cy={30 + dy} r="2.2" fill="#38BDF8" />
        <path d="M22 43H42L45 53H19L22 43Z" fill="#2563EB" stroke={line} strokeWidth="2" strokeLinejoin="round" />
        <line x1="27" y1="48" x2="37" y2="48" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  if (id === "lua") {
    return (
      <svg {...common}>
        <path d="M16 14L27 23L17 31L16 14Z" fill="#C8102E" stroke="#0F2942" strokeWidth="2" strokeLinejoin="round" />
        <path d="M48 14L37 23L47 31L48 14Z" fill="#C8102E" stroke="#0F2942" strokeWidth="2" strokeLinejoin="round" />
        <path d="M17 26L32 50L47 26L32 21L17 26Z" fill="#FFFFFF" stroke="#0F2942" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M23 32L32 50L41 32" stroke="#C8102E" strokeWidth="1.8" strokeLinejoin="round" />
        <circle cx="26" cy="31" r="2.2" fill="#0F2942" />
        <circle cx="38" cy="31" r="2.2" fill="#0F2942" />
        <polygon points="32,48 29,44 35,44" fill="#0F2942" />
      </svg>
    );
  }

  if (id === "cu_dem") {
    return (
      <svg {...common}>
        <rect x="17" y="16" width="30" height="36" rx="12" fill="#0F2942" />
        <path d="M18 19L14 12L24 17" fill="#0F2942" stroke="#0F2942" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M46 19L50 12L40 17" fill="#0F2942" stroke="#0F2942" strokeWidth="1.8" strokeLinejoin="round" />
        <circle cx="26" cy="29" r="6.5" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="2" />
        <circle cx="38" cy="29" r="6.5" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="2" />
        <circle cx="26" cy="29" r="2.4" fill="#0F2942" />
        <circle cx="38" cy="29" r="2.4" fill="#0F2942" />
        <polygon points="32,38 29,34 35,34" fill="#F59E0B" />
        <line x1="25" y1="45" x2="39" y2="45" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg {...common}>
      <path d="M18 15L27 22H16L18 15Z" fill="#0F766E" stroke="#0F2942" strokeWidth="2" strokeLinejoin="round" />
      <path d="M46 15L37 22H48L46 15Z" fill="#0F766E" stroke="#0F2942" strokeWidth="2" strokeLinejoin="round" />
      <rect x="16" y="21" width="32" height="27" rx="11" fill="#FFFFFF" stroke="#0F2942" strokeWidth="2.2" />
      <line x1="9" y1="33" x2="17" y2="34" stroke="#0F766E" strokeWidth="2" strokeLinecap="round" />
      <line x1="9" y1="39" x2="17" y2="38" stroke="#0F766E" strokeWidth="2" strokeLinecap="round" />
      <line x1="47" y1="34" x2="55" y2="33" stroke="#0F766E" strokeWidth="2" strokeLinecap="round" />
      <line x1="47" y1="38" x2="55" y2="39" stroke="#0F766E" strokeWidth="2" strokeLinecap="round" />
      <circle cx="26" cy="33" r="2.5" fill="#0F766E" />
      <circle cx="38" cy="33" r="2.5" fill="#0F766E" />
      <path d="M29 40Q32 43 35 40" stroke="#0F2942" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
