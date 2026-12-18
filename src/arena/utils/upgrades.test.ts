import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { tokenizeCodeLine } from './syntaxHighlight';
import { buildCsvContent, escapeCsvCell } from './csvExport';

describe('syntaxHighlight.tokenizeCodeLine', () => {
  it('reconstructs original Python source line character-for-character and highlights tokens', () => {
    const line = 'def solve(n): return print("OK", 42) # ghi chú';
    const tokens = tokenizeCodeLine(line, 'python');
    const joined = tokens.map((t) => t.text).join('');
    assert.equal(joined, line);
    assert.ok(tokens.some((t) => t.type === 'keyword' && t.text === 'def'));
    assert.ok(tokens.some((t) => t.type === 'keyword' && t.text === 'return'));
    assert.ok(tokens.some((t) => t.type === 'builtin' && t.text === 'print'));
    assert.ok(tokens.some((t) => t.type === 'string' && t.text === '"OK"'));
    assert.ok(tokens.some((t) => t.type === 'number' && t.text === '42'));
    assert.ok(tokens.some((t) => t.type === 'comment' && t.text === '# ghi chú'));
  });

  it('highlights C++17 preprocessor directives, keywords, builtins, and comments accurately', () => {
    const prepLine = '  #include <iostream>';
    const prepTokens = tokenizeCodeLine(prepLine, 'cpp');
    assert.equal(prepTokens.length, 1);
    assert.equal(prepTokens[0].type, 'preprocessor');
    assert.equal(prepTokens[0].text, prepLine);

    const cppLine = 'int main() { std::cout << "RIPT" << 2027; // done';
    const tokens = tokenizeCodeLine(cppLine, 'cpp');
    assert.equal(tokens.map((t) => t.text).join(''), cppLine);
    assert.ok(tokens.some((t) => t.type === 'keyword' && t.text === 'int'));
    assert.ok(tokens.some((t) => t.type === 'builtin' && t.text === 'main'));
    assert.ok(tokens.some((t) => t.type === 'builtin' && t.text === 'cout'));
    assert.ok(tokens.some((t) => t.type === 'string' && t.text === '"RIPT"'));
    assert.ok(tokens.some((t) => t.type === 'number' && t.text === '2027'));
    assert.ok(tokens.some((t) => t.type === 'comment' && t.text === '// done'));
  });

  it('handles C escaped quotes inside strings without losing characters', () => {
    const cLine = 'printf("Hello \\"RIPT\\" %d\\n", 100);';
    const tokens = tokenizeCodeLine(cLine, 'c');
    assert.equal(tokens.map((t) => t.text).join(''), cLine);
    assert.ok(tokens.some((t) => t.type === 'builtin' && t.text === 'printf'));
    assert.ok(tokens.some((t) => t.type === 'string' && t.text === '"Hello \\"RIPT\\" %d\\n"'));
  });
});

describe('csvExport utilities', () => {
  it('escapes commas, double quotes, and newlines according to RFC 4180', () => {
    assert.equal(escapeCsvCell('Nguyễn Minh Quân'), 'Nguyễn Minh Quân');
    assert.equal(escapeCsvCell('THPT Chu Văn An, Hà Nội'), '"THPT Chu Văn An, Hà Nội"');
    assert.equal(escapeCsvCell('Bài "Góc nhìn"'), '"Bài ""Góc nhìn"""');
    assert.equal(escapeCsvCell('Dòng 1\nDòng 2'), '"Dòng 1\nDòng 2"');
    assert.equal(escapeCsvCell(null), '');
  });

  it('prepends UTF-8 BOM for Excel Vietnamese compatibility and uses CRLF line endings', () => {
    const csv = buildCsvContent(
      ['Hạng', 'Họ và tên', 'Trường THPT'],
      [
        [1, 'Nguyễn Minh Quân', 'THPT Chu Văn An'],
        [2, 'Trần Hà My', 'THPT Chuyên Hà Nội – Amsterdam, Cầu Giấy'],
      ]
    );
    assert.ok(csv.startsWith('\uFEFF'), 'CSV must start with UTF-8 BOM');
    const lines = csv.slice(1).split('\r\n');
    assert.equal(lines.length, 3);
    assert.equal(lines[0], 'Hạng,Họ và tên,Trường THPT');
    assert.equal(lines[1], '1,Nguyễn Minh Quân,THPT Chu Văn An');
    assert.equal(lines[2], '2,Trần Hà My,"THPT Chuyên Hà Nội – Amsterdam, Cầu Giấy"');
  });
});
