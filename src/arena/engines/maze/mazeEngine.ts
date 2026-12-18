export type MazeDir = 0 | 1 | 2 | 3; // 0: North (-1,0), 1: East (0,1), 2: South (1,0), 3: West (0,-1)

export interface MazeMapDef {
  id: string;
  name: string;
  isHidden: boolean;
  startDir: MazeDir;
  /** 0 = Tường, 1 = Đường đi, 2 = Xuất phát, 3 = Đích */
  grid: number[][];
}

export interface MazeStepFrame {
  r: number;
  c: number;
  dir: MazeDir;
  action: 'START' | 'MOVE' | 'TURN_LEFT' | 'TURN_RIGHT' | 'COLLISION' | 'GOAL';
}

export interface MazeMapRunResult {
  mapId: string;
  mapName: string;
  isHidden: boolean;
  passed: boolean;
  steps: number;
  frames: MazeStepFrame[];
  collisionCoord?: { r: number; c: number };
  reason: string;
}

export interface MazeSuiteResult {
  allPassed: boolean;
  passedCount: number;
  totalMaps: number;
  blockCount: number;
  maxBlocks: number;
  withinBlockLimit: boolean;
  mapResults: MazeMapRunResult[];
}

export const MAZE_MAX_BLOCKS = 12;

/**
 * 01 bản đồ công khai + 03 bản đồ mê cung ẩn chống hardcode.
 * Tất cả đều giải được bằng thuật toán bám tường phải (right-hand rule) chỉ với ≤ 6 khối lệnh.
 */
export const MAZE_MAPS: MazeMapDef[] = [
  {
    id: 'maze_0',
    name: 'Bản đồ công khai: Hành lang Trạm điện',
    isHidden: false,
    startDir: 1, // East
    grid: [
      [0, 0, 0, 0, 0, 0, 0],
      [0, 2, 1, 1, 1, 0, 0],
      [0, 0, 0, 0, 1, 0, 0],
      [0, 0, 0, 0, 1, 1, 0],
      [0, 0, 0, 0, 0, 1, 0],
      [0, 0, 0, 3, 1, 1, 0],
      [0, 0, 0, 0, 0, 0, 0],
    ],
  },
  {
    id: 'maze_1',
    name: 'Bản đồ ẩn #1: Zic-zac Trạm biến áp',
    isHidden: true,
    startDir: 1,
    grid: [
      [0, 0, 0, 0, 0, 0, 0],
      [0, 2, 1, 0, 1, 1, 0],
      [0, 0, 1, 0, 1, 0, 0],
      [0, 0, 1, 1, 1, 0, 0],
      [0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 3, 0],
      [0, 0, 0, 0, 0, 0, 0],
    ],
  },
  {
    id: 'maze_2',
    name: 'Bản đồ ẩn #2: Xoắn ốc Tủ điện',
    isHidden: true,
    startDir: 2, // South
    grid: [
      [0, 0, 0, 0, 0, 0, 0],
      [0, 2, 0, 1, 1, 1, 0],
      [0, 1, 0, 1, 0, 1, 0],
      [0, 1, 1, 1, 0, 1, 0],
      [0, 0, 0, 0, 0, 1, 0],
      [0, 3, 1, 1, 1, 1, 0],
      [0, 0, 0, 0, 0, 0, 0],
    ],
  },
  {
    id: 'maze_3',
    name: 'Bản đồ ẩn #3: Ngõ cụt Hầm cáp',
    isHidden: true,
    startDir: 1,
    grid: [
      [0, 0, 0, 0, 0, 0, 0],
      [0, 2, 1, 1, 1, 1, 0],
      [0, 0, 0, 1, 0, 0, 0],
      [0, 1, 1, 1, 0, 3, 0],
      [0, 1, 0, 0, 0, 1, 0],
      [0, 1, 1, 1, 1, 1, 0],
      [0, 0, 0, 0, 0, 0, 0],
    ],
  },
];

