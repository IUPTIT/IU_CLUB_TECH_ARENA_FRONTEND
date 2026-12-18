export interface BirdObstacle {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  label: string;
}

export interface BirdFrame {
  x: number;
  y: number;
  heading: number;
  hasData: boolean;
  status: 'FLYING' | 'PICKED_UP' | 'CRASHED' | 'GOAL';
}

export interface BirdRunResult {
  passed: boolean;
  pickedUpData: boolean;
  reachedGoal: boolean;
  crashed: boolean;
  frames: BirdFrame[];
  reason: string;
}

export const BIRD_ARENA_CONFIG = {
  start: { x: 25, y: 18 },
  dataPoint: { x: 25, y: 80, radius: 7 },
  chargingPad: { x: 82, y: 78, radius: 11 },
  obstacles: [
    { x1: 42, y1: 0, x2: 58, y2: 64, label: 'Vùng nhiễu sóng 2.4GHz' },
  ] as BirdObstacle[],
};

function transpileBirdPython(pythonCode: string): string {
  const lines = pythonCode.replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];
  const indentStack: number[] = [0];

  for (const raw of lines) {
    const trimmed = raw.trim();
    if (
      !trimmed ||
      trimmed.startsWith('#') ||
      trimmed.startsWith('import ') ||
      trimmed.startsWith('from ') ||
      /^[A-Za-z_]\w*\s*=\s*None$/.test(trimmed)
    ) {
      continue;
    }
    const indent = raw.length - raw.trimStart().length;

    while (indent < indentStack[indentStack.length - 1]) {
      indentStack.pop();
      out.push('}');
    }

    if (trimmed === 'pass') {
      out.push(';');
      continue;
    }

    const stmt = trimmed
      .replace(/\bnot\s+/g, '!')
      .replace(/\band\b/g, '&&')
      .replace(/\bor\b/g, '||')
      .replace(/\bTrue\b/g, 'true')
      .replace(/\bFalse\b/g, 'false');

    if (stmt.startsWith('if ') && stmt.endsWith(':')) {
      out.push(`if (${stmt.slice(3, -1).trim()}) {`);
      indentStack.push(indent + 1);
    } else if (stmt.startsWith('elif ') && stmt.endsWith(':')) {
      out.push(`else if (${stmt.slice(5, -1).trim()}) {`);
      indentStack.push(indent + 1);
    } else if (stmt === 'else:') {
      out.push('else {');
      indentStack.push(indent + 1);
    } else {
      out.push(`${stmt};`);
    }
  }

  while (indentStack.length > 1) {
    indentStack.pop();
    out.push('}');
  }

  return out.join('\n');
}

function insideObstacle(x: number, y: number): BirdObstacle | undefined {
  return BIRD_ARENA_CONFIG.obstacles.find(
    (o) => x >= o.x1 && x <= o.x2 && y >= o.y1 && y <= o.y2
  );
}

function dist(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(ax - bx, ay - by);
}

/**
 * Thực thi mô phỏng bay 2D của Drone Cú Đêm trong hệ tọa độ 0..100 × 0..100.
 * Mỗi tick đọc tọa độ (x, y) và cờ da_thu_du_lieu(), gọi bay_huong(deg) (0° phải, 90° lên, 180° trái, 270° xuống).
 */
export function runBirdSimulation(pythonCode: string): BirdRunResult {
  let x = BIRD_ARENA_CONFIG.start.x;
  let y = BIRD_ARENA_CONFIG.start.y;
  let heading = 90;
  let hasData = false;
  const frames: BirdFrame[] = [{ x, y, heading, hasData, status: 'FLYING' }];

  let stepFn: (...args: unknown[]) => unknown;
  try {
    const jsBody = transpileBirdPython(pythonCode);
    stepFn = new Function('x', 'y', 'da_thu_du_lieu', 'bay_huong', jsBody) as (...args: unknown[]) => unknown;
  } catch (err) {
    return {
      passed: false,
      pickedUpData: false,
      reachedGoal: false,
      crashed: true,
      frames,
      reason: `Lỗi cú pháp điều khiển Drone: ${err instanceof Error ? err.message : String(err)}`,
    };
  }

  const STEP_SIZE = 2.8;
  const MAX_TICKS = 95;

  for (let tick = 0; tick < MAX_TICKS; tick++) {
    let commandedHeading: number | null = null;
    try {
      stepFn(x, y, () => hasData, (deg: number) => {
        if (typeof deg === 'number' && !Number.isNaN(deg)) {
          commandedHeading = deg;
        }
      });
    } catch (err) {
      return {
        passed: false,
        pickedUpData: hasData,
        reachedGoal: false,
        crashed: true,
        frames,
        reason: `Lỗi thực thi: ${err instanceof Error ? err.message : String(err)}`,
      };
    }

    if (commandedHeading === null) {
      return {
        passed: false,
        pickedUpData: hasData,
        reachedGoal: false,
        crashed: false,
        frames,
        reason: 'Drone không nhận được lệnh bay_huong(góc) ở bước hiện tại.',
      };
    }

    heading = commandedHeading;
    const rad = (heading * Math.PI) / 180;
    x = Number((x + Math.cos(rad) * STEP_SIZE).toFixed(2));
    y = Number((y + Math.sin(rad) * STEP_SIZE).toFixed(2));

    if (x < 2 || x > 98 || y < 2 || y > 98) {
      frames.push({ x, y, heading, hasData, status: 'CRASHED' });
      return {
        passed: false,
        pickedUpData: hasData,
        reachedGoal: false,
        crashed: true,
        frames,
        reason: `Drone bay vượt biên sân trường tại (${Math.round(x)}, ${Math.round(y)}).`,
      };
    }

    const hit = insideObstacle(x, y);
    if (hit) {
      frames.push({ x, y, heading, hasData, status: 'CRASHED' });
      return {
        passed: false,
        pickedUpData: hasData,
        reachedGoal: false,
        crashed: true,
        frames,
        reason: `Drone chạm "${hit.label}" tại (${Math.round(x)}, ${Math.round(y)}).`,
      };
    }

    let status: BirdFrame['status'] = 'FLYING';
    if (!hasData && dist(x, y, BIRD_ARENA_CONFIG.dataPoint.x, BIRD_ARENA_CONFIG.dataPoint.y) <= BIRD_ARENA_CONFIG.dataPoint.radius) {
      hasData = true;
      status = 'PICKED_UP';
    }

    if (
      hasData &&
      dist(x, y, BIRD_ARENA_CONFIG.chargingPad.x, BIRD_ARENA_CONFIG.chargingPad.y) <=
        BIRD_ARENA_CONFIG.chargingPad.radius
    ) {
      frames.push({ x, y, heading, hasData, status: 'GOAL' });
      return {
        passed: true,
        pickedUpData: true,
        reachedGoal: true,
        crashed: false,
        frames,
        reason: `Hoàn thành xuất sắc! Drone Cú Đêm đã thu dữ liệu và đáp trạm sạc tại (${Math.round(x)}, ${Math.round(y)}).`,
      };
    }

    frames.push({ x, y, heading, hasData, status });
  }

  return {
    passed: false,
    pickedUpData: hasData,
    reachedGoal: false,
    crashed: false,
    frames,
    reason: hasData
      ? `Đã thu dữ liệu nhưng hết pin trước khi đến trạm sạc (vị trí cuối: ${Math.round(x)}, ${Math.round(y)}).`
      : `Chưa thu được gói dữ liệu tại (25, 80) (vị trí cuối: ${Math.round(x)}, ${Math.round(y)}).`,
  };
}
