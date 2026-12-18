'use client';

import { useEffect, useRef } from 'react';

type Variant = 'globe' | 'ridge' | 'ring' | 'field' | 'cube' | 'octa' | 'ico';
const SOLIDS: Variant[] = ['cube', 'octa', 'ico'];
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
  } else if (variant === 'field') {
    // Bụi sao: điểm rải trong một khối hộp rộng, dùng làm lớp nền cho cả trang.
    for (let i = 0; i < count; i++) pts.push([(rnd() - 0.5) * 6.4, (rnd() - 0.5) * 4.2, (rnd() - 0.5) * 4.2]);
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

/** Khối đa diện đều: một khối ngoài và một khối nhỏ lồng bên trong để thấy rõ chiều sâu khi xoay. */
function buildSolid(variant: Variant): { pts: Vec[]; edges: [number, number][] } {
  const phi = (1 + Math.sqrt(5)) / 2;
  let base: Vec[];
  if (variant === 'cube') {
    base = [];
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) base.push([x, y, z]);
  } else if (variant === 'octa') {
    base = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  } else {
    base = [];
    for (const a of [-1, 1]) for (const b of [-phi, phi]) base.push([0, a, b], [a, b, 0], [b, 0, a]);
  }
  const len = Math.hypot(...base[0]);
  const outer = base.map(([x, y, z]) => [x / len, y / len, z / len] as Vec);
  const inner = outer.map(([x, y, z]) => [x * 0.45, -y * 0.45, z * 0.45] as Vec);
  const edges: [number, number][] = [];
  const link = (group: Vec[], offset: number) => {
    let min = Infinity;
    const dist = (i: number, j: number) => Math.hypot(group[i][0] - group[j][0], group[i][1] - group[j][1], group[i][2] - group[j][2]);
    for (let i = 0; i < group.length; i++) for (let j = i + 1; j < group.length; j++) min = Math.min(min, dist(i, j));
    for (let i = 0; i < group.length; i++)
      for (let j = i + 1; j < group.length; j++) if (dist(i, j) < min * 1.01) edges.push([i + offset, j + offset]);
  };
  link(outer, 0);
  link(inner, outer.length);
  return { pts: [...outer, ...inner], edges };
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
  color = '92, 200, 255',
  className,
}: {
  variant?: Variant;
  count?: number;
  /** Màu nét vẽ, dạng "r, g, b". */
  color?: string;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const solid = SOLIDS.includes(variant);
    const shape = solid ? buildSolid(variant) : null;
    const pts = shape ? shape.pts : buildPoints(variant, count);
    const field = variant === 'field';
    const near = (a: number, b: number) => Math.hypot(pts[a][0] - pts[b][0], pts[a][1] - pts[b][1], pts[a][2] - pts[b][2]) < 0.3;
    // Bụi sao chỉ nối những cặp điểm thật gần nhau, để không có đường dài cắt ngang nội dung.
    const edges = shape
      ? shape.edges
      : buildEdges(pts, variant === 'ridge' ? 3 : field ? 1 : 2).filter(([a, b]) => !field || near(a, b));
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
      // Cuộn trang cũng làm hình xoay thêm, để cảnh 3D đi theo người đọc suốt chiều dài trang.
      const scroll = window.scrollY;
      const spin = field
        ? t * 0.025 + scroll * 0.00045 + tiltX * 0.12
        : solid
        ? t * 0.42 + scroll * 0.0016 + tiltX * 0.6
        : variant === 'ridge'
          ? Math.sin(t * 0.18) * 0.35 + tiltX * 0.25
          : t * 0.14 + scroll * 0.0009 + tiltX * 0.5;
      const pitch = field
        ? 0.12 + scroll * 0.0003 + tiltY * 0.08
        : solid
        ? 0.55 + Math.sin(t * 0.31) * 0.35 + tiltY * 0.3
        : (variant === 'ridge' ? 0.42 : variant === 'ring' ? 1.05 : 0.3) + tiltY * 0.22;
      const cy = Math.cos(spin);
      const sy = Math.sin(spin);
      const cp = Math.cos(pitch);
      const sp = Math.sin(pitch);
      const radius = field ? Math.max(w, h) * 0.3 : variant === 'ridge' ? w * 0.24 : Math.min(w, h) * 0.4;
      const camera = field ? 5.4 : variant === 'ridge' ? 4.2 : 3.2;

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
      ctx.lineWidth = solid ? 1.3 : 1;
      for (const [a, b] of edges) {
        const depth = (proj[a * 3 + 2] + proj[b * 3 + 2]) / 2;
        const alpha = solid
          ? Math.max(0.2, Math.min(0.95, (depth - 0.6) * 1.5))
          : Math.max(0, Math.min(field ? 0.16 : 0.42, (depth - 0.72) * 0.75));
        if (alpha < 0.02) continue;
        ctx.strokeStyle = `rgba(${color}, ${alpha})`;
        ctx.beginPath();
        ctx.moveTo(proj[a * 3], proj[a * 3 + 1]);
        ctx.lineTo(proj[b * 3], proj[b * 3 + 1]);
        ctx.stroke();
      }
      for (let i = 0; i < pts.length; i++) {
        const s = proj[i * 3 + 2];
        const alpha = Math.max(0.08, Math.min(field ? 0.6 : 0.95, (s - 0.7) * 1.6));
        ctx.fillStyle = i % 9 === 0 || solid ? `rgba(255, 255, 255, ${alpha})` : `rgba(${color}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(proj[i * 3], proj[i * 3 + 1], Math.max(0.6, s * (solid ? 2.2 : 1.5)), 0, Math.PI * 2);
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
  }, [variant, count, color]);

  return <canvas ref={ref} aria-hidden="true" className={className} />;
}
