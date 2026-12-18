export type TurtlePresetId = 'square' | 'hexagon' | 'star';

export interface TurtleSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  penDown: boolean;
}

export interface TurtleStepState {
  x: number;
  y: number;
  headingDeg: number; // 0 = East, 90 = South (screen y-down, so right(90) turns clockwise!)
  penDown: boolean;
  color: string;
  segment?: TurtleSegment;
  commandLabel: string;
}

export interface TurtlePresetDef {
  id: TurtlePresetId;
  name: string;
  tierLabel: string;
  description: string;
  startX: number;
  startY: number;
  startHeadingDeg: number;
  referencePython: string;
}

export interface TurtleExecutionResult {
  steps: TurtleStepState[];
  segments: TurtleSegment[];
  accuracyPercent: number;
  recallPercent: number;
  precisionPercent: number;
  accepted: boolean;
  error?: string;
}

export const TURTLE_PRESETS: Record<TurtlePresetId, TurtlePresetDef> = {
  square: {
    id: 'square',
    name: 'Hình vuông trạm phát sóng',
    tierLabel: 'Làm quen · 4 cạnh × 100px · Rẽ 90°',
    description: 'Vẽ khung hình vuông cạnh 100px bao quanh trạm thu phát cảm biến.',
    startX: 150,
    startY: 130,
    startHeadingDeg: 0,
    referencePython: `for i in range(4):\n    forward(100)\n    right(90)`,
  },
  hexagon: {
    id: 'hexagon',
    name: 'Lục giác lưới cảm biến (Câu 11)',
    tierLabel: 'Thử thách · 6 cạnh × 75px · Rẽ 60°',
    description: 'Vẽ tế bào lục giác tổ ong cho mạng cảm biến Phòng máy.',
    startX: 162,
    startY: 112,
    startHeadingDeg: 0,
    referencePython: `for i in range(6):\n    forward(75)\n    right(60)`,
  },
  star: {
    id: 'star',
    name: 'Ngôi sao 5 cánh định vị',
    tierLabel: 'Trùm cuối · 5 cạnh × 120px · Rẽ 144°',
    description: 'Vẽ biểu tượng ngôi sao 5 cánh liền nét với góc quay ngoài 144°.',
    startX: 140,
    startY: 165,
    startHeadingDeg: 0,
    referencePython: `for i in range(5):\n    forward(120)\n    right(144)`,
  },
};

interface ParsedCmd {
  type: 'forward' | 'backward' | 'right' | 'left' | 'penup' | 'pendown' | 'color';
  numArg?: number;
  strArg?: string;
}

/**
 * Phân tích mã Python Turtle (hỗ trợ forward/backward/right/left/penup/pendown/color và vòng lặp for i in range(n): lồng nhau).
 */
