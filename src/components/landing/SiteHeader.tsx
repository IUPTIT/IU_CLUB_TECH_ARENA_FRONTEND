// Lucian UX/UI Prompt #212 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#212
"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import "./site-header.css";

const LINKS = [
  { href: "/#thu", label: "Làm thử" },
  { href: "/#ban-do", label: "Bản đồ" },
  { href: "/#lich", label: "Lịch thi" },
  { href: "/#giai-thuong", label: "Giải thưởng" },
  { href: "/#hoi-dap", label: "Hỏi đáp" },
];

export function SiteHeader() {
  const ref = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = ref.current!;
    const bar = barRef.current!;
    let last = window.scrollY;
    let acc = 0;

    const onScroll = () => {
      const y = window.scrollY;
      const d = y - last;
      last = y;
      acc = d > 0 === acc > 0 ? acc + d : d;
      root.classList.toggle("is-solid", y > 20);
      if (y < 60) root.classList.remove("is-hide");
      else if (acc > 8) root.classList.add("is-hide");
      else if (acc < -6) root.classList.remove("is-hide");
      const max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.width = `${((y / Math.max(1, max)) * 100).toFixed(1)}%`;
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header ref={ref} className="ux u212-hd">
      <Link href="/" rel="home" className="u212-brand">
        <i aria-hidden="true">RA</i>
        RIPT Tech Arena
      </Link>
      <nav className="u212-links" aria-label="Mục chính">
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href}>
            {l.label}
          </Link>
        ))}
      </nav>
      <Link href="/dang-nhap" className="u212-login">
        Đăng nhập
      </Link>
      <Link href="/dang-ky" className="u212-cta">
        Đăng ký
      </Link>
      <span ref={barRef} className="u212-pg" aria-hidden="true" />
    </header>
  );
}
