'use client';

import React from 'react';
import type { CompanionId } from '../types';

interface Props {
  companion: CompanionId;
  size?: number;
  className?: string;
}

/**
 * 04 Linh vật vector kỹ thuật sắc nét (Engineering Blueprint style — không emoji, không 3D nhão):
 * Byte (Robot lắp ráp), Lửa (Cáo săn lỗi), Cú Đêm (Cú phân tích dữ liệu), Mạch (Mèo cảm biến).
 */
export const CompanionAvatar: React.FC<Props> = ({ companion, size = 44, className = '' }) => {
  if (companion === 'byte') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        className={className}
        aria-label="Linh vật Byte - Robot lắp ráp"
      >
        <rect x="4" y="4" width="56" height="56" rx="10" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="2" />
        {/* Antenna */}
        <line x1="32" y1="11" x2="32" y2="19" stroke="#0F2942" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="32" cy="10" r="3" fill="#C8102E" />
        {/* Robot Head */}
        <rect x="16" y="19" width="32" height="24" rx="5" fill="#FFFFFF" stroke="#0F2942" strokeWidth="2.2" />
        {/* Visor */}
        <rect x="21" y="25" width="22" height="10" rx="3" fill="#0F2942" />
        <circle cx="27" cy="30" r="2.2" fill="#38BDF8" />
        <circle cx="37" cy="30" r="2.2" fill="#38BDF8" />
        {/* Chest plate */}
        <path d="M22 43H42L45 53H19L22 43Z" fill="#1D4ED8" stroke="#0F2942" strokeWidth="2" strokeLinejoin="round" />
        <line x1="27" y1="48" x2="37" y2="48" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  if (companion === 'lua') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        className={className}
        aria-label="Linh vật Lửa - Cáo săn lỗi"
      >
        <rect x="4" y="4" width="56" height="56" rx="10" fill="#FEF2F2" stroke="#C8102E" strokeWidth="2" />
        {/* Fox Ears */}
        <path d="M16 14L27 23L17 31L16 14Z" fill="#C8102E" stroke="#0F2942" strokeWidth="2" strokeLinejoin="round" />
        <path d="M48 14L37 23L47 31L48 14Z" fill="#C8102E" stroke="#0F2942" strokeWidth="2" strokeLinejoin="round" />
        {/* Geometric Fox Face */}
        <path d="M17 26L32 50L47 26L32 21L17 26Z" fill="#FFFFFF" stroke="#0F2942" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M23 32L32 50L41 32" stroke="#C8102E" strokeWidth="1.8" strokeLinejoin="round" />
        {/* Eyes & Nose */}
        <circle cx="26" cy="31" r="2.2" fill="#0F2942" />
        <circle cx="38" cy="31" r="2.2" fill="#0F2942" />
        <polygon points="32,48 29,44 35,44" fill="#0F2942" />
      </svg>
    );
  }

  if (companion === 'cu_dem') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        className={className}
        aria-label="Linh vật Cú Đêm - Cú phân tích dữ liệu"
      >
        <rect x="4" y="4" width="56" height="56" rx="10" fill="#F1F5F9" stroke="#0F2942" strokeWidth="2" />
        {/* Owl Body */}
        <rect x="17" y="16" width="30" height="36" rx="12" fill="#0F2942" />
        {/* Ear Tufts */}
        <path d="M18 19L14 12L24 17" fill="#0F2942" stroke="#0F2942" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M46 19L50 12L40 17" fill="#0F2942" stroke="#0F2942" strokeWidth="1.8" strokeLinejoin="round" />
        {/* Radar Glasses */}
        <circle cx="26" cy="29" r="6.5" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="2" />
        <circle cx="38" cy="29" r="6.5" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="2" />
        <circle cx="26" cy="29" r="2.4" fill="#0F2942" />
        <circle cx="38" cy="29" r="2.4" fill="#0F2942" />
        {/* Beak & Data Chest */}
        <polygon points="32,38 29,34 35,34" fill="#F59E0B" />
        <line x1="25" y1="45" x2="39" y2="45" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  // mach - Mèo cảm biến
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-label="Linh vật Mạch - Mèo cảm biến"
    >
      <rect x="4" y="4" width="56" height="56" rx="10" fill="#F0FDFA" stroke="#0F766E" strokeWidth="2" />
      {/* Cat Ears */}
      <path d="M18 15L27 22H16L18 15Z" fill="#0F766E" stroke="#0F2942" strokeWidth="2" strokeLinejoin="round" />
      <path d="M46 15L37 22H48L46 15Z" fill="#0F766E" stroke="#0F2942" strokeWidth="2" strokeLinejoin="round" />
      {/* Cat Head */}
      <rect x="16" y="21" width="32" height="27" rx="11" fill="#FFFFFF" stroke="#0F2942" strokeWidth="2.2" />
      {/* Sensor Whiskers */}
      <line x1="9" y1="33" x2="17" y2="34" stroke="#0F766E" strokeWidth="2" strokeLinecap="round" />
      <line x1="9" y1="39" x2="17" y2="38" stroke="#0F766E" strokeWidth="2" strokeLinecap="round" />
      <line x1="47" y1="34" x2="55" y2="33" stroke="#0F766E" strokeWidth="2" strokeLinecap="round" />
      <line x1="47" y1="38" x2="55" y2="39" stroke="#0F766E" strokeWidth="2" strokeLinecap="round" />
      {/* Eyes & Circuit Nose */}
      <circle cx="26" cy="33" r="2.5" fill="#0F766E" />
      <circle cx="38" cy="33" r="2.5" fill="#0F766E" />
      <path d="M29 40Q32 43 35 40" stroke="#0F2942" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
};
