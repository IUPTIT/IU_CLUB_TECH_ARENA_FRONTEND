import { useId, type ComponentProps } from "react";

/**
 * Logo RIPT Tech Arena: vành đấu trường tròn có hàng ghế chia vạch, sàn đấu ở giữa đặt ký hiệu </>.
 * Ngoặc trái xanh trời là nhánh UDU, ngoặc phải xanh ngọc là nhánh AIoT, nét gạch vàng là điểm sáng vừa được thắp.
 * Ba chấm trên vành là ba vòng thi, thanh trắng là con trỏ của trình soạn code.
 * Bản rút gọn cho biểu tượng tab nằm ở src/app/icon.svg; sửa logo thì sửa cả hai nơi.
 */
export function BrandMark(props: ComponentProps<"svg">) {
  const id = useId();
  const ring = `${id}-ring`;
  const floor = `${id}-floor`;
  const glow = `${id}-glow`;
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" {...props}>
      <defs>
        <linearGradient id={ring} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5cc8ff" />
          <stop offset="1" stopColor="#2dd4bf" />
        </linearGradient>
        <linearGradient id={floor} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#16303f" />
          <stop offset="1" stopColor="#0b0d10" />
        </linearGradient>
        <radialGradient id={glow}>
          <stop offset="0" stopColor="#ffc233" stopOpacity=".55" />
          <stop offset="1" stopColor="#ffc233" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="32" cy="32" r="27" fill={`url(#${floor})`} stroke={`url(#${ring})`} strokeWidth="2.6" />
      <circle cx="32" cy="32" r="21.6" fill="none" stroke="#5cc8ff" strokeOpacity=".42" strokeWidth="3.2" strokeDasharray="2.2 3.45" />
      <circle cx="32" cy="31" r="15.4" fill="#0a1820" />
      <g fill="#5cc8ff">
        <circle cx="26.4" cy="8.9" r="1.3" />
        <circle cx="32" cy="8.2" r="1.3" />
        <circle cx="37.6" cy="8.9" r="1.3" />
      </g>
      <circle cx="32" cy="31" r="10" fill={`url(#${glow})`} />
      <g fill="none" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M25.6 24.4 19.4 31l6.2 6.6" stroke="#5cc8ff" />
        <path d="M38.4 24.4 44.6 31l-6.2 6.6" stroke="#2dd4bf" />
      </g>
      <path d="M34.6 21.6 29.4 40.4" stroke="#ffc233" strokeWidth="3.8" strokeLinecap="round" />
      <rect x="27" y="45.8" width="10" height="2.4" rx="1.2" fill="#fafafa" />
    </svg>
  );
}
