import { __vitePreload } from "../../_virtual/preload-helper.js";
import { FileSystem } from "../library/fs/index.js";
import { installLegacyFileSystemAPI } from "../library/fs/legacy.js";
import { FileSystemErrorCode, FileSystemError } from "../library/fs/errors.js";
async function browserReady({ lib, game }) {
  lib.path = (await __vitePreload(async () => {
    const { default: __vite_default__ } = await import("../../node_modules/_pnpm/path-browserify-esm@1.0.6/node_modules/path-browserify-esm/index.esm.js");
    return { default: __vite_default__ };
  }, true ? [] : void 0, import.meta.url)).default;
  const adpt = new BrowserAdapter();
  const fs = new FileSystem(adpt);
  try {
    // 只验证 FS 适配器可用（根目录），不发网络探测：
    // 避免与 noname.js 自身的模块加载竞争产生 ERR_ABORTED。
    const rootInfo = await fs.stat(".");
    if (!rootInfo) throw new Error("file system adapter returned empty stat");
  } catch (e) {
    console.error("文件读写函数初始化失败:", e);
    return;
  }
  lib.fs = fs;
  installLegacyFileSystemAPI(game, fs);
  game.export = function(data, name) {
    if (typeof data === "string") {
      data = new Blob([data], { type: "text/plain" });
    }
    let fileNameToSaveAs = name || "noname";
    fileNameToSaveAs = fileNameToSaveAs.replace(/\\|\/|:|\?|"|\*|<|>|\|/g, "-");
    const downloadLink = document.createElement("a");
    downloadLink.download = fileNameToSaveAs;
    downloadLink.innerHTML = "Download File";
    downloadLink.href = window.URL.createObjectURL(data);
    downloadLink.click();
  };
  game.exit = function() {
    window.onbeforeunload = null;
    window.close();
  };
  game.open = function(url) {
    window.open(url);
  };
}
class BrowserAdapter {
  /**
   * @param {string} path
   * @param {OpenOptions} [options]
   * @returns {Promise<FileHandle>}
   */
  async open(path, options = {}) {
    assertValidPath(path);
    const append = options.append === true;
    const writable = options.write === true || append;
    const readable = options.read ?? !writable;
    if (!readable && !writable) {
      throw createFileSystemError(FileSystemErrorCode.IoError, path, "open requires read or write access");
    }
    if ((options.create || options.createNew || options.truncate) && !writable) {
      throw createFileSystemError(FileSystemErrorCode.IoError, path, "create, createNew and truncate require write access");
    }
    const info = await this.stat(path);
    if (options.createNew && info !== null) {
      throw createFileSystemError(FileSystemErrorCode.AlreadyExists, path, "Path already exists");
    }
    if (info !== null && info.type !== "file") {
      throw createFileSystemError(FileSystemErrorCode.NotFile, path, "Path is not a file");
    }
    if (info === null) {
      if (!options.create && !options.createNew) {
        throw createFileSystemError(FileSystemErrorCode.NotFound, path, "File does not exist");
      }
      await this.write(path, new Uint8Array());
    } else if (options.truncate) {
      await this.write(path, new Uint8Array());
    }
    return new BrowserFileHandle(this, path, readable, writable, append);
  }
  /**
   * @param {string} path
   * @returns {Promise<Uint8Array>}
   */
  async read(path) {
    assertValidPath(path);
    const data = await requestBackend("/readFile", path, { fileName: path });
    try {
      if (isByteArray(data)) {
        return new Uint8Array(data);
      }
      if (typeof data === "string") {
        if (typeof Uint8Array.fromBase64 === "function") {
          return Uint8Array.fromBase64(data);
        }
        const decoded = atob(data);
        return Uint8Array.from(decoded, (character) => character.charCodeAt(0));
      }
    } catch (error) {
      throw toFileSystemError(error, path);
    }
    throw createFileSystemError(FileSystemErrorCode.IoError, path, "Invalid readFile response data");
  }
  /**
   * @param {string} path
   * @param {Uint8Array} data
   * @returns {Promise<void>}
   */
  async write(path, data) {
    assertValidPath(path);
    assertUint8Array(data, path);
    await requestBackend("/writeFile", path, void 0, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path, data: Array.from(data) })
    });
  }
  /**
   * @param {string} path
   * @returns {Promise<FileInfo | null>}
   */
  async stat(path) {
    assertValidPath(path);
    const type = await requestBackend("/checkFile", path, { fileName: path });
    if (type === "file" || type === "directory") {
      return { type };
    }
    return null;
  }
  /**
   * @param {string} path
   * @returns {Promise<import("@/library/fs").DirEntry[]>}
   */
  async list(path) {
    assertValidPath(path);
    const data = await requestBackend("/getFileList", path, { dir: path });
    if (!isStringArray(data?.folders) || !isStringArray(data?.files)) {
      throw createFileSystemError(FileSystemErrorCode.IoError, path, "Invalid getFileList response data");
    }
    return [...data.folders.map((name) => ({ name, type: "directory" })), ...data.files.map((name) => ({ name, type: "file" }))];
  }
  /**
   * @param {string} path
   * @param {import("@/library/fs").CreateDirOptions} [options]
   * @returns {Promise<void>}
   */
  async createDir(path, options = {}) {
    assertValidPath(path);
    if (!options.recursive) {
      const info = await this.stat(path);
      if (info !== null) {
        throw createFileSystemError(FileSystemErrorCode.AlreadyExists, path, "Path already exists");
      }
      const parentPath = getParentPath(path);
      const parentInfo = await this.stat(parentPath);
      if (parentInfo === null) {
        throw createFileSystemError(FileSystemErrorCode.NotFound, parentPath, "Parent directory does not exist");
      }
      if (parentInfo.type !== "directory") {
        throw createFileSystemError(FileSystemErrorCode.NotDirectory, parentPath, "Parent path is not a directory");
      }
    }
    await requestBackend("/createDir", path, { dir: path });
  }
  /**
   * @param {string} path
   * @param {import("@/library/fs").RemoveOptions} [options]
   * @returns {Promise<void>}
   */
  async remove(path, options = {}) {
    assertValidPath(path);
    const info = await this.stat(path);
    if (info === null) {
      throw createFileSystemError(FileSystemErrorCode.NotFound, path, "Path does not exist");
    }
    if (info.type === "file") {
      await requestBackend("/removeFile", path, { fileName: path });
      return;
    }
    if (!options.recursive && (await this.list(path)).length > 0) {
      throw createFileSystemError(FileSystemErrorCode.IoError, path, "Directory is not empty");
    }
    await requestBackend("/removeDir", path, { dir: path });
  }
}
class BrowserFileHandle {
  constructor(adapter, path, readable, writable, append) {
    this.adapter = adapter;
    this.path = path;
    this.readable = readable;
    this.writable = writable;
    this.append = append;
    this.closed = false;
  }
  async readAll() {
    this.assertOpen();
    if (!this.readable) {
      throw createFileSystemError(FileSystemErrorCode.IoError, this.path, "File is not open for reading");
    }
    return this.adapter.read(this.path);
  }
  async write(data) {
    this.assertWritable();
    assertUint8Array(data, this.path);
    if (!this.append) {
      await this.adapter.write(this.path, data);
      return;
    }
    const current = await this.adapter.read(this.path);
    const combined = new Uint8Array(current.length + data.length);
    combined.set(current);
    combined.set(data, current.length);
    await this.adapter.write(this.path, combined);
  }
  async stat() {
    this.assertOpen();
    const info = await this.adapter.stat(this.path);
    if (info === null) {
      throw createFileSystemError(FileSystemErrorCode.NotFound, this.path, "File does not exist");
    }
    return info;
  }
  async truncate(size = 0) {
    this.assertWritable();
    if (!Number.isSafeInteger(size) || size < 0) {
      throw createFileSystemError(FileSystemErrorCode.InvalidPath, this.path, "truncate size must be a non-negative safe integer");
    }
    const current = await this.adapter.read(this.path);
    if (current.length === size) return;
    try {
      const resized = new Uint8Array(size);
      resized.set(current.subarray(0, size));
      await this.adapter.write(this.path, resized);
    } catch (error) {
      throw toFileSystemError(error, this.path);
    }
  }
  async close() {
    this.closed = true;
  }
  assertOpen() {
    if (this.closed) {
      throw createFileSystemError(FileSystemErrorCode.IoError, this.path, "File handle is closed");
    }
  }
  assertWritable() {
    this.assertOpen();
    if (!this.writable) {
      throw createFileSystemError(FileSystemErrorCode.IoError, this.path, "File is not open for writing");
    }
  }
}
// 静态托管回退层：无服务端 /readFile 后端时，读走 fetch、写/删/列目录走 localStorage 覆盖层。
// 这样 web 试玩版在纯静态托管（无 Node 后端）下也能完成启动与本地存档。
const STATIC_OVERLAY_PREFIX = "noname_staticfs_";
// 默认静态托管 + localStorage 存档（browser.js 是无原生桥接分支，无需服务端后端）。
// 若确有 /readFile 服务端，可设 window.__NONAME_FS_BACKEND__ = true 切回。
let backendAvailability = typeof window !== "undefined" && window.__NONAME_FS_BACKEND__ === true;

