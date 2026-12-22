#!/usr/bin/env node
// Tìm class Tailwind dùng trong src/ mà bản build CSS không sinh ra (token không tồn tại → class vô tác dụng).
// Chạy sau `npm run build`: node scripts/find-undefined-classes.mjs
import fs from 'node:fs';
import path from 'node:path';

const cssFile = fs
  .readdirSync('dist/assets')
  .filter((f) => f.endsWith('.css'))
  .map((f) => path.join('dist/assets', f))[0];
const css = fs.readFileSync(cssFile, 'utf8');

const CANDIDATES =
  /(?<=[\s"'`])((?:bg|text|border|ring|from|to)-(?:primary|primary-container|on-primary|surface(?:-[a-z]+)*|border-glass|muted|secondary|tertiary|outline(?:-[a-z]+)?|error|green-\d+|amber-\d+|stone-\d+|gray-\d+))(?=[\s"'`])/g;

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
}

const found = new Map();
for (const f of walk('src').filter((x) => x.endsWith('.tsx'))) {
  for (const m of fs.readFileSync(f, 'utf8').matchAll(CANDIDATES)) {
    const cls = m[1];
    const escaped = cls.replace(/[-]/g, '\\-');
    const defined = new RegExp(`\\.${escaped}(?=[{:,\\s])`).test(css);
    const key = `${cls}${defined ? '' : '  (KHÔNG có trong CSS)'}`;
    found.set(key, (found.get(key) || 0) + 1);
  }
}
const missing = [...found.keys()].filter((k) => k.includes('KHÔNG'));
[...found.entries()].sort().forEach(([k, n]) => console.log(String(n).padStart(4), k));
if (missing.length) {
  console.error(
    `${missing.length} class không có trong CSS. Thêm token vào @theme hoặc sửa class.`
  );
  process.exit(1);
}