export function parsePythonTurtleCommands(pythonCode: string): {
  commands: ParsedCmd[];
  error?: string;
} {
  const lines = pythonCode
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => {
      let inQ: string | null = null;
      for (let idx = 0; idx < line.length; idx++) {
        const ch = line[idx];
        if (!inQ && (ch === '"' || ch === "'")) inQ = ch;
        else if (inQ === ch) inQ = null;
        else if (!inQ && ch === '#') return line.slice(0, idx);
      }
      return line;
    })
    .filter((line) => {
      const t = line.trim();
      return (
        t.length > 0 &&
        t !== 'pass' &&
        !t.startsWith('import ') &&
        !t.startsWith('from ') &&
        !/^[A-Za-z_]\w*\s*=\s*None$/.test(t)
      );
    });

  const commands: ParsedCmd[] = [];
  const MAX_COMMANDS = 1200;

  function parseBlock(startIdx: number, minIndent: number): number {
    let i = startIdx;
    while (i < lines.length) {
      const raw = lines[i];
      const indent = raw.length - raw.trimStart().length;
      if (indent < minIndent) break;
      const trimmed = raw.trim().replace(/^turtle\./, '').replace(/^t\./, '');

      const loopMatch = trimmed.match(/^for\s+\w+\s+in\s+range\(\s*(?:int\(\s*)?(\d+)(?:\s*\))?\s*\)\s*:$/);
      if (loopMatch) {
        const repeatCount = Math.min(200, parseInt(loopMatch[1], 10));
        // Find child block extent
        const bodyStart = i + 1;
        let bodyEnd = bodyStart;
        const bodyIndent =
          bodyStart < lines.length
            ? lines[bodyStart].length - lines[bodyStart].trimStart().length
            : indent + 4;
        if (bodyIndent <= indent) {
          i += 1;
          continue;
        }
        while (bodyEnd < lines.length) {
          const bIndent = lines[bodyEnd].length - lines[bodyEnd].trimStart().length;
          if (bIndent < bodyIndent) break;
          bodyEnd += 1;
        }
        for (let r = 0; r < repeatCount; r++) {
          if (commands.length >= MAX_COMMANDS) break;
          parseRange(bodyStart, bodyEnd, bodyIndent);
        }
        i = bodyEnd;
        continue;
      }

      const cmd = parseSingleLine(trimmed);
      if (cmd) {
        if (commands.length < MAX_COMMANDS) commands.push(cmd);
      } else {
        throw new Error(`Lệnh Turtle không hợp lệ: "${trimmed}"`);
      }
      i += 1;
    }
    return i;
  }

  function parseRange(startIdx: number, endIdx: number, minIndent: number) {
    let i = startIdx;
    while (i < endIdx) {
      const raw = lines[i];
      const indent = raw.length - raw.trimStart().length;
      if (indent < minIndent) break;
      const trimmed = raw.trim().replace(/^turtle\./, '').replace(/^t\./, '');

      const loopMatch = trimmed.match(/^for\s+\w+\s+in\s+range\(\s*(?:int\(\s*)?(\d+)(?:\s*\))?\s*\)\s*:$/);
      if (loopMatch) {
        const repeatCount = Math.min(200, parseInt(loopMatch[1], 10));
        const bodyStart = i + 1;
        let bodyEnd = bodyStart;
        const bodyIndent =
          bodyStart < endIdx
            ? lines[bodyStart].length - lines[bodyStart].trimStart().length
            : indent + 4;
        while (bodyEnd < endIdx) {
          const bIndent = lines[bodyEnd].length - lines[bodyEnd].trimStart().length;
          if (bIndent < bodyIndent) break;
          bodyEnd += 1;
        }
        for (let r = 0; r < repeatCount; r++) {
          if (commands.length >= MAX_COMMANDS) break;
          parseRange(bodyStart, bodyEnd, bodyIndent);
        }
        i = bodyEnd;
        continue;
      }

      const cmd = parseSingleLine(trimmed);
      if (cmd) {
        if (commands.length < MAX_COMMANDS) commands.push(cmd);
      } else {
        throw new Error(`Lệnh Turtle không hợp lệ: "${trimmed}"`);
      }
      i += 1;
    }
  }

  function parseSingleLine(trimmed: string): ParsedCmd | null {
    const f = trimmed.match(/^(?:forward|fd)\(\s*(-?\d+(?:\.\d+)?)\s*\)$/);
    if (f) return { type: 'forward', numArg: parseFloat(f[1]) };

    const b = trimmed.match(/^(?:backward|bk|back)\(\s*(-?\d+(?:\.\d+)?)\s*\)$/);
    if (b) return { type: 'backward', numArg: parseFloat(b[1]) };

    const r = trimmed.match(/^(?:right|rt)\(\s*(-?\d+(?:\.\d+)?)\s*\)$/);
    if (r) return { type: 'right', numArg: parseFloat(r[1]) };

    const l = trimmed.match(/^(?:left|lt)\(\s*(-?\d+(?:\.\d+)?)\s*\)$/);
    if (l) return { type: 'left', numArg: parseFloat(l[1]) };

    if (/^(?:penup|pu)\(\s*\)$/.test(trimmed)) return { type: 'penup' };
    if (/^(?:pendown|pd)\(\s*\)$/.test(trimmed)) return { type: 'pendown' };

    const c = trimmed.match(/^(?:color|pencolor)\(\s*['"]([^'"]+)['"]\s*\)$/);
    if (c) return { type: 'color', strArg: c[1] };

    return null;
  }

  try {
    parseBlock(0, 0);
    return { commands };
  } catch (err) {
    return {
      commands: [],
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export function traceTurtle(
  pythonCode: string,
  startX: number,
  startY: number,
  startHeadingDeg = 0
): { steps: TurtleStepState[]; segments: TurtleSegment[]; error?: string } {
  const { commands, error } = parsePythonTurtleCommands(pythonCode);
  if (error) {
    return { steps: [], segments: [], error };
  }

  let x = startX;
  let y = startY;
  let headingDeg = startHeadingDeg;
  let penDown = true;
  let color = '#0F766E';

  const steps: TurtleStepState[] = [
    { x, y, headingDeg, penDown, color, commandLabel: 'Bắt đầu' },
  ];
  const segments: TurtleSegment[] = [];

  for (const cmd of commands) {
    if (cmd.type === 'forward' || cmd.type === 'backward') {
      const dist = (cmd.type === 'forward' ? 1 : -1) * (cmd.numArg ?? 0);
      const rad = (headingDeg * Math.PI) / 180;
      const nx = x + Math.cos(rad) * dist;
      const ny = y + Math.sin(rad) * dist;
      const seg: TurtleSegment = { x1: x, y1: y, x2: nx, y2: ny, color, penDown };
      if (penDown && Math.abs(dist) > 0.001) {
        segments.push(seg);
      }
      x = nx;
      y = ny;
      steps.push({
        x,
        y,
        headingDeg,
        penDown,
        color,
        segment: seg,
        commandLabel: `${cmd.type === 'forward' ? 'Tiến' : 'Lùi'} ${Math.abs(cmd.numArg ?? 0)}px`,
      });
    } else if (cmd.type === 'right') {
      headingDeg = (headingDeg + (cmd.numArg ?? 0)) % 360;
      steps.push({
        x,
        y,
        headingDeg,
        penDown,
        color,
        commandLabel: `Rẽ phải ${cmd.numArg ?? 0}°`,
      });
    } else if (cmd.type === 'left') {
      headingDeg = (headingDeg - (cmd.numArg ?? 0) + 360) % 360;
      steps.push({
        x,
        y,
        headingDeg,
        penDown,
        color,
        commandLabel: `Rẽ trái ${cmd.numArg ?? 0}°`,
      });
    } else if (cmd.type === 'penup') {
      penDown = false;
      steps.push({ x, y, headingDeg, penDown, color, commandLabel: 'Nhấc bút' });
    } else if (cmd.type === 'pendown') {
      penDown = true;
      steps.push({ x, y, headingDeg, penDown, color, commandLabel: 'Hạ bút' });
    } else if (cmd.type === 'color' && cmd.strArg) {
      color = cmd.strArg;
      steps.push({ x, y, headingDeg, penDown, color, commandLabel: `Màu ${color}` });
    }
  }

  return { steps, segments };
}

function samplePointsAlongSegments(segments: TurtleSegment[], stepPx = 3): { x: number; y: number }[] {
  const pts: { x: number; y: number }[] = [];
  for (const s of segments) {
    if (!s.penDown) continue;
    const len = Math.hypot(s.x2 - s.x1, s.y2 - s.y1);
    const count = Math.max(2, Math.ceil(len / stepPx));
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      pts.push({
        x: s.x1 + (s.x2 - s.x1) * t,
        y: s.y1 + (s.y2 - s.y1) * t,
      });
    }
  }
  return pts;
}

function pointToSegmentDist(
  px: number,
  py: number,
  s: TurtleSegment
): number {
  const dx = s.x2 - s.x1;
  const dy = s.y2 - s.y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - s.x1, py - s.y1);
  const t = Math.max(0, Math.min(1, ((px - s.x1) * dx + (py - s.y1) * dy) / lenSq));
  const projX = s.x1 + t * dx;
  const projY = s.y1 + t * dy;
  return Math.hypot(px - projX, py - projY);
}

