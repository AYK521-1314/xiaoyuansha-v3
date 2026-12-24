#!/usr/bin/env node
/**
 * Web 依赖 ESM 转换守卫（发布必需）。
 *
 * 背景：crypto-js / jszip / pako / source-map 等上游包是 UMD 格式，
 * 被 index.html 以 script type=module 直载时 this 为 undefined，
 * 触发 "Cannot set properties of undefined (setting CryptoJS)" 进不去游戏。
 * 本仓库的 www/node_modules 与 vendor/esm-deps 存放的是 Vite CJS→ESM 转换版
 * （if (true) module.exports = factory 形态）或原生 ESM，绝不能被原始 UMD 覆盖回去。
 *
 * 用法：
 *   node scripts/deps-guard.mjs           # 校验（默认）
 *   node scripts/deps-guard.mjs --restore # 从 vendor/esm-deps 还原 www/node_modules
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WWW = path.join(root, "www");
const WWW_NM = path.join(WWW, "node_modules");
const VENDOR = path.join(root, "vendor/esm-deps");
const INDEX = path.join(WWW, "index.html");

const args = process.argv.slice(2);
const doRestore = args.includes("--restore");

function fail(msg) {
  console.error("✗ " + msg);
  process.exitCode = 1;
}
function ok(msg) {
  console.log("✓ " + msg);
}

function isUmdHead(head) {
  // 典型 UMD 头：;(function (root, factory) 或 (function(f){if(typeof exports=="object"
  return (
    /^\s*;\(function\s*\(\s*root\s*,\s*factory/.test(head) ||
    /^\s*\(function\s*\(\s*root\s*,\s*factory/.test(head) ||
    /^\s*\(function\s*\(\s*f\s*\)\s*\{\s*if\s*\(\s*typeof exports/.test(head) ||
    /typeof exports\s*===?\s*["']object["']/.test(head)
  );
}

function isEsmOrConverted(fullText, head) {
  // 原生 ESM / 打包 ESM：任意位置出现顶层 import/export（导出常在文件尾）
  if (
    /^\s*import\s+/m.test(head) ||
    /(^|\n)\s*export\s*\{/.test(fullText) ||
    /(^|\n)\s*export\s+(default|const|function|class|var|let|\*)/.test(fullText)
  ) {
    return true;
  }
  // Vite CJS→ESM 转换版：带 __require / __module / requireXxx 包装
  if (/__require|__module|hasRequired|requireCore|requireCryptoJs|requireMedia/.test(fullText)) {
    return true;
  }
  // 其余一律视为不可直载（UMD / 纯 CJS），module 上下文会崩
  return false;
}

// ---- 可选：从 vendor 快照还原 ----
if (doRestore) {
  if (!fs.existsSync(VENDOR)) {
    fail("vendor 快照不存在，无法还原：" + VENDOR);
    process.exit(1);
  }
  if (fs.existsSync(WWW_NM)) fs.rmSync(WWW_NM, { recursive: true, force: true });
  fs.mkdirSync(WWW_NM, { recursive: true });
  fs.cpSync(VENDOR, WWW_NM, { recursive: true });
  ok("已从 vendor 快照还原 www/node_modules（" + fs.readdirSync(WWW_NM).length + " 个顶层条目）");
}

// ---- 1. index.html 不得有裸标识符 script src（importmap 不作用于 script src）----
if (!fs.existsSync(INDEX)) {
  fail("index.html 不存在：" + INDEX);
} else {
  const html = fs.readFileSync(INDEX, "utf8");
  // 裸标识符 = 单个标识符，无斜杠、不以 . / http # 开头
  const bare = [...html.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)].filter((m) => {
    const v = m[1];
    return !v.includes("/") && !v.startsWith(".") && !v.startsWith("http") && !v.startsWith("#") && !v.startsWith("data:");
  });
  if (bare.length) {
    for (const m of bare) fail("index.html 含裸标识符 script src（会 404）：" + m[0]);
  } else {
    ok("index.html 无裸标识符 script src");
  }
  if (!/src="\.\/node_modules\/_pnpm\/vue@3\.5\.28/.test(html)) {
    fail("index.html 未找到 vue 的完整路径 script（vue 必须走完整路径，不能 src=vue）");
  } else {
    ok("index.html 的 vue script 使用完整路径");
  }
  if (!/<script type="importmap">/.test(html)) {
    fail("index.html 缺 importmap");
  } else {
    ok("index.html 含 importmap");
    // importmap 必须用相对路径：绝对路径 /node_modules 在 /web/ 子目录下会 404
    const imBlock = html.match(/<script type="importmap">([\s\S]*?)<\/script>/);
    if (imBlock && /"(\/node_modules|\/noname\.js|\/_virtual|\/game\/)/.test(imBlock[1])) {
      fail("index.html importmap 含绝对路径（部署到子目录会 404），必须用 ./ 相对路径");
    } else {
      ok("index.html importmap 均为相对路径（子目录部署安全）");
    }
  }
}

// ---- 2. index.html 引用的 node_modules 脚本不得是 UMD ----
if (fs.existsSync(INDEX)) {
  const html = fs.readFileSync(INDEX, "utf8");
  const refs = [...html.matchAll(/src="\.\/(node_modules\/[^"]+\.js)"/g)].map((m) => m[1]);
  let checked = 0;
  for (const rel of refs) {
    const abs = path.join(WWW, rel);
    if (!fs.existsSync(abs)) {
      fail("index.html 引用的文件缺失：" + rel);
      continue;
    }
    const fullText = fs.readFileSync(abs, "utf8");
    const head = fullText.slice(0, 600);
    if (isUmdHead(head) && !isEsmOrConverted(fullText, head)) {
      fail("依赖被 UMD 覆盖（未转换）：" + rel);
    } else if (!isEsmOrConverted(fullText, head)) {
      fail("依赖不是 ESM 转换版也不是原生 ESM：" + rel);
    }
    checked++;
  }
  ok("已校验 index.html 直载依赖 " + checked + " 个，均为 ESM/转换版");
}

// ---- 3. _virtual 引用的 node_modules 也必须在场 ----
const virtualDir = path.join(WWW, "_virtual");
if (fs.existsSync(virtualDir)) {
  const missing = [];
  for (const f of fs.readdirSync(virtualDir)) {
    if (!f.endsWith(".js")) continue;
    const txt = fs.readFileSync(path.join(virtualDir, f), "utf8");
    for (const m of txt.matchAll(/from\s+"(\.\.\/node_modules\/[^"]+)"/g)) {
      const abs = path.normalize(path.join(virtualDir, m[1]));
      if (!fs.existsSync(abs)) missing.push(f + " -> " + m[1]);
    }
  }
  if (missing.length) {
    for (const m of missing) fail("_virtual 引用缺失：" + m);
  } else {
    ok("_virtual 引用的 node_modules 全部在场");
  }
}

// ---- 4. vendor 快照完整性（若存在）----
if (fs.existsSync(VENDOR)) {
  const vFiles = [];
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const abs = path.join(d, e.name);
      if (e.isDirectory()) walk(abs);
      else if (e.name.endsWith(".js")) vFiles.push(abs);
    }
  })(VENDOR);
  let umdInVendor = 0;
  for (const abs of vFiles) {
    const fullText = fs.readFileSync(abs, "utf8");
    const head = fullText.slice(0, 600);
    if (isUmdHead(head) && !isEsmOrConverted(fullText, head)) umdInVendor++;
  }
  if (umdInVendor) fail("vendor 快照内仍有 " + umdInVendor + " 个 UMD 文件");
  else ok("vendor 快照干净（" + vFiles.length + " 个 js 均非 UMD）");
}

// ---- 5. 关键修复点回归断言 ----
const coreJs = path.join(
  WWW,
  "node_modules/_pnpm/crypto-js@4.2.0/node_modules/crypto-js/core.js"
);
if (fs.existsSync(coreJs)) {
  const t = fs.readFileSync(coreJs, "utf8");
  if (/if \(true\) \{[\s\S]{0,80}module\.exports/.test(t) || /requireCore/.test(t)) {
    ok("crypto-js core.js 保持 ESM 转换形态（UMD 分支静态求值为 CJS）");
  } else if (isUmdHead(t.slice(0, 400))) {
    fail("crypto-js core.js 退化为原始 UMD，游戏会因 CryptoJS 崩溃进不去");
  } else {
    ok("crypto-js core.js 非 UMD");
  }
} else {
  fail("crypto-js core.js 缺失");
}

if (process.exitCode) {
  console.error(
    "\n依赖守卫未通过。修复方式：node scripts/deps-guard.mjs --restore\n" +
      "  （或把 ESM 转换版依赖放回 www/node_modules/）"
  );
} else {
  console.log("\n依赖守卫通过：ESM 转换版依赖完好，无 UMD 回退。");
}