function overlayKey(path) {
  return STATIC_OVERLAY_PREFIX + String(path || "");
}
function overlayLoad(path) {
  try {
    const raw = localStorage.getItem(overlayKey(path));
    return raw === null ? null : raw;
  } catch {
    return null;
  }
}
function overlaySave(path, text) {
  try {
    localStorage.setItem(overlayKey(path), text);
  } catch (e) {
    throw createFileSystemError(FileSystemErrorCode.IoError, path, "localStorage quota or privacy mode blocked write: " + e);
  }
}
function overlayRemove(path) {
  try {
    localStorage.removeItem(overlayKey(path));
  } catch {
    /* ignore */
  }
}
function overlayList(prefix) {
  const files = [];
  const folders = [];
  const head = overlayKey(prefix ? prefix.replace(/\/$/, "") + "/" : "");
  const bare = overlayKey(prefix || "");
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(STATIC_OVERLAY_PREFIX)) continue;
      const rest = key.slice(STATIC_OVERLAY_PREFIX.length);
      if (prefix === "" || prefix === "/" || prefix === ".") {
        const seg = rest.split("/")[0];
        if (seg && !files.includes(seg) && !folders.includes(seg)) {
          if (rest.includes("/")) folders.push(seg);
          else files.push(seg);
        }
      } else if (rest.startsWith(head.slice(STATIC_OVERLAY_PREFIX.length))) {
        const rem = rest.slice(head.length - STATIC_OVERLAY_PREFIX.length);
        if (!rem) continue;
        const seg = rem.split("/")[0];
        if (rem.includes("/")) {
          if (!folders.includes(seg)) folders.push(seg);
        } else if (!files.includes(seg)) {
          files.push(seg);
        }
      }
    }
  } catch {
    /* ignore */
  }
  return { files, folders };
}

