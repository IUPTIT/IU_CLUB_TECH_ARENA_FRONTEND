'use client';

import { useEffect, useRef } from 'react';

export type SceneShape = 'field' | 'globe' | 'ring' | 'helix' | 'wave' | 'cube' | 'octa' | 'ico';

export interface SceneStage {
  shape: SceneShape;
  /** Vị trí tâm hình so với khung nhìn, từ -1 (mép trái, mép trên) tới 1 (mép phải, mép dưới). */
  x?: number;
  y?: number;
  scale?: number;
  /** Màu nét vẽ, dạng "r, g, b". */
  color?: string;
  /** Ở chế độ cuộn: phần tử của trang mà cảnh này gắn với, tìm bằng [data-scene="..."]. */
  at?: string;
}

type Vec = [number, number, number];
const PHI = (1 + Math.sqrt(5)) / 2;

function solid(shape: SceneShape): { verts: Vec[]; edges: [number, number][] } {
  let base: Vec[] = [];
  if (shape === 'cube') {
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) base.push([x, y, z]);
  } else if (shape === 'octa') {
    base = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  } else {
    for (const a of [-1, 1]) for (const b of [-PHI, PHI]) base.push([0, a, b], [a, b, 0], [b, 0, a]);
  }
  const len = Math.hypot(...base[0]);
  const verts = base.map(([x, y, z]) => [x / len, y / len, z / len] as Vec);
  const dist = (i: number, j: number) => Math.hypot(verts[i][0] - verts[j][0], verts[i][1] - verts[j][1], verts[i][2] - verts[j][2]);
  let min = Infinity;
  for (let i = 0; i < verts.length; i++) for (let j = i + 1; j < verts.length; j++) min = Math.min(min, dist(i, j));
  const edges: [number, number][] = [];
  for (let i = 0; i < verts.length; i++) for (let j = i + 1; j < verts.length; j++) if (dist(i, j) < min * 1.01) edges.push([i, j]);
  return { verts, edges };
}

/** Đặt đúng n điểm theo một hình. Mọi hình dùng chung số điểm để điểm thứ i của hình này bay thành điểm thứ i của hình kia. */
function buildShape(shape: SceneShape, n: number): Float32Array {
  let seed = 20270117;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const out = new Float32Array(n * 3);
  const put = (i: number, x: number, y: number, z: number) => {
    out[i * 3] = x;
    out[i * 3 + 1] = y;
    out[i * 3 + 2] = z;
  };
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    if (shape === 'field') {
      put(i, (rnd() - 0.5) * 7, (rnd() - 0.5) * 4.6, (rnd() - 0.5) * 4);
    } else if (shape === 'globe') {
      const y = 1 - u * 2;
      const r = Math.sqrt(1 - y * y);
      const a = i * Math.PI * (3 - Math.sqrt(5));
      put(i, Math.cos(a) * r, y, Math.sin(a) * r);
    } else if (shape === 'ring') {
      const a = u * Math.PI * 2 * 13;
      const b = u * Math.PI * 2;
      put(i, (1 + Math.cos(a) * 0.16) * Math.cos(b), Math.sin(a) * 0.16, (1 + Math.cos(a) * 0.16) * Math.sin(b));
    } else if (shape === 'helix') {
      // Hai sợi xoắn quấn quanh nhau, có các thanh ngang nối hai sợi.
      const strand = i % 3;
      const a = u * Math.PI * 5;
      const y = (u - 0.5) * 2.6;
      if (strand === 2) {
        const k = rnd() * 2 - 1;
        put(i, Math.cos(a) * 0.55 * k, y, Math.sin(a) * 0.55 * k);
      } else {
        const s = strand === 0 ? 1 : -1;
        put(i, Math.cos(a) * 0.55 * s, y, Math.sin(a) * 0.55 * s);
      }
    } else if (shape === 'wave') {
      const cols = Math.ceil(Math.sqrt(n * 2.4));
      const c = i % cols;
      const r = Math.floor(i / cols);
      const rows = Math.ceil(n / cols);
      const x = (c / (cols - 1) - 0.5) * 3.6;
      const z = (r / Math.max(1, rows - 1) - 0.5) * 2;
      put(i, x, Math.sin(x * 1.9) * 0.22 + Math.cos(z * 3.1 + x) * 0.16, z);
    } else {
      const { verts, edges } = solid(shape);
      const [a, b] = edges[i % edges.length];
      const k = (Math.floor(i / edges.length) + 0.5) / Math.ceil(n / edges.length);
      put(i, verts[a][0] + (verts[b][0] - verts[a][0]) * k, verts[a][1] + (verts[b][1] - verts[a][1]) * k, verts[a][2] + (verts[b][2] - verts[a][2]) * k);
    }
  }
  return out;
}

const rgb = (color = '92, 200, 255') => color.split(',').map((v) => Number(v.trim()));
const smooth = (t: number) => t * t * (3 - 2 * t);

