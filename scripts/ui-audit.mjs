#!/usr/bin/env node
// Đếm các chỉ số UI của spec 003 (PRD §1.1) và so với mốc đã lưu.
//   node scripts/ui-audit.mjs           -> in số liệu, lỗi nếu có chỉ số TĂNG so với mốc
//   node scripts/ui-audit.mjs --update  -> ghi số liệu hiện tại làm mốc mới (khi đã giảm)
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const BASELINE = path.join(ROOT, 'scripts/ui-audit-baseline.json');

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
}

const tsx = walk(path.join(ROOT, 'src')).filter((f) => f.endsWith('.tsx'));
// Bỏ chú thích trước khi đếm, để câu chú thích nhắc tới alert() không bị tính
const src = (f) =>
  fs
    .readFileSync(f, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
const isUi = (f) => f.includes(`${path.sep}components${path.sep}ui${path.sep}`);
const count = (files, re) => files.reduce((n, f) => n + (src(f).match(re) || []).length, 0);

const code = walk(path.join(ROOT, 'src')).filter((f) => /\.tsx?$/.test(f));

const metrics = {
  alertCalls: count(code, /(?<![\w.])(window\.)?(alert|confirm)\(/g),
  rawButtonsOutsideUi: count(
    tsx.filter((f) => !isUi(f)),
    /<button\b/g
  ),
  i18nLanguageTernaries: count(code, /i18n\.language\s*===/g),
  hexColorsInTsx: count(tsx, /#[0-9a-fA-F]{6}\b/g),
  inlineStyles: count(tsx, /style=\{\{/g),
  appCssLines: src(path.join(ROOT, 'src/App.css')).split('\n').length,
};

const update = process.argv.includes('--update');
const baseline = fs.existsSync(BASELINE) ? JSON.parse(fs.readFileSync(BASELINE, 'utf8')) : null;

console.log('Chỉ số UI (mục tiêu: 0, App.css ≤ 300 dòng)');
let worse = false;
for (const [k, v] of Object.entries(metrics)) {
  const b = baseline?.[k];
  const mark = b === undefined ? '' : v > b ? '  ▲ TĂNG' : v < b ? '  ▼ giảm' : '';
  if (b !== undefined && v > b) worse = true;
  console.log(
    `  ${k.padEnd(22)} ${String(v).padStart(5)}${b === undefined ? '' : `  (mốc ${b})`}${mark}`
  );
}

if (update || !baseline) {
  fs.writeFileSync(BASELINE, JSON.stringify(metrics, null, 2) + '\n');
  console.log(`Đã ghi mốc: ${path.relative(ROOT, BASELINE)}`);
} else if (worse) {
  console.error('Có chỉ số tăng so với mốc. Sửa lại, hoặc nếu đã giảm thì chạy với --update.');
  process.exit(1);
}
