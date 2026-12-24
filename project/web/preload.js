/**
 * 校园杀·课间对决 — 移动端预加载桥接层
 * ---------------------------------------------------------------------------
 * 依据无名杀官方 apps/mobile/src/{preload,platform/android,platform/general}.ts
 * 改写为「零构建依赖、自包含」的 ESM 模块，由内核入口通过
 *   await import("/preload.js")
 * 动态加载（见官方 noname/entry.ts）。
 *
 * 设计要点（遵循现代 JS 工程规范）：
 *  - 单一职责：路径/编码工具 → SafFs 插件适配 → 文件系统 API 注入 → 启动编排。
 *  - 全程 async/await，避免回调地狱；原生回调统一在边界处转成 Promise。
 *  - 每个原生调用都有健壮错误处理（callbackError / safeCall）。
 *  - 平台边界集中处理：仅安卓端注入 SAF 文件系统；其余平台给出明确提示。
 *  - 不使用任何 npm 依赖：Capacitor 在 WebView 中注入全局 `window.Capacitor`。
 *
 * 运行时：Capacitor 7 WebView（Android），宿主域名 https://localhost。
 * @module preload
 */

// Capacitor core 是自包含 ESM（零外部依赖）：加载时执行 initCapacitorGlobal()，
// 把 native 注入的底层 window.Capacitor 包装上 registerPlugin / getPlatform 等高层 API。
// 官方 preload.ts 也是 import { registerPlugin } from '@capacitor/core'，此处忠实照做。
import { registerPlugin, Capacitor as CapacitorCore } from "./capacitor.core.js";

/** 全局 Capacitor 运行时（native 注入底层对象 + core 包装的高层 API）。 */
const Cap = /** @type {any} */ (
  globalThis.Capacitor ||
  (typeof window !== "undefined" ? window.Capacitor : undefined) ||
  CapacitorCore
);

/** 三态文件项类型。 */
const EntryType = Object.freeze({
  ENTRY_NOT_FOUND: -1,
  ENTRY_NOT_EXPECTED: 0,
  ENTRY_EXPECTED: 1,
});

/** 文件项类型字符串联合："file" | "directory" | "none"。 */

// ---------------------------------------------------------------------------
// 一、纯工具函数（对应官方 platform/general.ts）
// ---------------------------------------------------------------------------

/**
 * 清洗导出文件名，替换掉文件系统非法字符。
 * @param {string} [name] 原始文件名
 * @returns {string} 安全文件名
 */
function sanitizeExportName(name) {
  return (name || "noname").replace(/\\|\/|:|\?|"|\*|<|>|\|/g, "-");
}

/**
 * 拼接「目录 + 文件名」，避免重复斜杠。
 * @param {string} path 目录
 * @param {string} name 文件名
 * @returns {string}
 */
function joinFilePath(path, name) {
  if (path.endsWith("/") || path === "") return `${path}${name}`;
  return `${path}/${name}`;
}

/**
 * Base64 字符串 → ArrayBuffer。
 * @param {string} base64
 * @returns {ArrayBuffer}
 */
function base64ToArrayBuffer(base64) {
  const binary = atob(base64);
  const buffer = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    buffer[i] = binary.charCodeAt(i);
  }
  return buffer.buffer;
}

/**
 * 字节数组 → Base64（分块避免展开运算符栈溢出）。
 * @param {Uint8Array} bytes
 * @returns {string}
 */
