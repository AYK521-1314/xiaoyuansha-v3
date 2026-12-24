#!/usr/bin/env node
/**
 * Manifest 单一来源守卫（发布必需）。
 *
 * 唯一真源：android/app/src/main/AndroidManifest.xml（Gradle 实际编译的那份）。
 * 归档镜像：workspace 归档卷里的 campus-clash/app/android/app/src/main/AndroidManifest.xml
 *          （随源码包分发，必须与真源一致，否则就是漂移）。
 *
 * 用法：
 *   node scripts/manifest-guard.mjs          # 校验，漂移则非零退出
 *   node scripts/manifest-guard.mjs --sync   # 把真源覆盖到镜像（先打印差异）
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CANONICAL = path.join(root, "android/app/src/main/AndroidManifest.xml");
const MIRROR_CANDIDATES = [
  "/workspace/campuskill/校园杀归档-20261222/campus-clash/app/android/app/src/main/AndroidManifest.xml",
  "/workspace/campuskill/campus-clash/app/android/app/src/main/AndroidManifest.xml",
];

const REQUIRED_PATTERNS = [
  { name: "screenOrientation=sensorLandscape", re: /android:screenOrientation="sensorLandscape"/ },
  {
    name: "configChanges 含 density（折叠屏/改显示大小不重载）",
    re: /android:configChanges="[^"]*\bdensity\b[^"]*"/,
  },
  { name: "configChanges 含 screenSize", re: /android:configChanges="[^"]*\bscreenSize\b[^"]*"/ },
];

function fail(msg) {
  console.error("✗ " + msg);
  process.exitCode = 1;
}
function ok(msg) {
  console.log("✓ " + msg);
}

function findMirror() {
  for (const p of MIRROR_CANDIDATES) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

function ensureRequired(text, label) {
  for (const { name, re } of REQUIRED_PATTERNS) {
    if (!re.test(text)) fail(label + " 缺少：" + name);
    else ok(label + " 已含 " + name);
  }
}

const args = process.argv.slice(2);
const doSync = args.includes("--sync");

if (!fs.existsSync(CANONICAL)) {
  fail("真源不存在：" + CANONICAL);
  process.exit(1);
}

const canonicalText = fs.readFileSync(CANONICAL, "utf8");
ensureRequired(canonicalText, "真源");

const mirror = findMirror();
if (!mirror) {
  ok("未发现归档镜像副本（单源已成立）");
} else {
  const mirrorText = fs.readFileSync(mirror, "utf8");
  if (canonicalText === mirrorText) {
    ok("真源与归档镜像内容一致，无漂移");
  } else if (doSync) {
    console.warn("! 真源与镜像存在差异，执行同步覆盖镜像");
    fs.copyFileSync(CANONICAL, mirror);
    ok("真源 → 镜像 已同步：" + mirror);
    ensureRequired(fs.readFileSync(mirror, "utf8"), "归档镜像");
  } else {
    fail(
      "真源与归档镜像漂移，请跑：node scripts/manifest-guard.mjs --sync\n" +
        "   真源: " + CANONICAL + "\n" +
        "   镜像: " + mirror
    );
    ensureRequired(mirrorText, "归档镜像");
  }
}

if (process.exitCode) {
  console.error("\nManifest 守卫未通过。唯一真源是 android/app/src/main/AndroidManifest.xml。");
} else {
  console.log("\nManifest 守卫通过：单一来源，无漂移。");
}

// ---- 原生插件层守卫：SafFs 缺失会导致真机报 "SafFs" plugin is not implemented on android ----
const javaRoot = path.join(root, "android/app/src/main/java/com/campusclash/app");
const nativeRequired = [
  {
    file: "SafFsPlugin.kt",
    re: /@CapacitorPlugin\(name\s*=\s*"SafFs"\)/,
    what: "@CapacitorPlugin(name = \"SafFs\")",
  },
  {
    file: "MainActivity.kt",
    re: /registerPlugin\(SafFsPlugin::class\.java\)/,
    what: "registerPlugin(SafFsPlugin::class.java)",
  },
  { file: "SafOverlayStore.kt", re: /class SafOverlayStore/, what: "SafOverlayStore" },
  { file: "JsAwareAssetsPathHandler.kt", re: /class JsAwarePathHandler/, what: "JsAwarePathHandler" },
];
for (const { file, re, what } of nativeRequired) {
  const abs = path.join(javaRoot, file);
  if (!fs.existsSync(abs)) {
    fail(`原生层缺失 ${file}（真机将报 SafFs plugin is not implemented）`);
  } else if (!re.test(fs.readFileSync(abs, "utf8"))) {
    fail(`${file} 缺少 ${what}`);
  } else {
    ok(`原生层 ${file} 完好`);
  }
}
if (fs.existsSync(path.join(javaRoot, "MainActivity.java"))) {
  fail("MainActivity.java 与 MainActivity.kt 冲突，请删除 Java 空壳");
}
const appGradle = path.join(root, "android/app/build.gradle");
if (fs.existsSync(appGradle) && !/org\.jetbrains\.kotlin\.android/.test(fs.readFileSync(appGradle, "utf8"))) {
  fail("app/build.gradle 缺少 Kotlin 插件（SafFsPlugin.kt 无法编译）");
}
if (process.exitCode) {
  console.error("\n原生插件守卫未通过。可从归档 campus-clash/app/android/app/src/main/java/com/campus/clash/ 迁移 4 个 Kotlin 文件。");
} else {
  console.log("原生插件守卫通过：SafFs 已注册。");
}
