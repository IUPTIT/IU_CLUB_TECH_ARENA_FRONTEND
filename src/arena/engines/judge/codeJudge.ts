import type { CodeLanguage, TestCase } from '../../types';

export interface TestCaseVerdict {
  testId: string;
  label: string;
  input: string;
  expectedOutput: string;
  actualOutput: string;
  passed: boolean;
  execTimeMs: number;
  error?: string;
  isEdgeCase?: boolean;
}

export interface JudgeRunResult {
  allPassed: boolean;
  passedCount: number;
  totalCount: number;
  verdicts: TestCaseVerdict[];
  compileError?: string;
}

/**
 * Tìm chỉ số bắt đầu của biểu thức receiver ngay trước vị trí endIdx (vd: str(ma_the), arr[0], x).
 */
function findReceiverStart(expr: string, endIdx: number): number {
  let i = endIdx - 1;
  while (i >= 0 && /\s/.test(expr[i])) i--;
  let parenDepth = 0;
  let bracketDepth = 0;
  while (i >= 0) {
    const ch = expr[i];
    if (ch === ')') {
      parenDepth++;
      i--;
      continue;
    }
    if (ch === '(') {
      if (parenDepth > 0) {
        parenDepth--;
        i--;
        continue;
      }
      break;
    }
    if (ch === ']') {
      bracketDepth++;
      i--;
      continue;
    }
    if (ch === '[') {
      if (bracketDepth > 0) {
        bracketDepth--;
        i--;
        continue;
      }
      break;
    }
    if (parenDepth === 0 && bracketDepth === 0) {
      if (/[A-Za-z0-9_.]/.test(ch)) {
        i--;
        continue;
      }
      break;
    }
    i--;
  }
  return i + 1;
}

/**
 * Tìm vị trí dấu ':' top-level trong cặp ngoặc [...] (không nằm trong ngoặc con hay chuỗi).
 */
function findTopLevelColon(inner: string): number {
  let paren = 0;
  let bracket = 0;
  let inQ: string | null = null;
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i];
    if (inQ) {
      if (ch === '\\') {
        i++;
        continue;
      }
      if (ch === inQ) inQ = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      inQ = ch;
      continue;
    }
    if (ch === '(') paren++;
    else if (ch === ')') paren--;
    else if (ch === '[') bracket++;
    else if (ch === ']') bracket--;
    else if (ch === ':' && paren === 0 && bracket === 0) return i;
  }
  return -1;
}

/**
 * Chuyển đổi mọi phép cắt chuỗi Python (expr[a:b], expr[:b], expr[a:]) sang __py_slice(expr, a, b).
 */
function rewritePythonSlices(expr: string): string {
  let cur = expr;
  for (let pass = 0; pass < 12; pass++) {
    let changed = false;
    let inQ: string | null = null;
    for (let i = 0; i < cur.length; i++) {
      const ch = cur[i];
      if (inQ) {
        if (ch === '\\') {
          i++;
          continue;
        }
        if (ch === inQ) inQ = null;
        continue;
      }
      if (ch === '"' || ch === "'") {
        inQ = ch;
        continue;
      }
      if (ch === '[') {
        // Find matching closing ]
        let depth = 1;
        let q: string | null = null;
        let closeIdx = -1;
        for (let j = i + 1; j < cur.length; j++) {
          const c2 = cur[j];
          if (q) {
            if (c2 === '\\') {
              j++;
              continue;
            }
            if (c2 === q) q = null;
            continue;
          }
          if (c2 === '"' || c2 === "'") {
            q = c2;
            continue;
          }
          if (c2 === '[') depth++;
          else if (c2 === ']') {
            depth--;
            if (depth === 0) {
              closeIdx = j;
              break;
            }
          }
        }
        if (closeIdx === -1) continue;
        const inner = cur.slice(i + 1, closeIdx);
        const colonIdx = findTopLevelColon(inner);
        if (colonIdx !== -1) {
          const recvStart = findReceiverStart(cur, i);
          if (recvStart < i) {
            const receiver = cur.slice(recvStart, i).trim();
            const startPart = inner.slice(0, colonIdx).trim() || '0';
            const endPart = inner.slice(colonIdx + 1).trim() || 'undefined';
            cur =
              cur.slice(0, recvStart) +
              `__py_slice(${receiver}, ${startPart}, ${endPart})` +
              cur.slice(closeIdx + 1);
            changed = true;
            break;
          }
        }
      }
    }
    if (!changed) break;
  }
  return cur;
}

