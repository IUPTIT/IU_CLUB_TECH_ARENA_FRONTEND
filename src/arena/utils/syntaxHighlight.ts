import type { CodeLanguage } from '../types';

export type TokenType =
  | 'plain'
  | 'keyword'
  | 'builtin'
  | 'string'
  | 'number'
  | 'comment'
  | 'preprocessor';

export interface CodeToken {
  type: TokenType;
  text: string;
}

const PY_KEYWORDS = new Set([
  'if', 'elif', 'else', 'for', 'while', 'in', 'not', 'and', 'or', 'def', 'return',
  'break', 'continue', 'pass', 'True', 'False', 'None', 'import', 'from', 'as', 'lambda',
]);

const PY_BUILTINS = new Set([
  'print', 'input', 'int', 'float', 'str', 'len', 'range', 'map', 'list', 'dict',
  'set', 'tuple', 'max', 'min', 'sum', 'abs', 'sorted', 'enumerate', 'zip', 'round',
]);

const C_KEYWORDS = new Set([
  'int', 'long', 'double', 'float', 'char', 'bool', 'void', 'const', 'auto',
  'if', 'else', 'for', 'while', 'do', 'switch', 'case', 'default', 'break',
  'continue', 'return', 'struct', 'class', 'using', 'namespace', 'true', 'false',
]);

const C_BUILTINS = new Set([
  'printf', 'scanf', 'strlen', 'strcmp', 'strcpy', 'std', 'cin', 'cout', 'endl',
  'string', 'vector', 'map', 'sort', 'max', 'min', 'abs', 'getline', 'main',
]);

/**
 * Tách một dòng mã nguồn Python 3 / C / C++17 thành các token màu cú pháp,
 * bảo toàn chính xác 100% ký tự gốc (nối lại luôn bằng đúng đầu vào).
 */
export function tokenizeCodeLine(line: string, language: CodeLanguage): CodeToken[] {
  if (!line) return [];
  const tokens: CodeToken[] = [];
  const isPython = language === 'python';
  const keywords = isPython ? PY_KEYWORDS : C_KEYWORDS;
  const builtins = isPython ? PY_BUILTINS : C_BUILTINS;

  // C/C++ preprocessor directive (#include, #define)
  if (!isPython && /^\s*#/.test(line)) {
    return [{ type: 'preprocessor', text: line }];
  }

  let i = 0;
  const n = line.length;

  const pushToken = (type: TokenType, text: string) => {
    if (!text) return;
    const prev = tokens[tokens.length - 1];
    if (prev && prev.type === type) {
      prev.text += text;
    } else {
      tokens.push({ type, text });
    }
  };

  while (i < n) {
    const ch = line[i];

    // Comments
    if (isPython && ch === '#') {
      pushToken('comment', line.slice(i));
      break;
    }
    if (!isPython && ch === '/' && line[i + 1] === '/') {
      pushToken('comment', line.slice(i));
      break;
    }

    // Strings ("..." or '...')
    if (ch === '"' || ch === "'") {
      const quote = ch;
      let j = i + 1;
      while (j < n) {
        if (line[j] === '\\' && j + 1 < n) {
          j += 2;
          continue;
        }
        if (line[j] === quote) {
          j += 1;
          break;
        }
        j += 1;
      }
      pushToken('string', line.slice(i, j));
      i = j;
      continue;
    }

    // Numbers
    if (/[0-9]/.test(ch) && (i === 0 || !/[A-Za-z0-9_]/.test(line[i - 1]))) {
      let j = i + 1;
      while (j < n && /[0-9.]/.test(line[j])) j++;
      pushToken('number', line.slice(i, j));
      i = j;
      continue;
    }

    // Identifiers / keywords / builtins
    if (/[A-Za-z_]/.test(ch)) {
      let j = i + 1;
      while (j < n && /[A-Za-z0-9_]/.test(line[j])) j++;
      const word = line.slice(i, j);
      if (keywords.has(word)) {
        pushToken('keyword', word);
      } else if (builtins.has(word)) {
        pushToken('builtin', word);
      } else {
        pushToken('plain', word);
      }
      i = j;
      continue;
    }

    pushToken('plain', ch);
    i += 1;
  }

  return tokens;
}

export const TOKEN_COLOR_CLASS: Record<TokenType, string> = {
  plain: 'text-slate-100',
  keyword: 'text-sky-400 font-semibold',
  builtin: 'text-teal-300',
  string: 'text-emerald-300',
  number: 'text-amber-300',
  comment: 'text-slate-500 italic',
  preprocessor: 'text-rose-300',
};
