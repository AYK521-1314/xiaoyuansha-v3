#!/usr/bin/env node
/**
 * v11 打包护栏（发布必需）：验收页/标尺层不进包、生产入口零标尺痕迹。
 * 用法：node scripts/pack-guard.mjs
 *  - 检查 www/index.html 与生产 JS/CSS 不含 ?ruler=1 / 标尺层代码
 *  - 若已 cap sync，删除 android/app/src/main/assets/public 下的 *-verify.html / name-skin-test.html
 *  - 在 android 产物里复核：无验收页、无 ruler 标记
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const www = path.join(root, 'www');
const sgsDir = path.join(www, 'theme', 'sgs');
const androidPublic = path.join(root, 'android', 'app', 'src', 'main', 'assets', 'public');
const TEST_RE = /^(v\d+-verify\.html|name-skin-test\.html|preview\.html)$/;
const errors = [];

// 1) 生产入口与生产脚本不得引用标尺/验收页
for (const rel of ['index.html', 'campus-skin.js', 'theme/sgs/tokens.css', 'theme/sgs/table-interact.js']) {
  const abs = path.join(www, rel);
  if (!fs.existsSync(abs)) continue;
  const txt = fs.readFileSync(abs, 'utf8');
  if (/\?ruler=1|id=["']ruler["']|标尺标注层|percentLabels/.test(txt)) errors.push(`生产文件含标尺痕迹: ${rel}`);
  if (/v\d+-verify\.html/.test(txt)) errors.push(`生产文件引用验收页: ${rel}`);
}

// 2) 清理 android 产物里的验收页（如果已同步过）
function prune(dir) {
  if (!fs.existsSync(dir)) return 0;
  let n = 0;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, ent.name);
    if (ent.isDirectory()) n += prune(abs);
    else if (TEST_RE.test(ent.name)) { fs.unlinkSync(abs); n++; }
  }
  return n;
}
const pruned = prune(androidPublic);

// 3) 复核 android 产物：不得再有验收页，也不得出现标尺标记
if (fs.existsSync(androidPublic)) {
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const abs = path.join(dir, e.name);
    return e.isDirectory() ? walk(abs) : [abs];
  });
  for (const f of walk(androidPublic)) {
    const base = path.basename(f);
    if (TEST_RE.test(base)) errors.push(`打包产物仍含验收页: ${path.relative(root, f)}`);
    if (/\.(html|js|css)$/i.test(f) && fs.statSync(f).size < 4 * 1024 * 1024) {
      const t = fs.readFileSync(f, 'utf8');
      if (/\?ruler=1|id=["']ruler["']/.test(t)) errors.push(`打包产物含标尺层: ${path.relative(root, f)}`);
    }
  }
}

if (errors.length) {
  console.error('[pack-guard] 失败:\n - ' + errors.join('\n - '));
  process.exit(1);
}
console.log(`[pack-guard] OK：生产入口零标尺/验收页引用；android 产物清理验收页 ${pruned} 个`);