/**
 * Một cảnh 3D phủ cả khung nhìn, nằm sau nội dung. Cùng một đám điểm chạy suốt trang:
 * - Có `at` trong các cảnh: cuộn tới phần nào thì đám điểm bay thành hình của phần đó, trượt sang vị trí và đổi sang màu của phần đó.
 * - Chỉ có một cảnh: mỗi lần cảnh đổi (đổi trang trong app) đám điểm bay từ hình cũ sang hình mới.
 * Trang trí thuần túy: ẩn với trình đọc màn hình, dừng vẽ khi thẻ trình duyệt bị ẩn, không chuyển động khi người dùng tắt chuyển động.
 */
export function Scene3D({ stages, className }: { stages: SceneStage[]; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef(stages);
  const redraw = useRef<() => void>(() => {});

  useEffect(() => {
    live.current = stages;
    redraw.current();
  }, [stages]);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const small = window.innerWidth < 760;
    const n = small ? 150 : 260;
    const reach = (small ? 0.4 : 0.3) ** 2;
    const shapes = new Map<SceneShape, Float32Array>();
    const shapeOf = (s: SceneShape) => {
      if (!shapes.has(s)) shapes.set(s, buildShape(s, n));
      return shapes.get(s)!;
    };

    const first = live.current[0];
    const cur = Float32Array.from(shapeOf(first.shape));
    const goal = new Float32Array(n * 3);
    const proj = new Float32Array(n * 3);
    const rot = new Float32Array(n * 3);
    // Mỗi điểm bay nhanh chậm khác nhau một chút, để lúc đổi hình trông như một đàn chứ không như một khối cứng.
    const pace = Float32Array.from({ length: n }, (_, i) => 0.035 + ((i * 7919) % 100) / 100 * 0.075);
    const view = { x: first.x ?? 0, y: first.y ?? 0, scale: first.scale ?? 1, c: rgb(first.color) };
    let w = 0;
    let h = 0;
    let raf = 0;
    let tiltX = 0;
    let tiltY = 0;
    let goalTiltX = 0;
    let goalTiltY = 0;
    // Năng lượng chuyển cảnh: 0 khi hình đã yên, tiến tới 1 khi đám điểm còn xa hình đích.
    // Dùng để xoáy nhanh hơn, nở rộng, sáng lên và để lại vệt trong lúc biến hình.
    let energy = 0;
    let swirl = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    /** Tìm hai cảnh kề nhau quanh giữa khung nhìn và tỉ lệ pha giữa chúng. */
    const pick = (): [SceneStage, SceneStage, number] => {
      const list = live.current;
      const placed: { stage: SceneStage; c: number }[] = [];
      for (const stage of list) {
        if (!stage.at) continue;
        const el = document.querySelector(`[data-scene="${stage.at}"]`);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        placed.push({ stage, c: r.top + r.height / 2 - window.innerHeight / 2 });
      }
      if (placed.length === 0) return [list[0], list[0], 0];
      // Phần cuối trang thường không lên tới giữa khung nhìn: coi như tới nơi khi đã cuộn hết trang,
      // để hình của phần trước kịp biến xong thành hình của phần cuối.
      const tail = placed[placed.length - 1];
      const left = document.documentElement.scrollHeight - window.innerHeight - window.scrollY;
      tail.c = Math.min(tail.c, Math.max(0, left));
      if (placed[0].c >= 0) return [placed[0].stage, placed[0].stage, 0];
      for (let i = 0; i < placed.length - 1; i++) {
        const a = placed[i];
        const b = placed[i + 1];
        if (b.c < 0) continue;
        // Giữ nguyên hình khi đang đọc một phần, chỉ biến hình ở đoạn giữa hai phần.
        const t = Math.min(1, Math.max(0, (-a.c / (b.c - a.c) - 0.3) / 0.4));
        return [a.stage, b.stage, smooth(t)];
      }
      const last = placed[placed.length - 1].stage;
      return [last, last, 0];
    };

    const step = (time: number, snap: boolean) => {
      const t = time / 1000;
      const [a, b, mix] = pick();
      const pa = shapeOf(a.shape);
      const pb = shapeOf(b.shape);
      for (let i = 0; i < n * 3; i++) goal[i] = pa[i] + (pb[i] - pa[i]) * mix;
      const blend = (va: number | undefined, vb: number | undefined, d: number) => (va ?? d) + ((vb ?? d) - (va ?? d)) * mix;
      const tx = blend(a.x, b.x, 0) * (small ? 0.35 : 1);
      const ty = blend(a.y, b.y, 0);
      const ts = blend(a.scale, b.scale, 1);
      const ca = rgb(a.color);
      const cb = rgb(b.color);

      const ease = snap ? 1 : 0.06;
      view.x += (tx - view.x) * ease;
      view.y += (ty - view.y) * ease;
      view.scale += (ts - view.scale) * ease;
      for (let k = 0; k < 3; k++) view.c[k] += (ca[k] + (cb[k] - ca[k]) * mix - view.c[k]) * ease;
      let away = 0;
      for (let i = 0; i < n; i++) {
        const p = snap ? 1 : pace[i];
        for (let k = 0; k < 3; k++) {
          const gap = goal[i * 3 + k] - cur[i * 3 + k];
          cur[i * 3 + k] += gap * p;
          away += Math.abs(gap) * (1 - p);
        }
      }
      const rawEnergy = Math.min(1, away / (n * 0.42));
      energy = snap ? 0 : energy + (rawEnergy - energy) * 0.1;
      swirl += energy * 0.03;
      tiltX += (goalTiltX - tiltX) * 0.05;
      tiltY += (goalTiltY - tiltY) * 0.05;

      const spin = t * 0.16 + window.scrollY * 0.0011 + tiltX * 0.45 + swirl;
      const pitch = 0.38 + Math.sin(t * 0.21) * 0.14 + tiltY * 0.25;
      const cy = Math.cos(spin);
      const sy = Math.sin(spin);
      const cp = Math.cos(pitch);
      const sp = Math.sin(pitch);
      const radius = Math.min(w, h) * (small ? 0.3 : 0.34) * view.scale * (1 + energy * 0.16);
      const cx = w / 2 + (view.x * w) / 2;
      const cyy = h / 2 + (view.y * h) / 2;
      const camera = 4;
      for (let i = 0; i < n; i++) {
        const x = cur[i * 3];
        const y = cur[i * 3 + 1];
        const z = cur[i * 3 + 2];
        const x1 = x * cy + z * sy;
        const z1 = z * cy - x * sy;
        const y2 = y * cp - z1 * sp;
        const z2 = z1 * cp + y * sp;
        rot[i * 3] = x1;
        rot[i * 3 + 1] = y2;
        rot[i * 3 + 2] = z2;
        const s = camera / (camera + z2);
        proj[i * 3] = cx + x1 * radius * s;
        proj[i * 3 + 1] = cyy + y2 * radius * s;
        proj[i * 3 + 2] = s;
      }

      const color = `${view.c[0] | 0}, ${view.c[1] | 0}, ${view.c[2] | 0}`;
      if (energy > 0.05) {
        // Xóa mờ thay vì xóa sạch: các điểm đang bay để lại vệt sáng ngắn.
        ctx.globalCompositeOperation = 'destination-out';
        ctx.fillStyle = `rgba(0, 0, 0, ${0.62 - energy * 0.34})`;
        ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = 'source-over';
      } else {
        ctx.clearRect(0, 0, w, h);
      }
      const lift = 1 + energy * 0.7;
      ctx.lineWidth = 1;
      // Nối các điểm đang ở gần nhau. Tính lại mỗi khung hình nên đường nối tự đổi theo lúc đám điểm biến hình.
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const dx = rot[i * 3] - rot[j * 3];
          const dy = rot[i * 3 + 1] - rot[j * 3 + 1];
          const dz = rot[i * 3 + 2] - rot[j * 3 + 2];
          const d = dx * dx + dy * dy + dz * dz;
          if (d > reach) continue;
          const depth = (proj[i * 3 + 2] + proj[j * 3 + 2]) / 2;
          const alpha = (1 - d / reach) * Math.max(0.1, Math.min(0.5, (depth - 0.62) * 0.9)) * lift;
          if (alpha < 0.02) continue;
          ctx.strokeStyle = `rgba(${color}, ${alpha})`;
          ctx.beginPath();
          ctx.moveTo(proj[i * 3], proj[i * 3 + 1]);
          ctx.lineTo(proj[j * 3], proj[j * 3 + 1]);
          ctx.stroke();
        }
      }
      for (let i = 0; i < n; i++) {
        const s = proj[i * 3 + 2];
        const alpha = Math.min(1, Math.max(0.12, Math.min(0.9, (s - 0.66) * 1.5)) * lift);
        ctx.fillStyle = i % 9 === 0 || (energy > 0.3 && i % 4 === 0) ? `rgba(255, 255, 255, ${alpha})` : `rgba(${color}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(proj[i * 3], proj[i * 3 + 1], Math.max(0.6, s * 1.5) + energy * 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const loop = (time: number) => {
      step(time, false);
      raf = requestAnimationFrame(loop);
    };
    const still = () => step(0, true);
    const onMove = (e: PointerEvent) => {
      goalTiltX = (e.clientX / window.innerWidth - 0.5) * 2;
      goalTiltY = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden && !reduce) raf = requestAnimationFrame(loop);
    };
    const sizeWatch = new ResizeObserver(() => {
      resize();
      if (reduce) still();
    });

    resize();
    sizeWatch.observe(canvas);
    if (reduce) {
      // Không chuyển động: vẽ thẳng hình của phần đang xem, đổi hình ngay khi cuộn sang phần khác hoặc đổi trang.
      still();
      window.addEventListener('scroll', still, { passive: true });
      redraw.current = still;
    } else {
      window.addEventListener('pointermove', onMove, { passive: true });
      document.addEventListener('visibilitychange', onVisibility);
      raf = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(raf);
      sizeWatch.disconnect();
      redraw.current = () => {};
      window.removeEventListener('scroll', still);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className={className} />;
}