function bytesToBase64(bytes) {
  const chunkSize = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

/**
 * 任意数据 → Base64，覆盖 string / Blob / ArrayBuffer / ArrayBufferView。
 * @param {string | ArrayBuffer | ArrayBufferView | Blob} data
 * @returns {Promise<string>}
 */
async function dataToBase64(data) {
  if (typeof data === "string") {
    return bytesToBase64(new TextEncoder().encode(data));
  }
  if (typeof Blob !== "undefined" && data instanceof Blob) {
    return bytesToBase64(new Uint8Array(await data.arrayBuffer()));
  }
  if (ArrayBuffer.isView(data)) {
    return bytesToBase64(new Uint8Array(data.buffer, data.byteOffset, data.byteLength));
  }
  return bytesToBase64(new Uint8Array(data));
}

/**
 * 把 statEntry 返回的类型换算成无名杀 checkFile/checkDir 的三态约定。
 * @param {"file" | "directory" | "none"} type
 * @param {"file" | "directory"} expected
 * @returns {-1 | 0 | 1}
 */
function toTriState(type, expected) {
  if (type === "none") return EntryType.ENTRY_NOT_FOUND;
  return type === expected ? EntryType.ENTRY_EXPECTED : EntryType.ENTRY_NOT_EXPECTED;
}

/**
 * 统一错误回调：确保传入原生 Error 对象。
 * @param {((error: Error) => void) | undefined} callback
 * @param {unknown} error
 */
function callbackError(callback, error) {
  if (typeof callback === "function") {
    callback(error instanceof Error ? error : new Error(String(error)));
  }
}

// ---------------------------------------------------------------------------
// 二、SafFs 插件适配（对应官方 platform/android.ts）
// ---------------------------------------------------------------------------

/** @type {any} SafFs 插件代理（懒加载，避免模块求值时原生桥接未就绪）。 */
let fs = null;

/**
 * 取得（并缓存）SafFs 插件代理。
 * @returns {any}
 */
function getFs() {
  if (!fs) {
    // 优先用 core 显式导入的 registerPlugin（官方做法），再回退到全局对象上的方法。
    const register =
      typeof registerPlugin === "function"
        ? registerPlugin
        : Cap?.registerPlugin;
    if (typeof register !== "function") {
      throw new Error("Capacitor 运行时不可用，无法注册 SafFs 插件");
    }
    // SafFs 拥有非标准 then 成员，返回后会被误判为 PromiseLike；统一包一层。
    fs = register("SafFs");
  }
  return fs;
}

/**
 * 初始化安卓文件系统：请求 SAF 目录授权。
 * @returns {Promise<{ fs: any }>}
 */
async function initializeAndroid() {
  const plugin = getFs();
  let access = await plugin.hasAccess();
  if (!access || !access.granted) {
    access = await plugin.requestAccess();
  }
  if (!access || !access.granted) {
    throw new Error("未授权游戏目录，无法启动校园杀");
  }
  return { fs: plugin };
}

/**
 * 把 SafFs 插件适配成无名杀 game.* 期望的文件系统 API。
 * 每个方法都在边界处捕获错误，保持与官方一致的回调语义。
 * @param {any} game 无名杀 game 对象
 */
function attachAndroidFileSystem(game) {
  const plugin = getFs();

  game.checkFile = function checkFile(fileName, callback, onerror) {
    plugin
      .statEntry({ entryName: fileName })
      .then((result) => callback?.(toTriState(result.type, "file")))
      .catch((error) => callbackError(onerror, error));
  };

  game.checkDir = function checkDir(dir, callback, onerror) {
    plugin
      .statEntry({ entryName: dir })
      .then((result) => callback?.(toTriState(result.type, "directory")))
      .catch((error) => callbackError(onerror, error));
  };

  game.readFile = function readFile(fileName, callback = () => {}, onerror = () => {}) {
    plugin
      .readFile({ fileName })
      .then((result) => callback(base64ToArrayBuffer(result.data)))
      .catch((error) => callbackError(onerror, error));
  };

  game.readFileAsText = function readFileAsText(fileName, callback = () => {}, onerror = () => {}) {
    plugin
      .readFileAsText({ fileName })
      .then((result) => callback(result.data))
      .catch((error) => callbackError(onerror, error));
  };

  game.writeFile = async function writeFile(data, path, name, callback = () => {}) {
    try {
      await plugin.createDir({ dir: path });
      await plugin.writeFile({
        path: joinFilePath(path, name),
        data: await dataToBase64(data),
      });
      callback();
    } catch (error) {
      callback(error instanceof Error ? error : new Error(String(error)));
    }
  };

  game.removeFile = function removeFile(fileName, callback = () => {}, onerror = () => {}) {
    plugin
      .removeFile({ fileName })
      .then(() => callback())
      .catch((error) => {
        callback(error);
        callbackError(onerror, error);
      });
  };

  game.getFileList = function getFileList(dir, callback = () => {}, onerror) {
    plugin
      .getFileList({ dir })
      .then((result) => callback(result.folders, result.files))
      .catch((error) => callbackError(onerror, error));
  };

  game.ensureDirectory = function ensureDirectory(list, callback = () => {}, file = false) {
    let pathArray = typeof list === "string" ? list.split("/") : list;
    if (file) pathArray = pathArray.slice(0, -1);
    game.createDir?.(pathArray.join("/"), callback, console.error);
  };

  game.createDir = function createDir(directory, successCallback = () => {}, errorCallback = console.error) {
    plugin
      .createDir({ dir: directory })
      .then(() => successCallback())
      .catch((error) => callbackError(errorCallback, error));
  };

  game.removeDir = function removeDir(directory, successCallback = () => {}, errorCallback = console.error) {
    plugin
      .removeDir({ dir: directory })
      .then(() => successCallback())
      .catch((error) => callbackError(errorCallback, error));
  };
}

// ---------------------------------------------------------------------------
// 三、平台能力（系统栏 / 退出 / 外链）
// ---------------------------------------------------------------------------

/**
 * 隐藏系统状态栏与导航栏（全屏沉浸）。
 * 原生 MainActivity 已做同样处理，这里再兜一层，失败静默。
 * @returns {Promise<void>}
 */
async function hideSystemBars() {
  try {
    // SystemBars 插件只在部分版本存在；原生 MainActivity 已做全屏沉浸，此处为兜底。
    // 直接复用顶部静态导入的 CapacitorCore，避免使用 importmap 中不存在的裸模块名。
    const SystemBars = Cap?.SystemBars ?? CapacitorCore?.SystemBars ?? CapacitorCore?.Plugins?.SystemBars;
    if (SystemBars && typeof SystemBars.hide === "function") {
      await SystemBars.hide();
    }
  } catch {
    /* 原生层已处理，忽略 */
  }
  try {
    document.documentElement.classList.add("fullscreen");
  } catch {
    /* 非 DOM 环境忽略 */
  }
}

/**
 * 取得 Capacitor 平台名。
 * @returns {string}
 */
function getPlatform() {
  try {
    return CapacitorCore?.getPlatform?.() ?? Cap?.getPlatform?.() ?? "web";
  } catch {
    return "web";
  }
}

// ---------------------------------------------------------------------------
// 四、启动编排（对应官方 preload.ts 默认导出）
// ---------------------------------------------------------------------------

/**
 * 预加载入口：由内核 entry.ts 以 `preload({ lib, game, get, _status, ui, ai })` 调用。
 * @param {{ lib: any, game: any }} context
 * @returns {Promise<void>}
 */
export default async function preload({ lib, game }) {
  // lib.path：内核部分逻辑依赖 Node path 模块；Web 端用极简实现即可。
  // 内核 Library.path 的类字段默认是空对象 {}，必须补齐整套 path 方法：
  // splash 的图片路径用 join，game.over 的录像命名用 extname/parse/format。
  // 直接用内核自带的 path-browserify-esm，拿不到时退回极简实现。
  if (!lib.path || typeof lib.path.join !== "function" || typeof lib.path.extname !== "function") {
    try {
      const pathModule = await import(
        /* @vite-ignore */
        "./node_modules/_pnpm/path-browserify-esm@1.0.6/node_modules/path-browserify-esm/index.esm.js"
      );
      lib.path = pathModule.default || pathModule;
    } catch (e) {
      lib.path = {
        join: (...parts) => parts.join("/").replace(/\/+/g, "/"),
        resolve: (...parts) => parts.join("/").replace(/\/+/g, "/"),
        basename: (p) => String(p).split("/").pop() || "",
        dirname: (p) => String(p).split("/").slice(0, -1).join("/") || ".",
        extname: (p) => { const b = String(p).split("/").pop() || ""; const i = b.lastIndexOf("."); return i > 0 ? b.slice(i) : ""; },
        sep: "/",
      };
    }
  }

  await hideSystemBars();

  const platform = getPlatform();
  if (platform !== "android") {
    // 校园杀移动端基线只实现安卓桥接；桌面浏览器走内核自带的 browser 回退分支。
    throw new Error(`当前平台（${platform}）未启用校园杀原生桥接，请使用安卓客户端`);
  }

  const { fs: _fs } = await initializeAndroid();

  // 启动自检：确认基础层里有内核入口文件（SAF 覆盖层优先，assets 兜底）。
  const rootCheck = await _fs.statEntry({ entryName: "noname.js" });
  if (!rootCheck || rootCheck.type === "none") {
    throw new Error("游戏资源缺失：noname.js（请确认内核资源已打包进 APK）");
  }

  attachFileSystemAPI(game, platform);

  /**
   * 导出文件到游戏目录/export/。
   * @param {string | Blob} data
   * @param {string} [name]
   */
  game.export = function (data, name) {
    const fileName = sanitizeExportName(name);
    const blob = typeof data === "string" ? new Blob([data], { type: "text/plain" }) : data;
    game.writeFile(blob, "export", fileName, (error) => {
      if (error) {
        alert(`文件导出失败：${error instanceof Error ? error.message : String(error)}`);
      } else {
        alert(`文件已导出至游戏目录/export/${fileName}`);
      }
    });
  };

  /**
   * 退出应用。安卓端优先走 Capacitor App 插件的 exitApp；
   * 若插件缺失则回退到「清模式 + reload 回主菜单」，保证不会卡死。
   */
  game.exit = async function () {
    try {
      const AppPlugin = Cap?.Plugins?.App;
      if (AppPlugin && typeof AppPlugin.exitApp === "function") {
        await AppPlugin.exitApp();
        return;
      }
    } catch (error) {
      console.warn("退出应用失败，回退到重载", error);
    }
    try {
      await game.promises?.saveConfig?.("mode");
      game.reload?.();
    } catch (error) {
      console.warn("重载失败", error);
    }
  };

  /**
   * 打开外部链接。
   * @param {string} url
   */
  game.open = function (url) {
    try {
      window.open(url, "_system");
    } catch {
      window.location.href = url;
    }
  };
}

/**
 * 按平台挂载文件系统 API。
 * @param {any} game
 * @param {string} platform
 */
function attachFileSystemAPI(game, platform) {
  switch (platform) {
    case "android":
      attachAndroidFileSystem(game);
      break;
    default:
      throw new Error(`暂不支持的平台：${platform}`);
  }
}