function computeCoverage(
  points: { x: number; y: number }[],
  targetSegments: TurtleSegment[],
  tolerancePx = 5
): number {
  if (points.length === 0 || targetSegments.length === 0) return 0;
  let matched = 0;
  for (const pt of points) {
    let minD = Infinity;
    for (const seg of targetSegments) {
      const d = pointToSegmentDist(pt.x, pt.y, seg);
      if (d < minD) minD = d;
      if (minD <= tolerancePx) break;
    }
    if (minD <= tolerancePx) matched += 1;
  }
  return matched / points.length;
}

/**
 * Chấm % khớp hình mẫu (F1 harmonic mean của độ phủ hình mẫu Recall và độ gọn không vẽ thừa Precision).
 * Cho phép vẽ xuôi hoặc ngược chiều; đạt >= 95% là Accepted.
 */
export function evaluateTurtleAgainstPreset(
  pythonCode: string,
  presetId: TurtlePresetId
): TurtleExecutionResult {
  const preset = TURTLE_PRESETS[presetId];
  const targetTrace = traceTurtle(
    preset.referencePython,
    preset.startX,
    preset.startY,
    preset.startHeadingDeg
  );
  const userTrace = traceTurtle(
    pythonCode,
    preset.startX,
    preset.startY,
    preset.startHeadingDeg
  );

  if (userTrace.error) {
    return {
      steps: [],
      segments: [],
      accuracyPercent: 0,
      recallPercent: 0,
      precisionPercent: 0,
      accepted: false,
      error: userTrace.error,
    };
  }

  const targetPts = samplePointsAlongSegments(targetTrace.segments, 3);
  const userPts = samplePointsAlongSegments(userTrace.segments, 3);

  const recall = computeCoverage(targetPts, userTrace.segments, 5.5);
  const precision = computeCoverage(userPts, targetTrace.segments, 5.5);
  const f1 = recall + precision > 0 ? (2 * recall * precision) / (recall + precision) : 0;
  const accuracyPercent = Math.round(f1 * 100);

  return {
    steps: userTrace.steps,
    segments: userTrace.segments,
    accuracyPercent,
    recallPercent: Math.round(recall * 100),
    precisionPercent: Math.round(precision * 100),
    accepted: accuracyPercent >= 95,
  };
}

export function getPresetTargetSegments(presetId: TurtlePresetId): TurtleSegment[] {
  const preset = TURTLE_PRESETS[presetId];
  return traceTurtle(
    preset.referencePython,
    preset.startX,
    preset.startY,
    preset.startHeadingDeg
  ).segments;
}
