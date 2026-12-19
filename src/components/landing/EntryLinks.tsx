"use client";

import Link from "next/link";
import { useSyncExternalStore, type ReactNode } from "react";
import { SESSION_EVENT, apiEnabled, getSessionToken, getStaffToken } from "@/arena/api/client";

type Viewer = "guest" | "student" | "staff";
const STATE_KEY = "ript_tech_arena_2026_state_v3";

const watch = (onChange: () => void) => {
  window.addEventListener("storage", onChange);
  window.addEventListener(SESSION_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(SESSION_EVENT, onChange);
  };
};

function readViewer(): Viewer {
  if (getStaffToken()) return "staff";
  if (apiEnabled) return getSessionToken() ? "student" : "guest";
  // Bản chạy không có máy chủ: hồ sơ nằm trong trạng thái lưu trên máy.
  try {
    const saved = JSON.parse(window.localStorage.getItem(STATE_KEY) ?? "null");
    return saved?.profile?.isRegistered ? "student" : "guest";
  } catch {
    return "guest";
  }
}

/** Ai đang xem trang chủ. Trên máy chủ luôn là khách, để HTML gửi đi khớp với lần vẽ đầu. */
export const useViewer = () => useSyncExternalStore<Viewer>(watch, readViewer, () => "guest");

const ENTRY: Record<Exclude<Viewer, "guest">, { href: string; label: string }> = {
  student: { href: "/tong-quan", label: "Vào trang thi" },
  staff: { href: "/quan-tri", label: "Vào trang quản trị" },
};

/** Góc phải thanh điều hướng: khách thấy Đăng nhập và Đăng ký, người đã đăng nhập thấy lối vào trang của mình. */
export function HeaderEntry() {
  const viewer = useViewer();
  if (viewer !== "guest") {
    return (
      <Link href={ENTRY[viewer].href} className="u212-cta" data-testid="landing-enter">
        {ENTRY[viewer].label}
      </Link>
    );
  }
  return (
    <>
      <Link href="/dang-nhap" className="u212-login">
        Đăng nhập
      </Link>
      <Link href="/dang-ky" className="u212-cta">
        Đăng ký
      </Link>
    </>
  );
}

/** Nút chính của trang chủ: "Đăng ký dự thi" cho khách, lối vào trang thi cho người đã đăng nhập. */
export function EntryButton() {
  const viewer = useViewer();
  const target = viewer === "guest" ? { href: "/dang-ky", label: "Đăng ký dự thi" } : ENTRY[viewer];
  return (
    <Link href={target.href} className="ts-button" data-testid="landing-main-cta">
      {target.label}
    </Link>
  );
}

/** Nội dung chỉ dành cho người chưa đăng nhập (ví dụ lời nhắc cần gì để đăng ký). */
export function GuestOnly({ children }: { children: ReactNode }) {
  return useViewer() === "guest" ? <>{children}</> : null;
}