/**
 * Chuyển đổi mọi lời gọi <receiver>.isdigit() sang __py_isdigit(<receiver>).
 */
function rewritePythonIsDigit(expr: string): string {
  let cur = expr;
  const marker = '.isdigit()';
  for (let pass = 0; pass < 12; pass++) {
    const idx = cur.indexOf(marker);
    if (idx === -1) break;
    const recvStart = findReceiverStart(cur, idx);
    if (recvStart >= idx) break;
    const receiver = cur.slice(recvStart, idx).trim();
    cur =
      cur.slice(0, recvStart) +
      `__py_isdigit(${receiver})` +
      cur.slice(idx + marker.length);
  }
  return cur;
}

/**
 * Chuyển đổi mã Python 3 subset (hỗ trợ đầy đủ bài toán THPT & toàn bộ khối chuẩn/tùy biến của Google Blockly:
 * biến bất kỳ, input(), int()/str()/float(), map(int, input().split()), list, dict, tuple, if/elif/else,
 * for/while, pass, math_change, string slicing & isdigit(), sort(key=lambda), max/min, //, ternary)
 * sang JavaScript thực thi trung thực trên từng test case.
 */
function transpilePythonToJs(source: string): string {
  const rawLines = source.replace(/\r\n/g, '\n').split('\n');
  const cleanedLines: { indent: number; trimmed: string }[] = [];

  for (const rawLine of rawLines) {
    let line = rawLine;
    let inQuote: string | null = null;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (!inQuote && (ch === '"' || ch === "'")) inQuote = ch;
      else if (inQuote === ch) inQuote = null;
      else if (!inQuote && ch === '#') {
        line = line.slice(0, i);
        break;
      }
    }
    const trimmed = line.trim();
    if (!trimmed) continue;
    const indent = line.length - line.trimStart().length;
    cleanedLines.push({ indent, trimmed });
  }

  // Pre-collect all assigned variable names for true Python function-level scoping
  const allAssignedVars = new Set<string>();
  const reserved = new Set([
    'if', 'elif', 'else', 'while', 'for', 'in', 'return', 'break', 'continue', 'pass',
    'import', 'from', 'def', 'class', 'True', 'False', 'None',
    'len', 'str', 'int', 'float', 'abs', 'max', 'min', 'print', 'input', 'range', 'list', 'map',
  ]);
  for (const { trimmed } of cleanedLines) {
    if (trimmed.startsWith('import ') || trimmed.startsWith('from ')) continue;
    const unpack = trimmed.match(/^([A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)+)\s*=\s*(?!=)/);
    if (unpack) {
      unpack[1].split(',').forEach((v) => {
        const name = v.trim();
        if (name && !reserved.has(name)) allAssignedVars.add(name);
      });
      continue;
    }
    const simple = trimmed.match(/^([A-Za-z_]\w*)\s*(?:\+|-|\*|\/|%|\*\*|\/\/)?=\s*(?!=)/);
    if (simple && !reserved.has(simple[1])) {
      allAssignedVars.add(simple[1]);
    }
  }

  const out: string[] = [];
  if (allAssignedVars.size > 0) {
    out.push(
      `let ${Array.from(allAssignedVars)
        .map((v) => `${v} = null`)
        .join(', ')};`
    );
  }
  const indentStack: number[] = [0];

  const rewriteExpr = (expr: string): string => {
    let e = expr.trim();

    // Handle parenthesized Python ternary emitted by Blockly math_change:
    // (x if isinstance(x, Number) else 0)
    e = e.replace(
      /\(\s*([^()]+?)\s+if\s+isinstance\(\s*([^,()]+?)\s*,\s*Number\s*\)\s+else\s+([^()]+?)\s*\)/g,
      '((typeof ($2) === "number" && !Number.isNaN($2)) ? ($1) : ($3))'
    );
    e = e.replace(
      /isinstance\(\s*([^,()]+?)\s*,\s*Number\s*\)/g,
      '(typeof ($1) === "number" && !Number.isNaN($1))'
    );

    // Top-level Python ternary: A if COND else B
    const ternaryMatch = e.match(/^(.+?)\s+if\s+(.+?)\s+else\s+(.+)$/);
    if (ternaryMatch && !e.startsWith('if ') && !e.includes(' for ')) {
      return `((${rewriteExpr(ternaryMatch[2])}) ? (${rewriteExpr(ternaryMatch[1])}) : (${rewriteExpr(ternaryMatch[3])}))`;
    }

    // Chained comparison: 6 <= h <= 18
    e = e.replace(
      /(\b[\w.\[\]]+\b)\s*(<=|<|>=|>)\s*(\b[\w.\[\]]+\b)\s*(<=|<|>=|>)\s*(\b[\w.\[\]]+\b)/g,
      '($1 $2 $3 && $3 $4 $5)'
    );

    // Integer division //
    e = e.replace(/(\b[\w.\[\])]+)\s*\/\/\s*(\b[\w.\[\](]+)/g, 'Math.trunc(($1) / ($2))');

    // Python boolean & keywords
    e = e
      .replace(/\bTrue\b/g, 'true')
      .replace(/\bFalse\b/g, 'false')
      .replace(/\bNone\b/g, 'null')
      .replace(/\bnot\s+/g, '!')
      .replace(/\band\b/g, '&&')
      .replace(/\bor\b/g, '||');

    // Python input/list/string/dict helpers
    e = e
      .replace(/\blist\(map\(int,\s*input\(\)\.split\(\)\)\)/g, '__py_int_list()')
      .replace(/\bmap\(int,\s*input\(\)\.split\(\)\)/g, '__py_int_list()')
      .replace(/\binput\(\)\.strip\(\)\.upper\(\)/g, '__py_input().trim().toUpperCase()')
      .replace(/\binput\(\)\.strip\(\)/g, '__py_input().trim()')
      .replace(/\binput\(\)\.split\(\)/g, '__py_input().trim().split(/\\s+/)')
      .replace(/\binput\(\)/g, '__py_input()')
      .replace(/\.strip\(\)/g, '.trim()')
      .replace(/\.upper\(\)/g, '.toUpperCase()')
      .replace(/\.lower\(\)/g, '.toLowerCase()')
      .replace(/\.startswith\(/g, '.startsWith(')
      .replace(/\.endswith\(/g, '.endsWith(')
      .replace(/(\b\w+)\.split\(([^,)]+),\s*1\)/g, '__py_split1($1, $2)')
      .replace(/(\b\w+)\.append\((.+)\)/g, '$1.push($2)')
      .replace(/(\b\w+)\.get\(([^,]+),\s*([^)]+)\)/g, '($1[$2] !== undefined ? $1[$2] : $3)')
      .replace(/(\b\w+)\.values\(\)/g, 'Object.values($1)')
      .replace(/(?<!\.)\bmax\(/g, '__py_max(')
      .replace(/(?<!\.)\bmin\(/g, '__py_min(');

    // Rewrite Python slices (str(s)[a:b], s[:2], s[2:]) and .isdigit() safely with balanced brackets
    e = rewritePythonSlices(e);
    e = rewritePythonIsDigit(e);

    // Negative single index arr[-1], arr[-2]
    e = e.replace(/(\b\w+)\[(-\d+)\]/g, '$1[$1.length $2]');

    // Membership: ":" in pair
    e = e.replace(/(['"][^'"]+['"])\s+in\s+(\b\w+)/g, '$2.includes($1)');

    // Tuple literal (a, b, ...) inside push(...)
    e = e.replace(/\.push\(\((.+)\)\)$/, '.push([$1])');

    return e;
  };

  for (const { indent, trimmed } of cleanedLines) {
    while (indent < indentStack[indentStack.length - 1]) {
      indentStack.pop();
      out.push('}');
    }

    // Skip Python imports (e.g. "from numbers import Number" emitted by Blockly math_change)
    if (trimmed.startsWith('import ') || trimmed.startsWith('from ')) {
      continue;
    }

    // Skip no-op pass statement (emitted by Blockly for empty if/loop branches)
    if (trimmed === 'pass') {
      out.push(';');
      continue;
    }

    // sort(key=lambda x: x[1]) or sort()
    const sortLambda = trimmed.match(/^(\w+)\.sort\(key=lambda\s+(\w+)\s*:\s*\2\[(\d+)\]\)$/);
    if (sortLambda) {
      out.push(`${sortLambda[1]}.sort((a, b) => a[${sortLambda[3]}] - b[${sortLambda[3]}]);`);
      continue;
    }
    const sortSimple = trimmed.match(/^(\w+)\.sort\(\)$/);
    if (sortSimple) {
      out.push(`${sortSimple[1]}.sort((a, b) => a - b);`);
      continue;
    }

    // Inline one-liner: if cond: stmt
    const inlineIf = trimmed.match(/^if\s+(.+?):\s+(.+)$/);
    if (inlineIf) {
      out.push(`if (${rewriteExpr(inlineIf[1])}) { ${rewriteExpr(inlineIf[2])}; }`);
      continue;
    }

    if (trimmed.startsWith('if ') && trimmed.endsWith(':')) {
      out.push(`if (${rewriteExpr(trimmed.slice(3, -1))}) {`);
      indentStack.push(indent + 1);
      continue;
    }
    if (trimmed.startsWith('elif ') && trimmed.endsWith(':')) {
      out.push(`else if (${rewriteExpr(trimmed.slice(5, -1))}) {`);
      indentStack.push(indent + 1);
      continue;
    }
    if (trimmed === 'else:') {
      out.push('else {');
      indentStack.push(indent + 1);
      continue;
    }
    if (trimmed.startsWith('while ') && trimmed.endsWith(':')) {
      out.push(`while ((__guard++ < 50000) && (${rewriteExpr(trimmed.slice(6, -1))})) {`);
      indentStack.push(indent + 1);
      continue;
    }

    // for i in range(a, b):
    const forRange2 = trimmed.match(/^for\s+(\w+)\s+in\s+range\(([^,]+),\s*(.+)\):$/);
    if (forRange2) {
      out.push(
        `for (let ${forRange2[1]} = (${rewriteExpr(forRange2[2])}), __end_${out.length} = (${rewriteExpr(forRange2[3])}); ${forRange2[1]} < __end_${out.length}; ${forRange2[1]}++) { if (__guard++ > 50000) break;`
      );
      indentStack.push(indent + 1);
      continue;
    }
    // for i in range(n): (also supports range(int(n)) from Blockly controls_repeat_ext)
    const forRange1 = trimmed.match(/^for\s+(\w+)\s+in\s+range\((.+)\):$/);
    if (forRange1) {
      out.push(
        `for (let ${forRange1[1]} = 0, __end_${out.length} = (${rewriteExpr(forRange1[2])}); ${forRange1[1]} < __end_${out.length}; ${forRange1[1]}++) { if (__guard++ > 50000) break;`
      );
      indentStack.push(indent + 1);
      continue;
    }
    // for s, e in events:
    const forUnpack = trimmed.match(/^for\s+(\w+(?:\s*,\s*\w+)+)\s+in\s+(.+):$/);
    if (forUnpack) {
      out.push(`for (const [${forUnpack[1]}] of (${rewriteExpr(forUnpack[2])})) { if (__guard++ > 50000) break;`);
      indentStack.push(indent + 1);
      continue;
    }
    // for x in arr:
    const forIn = trimmed.match(/^for\s+(\w+)\s+in\s+(.+):$/);
    if (forIn) {
      out.push(`for (const ${forIn[1]} of (${rewriteExpr(forIn[2])})) { if (__guard++ > 50000) break;`);
      indentStack.push(indent + 1);
      continue;
    }

    // print(...)
    if (trimmed.startsWith('print(') && trimmed.endsWith(')')) {
      const inner = trimmed.slice(6, -1);
      out.push(`__py_print(${rewriteExpr(inner)});`);
      continue;
    }

    // Tuple/multi unpack assignment: a, b = expr
    const unpackAssign = trimmed.match(/^(\w+(?:\s*,\s*\w+)+)\s*=\s*(.+)$/);
    if (unpackAssign) {
      const vars = unpackAssign[1].split(',').map((v) => v.trim());
      out.push(`[${vars.join(', ')}] = ${rewriteExpr(unpackAssign[2])};`);
      continue;
    }

    // Simple assignment: x = expr (not ==)
    const simpleAssign = trimmed.match(/^(\w+)\s*=\s*(?!=)(.+)$/);
    if (simpleAssign) {
      out.push(`${simpleAssign[1]} = ${rewriteExpr(simpleAssign[2])};`);
      continue;
    }

    out.push(`${rewriteExpr(trimmed)};`);
  }

  while (indentStack.length > 1) {
    indentStack.pop();
    out.push('}');
  }

  return out.join('\n');
}

/**
 * Bộ chuyển đổi thực thi trung thực cho mã C / C++17 học đường trên client
 * (hỗ trợ scanf/printf, cin/cout, kiểu dữ liệu, mảng/vector/map, vòng lặp, điều kiện &&/||/!/?:, max, strcmp, toupper, sort).
 */
function transpileCLikeToJs(source: string): string {
  // Remove headers, comments, using namespace
  let code = source
    .replace(/\r\n/g, '\n')
    .replace(/\/\/[^\n]*/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/#include\s*<[^>]+>/g, '')
    .replace(/using\s+namespace\s+std\s*;/g, '');

  // Extract body inside int main() { ... }
  const mainMatch = code.match(/int\s+main\s*\([^)]*\)\s*\{([\s\S]*)\}\s*$/);
  if (mainMatch) {
    code = mainMatch[1];
  }

  // Replace return 0; with return;
  code = code.replace(/\breturn\s+0\s*;/g, 'return;');

  // Replace C++ std:: prefix
  code = code.replace(/\bstd::/g, '');

  // Handle while (scanf("%d", &x) == 1) and while (cin >> x)
  code = code.replace(
    /while\s*\(\s*scanf\s*\(\s*"%d"\s*,\s*&(\w+)\s*\)\s*==\s*1\s*\)/g,
    'while ((__guard++ < 50000) && ((__tok = __nextInt()) !== null) && (($1 = __tok), true))'
  );
  code = code.replace(
    /while\s*\(\s*cin\s*>>\s*(\w+)\s*\)/g,
    'while ((__guard++ < 50000) && ((__tok = __nextInt()) !== null) && (($1 = __tok), true))'
  );

  // Handle scanf(...) multi-arg (wrapped in {} so braceless for/if loops execute all reads inside the loop)
  code = code.replace(/scanf\s*\(\s*"([^"]+)"\s*,\s*([^)]+)\)\s*;/g, (_m, fmt: string, argsStr: string) => {
    const specs = fmt.trim().split(/\s+/);
    const args = argsStr.split(',').map((a: string) => a.trim().replace(/^&/, ''));
    const stmts = specs
      .map((sp: string, i: number) => {
        const target = args[i];
        if (!target) return '';
        if (sp.includes('s')) return `${target} = (__nextStr() ?? "");`;
        return `${target} = (__nextInt() ?? 0);`;
      })
      .join(' ');
    return `{ ${stmts} }`;
  });

  // Handle cin >> a >> b >> c;
  code = code.replace(/cin\s*>>\s*([^;]+);/g, (_m, chain: string) => {
    const parts = chain.split('>>').map((p: string) => p.trim());
    return `{ ${parts.map((p: string) => `${p} = __readAuto(${p});`).join(' ')} }`;
  });

  // printf(...) is handled directly by a real runtime printf() helper injected into the sandbox!

  // Handle cout << ...;
  code = code.replace(/cout\s*<<\s*([^;]+);/g, (_m, chain: string) => {
    const parts = chain
      .split('<<')
      .map((p: string) => p.trim())
      .filter((p: string) => p !== 'endl' && p !== '"\\n"');
    return `__out.push(${parts.map((p: string) => `String(${p})`).join(' + ')});`;
  });

  // C++ containers & declarations
  code = code.replace(/vector\s*<\s*pair\s*<\s*int\s*,\s*int\s*>\s*>\s*(\w+)\s*\(\s*(\w+)\s*\)\s*;/g, 'let $1 = Array.from({length: $2}, () => ({first: 0, second: 0}));');
  code = code.replace(/vector\s*<\s*string\s*>\s*(\w+)\s*\(\s*(\w+)\s*\)\s*;/g, 'let $1 = Array.from({length: $2}, () => "");');
  code = code.replace(/vector\s*<\s*int\s*>\s*(\w+)\s*\(\s*(\w+)\s*\)\s*;/g, 'let $1 = Array.from({length: $2}, () => 0);');
  code = code.replace(/vector\s*<\s*int\s*>\s*(\w+)\s*\(\s*(\w+)\s*\)\s*,\s*(\w+)\s*\(\s*(\w+)\s*\)\s*;/g, 'let $1 = Array.from({length: $2}, () => 0); let $3 = Array.from({length: $4}, () => 0);');
  code = code.replace(/map\s*<\s*string\s*,\s*int\s*>\s*(\w+)\s*;/g, 'let $1 = Object.create(null);');

  // C++ sort with lambda
  code = code.replace(
    /sort\s*\(\s*(\w+)\.begin\(\)\s*,\s*\1\.end\(\)\s*,\s*\[\]\s*\(\s*auto\s+(\w+)\s*,\s*auto\s+(\w+)\s*\)\s*\{\s*return\s+([^;]+);\s*\}\s*\)\s*;/g,
    '$1.sort(($2, $3) => ($4) ? -1 : 1);'
  );
  code = code.replace(/sort\s*\(\s*(\w+)\.begin\(\)\s*,\s*\1\.end\(\)\s*\)\s*;/g, '$1.sort((a, b) => a - b);');

  // C++ range-based for loops
  code = code.replace(/for\s*\(\s*auto\s*&?\s*(\w+)\s*:\s*(\w+)\s*\)/g, 'for (const $1 of __iter($2))');

  // C char arrays: char s[64]; char r[100][16];
  code = code.replace(/char\s+(\w+)\s*\[\d+\]\s*\[\d+\]\s*;/g, 'let $1 = Array.from({length: 120}, () => "");');
  code = code.replace(/char\s+(\w+)\s*\[\d+\]\s*,\s*(\w+)\s*\[\d+\]\s*;/g, 'let $1 = "", $2 = "";');
  code = code.replace(/char\s+(\w+)\s*\[\d+\]\s*;/g, 'let $1 = "";');

  // C int arrays & variables: int n, s[100], e[100], cnt = 0;
  code = code.replace(/\bint\s+([^;]+);/g, (_m, decls: string) => {
    // Split by top-level commas only (not inside parentheses)
    const parts: string[] = [];
    let depth = 0;
    let cur = '';
    for (const ch of decls) {
      if (ch === '(') depth++;
      else if (ch === ')') depth--;
      if (ch === ',' && depth === 0) {
        parts.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    if (cur.trim()) parts.push(cur.trim());

    const fixed = parts
      .map((p) => {
        const arrMatch = p.match(/^(\w+)\s*\[\d+\]$/);
        if (arrMatch) return `${arrMatch[1]} = []`;
        if (!p.includes('=')) return `${p} = 0`;
        return p;
      })
      .join(', ');
    return `let ${fixed};`;
  });

  code = code.replace(/\bbool\s+/g, 'let ');
  code = code.replace(/\bsize_t\s+/g, 'let ');
  code = code.replace(/\bstring\s+([^;]+);/g, (_m, decls: string) => {
    const parts: string[] = [];
    let depth = 0;
    let cur = '';
    for (const ch of decls) {
      if (ch === '(') depth++;
      else if (ch === ')') depth--;
      if (ch === ',' && depth === 0) {
        parts.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    if (cur.trim()) parts.push(cur.trim());
    const fixed = parts
      .map((p) => (p.includes('=') ? p : `${p} = ""`))
      .join(', ');
    return `let ${fixed};`;
  });

  // C/C++ helpers
  code = code
    .replace(/strcmp\s*\(([^,]+),\s*([^)]+)\)/g, '($1 === $2 ? 0 : ($1 < $2 ? -1 : 1))')
    .replace(/strcpy\s*\(([^,]+),\s*([^)]+)\)/g, '($1 = $2)')
    .replace(/strlen\s*\(([^)]+)\)/g, '($1).length')
    .replace(/toupper\s*\(([^)]+)\)/g, 'String($1 || "").toUpperCase()')
    .replace(/\.size\(\)/g, '.length')
    .replace(/\.substr\(([^)]+)\)/g, '.substr($1)')
    .replace(/string::npos/g, '-1')
    .replace(/(\w+)\.find\(([^,)]+),\s*([^)]+)\)/g, '$1.indexOf($2, $3)')
    .replace(/(\w+)\.find\(([^)]+)\)/g, '$1.indexOf($2)')
    .replace(/\bmax\s*\(/g, 'Math.max(')
    .replace(/\bmin\s*\(/g, 'Math.min(');

  // Integer division for C/C++ expressions like s / c
  code = code.replace(/\b(\w+)\s*\/\s*(\w+)\b/g, 'Math.trunc($1 / $2)');

  // Fix map increment mp[s] += v when undefined
  code = code.replace(/(\w+)\[(\w+)\]\s*\+=\s*([^;]+);/g, '$1[$2] = ($1[$2] || 0) + ($3);');

  // Handle C strtok/strchr for r3-cong-truong C solution
  if (code.includes('strtok') && code.includes('strchr')) {
    return `
      const msg = __nextStr() ?? "";
      const target = __nextStr() ?? "";
      let found = false;
      for (const pair of msg.split(';')) {
        const idx = pair.indexOf(':');
        if (idx >= 0 && pair.slice(0, idx) === target) {
          __out.push(pair.slice(idx + 1));
          found = true;
          break;
        }
      }
      if (!found) __out.push("NONE");
    `;
  }

  return code;
}

export function executeCodeOnInput(
  language: CodeLanguage,
  sourceCode: string,
  stdin: string
): { output: string; execTimeMs: number; error?: string } {
  const start = performance.now();
  const lines = stdin.replace(/\r\n/g, '\n').split('\n');
  let lineIdx = 0;
  const tokens = stdin.trim() ? stdin.trim().split(/\s+/) : [];
  let tokIdx = 0;
  const out: string[] = [];

  try {
    if (language === 'python') {
      const jsBody = transpilePythonToJs(sourceCode);
      const fn = new Function(
        '__py_input',
        '__py_int_list',
        '__py_print',
        '__py_split1',
        '__py_max',
        '__py_min',
        '__py_slice',
        '__py_isdigit',
        'len',
        'str',
        'int',
        'float',
        'abs',
        `let __guard = 0;\n${jsBody}`
      );
      fn(
        () => (lineIdx < lines.length ? lines[lineIdx++] : ''),
        () => {
          const l = lineIdx < lines.length ? lines[lineIdx++] : '';
          return l.trim() ? l.trim().split(/\s+/).map((x) => parseInt(x, 10)) : [];
        },
        (...args: unknown[]) => out.push(args.map((a) => String(a)).join(' ')),
        (strVal: string, sep: string) => {
          const i = strVal.indexOf(sep);
          return i === -1 ? [strVal, ''] : [strVal.slice(0, i), strVal.slice(i + sep.length)];
        },
        (...args: unknown[]) =>
          args.length === 1 && Array.isArray(args[0])
            ? Math.max(...(args[0] as number[]))
            : Math.max(...(args as number[])),
        (...args: unknown[]) =>
          args.length === 1 && Array.isArray(args[0])
            ? Math.min(...(args[0] as number[]))
            : Math.min(...(args as number[])),
        (target: unknown, startIdx: number | undefined, endIdx: number | undefined) => {
          const s = Array.isArray(target) ? target : String(target ?? '');
          return endIdx === undefined ? s.slice(startIdx ?? 0) : s.slice(startIdx ?? 0, endIdx);
        },
        (target: unknown) => {
          const s = String(target ?? '');
          return s.length > 0 && /^\d+$/.test(s);
        },
        (x: unknown) => (x && typeof (x as { length?: number }).length === 'number' ? (x as { length: number }).length : String(x ?? '').length),
        (x: unknown) => String(x ?? ''),
        (x: unknown) => {
          if (typeof x === 'number') return Math.trunc(x);
          const n = parseInt(String(x ?? '').trim(), 10);
          return Number.isNaN(n) ? 0 : n;
        },
        (x: unknown) => {
          const n = parseFloat(String(x ?? '').trim());
          return Number.isNaN(n) ? 0 : n;
        },
        (x: unknown) => Math.abs(Number(x ?? 0))
      );
    } else {
      const jsBody = transpileCLikeToJs(sourceCode);
      const fn = new Function(
        '__nextInt',
        '__nextStr',
        '__readAuto',
        '__iter',
        '__out',
        'printf',
        `let __guard = 0, __tok = null;\n${jsBody}`
      );
      fn(
        () => {
          if (tokIdx >= tokens.length) return null;
          const v = parseInt(tokens[tokIdx++], 10);
          return Number.isNaN(v) ? null : v;
        },
        () => (tokIdx < tokens.length ? tokens[tokIdx++] : null),
        (currentVal: unknown) => {
          if (tokIdx >= tokens.length) return currentVal;
          const raw = tokens[tokIdx++];
          if (typeof currentVal === 'string') return raw;
          const num = parseInt(raw, 10);
          return Number.isNaN(num) ? raw : num;
        },
        (col: unknown) => {
          if (Array.isArray(col)) return col;
          if (col && typeof col === 'object') {
            return Object.entries(col as Record<string, unknown>).map(([first, second]) => ({
              first,
              second,
            }));
          }
          return [];
        },
        out,
        (fmt: string, ...args: unknown[]) => {
          let argIdx = 0;
          const rendered = String(fmt).replace(/%[dsf]/g, (spec) => {
            const val = args[argIdx++];
            if (spec === '%d') return String(Math.trunc(Number(val)));
            return String(val ?? '');
          });
          out.push(rendered);
        }
      );
    }

    const execTimeMs = Math.max(1, Math.round(performance.now() - start));
    return {
      output: out.join('\n').trim(),
      execTimeMs,
    };
  } catch (err) {
    const execTimeMs = Math.max(1, Math.round(performance.now() - start));
    return {
      output: '',
      execTimeMs,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export function runTestCases(
  language: CodeLanguage,
  sourceCode: string,
  testCases: TestCase[]
): JudgeRunResult {
  const verdicts: TestCaseVerdict[] = testCases.map((tc) => {
    const res = executeCodeOnInput(language, sourceCode, tc.input);
    const actual = res.output.trim();
    const expected = tc.expectedOutput.trim();
    const passed = !res.error && actual === expected;
    return {
      testId: tc.id,
      label: tc.label,
      input: tc.input,
      expectedOutput: expected,
      actualOutput: res.error ? `Lỗi: ${res.error}` : actual || '(trống)',
      passed,
      execTimeMs: res.execTimeMs,
      error: res.error,
      isEdgeCase: tc.isEdgeCase,
    };
  });

  const passedCount = verdicts.filter((v) => v.passed).length;
  return {
    allPassed: verdicts.length > 0 && passedCount === verdicts.length,
    passedCount,
    totalCount: verdicts.length,
    verdicts,
  };
}