// Fix maze_1 so cell (5,5) is connected cleanly to (1,5)
MAZE_MAPS[1].grid = [
  [0, 0, 0, 0, 0, 0, 0],
  [0, 2, 1, 0, 1, 1, 0],
  [0, 0, 1, 0, 1, 1, 0],
  [0, 0, 1, 1, 1, 0, 0],
  [0, 0, 0, 0, 1, 1, 0],
  [0, 0, 0, 0, 0, 3, 0],
  [0, 0, 0, 0, 0, 0, 0],
];

const DIR_DELTA: Record<MazeDir, [number, number]> = {
  0: [-1, 0],
  1: [0, 1],
  2: [1, 0],
  3: [0, -1],
};

function findCell(grid: number[][], target: number): { r: number; c: number } {
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      if (grid[r][c] === target) return { r, c };
    }
  }
  return { r: 1, c: 1 };
}

function isWalkable(grid: number[][], r: number, c: number): boolean {
  if (r < 0 || c < 0 || r >= grid.length || c >= grid[0].length) return false;
  return grid[r][c] !== 0;
}

/**
 * Chuyển mã Python 3 sinh từ Blockly Maze sang JS an toàn để thực thi từng bước trên ma trận 2D.
 */
function transpileMazePythonToJs(pythonCode: string): string {
  const lines = pythonCode.replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];
  const indentStack: number[] = [0];

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (
      !trimmed ||
      trimmed.startsWith('#') ||
      trimmed.startsWith('import ') ||
      trimmed.startsWith('from ') ||
      /^[A-Za-z_]\w*\s*=\s*None$/.test(trimmed)
    ) {
      continue;
    }
    const indent = rawLine.length - rawLine.trimStart().length;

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

    if (stmt.startsWith('while ') && stmt.endsWith(':')) {
      const cond = stmt.slice(6, -1).trim();
      out.push(`while ((_guard++ < 350) && (${cond})) {`);
      indentStack.push(indent + 1);
    } else if (stmt.startsWith('for ') && stmt.includes(' in range(') && stmt.endsWith(':')) {
      const m = stmt.match(/^for\s+(\w+)\s+in\s+range\((.+)\):$/);
      if (m) {
        out.push(`for (let ${m[1]} = 0; ${m[1]} < (${m[2]}); ${m[1]}++) { if (_guard++ > 350) break;`);
        indentStack.push(indent + 1);
      }
    } else if (stmt.startsWith('if ') && stmt.endsWith(':')) {
      const cond = stmt.slice(3, -1).trim();
      out.push(`if (${cond}) {`);
      indentStack.push(indent + 1);
    } else if (stmt.startsWith('elif ') && stmt.endsWith(':')) {
      const cond = stmt.slice(5, -1).trim();
      out.push(`else if (${cond}) {`);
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

export function runMazeOnMap(pythonCode: string, map: MazeMapDef): MazeMapRunResult {
  const start = findCell(map.grid, 2);
  const goal = findCell(map.grid, 3);
  let r = start.r;
  let c = start.c;
  let dir: MazeDir = map.startDir;
  const frames: MazeStepFrame[] = [{ r, c, dir, action: 'START' }];
  let collided: { r: number; c: number } | undefined;
  let steps = 0;
  const MAX_STEPS = 140;

  const checkDir = (offset: number) => {
    const nd = (((dir + offset) % 4) + 4) % 4 as MazeDir;
    const [dr, dc] = DIR_DELTA[nd];
    return isWalkable(map.grid, r + dr, c + dc);
  };

  const api = {
    da_den_dich: () => r === goal.r && c === goal.c,
    co_duong_truoc: () => checkDir(0),
    co_duong_phai: () => checkDir(1),
    co_duong_trai: () => checkDir(-1),
    tien: () => {
      if (collided || (r === goal.r && c === goal.c)) return;
      if (steps >= MAX_STEPS) return;
      steps += 1;
      const [dr, dc] = DIR_DELTA[dir];
      const nr = r + dr;
      const nc = c + dc;
      if (!isWalkable(map.grid, nr, nc)) {
        collided = { r: nr, c: nc };
        frames.push({ r: nr, c: nc, dir, action: 'COLLISION' });
        throw new Error('COLLISION');
      }
      r = nr;
      c = nc;
      const reached = r === goal.r && c === goal.c;
      frames.push({ r, c, dir, action: reached ? 'GOAL' : 'MOVE' });
    },
    re_trai: () => {
      if (collided || (r === goal.r && c === goal.c)) return;
      if (steps >= MAX_STEPS) return;
      steps += 1;
      dir = (((dir + 3) % 4) as MazeDir);
      frames.push({ r, c, dir, action: 'TURN_LEFT' });
    },
    re_phai: () => {
      if (collided || (r === goal.r && c === goal.c)) return;
      if (steps >= MAX_STEPS) return;
      steps += 1;
      dir = (((dir + 1) % 4) as MazeDir);
      frames.push({ r, c, dir, action: 'TURN_RIGHT' });
    },
  };

  try {
    const jsBody = transpileMazePythonToJs(pythonCode);
    const fn = new Function(
      'tien',
      're_trai',
      're_phai',
      'co_duong_truoc',
      'co_duong_trai',
      'co_duong_phai',
      'da_den_dich',
      'int',
      `let _guard = 0;\n${jsBody}`
    );
    fn(
      api.tien,
      api.re_trai,
      api.re_phai,
      api.co_duong_truoc,
      api.co_duong_trai,
      api.co_duong_phai,
      api.da_den_dich,
      (v: unknown) => Math.trunc(Number(v) || 0)
    );
  } catch (err) {
    if (!(err instanceof Error && err.message === 'COLLISION')) {
      return {
        mapId: map.id,
        mapName: map.name,
        isHidden: map.isHidden,
        passed: false,
        steps,
        frames,
        reason: `Lỗi cú pháp chương trình: ${err instanceof Error ? err.message : String(err)}`,
      };
    }
  }

  if (collided) {
    return {
      mapId: map.id,
      mapName: map.name,
      isHidden: map.isHidden,
      passed: false,
      steps,
      frames,
      collisionCoord: collided,
      reason: `Va chạm tường tại tọa độ (${collided.r}, ${collided.c}) sau ${steps} bước.`,
    };
  }

  const reached = r === goal.r && c === goal.c;
  return {
    mapId: map.id,
    mapName: map.name,
    isHidden: map.isHidden,
    passed: reached,
    steps,
    frames,
    reason: reached
      ? `Về đích thành công tại (${goal.r}, ${goal.c}) sau ${steps} bước.`
      : `Dừng tại (${r}, ${c}), chưa đến được trạm nguồn (${goal.r}, ${goal.c}).`,
  };
}

export function validateBlockLimit(blockCount: number, maxBlocks = MAZE_MAX_BLOCKS) {
  const remaining = Math.max(0, maxBlocks - blockCount);
  return {
    blockCount,
    maxBlocks,
    remaining,
    withinLimit: blockCount <= maxBlocks,
  };
}

export function runMazeAntiHardcodeSuite(
  pythonCode: string,
  blockCount: number,
  maxBlocks = MAZE_MAX_BLOCKS
): MazeSuiteResult {
  const limit = validateBlockLimit(blockCount, maxBlocks);
  const mapResults = MAZE_MAPS.map((m) => runMazeOnMap(pythonCode, m));
  const passedCount = mapResults.filter((r) => r.passed).length;
  return {
    allPassed: limit.withinLimit && passedCount === MAZE_MAPS.length,
    passedCount,
    totalMaps: MAZE_MAPS.length,
    blockCount,
    maxBlocks,
    withinBlockLimit: limit.withinLimit,
    mapResults,
  };
}
