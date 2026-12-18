'use client';

import { useEffect, useRef } from 'react';

type Variant = 'globe' | 'ridge' | 'ring';
type Vec = [number, number, number];

/** Tạo đám điểm trong không gian ba chiều cho từng kiểu hình. Số ngẫu nhiên có hạt giống để mỗi lần tải ra cùng một hình. */
function buildPoints(variant: Variant, count: number): Vec[] {
  let seed = 20270117;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const pts: Vec[] = [];
  if (variant === 'globe') {
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < count; i++) {
      const y = 1 - (i / (count - 1)) * 2;
      const r = Math.sqrt(1 - y * y) * (0.96 + rnd() * 0.08);
      const a = i * golden;
      pts.push([Math.cos(a) * r, y, Math.sin(a) * r]);
    }
  } else if (variant === 'ring') {
    for (let i = 0; i < count; i++) {
      const a = rnd() * Math.PI * 2;
      const b = rnd() * Math.PI * 2;
      const tube = 0.1 + rnd() * 0.07;
      pts.push([(1 + Math.cos(b) * tube) * Math.cos(a), Math.sin(b) * tube, (1 + Math.cos(b) * tube) * Math.sin(a)]);
    }
  } else {
    // Dãy núi: lưới điểm có hai đỉnh, nhìn hơi từ trên xuống.
    const cols = Math.round(Math.sqrt(count * 3.2));
    const rows = Math.max(6, Math.round(count / cols));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = (c / (cols - 1) - 0.5) * 5.2 + (rnd() - 0.5) * 0.12;
        const z = (r / (rows - 1) - 0.5) * 2.2 + (rnd() - 0.5) * 0.12;
        const peak = (cx: number, h: number, w: number) => h * Math.exp(-((x - cx) ** 2 + z * z * 1.6) / w);
        const y = -(peak(-1.45, 0.95, 0.55) + peak(1.5, 0.8, 0.7) + peak(0.1, 0.22, 1.4)) + 0.55 + (rnd() - 0.5) * 0.05;
        pts.push([x, y, z]);
      }
    }
  }
  return pts;
}

/** Nối mỗi điểm với vài điểm gần nhất, tính một lần lúc dựng. */
function buildEdges(pts: Vec[], perPoint: number): [number, number][] {
  const edges: [number, number][] = [];
  const seen = new Set<number>();
  for (let i = 0; i < pts.length; i++) {
    const near: [number, number][] = [];
    for (let j = 0; j < pts.length; j++) {
      if (i === j) continue;
      const d = (pts[i][0] - pts[j][0]) ** 2 + (pts[i][1] - pts[j][1]) ** 2 + (pts[i][2] - pts[j][2]) ** 2;
      near.push([d, j]);
    }
    near.sort((a, b) => a[0] - b[0]);
    for (let k = 0; k < perPoint; k++) {
      const j = near[k][1];
      const key = i < j ? i * 10000 + j : j * 10000 + i;
      if (!seen.has(key)) {
        seen.add(key);
        edges.push([i, j]);
      }
    }
  }
  return edges;
}

/**
 * Mạng điểm ba chiều vẽ trên canvas: xoay chậm, có phối cảnh, nghiêng nhẹ theo con trỏ.
 * Chỉ để trang trí nên ẩn với trình đọc màn hình; dừng vẽ khi ra khỏi khung nhìn và đứng yên khi người dùng tắt chuyển động.
 */
export function Net3D({
  variant = 'globe',
  count = 220,
  className,
}: {
  variant?: Variant;
  count?: number;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pts = buildPoints(variant, count);
    const edges = buildEdges(pts, variant === 'ridge' ? 3 : 2);
    const proj = new Float32Array(pts.length * 3);
    let w = 0;
    let h = 0;
    let raf = 0;
    let visible = true;
    let tiltX = 0;
    let tiltY = 0;
    let goalX = 0;
    let goalY = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (time: number) => {
      const t = time / 1000;
      tiltX += (goalX - tiltX) * 0.05;
      tiltY += (goalY - tiltY) * 0.05;
      const spin = variant === 'ridge' ? Math.sin(t * 0.18) * 0.35 + tiltX * 0.25 : t * 0.14 + tiltX * 0.5;
      const pitch = (variant === 'ridge' ? 0.42 : variant === 'ring' ? 1.05 : 0.3) + tiltY * 0.22;
      const cy = Math.cos(spin);
      const sy = Math.sin(spin);
      const cp = Math.cos(pitch);
      const sp = Math.sin(pitch);
      const radius = variant === 'ridge' ? w * 0.24 : Math.min(w, h) * 0.4;
      const camera = variant === 'ridge' ? 4.2 : 3.2;

      for (let i = 0; i < pts.length; i++) {
        const [x, y0, z] = pts[i];
        // Dãy núi nhấp nhô nhẹ như đang có tín hiệu chạy qua.
        const y = variant === 'ridge' ? y0 + Math.sin(t * 0.9 + x * 1.7 + z * 2.1) * 0.035 : y0;
        const x1 = x * cy + z * sy;
        const z1 = z * cy - x * sy;
        const y2 = y * cp - z1 * sp;
        const z2 = z1 * cp + y * sp;
        const s = camera / (camera + z2);
        proj[i * 3] = w / 2 + x1 * radius * s;
        proj[i * 3 + 1] = h / 2 + y2 * radius * s;
        proj[i * 3 + 2] = s;
      }

      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = 1;
      for (const [a, b] of edges) {
        const depth = (proj[a * 3 + 2] + proj[b * 3 + 2]) / 2;
        const alpha = Math.max(0, Math.min(0.42, (depth - 0.72) * 0.75));
        if (alpha < 0.02) continue;
        ctx.strokeStyle = `rgba(92, 200, 255, ${alpha})`;
        ctx.beginPath();
        ctx.moveTo(proj[a * 3], proj[a * 3 + 1]);
        ctx.lineTo(proj[b * 3], proj[b * 3 + 1]);
        ctx.stroke();
      }
      for (let i = 0; i < pts.length; i++) {
        const s = proj[i * 3 + 2];
        const alpha = Math.max(0.08, Math.min(0.95, (s - 0.7) * 1.6));
        ctx.fillStyle = i % 9 === 0 ? `rgba(255, 255, 255, ${alpha})` : `rgba(92, 200, 255, ${alpha})`;
        ctx.beginPath();
        ctx.arc(proj[i * 3], proj[i * 3 + 1], Math.max(0.6, s * 1.5), 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const loop = (time: number) => {
      draw(time);
      if (visible && !reduce) raf = requestAnimationFrame(loop);
    };
    const start = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(loop);
    };

    const onMove = (e: PointerEvent) => {
      goalX = (e.clientX / window.innerWidth - 0.5) * 2;
      goalY = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    const sizeWatch = new ResizeObserver(() => {
      resize();
      if (reduce || !visible) draw(0);
    });
    const viewWatch = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else cancelAnimationFrame(raf);
    });

    resize();
    sizeWatch.observe(canvas);
    viewWatch.observe(canvas);
    if (!reduce) window.addEventListener('pointermove', onMove, { passive: true });
    start();

    return () => {
      cancelAnimationFrame(raf);
      sizeWatch.disconnect();
      viewWatch.disconnect();
      window.removeEventListener('pointermove', onMove);
    };
  }, [variant, count]);

  return <canvas ref={ref} aria-hidden="true" className={className} />;
}