function normalizeAssetUrl(path) {
  let p = String(path || "").replace(/\\/g, "/");
  p = p.replace(/^\.\//, "").replace(/^\/+/, "");
  return p;
}

async function staticStat(path) {
  const p = normalizeAssetUrl(path);
  if (overlayLoad(p) !== null) return { type: "file" };
  // 目录：只要有任何覆盖层子项或静态子路径约定，就认为是目录
  const listed = overlayList(p);
  if (listed.files.length || listed.folders.length) return { type: "directory" };
  if (p === "" || p === "/" || p === ".") return { type: "directory" };
  // 用户数据类路径（存档/配置）只查覆盖层，不发网络请求，避免 404 噪声
  if (/\.(txt|json|dat|sav|cfg|log)$/i.test(p) && !/^(image|audio|font|assets|game|card|character|mode|layout|theme|noname)\//i.test(p)) {
    return null;
  }
  try {
    const res = await fetch(encodeURI(p), { method: "HEAD", cache: "no-store" });
    if (res.ok) {
      const ct = (res.headers.get("content-type") || "").toLowerCase();
      if (ct.includes("text/html") && !/\.(html?|xhtml)$/i.test(p)) {
        // 静态服务器对缺失路径常回 200 index.html 或 404；视为不存在
        return null;
      }
      return { type: "file" };
    }
  } catch (e) {
    // HEAD 与同 URL 的模块加载竞争时浏览器会中止请求；中止≠文件不存在
    if (e && (e.name === "AbortError" || /abort/i.test(String(e.message || e)))) {
      return { type: "file" };
    }
  }
  return null;
}

async function staticRead(path) {
  const p = normalizeAssetUrl(path);
  const over = overlayLoad(p);
  if (over !== null) {
    return {
      success: true,
      data: (typeof Uint8Array.fromBase64 === "function" ? btoa(unescape(encodeURIComponent(over))) : btoa(unescape(encodeURIComponent(over))))
    };
  }
  const res = await fetch(encodeURI(p), { cache: "no-store" });
  if (!res.ok) throw new Error("HTTP " + res.status);
  const buf = new Uint8Array(await res.arrayBuffer());
  let bin = "";
  for (let i = 0; i < buf.length; i++) bin += String.fromCharCode(buf[i]);
  return { success: true, data: btoa(bin) };
}

async function requestBackend(route, path, query, init) {
  const queryString = query ? `?${new URLSearchParams(query)}` : "";
  if (!backendAvailability) {
    // ---- 静态托管 + localStorage 覆盖层（返回值与真实后端 result.data 对齐）----
    if (route === "/checkFile") {
      const info = await staticStat(path);
      return info ? info.type : "none";
    }
    if (route === "/readFile") {
      return (await staticRead(path)).data;
    }
    if (route === "/writeFile") {
      let payload = {};
      try {
        payload = init && init.body ? JSON.parse(init.body) : {};
      } catch {
        /* ignore */
      }
      const raw = Array.isArray(payload.data) ? payload.data : [];
      let bin = "";
      for (let i = 0; i < raw.length; i++) bin += String.fromCharCode(raw[i] & 0xff);
      const text = decodeURIComponent(escape(atob(btoa(bin))));
      overlaySave(normalizeAssetUrl(path), text);
      return null;
    }
    if (route === "/getFileList") {
      return overlayList(normalizeAssetUrl(path));
    }
    if (route === "/removeFile") {
      overlayRemove(normalizeAssetUrl(path));
      return null;
    }
    if (route === "/createDir") {
      overlaySave(normalizeAssetUrl(path) + "/.dir", "1");
      return null;
    }
    throw new Error("静态托管模式不支持路由 " + route);
  }

  // ---- 真实后端 ----
  let response;
  try {
    response = await fetch(`${route}${queryString}`, init);
  } catch (error) {
    throw toFileSystemError(error, path);
  }
  let result;
  try {
    result = await response.json();
  } catch {
    const detail = describeBackendResponse(response);
    throw createFileSystemError(FileSystemErrorCode.IoError, path, `Backend returned invalid JSON (${detail})`);
  }
  if (!result || typeof result !== "object" || typeof result.success !== "boolean") {
    throw createFileSystemError(FileSystemErrorCode.IoError, path, "Backend returned an invalid response");
  }
  if (!response.ok || !result.success) {
    const message = result.errorMsg || `Backend request failed with HTTP ${response.status}`;
    throw toFileSystemError(new Error(String(message)), path);
  }
  return result.data;
}
function describeBackendResponse(response) {
  const status = Number.isInteger(response.status) ? response.status : 0;
  const rawContentType = response.headers?.get?.("content-type") ?? "";
  const mediaType = rawContentType.split(";", 1)[0].trim().toLowerCase();
  return /^[a-z0-9!#$&^_.+-]+\/[a-z0-9!#$&^_.+-]+$/.test(mediaType) ? `HTTP ${status}, Content-Type: ${mediaType}` : `HTTP ${status}`;
}
function assertValidPath(path) {
  if (typeof path !== "string" || path.includes("\0")) {
    throw createFileSystemError(FileSystemErrorCode.InvalidPath, String(path), "Path must be a string without null bytes");
  }
}
function getParentPath(path) {
  const normalized = path.replace(/[\\/]+$/, "");
  const separatorIndex = Math.max(normalized.lastIndexOf("/"), normalized.lastIndexOf("\\"));
  return separatorIndex < 0 ? "." : normalized.slice(0, separatorIndex) || ".";
}
function isStringArray(value) {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}
function isByteArray(value) {
  return Array.isArray(value) && value.every((item) => Number.isInteger(item) && item >= 0 && item <= 255);
}
function assertUint8Array(data, path) {
  if (!(data instanceof Uint8Array)) {
    throw createFileSystemError(FileSystemErrorCode.IoError, path, "write data must be a Uint8Array");
  }
}
function createFileSystemError(code, path, message, cause) {
  return new FileSystemError(code, path, {
    cause: cause ?? new Error(message),
    detail: message
  });
}
function toFileSystemError(error, path) {
  if (error instanceof FileSystemError) return error;
  const message = error instanceof Error ? error.message : String(error);
  let code = FileSystemErrorCode.IoError;
  if (/\bENOENT\b|not found|不存在/i.test(message)) {
    code = FileSystemErrorCode.NotFound;
  } else if (/\bEEXIST\b|already exists|已存在/i.test(message)) {
    code = FileSystemErrorCode.AlreadyExists;
  } else if (/\bENOTDIR\b|not a directory|不是文件夹|不是目录/i.test(message)) {
    code = FileSystemErrorCode.NotDirectory;
  } else if (/\bEISDIR\b|not a file|不是文件|不能删除文件夹/i.test(message)) {
    code = FileSystemErrorCode.NotFile;
  } else if (/\b(?:EACCES|EPERM|EROFS)\b|permission denied|无权限|拒绝访问/i.test(message)) {
    code = FileSystemErrorCode.PermissionDenied;
  } else if (/\b(?:EINVAL|ENAMETOOLONG)\b|invalid path|只能访问/i.test(message)) {
    code = FileSystemErrorCode.InvalidPath;
  }
  return new FileSystemError(code, path, {
    cause: error instanceof Error ? error : new Error(message)
  });
}
export {
  browserReady as default
};
