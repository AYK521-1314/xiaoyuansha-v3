/* ============================================================
 * 校园杀 · 游戏大厅 v7（UI 对标优化清单 v7 全量落地）
 * ① 金色降级：金仅货币/品质/徽章/细边/标题；唯一主 CTA 朱红 #A82E22；浅色纸卡 #FBF5E9
 * ② 全弹窗 → 真·页面路由：L1/L2 整屏页 + 返回箭头 + 右滑入 240ms；弹窗仅 5 类
 * ③ 大厅收敛：可点单元 ≤22；货币 3+抽屉(5)；侧栏轻量；底栏 6+更多；唯一 CTA
 * 逻辑/货币/数值/文案与 v6 完全一致（只换视觉层与页面形态）
 * 暴露：window.__LV3（兼容全部既有 open* API）；事件：cc:battle-end
 * ============================================================ */
const SKEY = 'cc_lobby_v3';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- 货币定义（5 枚已定稿专属图标：assets/v6/items/*.png） ---------- */
export const CURRENCIES = [
  { k: 'voucher', name: '奖学金', desc: '硬通货' },
  { k: 'ticket',  name: '学券',   desc: '日常' },
  { k: 'credit',  name: '学分',   desc: '养成' },
  { k: 'star',    name: '学星',   desc: '段位' },
  { k: 'chalk',   name: '粉笔',   desc: '体力' },
];

/* ---------- 单色线性图标（线宽 1.75，24 网格，统一 currentColor） ---------- */
const IC = {
  back: '<path d="M15 5l-7 7 7 7"/>',
  right: '<path d="M9 5l7 7-7 7"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M7 11V8a5 5 0 0110 0v3"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L20 20"/>',
  home: '<path d="M4 11l8-7 8 7M6 10v10h12V10M10 20v-6h4v6"/>',
  gift: '<rect x="4" y="11" width="16" height="9" rx="1"/><path d="M3 7h18v4H3zM12 7v13M12 7c-3 0-5-1.5-5-3 0-1.5 2-2 3.5-.5C11.5 4.5 12 6 12 7zm0 0c3 0 5-1.5 5-3 0-1.5-2-2-3.5-.5C12.5 4.5 12 6 12 7z"/>',
  pack: '<path d="M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9"/>',
  checkin: '<rect x="5" y="6" width="14" height="14" rx="2"/><path d="M5 10h14M9 4v4M15 4v4M9 15l2 2 4-4"/>',
  book: '<path d="M5 5a2 2 0 012-2h12v16H7a2 2 0 01-2-2zM7 17h12M9 8h6M9 11h6"/>',
  cards: '<rect x="6" y="7" width="9" height="13" rx="1.5"/><path d="M9 4h9v13"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 01-8 0zM8 6H5v2a3 3 0 003 3M16 6h3v2a3 3 0 01-3 3M12 13v4M8 20h8M10 17h4"/>',
  mail: '<rect x="4" y="6" width="16" height="12" rx="1.5"/><path d="M4 7l8 6 8-6"/>',
  task: '<rect x="6" y="4" width="12" height="16" rx="1.5"/><path d="M9 9h6M9 13h6M9 17h3"/>',
  recruit: '<path d="M4 8h16v3a2 2 0 000 4v3H4v-3a2 2 0 000-4zM10 8v10"/>',
  lota: '<path d="M6 4h12l-1 14H7zM8 8h8M9 14h6M12 18v3"/>',
  activity: '<rect x="4" y="6" width="16" height="14" rx="2"/><path d="M4 10h16M8 4v4M16 4v4M8 15l2 2 4-4"/>',
  arena: '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6zM9 11l2 2 4-4"/>',
  shop: '<path d="M5 8h14l1 12H4zM9 8a3 3 0 016 0M9 13h6"/>',
  wish: '<path d="M12 3l2.2 5.8L20 10l-5.2 3.2L14 19l-2-4-2 4-1.1-5.8L4 10l5.8-1.2z"/>',
  decor: '<path d="M8 4l4 2 4-2 3 5-3 2v9H8v-9L5 9z"/>',
  privilege: '<path d="M4 18h16M5 8l4 4 3-6 3 6 4-4-2 8H7z"/>',
  month: '<rect x="4" y="6" width="16" height="14" rx="2"/><path d="M4 10h16M8 4v4M16 4v4M9 14h2M13 14h2"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
  chat: '<path d="M4 5h16v11H9l-5 4zM8 9h8M8 12h5"/>',
  friends: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M16 9a2.5 2.5 0 100-5M17 14c2 .6 4 2.6 4 6"/>',
  club: '<path d="M5 21V4M5 5h11l-2 3 2 3H5"/>',
  backpack: '<path d="M7 9a5 5 0 0110 0v11H7zM9 9V7a3 3 0 016 0v2M9 14h6v3H9z"/>',
  more: '<rect x="5" y="5" width="5.5" height="5.5" rx="1"/><rect x="13.5" y="5" width="5.5" height="5.5" rx="1"/><rect x="5" y="13.5" width="5.5" height="5.5" rx="1"/><rect x="13.5" y="13.5" width="5.5" height="5.5" rx="1"/>',
  hourglass: '<path d="M7 4h10M7 20h10M8 4c0 4 4 5 4 8 0-3 4-4 4-8M8 20c0-4 4-5 4-8 0 3 4 4 4 8"/>',
  key: '<circle cx="8" cy="14" r="3.5"/><path d="M10.5 11.5L19 3M15 7l2.5 2.5M12.5 9.5l2 2"/>',
  chest: '<rect x="4" y="10" width="16" height="10" rx="1.5"/><path d="M4 10l2-5h12l2 5M12 5v5M10 13h4v3h-4z"/>',
  medal: '<path d="M8 3l4 6 4-6M12 9a5 5 0 100 10 5 5 0 000-10zM12 11.4l.9 1.8 2 .3-1.4 1.4.3 2-1.8-.9-1.8.9.3-2-1.4-1.4 2-.3z"/>',
  scroll: '<rect x="6" y="4" width="12" height="16" rx="1"/><path d="M6 4a2 2 0 000 4M18 20a2 2 0 000-4M9 9h6M9 12h6M9 15h4"/>',
  bagitem: '<path d="M6 8l6-4 6 4v3l-6 4-6-4zM6 13l6 4 6-4v3l-6 4-6-4z"/>',
  coins: '<ellipse cx="8" cy="8" rx="5" ry="2.5"/><path d="M3 8v4c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5V8M13 11c3 0 5 1.1 5 2.5S16 16 13 16"/>',
  orb: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  lantern: '<path d="M9 3h6M7 6h10l1 9H6zM12 3v3M9 15h6M12 15v5M10 20h4"/>',
  wishstar: '<path d="M12 3l2.4 6.2L21 10l-5 4 1.8 6.5L12 17l-5.8 3.5L8 14 3 10l6.6-.8z"/>',
  cardback: '<rect x="6" y="4" width="12" height="16" rx="1.5"/><path d="M9 8h6M9 12h6M12 8v8"/>',
  avatarframe: '<rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="11" cy="11" r="2"/><path d="M7 17c.6-2 2.6-3 4.5-3s3.9 1 4.5 3"/>',
  emoji: '<circle cx="12" cy="12" r="9"/><path d="M9 10h.01M15 10h.01M8.5 14c1 1.5 2.2 2 3.5 2s2.5-.5 3.5-2"/>',
  renamecard: '<path d="M5 19l1-4L16 5l3 3L9 18zM14 7l3 3"/>',
  recruitcard: '<rect x="5" y="4" width="14" height="16" rx="1.5"/><path d="M9 9h6M9 13h6M12 7v9"/>',
  mark: '<path d="M6 4h12v16l-6-4-6 4zM9 8h6"/>',
  hero: '<circle cx="12" cy="8" r="4"/><path d="M5 20c0-4 3-7 7-7s7 3 7 7"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>',
  alert: '<path d="M12 4l9 16H3zM12 10v4M12 17h.01"/>',
  flame: '<path d="M12 3c3 4 6 6 6 10a6 6 0 01-12 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3 1-6 2-9z"/>',
  star: '<path d="M12 3l2.6 6 6.5.6-4.9 4.3 1.5 6.4L12 17l-5.7 3.3 1.5-6.4L3 9.6 9.4 9z"/>',
  trash: '<path d="M5 7h14M9.5 7V4.5h5V7M7 7l1 13h8l1-13M10 11v6M14 11v6"/>',
  down: '<path d="M12 4v14M6 12l6 7 6-7"/>',
};
const IAL = { giftpack: 'gift', lotasign: 'lota', wishstar: 'wish', monthcard: 'month', shopbag: 'shop', orb: 'orb', lantern: 'lantern', coins: 'coins' };
const svg = (n) => `<svg class="ni" viewBox="0 0 24 24" aria-hidden="true">${IC[n] || IC[IAL[n]] || IC.more}</svg>`;
const ic = (n, cls = '') => `<span class="i ${cls}">${svg(n)}</span>`;
/* v10 · 10 种货币/道具图标：旧 5 种 PNG + 新 6 种内联 SVG（线性+填色，§7.4） */
const ITEM_ICON_SVG = {
  ap: '<svg class="curi" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="rgba(227,181,74,.28)" stroke="#8A6A22" stroke-width="1.4"/><path d="M12 5.5l1.9 4.4 4.6.5-3.5 3 1.1 4.6L12 15.6 7.9 18l1.1-4.6-3.5-3 4.6-.5z" fill="#E3B54A" stroke="#8A6A22" stroke-width="1"/></svg>',
  lingyun: '<svg class="curi" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="rgba(58,111,176,.22)" stroke="#2F5F9A" stroke-width="1.4"/><path d="M7 12c2.2-3.4 7.8-3.4 10 0-2.2 3.4-7.8 3.4-10 0z" fill="#3A6FB0"/><circle cx="12" cy="12" r="1.6" fill="#DCEBFA"/></svg>',
  evoStone: '<svg class="curi" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 5.2-2.6 9.3H7.6L5 8.2z" fill="rgba(122,91,168,.28)" stroke="#6B4E9E" stroke-width="1.4"/><path d="M12 3v14.5M5 8.2l7 9.3 7-9.3" stroke="#6B4E9E" stroke-width="1" fill="none"/></svg>',
  transmute: '<svg class="curi" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="rgba(168,46,34,.2)" stroke="#A82E22" stroke-width="1.4"/><path d="M8 10a4 4 0 016.9-2.2M16 14a4 4 0 01-6.9 2.2" stroke="#A82E22" stroke-width="1.5" fill="none"/><path d="M14.6 5.6l.4 2.6-2.6.4M9.4 18.4l-.4-2.6 2.6-.4" fill="#A82E22"/></svg>',
  invokeTicket: '<svg class="curi" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="7" width="17" height="10" rx="2" fill="rgba(217,123,43,.25)" stroke="#C46A1E" stroke-width="1.4"/><path d="M9 7v10" stroke="#C46A1E" stroke-width="1.2" stroke-dasharray="2 1.6"/><path d="M12.5 10.5h5M12.5 13.5h5" stroke="#C46A1E" stroke-width="1.3"/></svg>',
  spiritShard: '<svg class="curi" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.2 5.4 5.8.5-4.4 3.8 1.4 5.7L12 15.8 6.9 18.9l1.4-5.7L4 9.4l5.8-.5z" fill="rgba(176,128,31,.3)" stroke="#B0801F" stroke-width="1.3"/><path d="M12 8v7M9 11h6" stroke="#B0801F" stroke-width="1.1"/></svg>',
  coupon: '<svg class="curi" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="2" fill="rgba(176,128,31,.18)" stroke="#B0801F" stroke-width="1.4"/><path d="M8 6v12" stroke="#B0801F" stroke-width="1.2" stroke-dasharray="2 1.6"/><path d="M11.5 10.2h6M11.5 13.6h6" stroke="#B0801F" stroke-width="1.3"/><circle cx="17.2" cy="15.4" r="1" fill="#B0801F"/></svg>',
};
/* v16：货币图标统一为暗金国风小图（ui_visual items） */
const CURI_IMG = { voucher: 'item_jiangxuejin.webp', ticket: 'item_xuequan.webp', credit: 'item_xuefen.webp', star: 'item_xuexing.webp', chalk: 'item_fenbi.webp' };
const money = (k) => ITEM_ICON_SVG[k] || (CURI_IMG[k] ? `<img class="curi" src="assets/ui_visual/items/${CURI_IMG[k]}" alt="">` : `<img class="curi" src="assets/v6/items/${k}.png" alt="">`);
const Q_OF = { gold: '精英', purple: '稀有', blue: '普通' };
const qCls = (q) => q === '精英' ? 'elite' : (q === '稀有' ? 'rare' : (q === '传说' ? 'legend' : 'common'));
export const iconSvg = (k) => { const m = { giftbox: 'gift', voucher: 'coins', ticket: 'recruit', credit: 'book', star: 'wish', chalk: 'renamecard' }; return ic(IC[k] ? k : (m[k] || 'more')); };

/* ============================================================
 * v9 · TimeBase 三层时间基准（单调时钟 + 归零重锚 + 下限钳制 + 联网校准）
 * ================================================= */
const TB_KEY = 'cc_timebase_v1';
function tbLoad() {
  try { return JSON.parse(localStorage.getItem(TB_KEY) || '{}'); } catch (e) { return {}; }
}
function tbSave(t) { try { localStorage.setItem(TB_KEY, JSON.stringify(t)); } catch (e) {} }
const TimeBase = (() => {
  let t = tbLoad();
  const now0 = Date.now(), mono0 = performance.now();
  if (!t.anchorReal) { t = { anchorReal: now0, anchorMono: mono0, seasonElapsed: 0, lifetimeElapsed: 0, lastConfirmedTime: now0, clockOffset: 0, lastSeasonId: '' }; tbSave(t); }
  if (typeof t.anchorMono !== 'number' || mono0 < t.anchorMono) { // 第2层：重启/升级归零 → 重新锚定，累计保留
    t.seasonElapsed = (t.seasonElapsed || 0) + Math.max(0, (t.lastMonoSpan || 0));
    t.lifetimeElapsed = (t.lifetimeElapsed || 0) + Math.max(0, (t.lastMonoSpan || 0));
    t.anchorReal = now0; t.anchorMono = mono0; t.lastMonoSpan = 0;
    tbSave(t);
  }
  let lastTick = mono0;
  function tick() {
    const m = performance.now();
    t.seasonElapsed += (m - lastTick); t.lifetimeElapsed += (m - lastTick);
    t.lastMonoSpan = m - t.anchorMono;
    lastTick = m;
  }
  setInterval(() => { tick(); tbSave(t); }, 30000);
  function rawNow() { return t.anchorReal + (performance.now() - t.anchorMono); }
  function now() {
    tick();
    let n = rawNow() + (t.clockOffset || 0);
    if (n < (t.lastConfirmedTime || 0)) n = t.lastConfirmedTime; // 第3层：时间只进不退
    if (n > t.lastConfirmedTime) { t.lastConfirmedTime = n; tbSave(t); }
    return n;
  }
  function calibrate() { // 可选联网校准：读 HTTPS 响应 Date 头；失败静默
    try {
      fetch(location.href, { method: 'HEAD', cache: 'no-store' }).then(r => {
        const d = r.headers.get('date'); if (!d) return;
        const net = Date.parse(d); if (!isNaN(net)) {
          t.clockOffset = net - rawNow();
          if (Math.abs(t.clockOffset) > 24 * 3600 * 1000) t.clockOffset = 0; // 偏差离谱则忽略
          tbSave(t);
        }
      }).catch(() => {});
    } catch (e) {}
  }
  return { now, calibrate, state: () => t, tick };
})();
const SEASON = {
  id: 's1', name: '新生赛季', periodDays: 30,
  startAtUTC: Date.UTC(2026, 11, 1, 0, 0, 0), // 2026-12-01T00:00:00Z
};
SEASON.endAtUTC = SEASON.startAtUTC + SEASON.periodDays * 86400000;
function seasonInfo() {
  /* 构建 #46：赛季以 CC.cycle 的本地锚点为准（S1 首次启动锚定，30 天一季） */
  try { if (window.CC && CC.cycle && CC.cycle.seasonInfo) { const si = CC.cycle.seasonInfo(); return { id: si.id, idx: si.idx, start: si.startAt, end: si.endAt, remainMs: si.remainMs, remainDays: Math.max(1, si.remainDays), progress: si.progress == null ? 0 : si.progress }; } } catch (e) {}
  const n = TimeBase.now();
  let start = SEASON.startAtUTC, end = SEASON.endAtUTC, sid = SEASON.id, idx = 1;
  while (n >= end) { // 跨季：按固定周期推算（归档在 init 时做）
    idx++; start = end; end = start + SEASON.periodDays * 86400000; sid = 's' + idx;
  }
  return { id: sid, idx, start, end, remainMs: Math.max(0, end - n), remainDays: Math.max(1, Math.ceil((end - n) / 86400000)), progress: Math.min(1, Math.max(0, (n - start) / (end - start))) };
}
function remainToday() {
  const n = new Date(TimeBase.now());
  const nxt = Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate() + 1);
  return Math.max(0, nxt - TimeBase.now());
}
function chalkRegen(s) { // 粉笔每小时 +1，上限 10（离线续）；学阶特权提升上限
  const max = 10 + ((window.CC && CC.rank && CC.rank.chalkBonus) ? CC.rank.chalkBonus() : 0); let c = s.items.chalk || 0;
  if (c >= max) return { cur: c, max, nextMs: 0 };
  const last = s.chalkRegenAt || TimeBase.now();
  const gained = Math.floor((TimeBase.now() - last) / 3600000);
  if (gained > 0) { s.items.chalk = Math.min(max, c + gained); s.chalkRegenAt = last + gained * 3600000; save(s); c = s.items.chalk; }
  const nextMs = c >= max ? 0 : 3600000 - ((TimeBase.now() - (s.chalkRegenAt || TimeBase.now())) % 3600000);
  return { cur: c, max, nextMs };
}
function fmtHMS(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return String(Math.floor(s / 3600)).padStart(2, '0') + ':' + String(Math.floor(s % 3600 / 60)).padStart(2, '0');
}

/* ============================================================
 * v8 · 学籍（会员）体系：成长值只靠行为，永不售卖
 * ================================================= */
const MEMBERSHIP = [
  { lv: 1, name: '新生', need: 0, pack: [{ type: 'ticket', amount: 500 }, { type: 'chalk', amount: 5 }], perks: ['基础对局'] },
  { lv: 2, name: '见习生', need: 300, pack: [{ type: 'voucher', amount: 60 }, { type: 'lota', amount: 1 }], perks: ['每日任务槽 +1'] },
  { lv: 3, name: '课代表', need: 900, pack: [{ type: 'voucher', amount: 120 }, { type: 'avatarframe', amount: 1 }], perks: ['招生办普通池每日免费 1 抽'] },
  { lv: 4, name: '班干部', need: 2000, pack: [{ type: 'voucher', amount: 200 }, { type: 'avatarframe', amount: 1 }], perks: ['学籍专属学伴 A', '换将次数 +1'] },
  { lv: 5, name: '年级生', need: 4000, pack: [{ type: 'voucher', amount: 300 }, { type: 'key', amount: 1 }], perks: ['学券获取 +5%', '书包容量 +1 页'] },
  { lv: 6, name: '学霸', need: 7000, pack: [{ type: 'voucher', amount: 500 }, { type: 'cardback', amount: 1 }, { type: 'spiritShardS', amount: 20 }], perks: ['学籍专属学伴 B', 'AI 陪练每日 +3 次'] },
  { lv: 7, name: '校状元', need: 11000, pack: [{ type: 'voucher', amount: 800 }, { type: 'avatarframe', amount: 1 }, { type: 'spiritShardS', amount: 40 }], perks: ['招生办精英池解锁', '周俸翻倍'] },
  { lv: 8, name: '荣誉校友', need: 16000, pack: [{ type: 'voucher', amount: 1200 }, { type: 'mark', amount: 1 }, { type: 'spiritShardS', amount: 60 }], perks: ['全特权', '赛季头像框'] },
];
const GROWTH_SRC = [
  { id: 'battle', name: '完成 1 场对局', n: 20, cap: 100 },
  { id: 'win', name: '对局获胜', n: 15, cap: 75 },
  { id: 'pveFirst', name: 'PVE 首次通关', n: 50, cap: 0 },
  { id: 'task', name: '完成 1 条每日任务', n: 10, cap: 50 },
  { id: 'taskAll', name: '每日任务全完成', n: 30, cap: 30 },
  { id: 'checkin', name: '七日签到每日', n: 15, cap: 15 },
  { id: 'recruit', name: '首次招生（招募）', n: 30, cap: 90 },
  { id: 'ach', name: '成就达成', n: 50, cap: 0 },
];
function memberLevel(growth) {
  let lv = 1;
  MEMBERSHIP.forEach(m => { if (growth >= m.need) lv = m.lv; });
  return lv;
}
function memberInfo() {
  const s = load(); const g = s.growth || 0; const lv = memberLevel(g);
  const cur = MEMBERSHIP[lv - 1], next = MEMBERSHIP[lv] || null;
  return { g, lv, title: cur.name, next, need: next ? next.need : cur.need, toNext: next ? Math.max(0, next.need - g) : 0 };
}
function addGrowth(srcId, n) {
  if (!n) return;
  const s = load(); const src = GROWTH_SRC.find(x => x.id === srcId);
  s.growthDaily = s.growthDaily || {};
  const dk = dateKey();
  if (s.growthDaily.date !== dk) s.growthDaily = { date: dk };
  let add = n;
  if (src && src.cap > 0) {
    const used = s.growthDaily[srcId] || 0;
    add = Math.min(n, Math.max(0, src.cap - used));
    if (add <= 0) return;
    s.growthDaily[srcId] = used + add;
  }
  const before = memberLevel(s.growth || 0);
  s.growth = (s.growth || 0) + add;
  s.growthLog = (s.growthLog || []).concat([{ t: TimeBase.now(), src: src ? src.name : srcId, n: add }]).slice(-50);
  save(s);
  const after = memberLevel(s.growth);
  if (after > before) {
    floatAt(window.innerWidth / 2, window.innerHeight * 0.3, '学籍升级 Lv.' + after + ' · ' + MEMBERSHIP[after - 1].name);
    toast('学籍升级到 Lv.' + after + '「' + MEMBERSHIP[after - 1].name + '」，晋级礼包可领取');
  }
}
function claimMemberPack(lv) {
  const s = load(); const m = MEMBERSHIP[lv - 1]; if (!m) return;
  s.memberClaimed = s.memberClaimed || [];
  if (s.memberClaimed.includes(lv)) { toast('该级晋级礼包已领取'); return; }
  if (memberLevel(s.growth || 0) < lv) { toast('成长值不足，尚未达到该学籍等级'); return; }
  s.memberClaimed.push(lv); save(s);
  m.pack.forEach(p => grant(p.type, p.amount, { source: '学籍 Lv.' + lv + ' 晋级礼包', key: 'member:' + lv + ':' + p.type }));
  renderTop(); renderLobby(); if (STACK.length) rerenderTop();
  toast('晋级礼包已到账');
}
/* v10 · 成长值条统一组件（§2.1）：条高≥14px、文字在条外、深色托盘、数值加粗高对比 */
function growthBlock(info, variant) {
  const pct = info.next ? Math.min(100, Math.round(info.g / info.need * 100)) : 100;
  const bar = `<div class="lvg-bar"><i style="width:${pct}%">${info.g > 0 ? '<u></u>' : ''}</i></div>`;
  const txt = `<div class="lvg-txt">${info.next ? '距离 Lv.' + info.next.lv + '【' + info.next.name + '】还差 <b>' + fmt(info.toNext) + '</b> 成长值' : '已达最高学籍等级'}</div>`;
  if (variant === 'dark') return bar + txt;
  const lite = variant === 'lite' ? ' lgb-lite' : '';
  const hd = (variant === 'lite' || variant === 'plain') ? '' : `<div class="lgb-hd"><b>学籍等级 Lv.${info.lv}</b><span class="lgb-ti">${info.title}</span></div>`;
  return `<div class="lgb${lite}">${hd}${bar}${txt}</div>`;
}
function memberFrameCls(lv) {
  return lv >= 8 ? 'f8' : lv >= 7 ? 'f7' : lv >= 5 ? 'f6' : lv >= 3 ? 'f4' : 'f2';
}

/* ============================================================
 * v8 · AI 同伴：模式 A 规则对白（默认/离线）/ B 自带 Key / C 关闭
 * ================================================= */
const AI_PERSONAS = {
  cs: { name: '常胜', im: 'assets/v8/ai_changsheng.webp', role: '陪练', greet: ['来一局练习场？', '规则不懂问我。', '状态不错，打排位？'] },
  te: { name: '班主任', im: 'assets/v8/ai_teacher.webp', role: '引导', greet: ['还有任务没做完哦', '记得签到拿奖学金', '学习之余注意休息'] },
};
const AI_RULES = [
  { k: ['规则', '怎么玩', '怎么出牌', '教我'], a: '出牌阶段选中手牌再点目标即可；锦囊即时生效，装备会持续提供效果。想系统学一遍就点「学生手册」，或者来一局练习场我边打边教你。' },
  { k: ['练习', '来一局', '陪练', '打一把'], a: '好啊，点下面的「开始练习场」按钮，我当你对手。（对局逻辑由代码裁判，我只负责陪聊陪练）', act: 'practice' },
  { k: ['今天', '该做什么', '任务', '日常'], a: '看看「每日任务」和「七日签到」：做完任务有学券学分，签到第 7 天得奖学金；学籍成长值也靠这些日常积累。' },
  { k: ['学籍', '等级', '成长值', '升级'], a: '学籍靠行为升级：对局、任务、签到、招募都给成长值，不能用奖学金买。点左上角头像旁的学籍胶囊可以看档案和特权。' },
  { k: ['招募', '抽卡', '学伴'], a: '招生办可以招募学伴，十连必出精英「常胜」。首次招募每天还给成长值。' },
  { k: ['奖学金', '货币', '充值'], a: '游戏内虚拟模拟充值，不涉及任何真实货币交易。奖学金是唯一的虚拟付费货币：完成对局、任务、签到都能获得，模拟充值到账数字仅保存在本机浏览器。' },
  { k: ['签到'], a: '七日签到在「活动」或「开学福利」里，每天可签一次，第 7 天有奖学金和自选券；断签会从第 1 天重新累计。' },
  { k: ['赛季', '倒计时'], a: '当前是新生赛季，模式条右侧显示剩余天数；赛季结束会自动归档旧赛季战绩并开启新赛季。' },
  { k: ['你好', '在吗', '哈喽', 'hi', '嗨'], a: '在的。规则、任务、学籍、招募，想聊哪块？' },
  { k: ['谢谢', '谢了', '好的', 'ok'], a: '不客气，需要时喊我。' },
];
function aiFilter(txt) {
  let t = String(txt || '').slice(0, 200);
  const bad = ['充值链接', '转账', '代购', '加微信', '加qq', '赌博', '色情'];
  bad.forEach(b => { if (t.toLowerCase().includes(b)) t = '（该内容已被过滤）我只聊校园杀的事～'; });
  return t;
}
function aiLocalReply(msg) {
  const m = String(msg || '').toLowerCase();
  for (const r of AI_RULES) { if (r.k.some(k => m.includes(k.toLowerCase()))) return r; }
  return { a: '我只聊校园杀的事～ 可以问我规则、任务、学籍或者约一局练习场。' };
}
function aiCloudReply(msg) {
  const key = localStorage.getItem('cc_ai_key') || '';
  const ep = localStorage.getItem('cc_ai_ep') || ''; // 默认留空：用户自行填写 OpenAI 兼容接口后才走云端
  if (!key || !ep) return Promise.reject(new Error('no-config'));
  const persona = AI_PERSONAS[load().aiPersona || 'cs'];
  const body = {
    model: localStorage.getItem('cc_ai_model') || 'gpt-3.5-turbo',
    messages: [
      { role: 'system', content: '你是校园杀游戏里的' + persona.name + '（' + persona.role + '）。只聊校园杀相关内容（出牌规则、每日任务、学籍、招募学伴、对局建议），语气简短友好，不超过80字。不要提及其他游戏或身份局/狼人杀等玩法。不谈现实敏感话题，不提供任何充值/转账/联系方式。' },
      { role: 'user', content: String(msg).slice(0, 500) },
    ],
    max_tokens: 200,
  };
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 12000);
  return fetch(ep, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key }, body: JSON.stringify(body), signal: ctl.signal })
    .then(r => { clearTimeout(timer); if (!r.ok) throw new Error('http-' + r.status); return r.json(); })
    .then(j => aiFilter((j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || ''))
    .catch(e => { clearTimeout(timer); throw e; });
}

/* ============================================================
 * v8 · 学籍档案页（L1 整屏） + AI 同伴页（L1 整屏）
 * ================================================= */
function vMember(t) {
  const tab = t || UI.memberT || 'priv';
  const info = memberInfo(); const s = load();
  const badge = `<div class="mbadge"><img src="assets/v8/member_badge.webp" alt=""><b>Lv.${info.lv}</b></div>`;
  const bigProg = growthBlock(info, 'lite');
  let body = '';
  if (tab === 'priv') {
    body = `<div class="mcols"><div class="mladder">${MEMBERSHIP.map(m => {
      const got = (s.memberClaimed || []).includes(m.lv);
      const cur = m.lv === info.lv;
      const locked = info.g < m.need;
      return `<button class="mstep${cur ? ' now' : ''}${locked ? ' is-off' : ''}" data-act="memberStep" data-lv="${m.lv}">
        <span class="mno">${m.lv}</span><b>${m.name}</b><span class="mneed">${fmt(m.need)}</span>
        ${got ? '<em class="got">✓ 已领</em>' : (locked ? '<em class="lk">未达成</em>' : '<em class="ok">可领</em>')}</button>`;
    }).join('')}</div>
    <div class="mdetail c"><h3>Lv.${UI.memberStep || info.lv} · ${MEMBERSHIP[(UI.memberStep || info.lv) - 1].name}</h3>
      <div class="mrow"><span>晋级礼包</span><b>${MEMBERSHIP[(UI.memberStep || info.lv) - 1].pack.map(p => curName(p.type) + '×' + p.amount).join(' · ')}</b></div>
      <div class="mrow"><span>校园特权</span><b>${MEMBERSHIP[(UI.memberStep || info.lv) - 1].perks.join(' · ')}</b></div>
      ${(() => { const lv = UI.memberStep || info.lv; const got = (s.memberClaimed || []).includes(lv); const can = info.g >= MEMBERSHIP[lv - 1].need;
        return got ? `<button class="btn p sm is-off" disabled>已领取</button>` : `<button class="btn pri sm" data-act="memberClaim" data-lv="${lv}"${can ? '' : ' data-off="1"'}>${can ? '领取晋级礼包' : '成长值未达（仍可点看提示）'}</button>`; })()}
    </div></div>`;
  } else if (tab === 'growth') {
    body = `<div class="mgrow">${GROWTH_SRC.map(g => {
      const used = (s.growthDaily && s.growthDaily.date === dateKey() && s.growthDaily[g.id]) || 0;
      return `<div class="growrow${g.cap > 0 && used >= g.cap ? ' done' : ''}">${ic('mark', 'sq')}
        <div class="mid"><b>${g.name}</b>${g.cap > 0 ? prog(used, g.cap) : '<span class="meta">一次性 · 无每日上限</span>'}</div>
        <span class="gnum">+${g.n}</span></div>`;
    }).join('')}</div>
    <p class="note">成长值只能通过游戏行为获得；本游戏不提供任何「购买成长值 / 购买等级」入口。</p>`;
  } else {
    const logs = (s.growthLog || []).slice().reverse();
    body = logs.length ? `<div class="mlog">${logs.map(l => `<div class="logrow"><span>${new Date(l.t).toLocaleString('zh-CN', { hour12: false })}</span><b>${l.src}</b><em>+${l.n}</em></div>`).join('')}</div>`
      : emptyBox('mark', '还没有晋级记录', '完成对局即可开始积累成长值', '开始对局', 'startBattle');
  }
  return head({ t: '学籍档案', s: '学籍 Lv.' + info.lv + ' · ' + info.title + '（长线成长，永不掉级）', r: balOf('voucher', load().wallet.voucher) }) +
    `<div class="pg-body"><div class="mtop">${badge}<div class="minfo"><h2>${info.title}</h2>${bigProg}</div></div>
    <button class="xj-strip" data-act="xuejie">学阶：${(window.CC && CC.rank && CC.rank.title) ? CC.rank.title() : '见习生 · Ⅰ'}（学术点 ${fmt((window.CC && CC.rank && CC.rank.ap) ? CC.rank.ap() : 0)}）<em>›</em></button>
    ${pgTabs([{ k: 'priv', n: '等级特权' }, { k: 'growth', n: '成长途径' }, { k: 'log', n: '晋级记录' }], tab, 'memberTab')}
    ${body}</div>`;
}
function vAi() {
  const s = load();
  if (s.aiMode === 'C') return head({ t: 'AI 同伴', s: '当前已关闭' }) + `<div class="pg-body">${emptyBox('chat', 'AI 同伴已关闭', '可在「设置」里重新开启', '去设置', 'settings')}</div>`;
  const persona = AI_PERSONAS[s.aiPersona || 'cs'];
  const msgs = UI.aiMsgs || [];
  const list = msgs.length ? msgs.map(m => `<div class="aimsg ${m.who}"><div class="av">${m.who === 'ai' ? `<img src="${persona.im}" alt="">` : ''}</div><div class="bub">${m.text}${m.act ? `<button class="btn pri sm" data-act="startBattle" data-mode="${m.act}" style="margin-top:6px">开始练习场</button>` : ''}</div></div>`).join('')
    : `<div class="aiempty"><img src="${persona.im}" alt=""><b>${persona.name} · ${persona.role}</b><span>${persona.greet[0]}</span></div>`;
  return head({ t: 'AI 同伴', s: persona.name + ' · ' + persona.role + ' · ' + (s.aiMode === 'B' ? '云端模式' : '离线模式'), r: '' }) +
    `<div class="aiwrap"><div class="aibar">
      ${Object.keys(AI_PERSONAS).map(k => `<button class="chip${(s.aiPersona || 'cs') === k ? ' on' : ''}" data-act="aiPersona" data-k="${k}">${AI_PERSONAS[k].name}</button>`).join('')}
      <span class="meta" style="margin-left:auto">${s.aiMode === 'B' ? '模型输出仅供参考' : '离线规则对白 · 可断网使用'}</span></div>
    <div class="ailist" id="aiList">${list}</div>
    ${UI.aiTyping ? '<div class="aitip">对方正在输入…</div>' : ''}
    <div class="aifoot">
      <div class="quick">${['教我规则', '来一局练习场', '我今天该做什么'].map(q => `<button class="chip" data-act="aiQuick" data-q="${q}">${q}</button>`).join('')}</div>
      <div class="aiinput"><input id="aiInput" placeholder="和${persona.name}聊聊（只聊校园杀）" maxlength="200"><button class="btn pri sm" data-act="aiSend">发送</button></div>
    </div></div>`;
}

/* ============================================================
 * v8 · 大厅左右信息卡（填满左/右列下方空白）
 * ================================================= */
function renderInfoCards() {
  const s = load(); const info = memberInfo();
  const L = $('#lv3LInfo'), R = $('#lv3RInfo');
  const rankTitle = (window.CC && CC.rank && CC.rank.title) ? CC.rank.title() : '见习生 · Ⅰ';
  const rankAp = (window.CC && CC.rank && CC.rank.ap) ? CC.rank.ap() : 0;
  if (L) {
    const d = s.daily || {};
    const taskDone = DAILY_TASKS.filter(t => (s.daily.taskClaimed || []).includes(t.id)).length;
    const cr = chalkRegen(s);
    const t = TimeBase.now();
    const greet = AI_PERSONAS[s.aiPersona || 'cs'].greet[Math.floor(t / 60000) % 3];
    const pct = info.next ? Math.min(100, Math.round(info.g / info.need * 100)) : 100;
    L.innerHTML = `
    <button class="infoc" data-act="member">
      <span class="ih"><span>学籍速览</span><span class="pill num">Lv.${info.lv} ${info.title}</span></span>
      <div class="irow full"><span class="num">成长值 ${fmt(info.g)} / ${fmt(info.next ? info.need : info.g)}</span></div>
      <div class="prog"><i style="width:${pct}%"></i></div>
      <span class="footrow"><span class="num">${info.next ? '距 Lv.' + info.next.lv + ' 还差 ' + fmt(info.toNext) : '已达最高等级'}</span><span class="ivk">查看 ›</span></span>
    </button>
    <div class="infoc">
      <span class="ih"><span>今日进度</span><span class="pill num">${String(rankTitle).split('·')[0].trim()}</span></span>
      <div class="irow">${svg('medal')}<span>学术点</span><b class="num">${fmt(rankAp)}</b></div>
      <div class="irow">${svg('coins')}<span>今日奖学金</span><b class="num ${(d.battleVoucher || 0) >= 60 ? 'full' : ''}">${(d.battleVoucher || 0) >= 60 ? '今日已满' : (d.battleVoucher || 0) + ' / 60'}</b></div>
      <div class="irow">${svg('task')}<span>每日任务</span><b class="num ${taskDone >= 5 ? 'full' : ''}">${taskDone >= 5 ? '今日已满' : taskDone + ' / 5'}</b></div>
      <div class="irow">${svg('renamecard')}<span>粉笔</span><b class="num">${cr.cur}/${cr.max}${cr.nextMs ? ' · ' + fmtHMS(cr.nextMs).replace(/^0/, '') : ''}</b></div>
    </div>
    <button class="infoc ai" data-act="ai"><img class="iav" src="${(AI_PERSONAS[s.aiPersona || 'cs']).im}" alt="">
      <div class="itx"><b>AI 同伴</b><span>${greet}</span></div><span class="ivk">聊聊 ›</span></button>`;
  }
  if (R) {
    const si = seasonInfo();
    R.innerHTML = `
    <div class="infoc">
      <span class="ih"><span>赛季信息</span><span class="pill num">第 ${si.idx} 期</span></span>
      <div class="irow">${svg('medal')}<span>${SEASON.name}</span><b class="num">${Math.round(si.progress * 100)}%</b></div>
      <div class="prog"><i style="width:${Math.round(si.progress * 100)}%"></i></div>
      <span class="footrow"><span class="num">剩余 ${si.remainDays} 天</span><span>${s.checkin.streak >= 7 ? '学期之星' : '新生'}</span></span>
    </div>
`;
  }
}

/* ---------- 存档 ---------- */
function defState() {
  const d = { version: 4, wallet: {}, items: {}, ledger: [], granted: {}, stat: {}, daily: {},
    gift: { claimed: [] }, firstRechargeDone: false, totalRecharged: 0, cumClaimed: [], rechargeSeq: 0,
    newPlayer: false, mails: [], tasksToday: {}, taskClaimedToday: {}, stats: { wins: 0, battles: 0, loginDays: 0, lastLogin: '', tricks: 0, cheers: 0, itemsUsed: 0 },
    collection: [], pveCleared: [], checkin: { streak: 0, days: [], lastDate: '' }, tab: 'lobby', mode: 'rank', slide: 0, selectedDay: 1,
    recruitLog: [], equip: {}, heroPick: 'cs', sfx: true,
    growth: 0, growthLog: [], memberClaimed: [], growthDaily: {},
    aiMode: 'A', aiPersona: 'cs', chalkRegenAt: 0, seasonId: '' };
  CURRENCIES.forEach(c => d.wallet[c.k] = 0);
  return d;
}
function dateKey(d = new Date(TimeBase.now())) {
  const p = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}
function migrate(s) {
  const d = defState();
  const out = Object.assign(d, s || {});
  out.wallet = Object.assign(d.wallet, (s && s.wallet) || {});
  out.items = Object.assign({}, (s && s.items) || {});
  out.stats = Object.assign(d.stats, (s && s.stats) || {});
  out.daily = Object.assign({}, (s && s.daily) || {});
  out.gift = Object.assign({ claimed: [] }, (s && s.gift) || {});
  out.checkin = Object.assign({ streak: 0, days: [], lastDate: '' }, (s && s.checkin) || {});
  if (!Array.isArray(out.mails)) out.mails = [];
  if (!Array.isArray(out.collection)) out.collection = [];
  if (!Array.isArray(out.pveCleared)) out.pveCleared = [];
  if (!Array.isArray(out.recruitLog)) out.recruitLog = [];
  if (!out.equip || typeof out.equip !== 'object') out.equip = {};
  if (!out.daily.date || out.daily.date !== dateKey()) out.daily = { date: dateKey(), battleVoucher: 0, pveCount: 0, pveVoucher: 0, tasks: {}, taskClaimed: [], bonus: false };
  if (!Array.isArray(out.daily.taskClaimed)) out.daily.taskClaimed = [];
  if (!out.daily.tasks) out.daily.tasks = {};
  if (typeof out.growth !== 'number') out.growth = 0;
  if (!Array.isArray(out.growthLog)) out.growthLog = [];
  if (!Array.isArray(out.memberClaimed)) out.memberClaimed = [];
  if (!out.growthDaily || typeof out.growthDaily !== 'object') out.growthDaily = {};
  if (!out.aiMode) out.aiMode = 'A';
  if (!out.aiPersona) out.aiPersona = 'cs';
  if (typeof out.chalkRegenAt !== 'number' || !out.chalkRegenAt) out.chalkRegenAt = TimeBase.now();
  /* v14 学伴图鉴修复：旧存档 heroes 键并入 collection；zhaoyun 与 zy 同为「林胜」 */
  if (!Array.isArray(out.heroes)) out.heroes = [];
  if (!out.granted || typeof out.granted !== 'object') out.granted = {};
  const KMAP = { zhaoyun: 'zy' };
  const validK = (k) => { try { return HEROES.some(h => h.k === k); } catch (e) { return true; } };
  out.heroes.forEach(k => { const kk = KMAP[k] || k; if (validK(kk) && !out.collection.includes(kk)) out.collection.push(kk); });
  const fl = out.flags || {};
  if ((fl.newbieDone || fl.guideDone) && !out.granted.tutorial5v14) {
    ['guanyu', 'zhangfei', 'zy', 'machao', 'huangzhong'].forEach(k => { if (!out.collection.includes(k)) out.collection.push(k); });
    out.granted.tutorial5v14 = Date.now();
    out._tutorialPatched = true;
  }
  /* v19：邮箱奖学金总额压到 1 万以内（旧存档未领取的新生礼包同步压缩）；补齐邮件时间戳用于详情展示 */
  const nm19 = out.mails.find(m => m.id === 'newbie');
  if (nm19) {
    if (!nm19.ts) { nm19.ts = TimeBase.now() - 60 * 1000; out._mailV19 = true; }
    if (!nm19.claimedAt && Array.isArray(nm19.attachments)) {
      nm19.attachments.forEach(a => { if (a.type === 'voucher' && a.amount > 10000) { a.amount = 10000; out._mailV19 = true; } });
    }
  }
  return out;
}
/* v20：存档读缓存（raw 未变直接复用解析结果）+ 写盘合并防抖（80ms 合并多次写） */
let _SRAW = null, _SOBJ = null, _saveT = null, _savePend = null;
function saveFlush() {
  if (_saveT) { clearTimeout(_saveT); _saveT = null; }
  if (_savePend !== null) { try { localStorage.setItem(SKEY, _savePend); } catch (e) {} _savePend = null; }
}
try {
  window.addEventListener('pagehide', saveFlush);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') saveFlush(); });
} catch (e) {}
export function load() {
  try {
    let raw = localStorage.getItem(SKEY);
    if (!raw) { const legacy = localStorage.getItem('cc_save_v2'); if (legacy) raw = legacy; }
    if (raw) {
      if (_savePend !== null && _SOBJ) return _SOBJ; /* 防抖窗口内：待写盘的新档优先于盘上旧值 */
      if (raw === _SRAW && _SOBJ) return _SOBJ;
      const m = migrate(JSON.parse(raw)); if (m._tutorialPatched || m._mailV19) { delete m._tutorialPatched; delete m._mailV19; save(m); }
      _SRAW = _savePend !== null ? _savePend : localStorage.getItem(SKEY); _SOBJ = m;
      if (_SRAW === null) _SRAW = raw;
      return m;
    }
  } catch (e) {}
  if (_SOBJ) return _SOBJ;
  const m = migrate(null); _SOBJ = m; _SRAW = null; return m;
}
export function save(s) {
  const raw = JSON.stringify(s);
  _SOBJ = s; _SRAW = raw;
  _savePend = raw;
  if (_saveT) return;
  _saveT = setTimeout(() => { _saveT = null; saveFlush(); }, 80);
}
let _lastWallet = null;

/* ---------- 发奖/扣费（统一入口，幂等） ---------- */
export function grant(type, amount, opts = {}) {
  if (!amount) return false;
  if (opts.key) {
    const s0 = load();
    if (s0.granted[opts.key]) return false;
  }
  const s = load();
  if (opts.key) s.granted[opts.key] = Date.now();
  if (s.wallet[type] !== undefined) s.wallet[type] += amount;
  else s.items[type] = (s.items[type] || 0) + amount;
  s.ledger.push({ t: opts.source || '系统', k: type, v: amount, ts: Date.now() });
  if (s.ledger.length > 60) s.ledger = s.ledger.slice(-60);
  save(s);
  if (window.__LV3) { try { setTimeout(function () { if (typeof maybeHeroGuide === 'function') maybeHeroGuide(); }, 20); } catch (e) {} }
  return true;
}
export function spend(type, amount, reason) {
  const s = load();
  if ((s.wallet[type] || 0) < amount) return false;
  s.wallet[type] -= amount;
  s.ledger.push({ t: reason || '消耗', k: type, v: -amount, ts: Date.now() });
  if (s.ledger.length > 60) s.ledger = s.ledger.slice(-60);
  save(s);
  return true;
}

/* ---------- 格式化与动效 ---------- */
export function fmt(n) {
  n = Number(n) || 0;
  if (Math.abs(n) >= 10000) {
    const w = n / 10000;
    return (Math.abs(w) >= 100 ? w.toFixed(0) : w.toFixed(1).replace(/\.0$/, '')) + '万';
  }
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
function toast(msg) {
  const el = $('#lv3Toast'); if (!el) return;
  el.textContent = msg; el.classList.add('on');
  clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('on'), 1900);
}
function floatAt(x, y, text) {
  const fx = $('#lv3Fx'); if (!fx) return;
  const el = document.createElement('div');
  el.className = 'lv3-float'; el.style.left = x + 'px'; el.style.top = y + 'px'; el.textContent = text;
  fx.appendChild(el); setTimeout(() => el.remove(), 1500);
}
function rollNumber(el, from, to) {
  if (!el) return;
  const t0 = performance.now(), dur = 420;
  const step = (t) => {
    const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
    el.textContent = fmt(from + (to - from) * e);
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
const ITEM_NAME = { ap: '学术点', lingyun: '学能', evoStone: '升学推荐信', transmute: '跳级申请表', invokeTicket: '招新报名表', spiritShard: '学灵碎片', coupon: '抵价券' };
function curName(k) { const c = CURRENCIES.find(c => c.k === k); return c ? c.name : (ITEM_META[k] ? ITEM_META[k].name : (ITEM_NAME[k] || k)); }

/* ---------- 页面 UI 状态（仅显示层） ---------- */
const UI = { heroF: 'all', heroQ: '', mailSel: null, mailF: 'all', taskT: 'daily', eventT: 'act', admT: 'recruit', shopCat: '外观', shopF: 'all', bagK: null, bagF: 'all', bagQ: '', decorK: 'cardback', benefitT: 'gift', curOpen: false , sideMini: (function(){ try { return localStorage.getItem('cc_side_mini') === '1'; } catch (e) { return false; } })() };

/* ============================================================
 * 路由：L1 / L2 整屏页面栈（push 右滑入 / pop 右滑出 240ms）
 * ============================================================ */
const STACK = [];
const L1 = ['spirits', 'spiritDetail', 'spiritAltar', 'spiritJu', 'spiritHome', 'spiritForge', 'spiritStudy', 'spiritCodex', 'spiritRank', 'spiritShop', 'spiritGrowth', 'heroes', 'benefit', 'recharge', 'mail', 'tasks', 'events', 'admissions', 'bag', 'decor', 'tier', 'rank', 'lucky', 'arena', 'partner', 'club', 'more', 'settings', 'pack', 'book', 'privilege', 'month', 'season', 'coupon', 'cytime'];
const TITLES = { heroes: '学伴', benefit: '开学福利', recharge: '模拟充值', mail: '邮箱', tasks: '任务', events: '活动中心', admissions: '招生办', bag: '书包', decor: '装扮', tier: '段位阶梯', rank: '荣耀榜', lucky: '幸运签', arena: '竞技场', partner: '校园伙伴', club: '班级社团', more: '更多', settings: '设置', pack: '限时礼包', book: '学生手册', privilege: '特权卡', month: '学期月卡', hero: '学伴档案', xuejie: '学阶', pve: '闯关', pveMap: '学期闯关', pveRogue: '自习室试炼', pveBio: '学伴列传', pveClub: '社团乱斗', pveEvent: '校园活动场', spirits: '学灵', spiritDetail: '学灵详情', spiritAltar: '招新台', spiritJu: '聚学斋', spiritHome: '学舍', spiritForge: '工坊', spiritStudy: '研学', spiritCodex: '学灵图鉴', spiritRank: '学灵榜', spiritShop: '学灵商店', spiritGrowth: '成长之路', member: '学籍档案', ai: 'AI 同伴', term: '学期预告', season: '赛季排位', coupon: '抵价券', cytime: '时间控制台' };
function hashOf(name, p = {}) {
  if (name === 'hero') return '#/hero/' + (p.k || 'cs');
  if (name === 'admissions') return '#/admissions/' + (p.t || 'recruit');
  if (name === 'events') return '#/events/' + (p.t || 'act');
  if (name === 'benefit') return '#/benefit/' + (p.t || 'gift');
  return '#/' + name;
}
function parseHash() {
  const h = (location.hash || '').replace(/^#\/?/, '');
  if (!h || h === 'lobby') return null;
  const [name, arg] = h.split('/');
  if (!L1.includes(name) && name !== 'hero') return null;
  if (name === 'hero') return { name, p: { k: arg || 'cs' } };
  if (name === 'spiritDetail') return { name, p: { uid: +arg || 0 } };
  if (name === 'admissions') return { name, p: { t: arg || 'recruit' } };
  if (name === 'events') return { name, p: { t: arg || 'act' } };
  if (name === 'benefit') return { name, p: { t: arg || 'gift' } };
  return { name, p: {} };
}
function mountPage(entry) {
  entry.el.innerHTML = `<div class="pg-in">${renderRoute(entry.name, entry.params)}</div>`;
  if (entry.name === 'settings') setTimeout(runAudioAudit, 60);
}
function push(name, params = {}, opts = {}) {
  const prev = STACK[STACK.length - 1];
  try { if (typeof closeHeroGuide === 'function') closeHeroGuide(); } catch (e) {}
  if (prev) prev.el.classList.add('under');
  const el = document.createElement('section');
  el.className = 'page'; el.dataset.route = name;
  $('#pgStack').appendChild(el);
  const entry = { name, params, el };
  STACK.push(entry);
  mountPage(entry);
  requestAnimationFrame(() => el.classList.add('in'));
  if (!opts.noHist) history.pushState({ d: STACK.length }, '', hashOf(name, params));
  closeCurPop();
  renderLobby();
  return entry;
}
function replace(name, params = {}) {
  const top = STACK[STACK.length - 1];
  if (top && top.name === name) {
    top.params = Object.assign({}, top.params, params);
    mountPage(top);
    history.replaceState({ d: STACK.length }, '', hashOf(name, top.params));
    return top;
  }
  if (top) { STACK.pop(); top.el.classList.remove('in'); top.el.remove(); }
  const e = push(name, params);
  history.replaceState({ d: STACK.length }, '', hashOf(name, e.params));
  return e;
}
function nav(name, params = {}) {
  const top = STACK[STACK.length - 1];
  if (top && top.name === name) {
    top.params = Object.assign({}, top.params, params);
    mountPage(top);
    history.replaceState({ d: STACK.length }, '', hashOf(name, top.params));
    closeCurPop();
    return top;
  }
  return push(name, params);
}
function popSilent() {
  const e = STACK.pop(); if (!e) return;
  e.el.classList.remove('in'); e.el.classList.add('out');
  setTimeout(() => e.el.remove(), 260);
  const prev = STACK[STACK.length - 1];
  if (prev) { prev.el.classList.remove('under'); mountPage(prev); }
}
function back() {
  closeModal(); closeCurPop();
  if (history.state && history.state.d > 0) history.back();
  else if (STACK.length) {
    popSilent();
    history.replaceState({ d: STACK.length }, '', STACK.length ? hashOf(STACK[STACK.length - 1].name, STACK[STACK.length - 1].params) : '#/lobby');
    renderLobby();
  }
}
function closeAll() {
  closeModal(); closeCurPop();
  while (STACK.length) popSilent();
  history.replaceState({ d: 0 }, '', '#/lobby');
  renderLobby();
}
function rerenderTop() {
  const t = STACK[STACK.length - 1];
  if (t) mountPage(t);
  renderTop(); renderLobby();
}
function currentRoute() { const t = STACK[STACK.length - 1]; return t ? t.name : ''; }
window.addEventListener('popstate', () => {
  const sd = (history.state && history.state.d) || 0;
  const d = sd > STACK.length ? 0 : sd;
  while (STACK.length > d) popSilent();
  if (sd !== STACK.length) {
    const top = STACK[STACK.length - 1];
    history.replaceState({ d: STACK.length }, '', top ? hashOf(top.name, top.params) : '#/lobby');
  }
  closeCurPop();
  renderLobby();
});

/* ============================================================
 * 大厅（收敛版：22 个可点单元）
 * ============================================================ */
/* U-49 左右入口分组：左侧 福利 / 活动 / 邮件，右侧 商店 / 学籍，其余收进「更多」 */
const LEFT = [
  { id: 'gift', name: '福利', sub: '报到礼 · 签到', ico: 'gift', act: 'gift', main: true, badge: 'giftBadge' },
  { id: 'events', name: '活动', sub: '限时 · 进行中', ico: 'activity', act: 'nav', to: 'events', tag: '限时' },
  { id: 'mail', name: '邮件', sub: '校园通知', ico: 'mail', act: 'mail', rdot: 'mailDot' },
];
const RIGHT = [
  { id: 'shop', name: '商店', sub: '学分兑换', ico: 'shop', act: 'shop' },
  { id: 'member', name: '学籍', sub: '成长档案', ico: 'medal', act: 'nav', to: 'member' },
];
const MODES = [
  { key: 'practice', name: '练习场' }, { key: 'credit', name: '学分场' }, { key: 'rank', name: '排位赛' },
  { key: 'classic', name: '经典场' }, { key: 'pve', name: '闯关 ▾', dropdown: true }, { key: 'room', name: '开房间' },
];
const TABS = [
  { key: 'lobby', name: '大厅', ico: 'home', act: 'tabLobby' },
  { key: 'hero', name: '学伴', ico: 'cards', to: 'heroes', routes: ['heroes', 'hero'] },
  { key: 'spirit', name: '学灵', ico: 'orb', to: 'spirits', routes: ['spirits', 'spiritDetail', 'spiritAltar', 'spiritJu', 'spiritHome', 'spiritForge', 'spiritStudy', 'spiritCodex', 'spiritRank', 'spiritShop', 'spiritGrowth'] },
  { key: 'events', name: '活动', ico: 'activity', to: 'events', routes: ['events'] },
  { key: 'more', name: '更多', ico: 'more', to: 'more', routes: ['more', 'settings', 'tier', 'rank', 'lucky', 'arena', 'partner', 'club', 'pack', 'book', 'privilege', 'month', 'decor', 'recharge', 'xuejie', 'pve', 'pveMap', 'pveRogue', 'pveBio', 'pveClub', 'pveEvent', 'term', 'season', 'coupon', 'cytime'] },
];
/* ---------- U-50 音符按钮 + U-31 自动播放提示 ---------- */
function updateNoteBtn() {
  const b = document.getElementById('lv3Note'); if (!b) return;
  const m = window.CCSfx ? window.CCSfx.isMuted() : (localStorage.getItem('cc_vol_muted') === '1');
  b.classList.toggle('off', m);
  b.textContent = m ? '🔇' : '♪';
  b.setAttribute('aria-pressed', m ? 'false' : 'true');
  b.title = m ? '当前全部静音（点击开启）' : '声音开启（点击静音，长按调音量）';
}
function openVolPop(anchor) {
  let p = document.getElementById('lv3VolPop');
  if (p) { p.remove(); return; }
  p = document.createElement('div'); p.id = 'lv3VolPop'; p.className = 'lv3-volpop';
  const g = (k) => window.CCSfx ? window.CCSfx.getVol(k) : Number(localStorage.getItem(k === 'music' ? 'cc_vol_music' : k === 'voice' ? 'cc_vol_voice' : 'cc_vol_sfx') || (k === 'music' ? 50 : k === 'voice' ? 80 : 70));
  p.innerHTML = [['music', '音乐'], ['sfx', '音效'], ['voice', '语音']].map(x =>
    `<div class="vr"><b>${x[1]}</b><input type="range" min="0" max="100" step="5" value="${g(x[0])}" oninput="if(window.CCSfx)window.CCSfx.setVol('${x[0]}',this.value);this.nextElementSibling.textContent=this.value"><span>${g(x[0])}</span></div>`).join('')
    + `<div class="vr" style="justify-content:flex-end"><button class="btn sm p" data-act="muteToggle">${window.CCSfx && window.CCSfx.isMuted() ? '取消静音' : '全部静音'}</button></div>`;
  const r = anchor.getBoundingClientRect();
  p.style.top = Math.round(r.bottom + 8) + 'px'; p.style.right = 'max(14px, 2vw)';
  document.body.appendChild(p);
  setTimeout(() => {
    const off = (e) => { if (!p.contains(e.target) && e.target !== anchor) { p.remove(); document.removeEventListener('pointerdown', off, true); } };
    document.addEventListener('pointerdown', off, true);
  }, 0);
}
function setupAudioUI() {
  const top = document.querySelector('.lv3-top'); if (!top) return;
  if (!document.getElementById('lv3Note')) {
    const b = document.createElement('button'); b.id = 'lv3Note'; b.type = 'button'; b.className = 'lv3-note'; b.textContent = '♪';
    b.setAttribute('aria-label', '声音开关');
    top.appendChild(b);
    let lpT = null, lpFired = false;
    b.addEventListener('pointerdown', () => { lpFired = false; clearTimeout(lpT); lpT = setTimeout(() => { lpFired = true; openVolPop(b); }, 500); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, () => clearTimeout(lpT)));
    b.addEventListener('click', () => {
      if (lpFired) { lpFired = false; return; }
      const sf = window.CCSfx; const m = sf ? sf.isMuted() : (localStorage.getItem('cc_vol_muted') === '1');
      if (sf) sf.setMuted(!m); else localStorage.setItem('cc_vol_muted', !m ? '1' : '0');
      updateNoteBtn();
      try { if (window.CCBgm) window.CCBgm.reloadVolume && window.CCBgm.reloadVolume(); } catch (e) {}
    });
  }
  updateNoteBtn();
  if (!window.__bgmHintBound) {
    window.__bgmHintBound = true;
    document.addEventListener('ccbgmstate', (e) => {
      const d = (e && e.detail) || {};
      const hint = () => document.getElementById('lv3BgmHint');
      if (d.blocked) {
        let shown = false; try { shown = sessionStorage.getItem('bgm_hint_shown') === '1'; } catch (err) {}
        const bt = document.getElementById('lv3Note'); if (bt) bt.classList.add('breath');
        if (shown) return;
        try { sessionStorage.setItem('bgm_hint_shown', '1'); } catch (err) {}
        if (!hint()) {
          const h = document.createElement('div'); h.id = 'lv3BgmHint'; h.className = 'lv3-bgmhint'; h.textContent = '点一下屏幕，开启校园广播';
          document.body.appendChild(h);
          setTimeout(() => { const x = hint(); if (x) x.remove(); }, 4000);
          document.addEventListener('pointerdown', () => { const x = hint(); if (x) x.remove(); }, { once: true, capture: true });
        }
      } else if (d.playing) {
        const h = hint(); if (h) h.remove();
        const bt = document.getElementById('lv3Note'); if (bt) bt.classList.remove('breath');
      }
    });
  }
}
function renderTop() {
  const s = load();
  const box = $('#lv3Cur'); if (!box) return;
  const prev = _lastWallet;
  const show = ['voucher', 'ticket', 'credit'];
  box.innerHTML = show.map(k => {
    const c = CURRENCIES.find(x => x.k === k);
    return `<span class="cslot" data-slot="${k}" title="${c.name}">${money(k)}<b data-val="${k}">${fmt(s.wallet[k])}</b></span>`;
  }).join('') + `<button class="cplus" data-act="curDrawer" aria-label="全部货币" title="全部 5 种货币">＋</button>`;
  if (prev) {
    CURRENCIES.forEach(c => {
      if (prev[c.k] !== s.wallet[c.k]) {
        const el = box.querySelector('[data-val="' + c.k + '"]');
        if (el) rollNumber(el, prev[c.k], s.wallet[c.k]);
      }
    });
  }
  _lastWallet = Object.assign({}, s.wallet);
  const mailDot = hasMailRedDot(s);
  const signDot = s.checkin.lastDate !== dateKey();
  const giftDot = giftClaimableCount(s) > 0;
  const setOn = (id, on) => { const e = $('#' + id); if (e) e.classList.toggle('on', !!on); };
  setOn('mailDot', mailDot); setOn('taskDot', hasTaskClaimable(s));
  const gb = $('#giftBadge'); if (gb) { gb.classList.toggle('on', giftDot); gb.textContent = giftDot ? '可领' : ''; }
  const gc = giftClaimableCount(s);
  const setT = (id, t) => { const e = $('#' + id); if (e) e.textContent = t; };
  setT('giftSub', gc > 0 ? '可领 ' + gc + ' 项' : '报到礼进行中');
  setT('mailSub', hasMailRedDot(s) ? '有未读邮件' : '暂无新信');
  const mi0 = memberInfo();
  setT('memberSub', 'Lv.' + mi0.lv + ' · ' + mi0.title);
  const sb = $('#signBadge'); if (sb) { sb.classList.toggle('on', signDot); sb.textContent = signDot ? '今日' : ''; }
  const tm = $('#tabMailDot'); if (tm) tm.classList.toggle('on', mailDot);
  setOn('tabTaskDot', hasTaskClaimable(s));
  if (UI.curOpen) renderCurPop();
  try { maybeHeroGuide(); } catch (e) {}
}
function renderCurPop() {
  const pop = $('#curPop'); if (!pop) return;
  const s = load();
  const linkOf = { voucher: ['recharge', '模拟充值'], ticket: ['tasks', '做任务'], credit: ['tasks', '做任务'], star: ['rank', '荣耀榜'], chalk: ['events', '签到'] };
  pop.innerHTML = `<div class="cp-h"><b>全部货币</b><span>共 5 种 · 纯本地虚拟</span></div>` + CURRENCIES.map(c => {
    const l = linkOf[c.k];
    return `<div class="cprow" data-cur="${c.k}">${money(c.k)}<div class="cpn"><b>${c.name}</b><span>${c.desc}</span></div><span class="cpv">${fmt(s.wallet[c.k])}</span><button class="cpl" data-act="curGo" data-to="${l[0]}">${l[1]} ›</button></div>`;
  }).join('');
}
function toggleCurPop(force) {
  UI.curOpen = force === undefined ? !UI.curOpen : !!force;
  const pop = $('#curPop'); if (!pop) return;
  pop.classList.toggle('on', UI.curOpen);
  if (UI.curOpen) renderCurPop();
}
function closeCurPop() { if (UI.curOpen) { UI.curOpen = false; const p = $('#curPop'); if (p) p.classList.remove('on'); } }
function seasonLeftDays() { return seasonInfo().remainDays; }
function renderLobby() {
  const s = load();
  const mini = !!UI.sideMini;
  const side = document.querySelector('.lv3'); if (side) side.classList.toggle('side-mini', mini);
  const left = $('#lv3Left');
  if (left) left.innerHTML = LEFT.map(e =>
    `<button class="lv3-ent entry-cell${e.main ? ' main' : ''}" data-act="${e.act}" data-id="${e.id}"${e.to ? ` data-to="${e.to}"` : ''} aria-label="${e.name}" title="${e.name} · ${e.sub || ''}">` +
    `${ic(e.ico)}${e.rdot ? `<i class="rdot" id="${e.rdot}"></i>` : ''}` +
    `<span class="lbl"><b>${e.name}</b><em id="${e.id}Sub">${e.sub || ''}</em></span>` +
    `<span class="tail">${e.tag ? `<span class="etag etag-lim">${e.tag}</span>` : ''}${e.badge ? `<span class="badge" id="${e.badge}"></span>` : ''}</span></button>`).join('')
    + `<button class="lv3-collapse" type="button" data-act="sideToggle" aria-label="${mini ? '展开侧栏' : '收起侧栏'}">${mini ? '展开 ›' : '收起 ‹'}</button>`
    + '<div class="lv3-linfo" id="lv3LInfo"></div>';
  const right = $('#lv3Right');
  if (right) right.innerHTML = RIGHT.map(e =>
    `<button class="lv3-rent entry-cell" data-act="${e.act}" data-id="${e.id}"${e.to ? ` data-to="${e.to}"` : ''} aria-label="${e.name}" title="${e.name} · ${e.sub || ''}">` +
    `${ic(e.ico)}<span class="lbl"><b>${e.name}</b><em id="${e.id}Sub">${e.sub || ''}</em></span><span class="tail"></span></button>`).join('')
    + `<button class="lv3-morelink" type="button" data-act="nav" data-to="more">更多入口 ›</button>`
    + '<div class="lv3-rinfo" id="lv3RInfo"></div>';
  const modes = $('#lv3Modes');
  if (modes) {
    modes.innerHTML = MODES.map(m => m.dropdown
      ? `<button class="lv3-mode drop${UI.pveMenu ? ' on' : ''}" data-act="pveMenu">${m.name}</button>`
      : `<button class="lv3-mode${s.mode === m.key ? ' on' : ''}" data-act="mode" data-mode="${m.key}">${m.name}</button>`).join('')
      + (UI.pveMenu ? `<div class="pv-drop">
          ${[['pveMap', 'book', '学期闯关', '主线推图 · 12 关'], ['pveRogue', 'hourglass', '自习室试炼', 'Roguelike 爬塔'],
             ['pveBio', 'hero', '学伴列传', '角色关卡 · 掉学灵材料'], ['pveEvent', 'lantern', '校园活动场', '轮替限时 · 积分兑换']]
            .map(([k, i, t, d]) => `<button class="pv-di" data-act="${k}">${ic(i)}<span><b>${t}</b><em>${d}</em></span></button>`).join('')}
          <button class="pv-di all" data-act="pveHub"><span><b>全部玩法 ›</b><em>含社团乱斗等 5 个 PVE 模块</em></span></button>
        </div>` : '');
  }
  const tabs = $('#lv3Tabs');
  if (tabs) {
    const cur = currentRoute();
    tabs.innerHTML = TABS.map(t => {
      const on = t.key === 'lobby' ? !cur : (t.routes || []).includes(cur);
      return `<button class="lv3-tab${on ? ' on' : ''}" data-act="${t.act || 'nav'}" data-tab="${t.key}"${t.to ? ` data-to="${t.to}"` : ''}>${svg(t.ico)}<span>${t.name}</span>${t.key === 'more' ? '<i class="tdot" id="tabTaskDot"></i>' : ''}</button>`;
    }).join('');
  }
  const promo = $('#lv3Promo');
  if (promo) {
    const g = giftClaimableCount(s);
    promo.innerHTML = `<div class="lpromo" data-act="gift"><span class="i n v16-gift"><img src="assets/ui_visual/items/item_gift_box_1.webp" alt=""></span>
      <div class="tx"><b>新生报到礼进行中</b><span>三日卷轴奖励 · 第 7 日签到得奖学金 · 全勤宝箱</span></div>
      <span class="lnk">${g > 0 ? '可领 ' + g + ' 份' : '查看福利'}<i>›</i></span></div>`;
  }
  const strip = $('#lv3Strip');
  if (strip && window.CC && CC.cycle && CC.cycle.lobbyChips) {
    strip.innerHTML = CC.cycle.lobbyChips();
  } else if (strip) {
    const d = s.daily || {};
    const battles = s.stats.battles || 0, wins = s.stats.wins || 0;
    const wr = battles ? Math.round(wins / battles * 100) : 0;
    strip.innerHTML = [
      { i: 'trophy', t: '段位', v: s.checkin.streak >= 7 ? '学期之星' : '新生' },
      { i: 'scroll', t: '招新进度', v: ((s.spirit && s.spirit.pity) || 0) + ' / 100' },
      { i: 'wish', t: '胜率', v: wr + '%', hint: wr === 0 ? '去练习场打 1 局' : '' },
    ].map(x => `<span class="lchip">${svg(x.i)}<em style="font-style:normal">${x.t}</em> <b>${x.v}</b>${x.hint ? `<i class="wrh">${x.hint}</i>` : ''}</span>`).join('');
  }
  const mi = memberInfo();
  const lv = $('#lv3Lv'); if (lv) lv.textContent = '学籍 Lv.' + mi.lv;
  const lvt = $('#lv3LvTitle'); if (lvt) lvt.textContent = mi.title;
  const ava = $('.lv3-ava'); if (ava) ava.className = 'lv3-ava ' + memberFrameCls(mi.lv);
  const gbar = $('#lv3Growth');
  if (gbar) gbar.innerHTML = growthBlock(mi, 'dark');
  const rank = $('#lv3Rank'); if (rank) rank.textContent = s.checkin.streak >= 7 ? '学期之星' : '新生';
  const chat = $('#lv3Chat'); if (chat) chat.textContent = '';
  renderInfoCards();
  renderTop();
  updateSlides();
}
function syncShowcase() {
  const slide = document.querySelector('#lv3Center .lv3-slide[data-slide="2"]'); if (!slide) return;
  const sc = window.CC && CC.spirit && CC.spirit.showcase ? CC.spirit.showcase() : null;
  if (!sc) return;
  const img = slide.querySelector('.lv3-hero'); if (img) img.src = sc.img;
  const art = slide.querySelector('.lv3-art'); if (art) art.innerHTML = `<span>${esc(sc.name)} · ${sc.rating} 评级</span>`;
  const flags = slide.querySelector('.lv3-flag'); if (flags) flags.innerHTML = `<span class="tag">学灵展示</span><span class="tag">${esc(sc.name)} · Lv.${sc.lv}</span>`;
}
function updateSlides() {
  const s = load();
  $$('#lv3Center .lv3-slide').forEach(el => el.classList.toggle('on', +el.dataset.slide === s.slide));
  $$('#lv3Dots i').forEach(el => el.classList.toggle('on', +el.dataset.d === s.slide));
  syncShowcase();
}
function goBattle(mode) {
  if (mode === 'room') { toast('开房间即将开放，先选其他模式吧'); return; }
  if (mode === 'pve') { nav('pve', {}); return; }
  window.location.href = 'index.html?mode=' + encodeURIComponent(mode) + '&from=lobby-v3';
}
function initEmber() {
  const box = $('#lv3Ember'); if (!box) return;
  let h = '';
  for (let i = 0; i < 18; i++) {
    const l = (2 + Math.random() * 96).toFixed(1), d = (Math.random() * 9).toFixed(1), du = (8 + Math.random() * 7).toFixed(1), sz = (0.45 + Math.random() * 0.9).toFixed(2);
    h += `<i style="left:${l}cqw;animation-delay:-${d}s;animation-duration:${du}s;width:${sz}cqh;height:${sz}cqh"></i>`;
  }
  box.innerHTML = h;
}

/* ============================================================
 * 公共渲染小件
 * ============================================================ */
function head(o) {
  return `<header class="pg-hd"><button class="pg-back" data-act="back" aria-label="返回">${svg('back')}</button>
    <div class="pg-t"><h1>${o.t}</h1>${o.s ? `<span class="pg-sub">${o.s}</span>` : ''}</div>
    <div class="pg-r">${o.r || ''}</div></header>`;
}
function pgTabs(items, cur, act) {
  return `<div class="pg-tabs">${items.map(t => `<button class="pg-tab${t.k === cur ? ' on' : ''}" data-act="${act}" data-tab="${t.k}">${t.n}</button>`).join('')}</div>`;
}
function pgChips(items, cur, act) {
  return `<div class="pg-chips">${items.map(t => `<button class="chip${t.k === cur ? ' on' : ''}" data-act="${act}" data-f="${t.k}">${t.n}</button>`).join('')}</div>`;
}
function qb(q) { return `<span class="qb q-${qCls(q)}">${q}</span>`; }
function prog(p, need) {
  const pct = need ? Math.min(100, Math.round(p / need * 100)) : 0;
  return `<div class="progwrap"><div class="prog"><i style="width:${pct}%"></i></div><span class="pv">${p} / ${need}</span></div>`;
}
function emptyBox(icoName, title, desc, btnText, act, attrs = '') {
  return `<div class="empty"><span class="eb">${svg(icoName)}</span><b>${title}</b><span>${desc}</span>${btnText ? `<button class="btn p" data-act="${act}" ${attrs}>${btnText}</button>` : ''}</div>`;
}
/* v19 统一大厂化空状态卡：深色磨砂 + 暗金细边 + 主题徽章/插画 + 状态与预期文案 */
function emptyCard(o) {
  return `<div class="v19-empty-card${o.cls ? ' ' + o.cls : ''}"${o.hint ? ` data-hint="${o.hint}"` : ''}>
    <span class="vec-art">${o.img ? `<img src="${o.img}" alt="">` : svg(o.ico || 'mail')}</span>
    <div class="vec-tx"><b>${o.t}${o.tag ? `<em class="vec-tag">${o.tag}</em>` : ''}</b><span class="vec-d">${o.d}</span></div>
  </div>`;
}
function rewardIcons(types) { return types.map(k => `<span class="rw">${['voucher', 'ticket', 'credit', 'star', 'chalk'].includes(k) ? money(k) : svg(k)}</span>`).join(''); }
function balOf(k, v) { return `<span class="bal">${money(k)}<b>${fmt(v)}</b></span>`; }

/* ============================================================
 * 业务数据（数值与 v6 完全一致，零改动）
 * ============================================================ */
const GIFT_DAYS = [
  { d: 1, rewards: [{ type: 'hero', name: '常胜卡', amount: 1 }, { type: 'voucher', amount: 200 }] },
  { d: 2, rewards: [{ type: 'cardback', name: '卡背', amount: 1 }, { type: 'ticket', amount: 1000 }] },
  { d: 3, rewards: [{ type: 'pickC', name: 'C 级学灵自选券', amount: 1 }] },
];
/* 模拟充值统一免责标注（所有入口引用） */
const STD_NOTATION = '游戏内虚拟模拟充值，不涉及任何真实货币交易';
const TIERS = [
  { amount: 60, bonus: 0 }, { amount: 300, bonus: 10 }, { amount: 680, bonus: 20 },
  { amount: 1280, bonus: 30 }, { amount: 3280, bonus: 40 }, { amount: 6480, bonus: 50 },
];
const CUM = [
  { need: 600, name: '改名卡', type: 'renamecard', amount: 1, extra: [{ type: 'pickB', amount: 1 }] },
  { need: 3000, name: '头像框', type: 'avatarframe', amount: 1, extra: [{ type: 'pickA', amount: 1 }] },
  { need: 6800, name: '抽卡券', type: 'recruitcard', amount: 5, extra: [{ type: 'spiritShardS', amount: 80 }, { type: 'stoneL', amount: 3 }] },
  { need: 15000, name: '表情包', type: 'emoji', amount: 3, extra: [{ type: 'pickS', amount: 1 }] },
  { need: 30000, name: '专属印记', type: 'mark', amount: 1, extra: [{ type: 'spiritShardS', amount: 100 }] },
];
const EX_ITEMS = [
  { id: 'ex1', name: '粉笔 ×1', type: 'chalk', amount: 1, need: 60, ico: 'chalk' },
  { id: 'ex2', name: '开学礼包 ×1', type: 'giftpack', amount: 1, need: 200, ico: 'gift' },
];
const DAILY_TASKS = [
  { id: 'd1', name: '完成 1 场对局', ev: 'battle', need: 1, type: 'ticket', amount: 100 },
  { id: 'd2', name: '打出 1 张妙计', ev: 'trick', need: 1, type: 'ticket', amount: 80 },
  { id: 'd3', name: '赢得 1 局', ev: 'win', need: 1, type: 'ticket', amount: 120 },
  { id: 'd4', name: '送出 1 次打气', ev: 'cheer', need: 1, type: 'credit', amount: 30 },
  { id: 'd5', name: '使用 1 次道具', ev: 'item', need: 1, type: 'credit', amount: 30 },
];
const TASK_ICO = { battle: 'cards', trick: 'scroll', win: 'trophy', cheer: 'chat', item: 'bagitem' };
const ACHS = [
  { id: 'a1', name: '累计赢得 5 场对局', need: 5, get: (s) => s.stats.wins, type: 'voucher', amount: 100, extra: 'avatarframe' },
  { id: 'a2', name: '累计登录 7 天', need: 7, get: (s) => s.stats.loginDays, type: 'voucher', amount: 200 },
  { id: 'a3', name: '收集 3 位学伴', need: 3, get: (s) => s.collection.length, type: 'voucher', amount: 150 },
];
const CHECKIN = [
  { d: 1, type: 'ticket', amount: 100 }, { d: 2, type: 'credit', amount: 100 }, { d: 3, type: 'ticket', amount: 150 },
  { d: 4, type: 'chalk', amount: 2 }, { d: 5, type: 'credit', amount: 200 }, { d: 6, type: 'star', amount: 10 },
  { d: 7, type: 'voucher', amount: 100 },
];
const CHECKIN_D7_EXTRA = { type: 'pickD', amount: 1 };
const HEROES = [
  { k: 'cs', n: '常胜', t: '全能型', im: 'assets/v6/char_changsheng.jpg', q: '精英' },
  { k: 'zy', n: '林胜', t: '学生会长', im: 'assets/v6/char_linsheng.jpg', q: '稀有' },
  { k: 'zy2', n: '周律', t: '音乐社长', im: 'assets/v6/char_zhoulyu.jpg', q: '稀有' },
  { k: 'sq', n: '孙明', t: '学生会顾问', im: 'assets/v6/char_sunming.jpg', q: '稀有' },
  { k: 'lv', n: '吕强', t: '校霸', im: 'assets/v6/char_lvqiang.jpg', q: '普通' },
  { k: 'chen', n: '陈班', t: '班长', im: 'assets/v6/char_chenban.jpg', q: '普通' },
  { k: 'xuke', n: '许可', t: '学习委员', im: 'assets/v6/char_xuke.jpg', q: '普通' },
  { k: 'zhaop', n: '赵跑', t: '体育委员', im: 'assets/v6/char_zhaopao.jpg', q: '普通' },
  { k: 'fangb', n: '方播', t: '广播站长', im: 'assets/v6/char_fangbo.jpg', q: '普通' },
  { k: 'wus', n: '吴婶', t: '食堂阿姨', im: 'assets/v6/char_wushen.jpg', q: '普通' },
  { k: 'shuj', n: '舒静', t: '图书管理员', im: 'assets/v6/char_shujing.jpg', q: '普通' },
  { k: 'baix', n: '白校', t: '校医', im: 'assets/v6/char_baixiao.jpg', q: '稀有' },
  { k: 'guanyu', n: '秦武', t: '武道社长', im: 'assets/char_lizhi/cc_fine_guanyu.jpg', q: '稀有' },
  { k: 'zhangfei', n: '郝勇', t: '篮球社长', im: 'assets/char_lizhi/cc_fine_zhangfei.jpg', q: '稀有' },
  { k: 'machao', n: '骆风', t: '田径队长', im: 'assets/char_lizhi/cc_fine_machao.jpg', q: '稀有' },
  { k: 'huangzhong', n: '程远', t: '射箭社长', im: 'assets/char_lizhi/cc_fine_huangzhong.jpg', q: '稀有' },
  { k: 'caocao', n: '苏正仁', t: '校长', im: 'assets/char_lizhi/cc_fine_caocao.jpg', q: '稀有' },
  { k: 'simayi', n: '陈铁面', t: '教导主任', im: 'assets/char_lizhi/cc_fine_simayi.jpg', q: '稀有' },
  { k: 'xiahoudun', n: '夏侯壮', t: '体育委员', im: 'assets/char_lizhi/cc_fine_xiahoudun.jpg', q: '稀有' },
  { k: 'zhangliao', n: '张锐', t: '疾风队长', im: 'assets/char_lizhi/cc_fine_zhangliao.jpg', q: '稀有' },
  { k: 'xuzhu', n: '许铁面', t: '纪律委员', im: 'assets/char_lizhi/cc_fine_xuzhu.jpg', q: '稀有' },
  { k: 'guojia', n: '郭奇才', t: '谋略学神', im: 'assets/char_lizhi/cc_fine_guojia.jpg', q: '稀有' },
  { k: 'ganning', n: '甘风', t: '游侠校草', im: 'assets/char_lizhi/cc_fine_ganning.jpg', q: '稀有' },
  { k: 'lvmeng', n: '吕书虫', t: '图书委员', im: 'assets/char_lizhi/cc_fine_lvmeng.jpg', q: '稀有' },
];
/* U-19 新增 7 位学伴：前 5 位沿用招募，7 位校园角色可用学分解锁 */
const HERO_UNLOCK = Object.assign({ chen: 600, xuke: 800, zhaop: 600, fangb: 900, wus: 900, shuj: 1000, baix: 1200, caocao: 1200, simayi: 1000, xiahoudun: 900, zhangliao: 700, xuzhu: 800, guojia: 1000, ganning: 1100, lvmeng: 900 }, (window.CC_CONFIG && window.CC_CONFIG.heroUnlock) || {});
const HERO_INFO = {
  cs: { hp: 4, role: '全能型 · 前排', rec: '练习场 / 经典场', vo: { login: '常胜来了，今天先冲哪一科？', start: '先手，就是我的底气。', sk: '先声夺人——这局我先讲。', win: '赢了，收工。' }, skills: [
    { n: '先声', d: '出牌阶段首次打出妙计时，摸一张牌，本回合手牌上限 +1。' }, { n: '定心', d: '回合结束时若体力不低于上限，额外获得 1 学分。' }] },
  zy: { hp: 3, role: '学生会长 · 辅助', rec: '排位赛 / 社团战', vo: { login: '会长巡视完毕，一切正常。', start: '会还没开完，先别走。', sk: '会务安排——都听我调度。', win: '散会，各回各班。' }, skills: [
    { n: '会务', d: '每轮首次进入自己的回合时，可观看牌堆顶一张牌并决定是否打出。' }, { n: '统筹', d: '其他角色出牌时，每轮可为其补一张手牌。' }] },
  zy2: { hp: 3, role: '音乐社长 · 妙计', rec: '学分场', vo: { login: '今天想听什么调？', start: '再来一首，就散场。', sk: '和声起——都跟着我。', win: '谢幕，鼓掌。' }, skills: [
    { n: '和声', d: '打出一张妙计时，可额外指定一名目标。' }, { n: '安可', d: '回合结束时，若本回合未受伤则摸一张牌。' }] },
  sq: { hp: 3, role: '学生会顾问 · 控制', rec: '排位赛', vo: { login: '校规第三条，念给你听。', start: '规矩先说清楚。', sk: '判读——先看你的底牌。', win: '按规矩办的，赢了。' }, skills: [
    { n: '判读', d: '其他角色出牌后，可猜测其牌名；猜中则摸一张牌。' }, { n: '规矩', d: '每轮限一次，令一名角色本回合不能使用装备牌。' }] },
  lv: { hp: 4, role: '校霸 · 强攻', rec: '练习场', vo: { login: '站好了，别动。', start: '这局，我不讲道理。', sk: '罚站——去后墙站着。', win: '服不服？' }, skills: [
    { n: '罚站', d: '出牌阶段可弃置一名角色的一张手牌。' }, { n: '硬撑', d: '体力不大于 1 时，受到的伤害 -1。' }] },
  chen: { hp: 3, role: '班长 · 辅助', rec: '经典场', vo: { login: '全班都到了，就差你。', start: '点名——所有人应一声。', sk: '收作业——一个都别漏。', win: '齐了，放学。' }, skills: [
    { n: '点名', d: '回合开始时展示一名对手一张手牌，若为装备牌则你摸一张。' }, { n: '收作业', d: '每轮结束时，若本回合有角色弃牌，你可摸一张牌。' }] },
  xuke: { hp: 3, role: '学习委员 · 检索', rec: '排位赛', vo: { login: '重点我划好了，背吧。', start: '先借我笔记看一眼。', sk: '划重点——这三张牌有用。', win: '押中了。' }, skills: [
    { n: '借笔记', d: '出牌阶段限一次，观看牌堆顶三张，取一张加入手牌。' }, { n: '划重点', d: '你使用的第二张牌不计入本回合出牌次数。' }] },
  zhaop: { hp: 4, role: '体育委员 · 强攻', rec: '练习场', vo: { login: '预备——跑！', start: '起跑就落后，别怪我。', sk: '冲刺——追不上了。', win: '第一个撞线。' }, skills: [
    { n: '起跑', d: '你的首个回合可额外使用一张牌。' }, { n: '冲刺', d: '体力不大于 2 时，你造成的伤害 +1。' }] },
  fangb: { hp: 3, role: '广播站长 · 控制', rec: '学分场', vo: { login: '现在插播一条通知。', start: '试音：一、二、三。', sk: '静音——先听我说。', win: '广播结束，谢谢收听。' }, skills: [
    { n: '插播', d: '每轮限一次，令一名角色本回合不能使用锦囊牌。' }, { n: '静音', d: '其他角色使用锦囊时，你可弃一张牌令其无效。' }] },
  wus: { hp: 3, role: '食堂阿姨 · 恢复', rec: '练习场', vo: { login: '孩子，多打一勺。', start: '先吃饱，再打。', sk: '加菜——补点体力。', win: '吃完了，碗放这儿。' }, skills: [
    { n: '加菜', d: '回合结束时，你可令一名受伤角色回复一点体力。' }, { n: '留汤', d: '你的手牌上限 +1。' }] },
  shuj: { hp: 3, role: '图书管理员 · 防御', rec: '排位赛', vo: { login: '这本书，你还没还。', start: '安静，这里是图书馆。', sk: '查重——这张牌不算。', win: '借出去了，记得还。' }, skills: [
    { n: '查重', d: '每轮限一次，取消一张对你使用的重复牌名。' }, { n: '续借', d: '你使用的装备牌可回到手牌。' }] },
  baix: { hp: 3, role: '校医 · 恢复', rec: '经典场', vo: { login: '张嘴，啊——', start: '先量个体温。', sk: '假条——这回合免一次。', win: '好了，可以回去了。' }, skills: [
    { n: '量体温', d: '回合开始时，可查看一名角色的体力并摸一张牌。' }, { n: '开假条', d: '濒死时，每局一次，将体力回复至 1。' }] },

  guanyu: { hp: 4, role: '均衡 · 武道社长', rec: '练习场 / 经典场', vo: { login: '武道社长·秦武前来报到，今天一起加油。', start: '预备——开局！', sk: '武道社秦武，前来讨教！', win: '这一局，拿下。' }, skills: [{ n: '武艺', d: '你可以将一张暖色牌当做〖攻击〗使用或打出。' }, { n: '队列', d: '出牌阶段限一次，你可以展示一张手牌：若为冷色牌，你摸一张牌，否则本回合手牌上限+1。' }] },
  zhangfei: { hp: 4, role: '均衡 · 篮球社长', rec: '练习场 / 经典场', vo: { login: '篮球社长·郝勇前来报到，今天一起加油。', start: '预备——开局！', sk: '篮球社郝勇，运球突破！', win: '这一局，拿下。' }, skills: [{ n: '连击', d: '锁定技，出牌阶段，你使用〖攻击〗没有数量限制。' }, { n: '笔记', d: '出牌阶段限一次，你可以展示一张手牌：若为暖色牌，你摸一张牌，否则本回合手牌上限+1。' }] },
  machao: { hp: 4, role: '均衡 · 田径队长', rec: '练习场 / 经典场', vo: { login: '田径队长·骆风前来报到，今天一起加油。', start: '预备——开局！', sk: '田径队长·骆风，看好了！', win: '这一局，拿下。' }, skills: [{ n: '明理', d: '锁定技，你计算与其他角色的距离时-1。' }, { n: '弘毅', d: '当你使用〖攻击〗指定目标后，你可以进行裁定。若结果为暖色，则此〖攻击〗不可被闪避。' }] },
  huangzhong: { hp: 4, role: '均衡 · 射箭社长', rec: '练习场 / 经典场', vo: { login: '射箭社长·程远前来报到，今天一起加油。', start: '预备——开局！', sk: '十环命中！', win: '这一局，拿下。' }, skills: [{ n: '烈弓', d: '当你使用〖攻击〗时，若目标的手牌数大于等于你的体力值，或小于等于你的攻击范围，你可令此〖攻击〗不能被响应。' }, { n: '晨读', d: '出牌阶段限一次，你可以展示一张手牌：若为冷色牌，你摸一张牌，否则本回合手牌上限+1。' }] },
  caocao: { hp: 3, role: '均衡 · 校长', rec: '排位赛 / 经典场', vo: { login: '校长·苏正仁前来报到，今天一起加油。', start: '预备——开局！', sk: '宁可我多刷十套卷，不可一套卷为难我。', win: '这一局，拿下。' }, skills: [{ n: '笃诚', d: '当你受到伤害后，你可以获得对你造成伤害的牌。' }, { n: '自强', d: '班长技，当你需要使用或打出一张〖闪避〗时，你可以令其他同阵营同学选择是否打出一张〖闪避〗。若有角色响应，则你视为使用或打出了一张〖闪避〗。' }] },
  simayi: { hp: 3, role: '均衡 · 教导主任', rec: '排位赛 / 经典场', vo: { login: '教导主任·陈铁面前来报到，今天一起加油。', start: '预备——开局！', sk: '操场欠的圈，早晚要还的。', win: '这一局，拿下。' }, skills: [{ n: '慎思', d: '当你受到伤害后，你可以获得伤害来源的一张牌。' }, { n: '威仪', d: '一名角色的裁定牌生效前，你可以打出一张手牌代替之。' }] },
  xiahoudun: { hp: 4, role: '均衡 · 体育委员', rec: '练习场 / 赋分场', vo: { login: '体育委员·夏侯壮前来报到，今天一起加油。', start: '预备——开局！', sk: '是谁在走廊喧哗！', win: '这一局，拿下。' }, skills: [{ n: '奋进', d: '当你受到伤害后，你可以裁定。若结果不为♥，则伤害来源须弃置两张手牌，否则其受到来自你的1点伤害。' }, { n: '错题', d: '出牌阶段限一次，你可以展示一张手牌：若为暖色牌，你摸一张牌，否则本回合手牌上限+1。' }] },
  zhangliao: { hp: 3, role: '均衡 · 疾风队长', rec: '排位赛 / 经典场', vo: { login: '疾风队长·张锐前来报到，今天一起加油。', start: '预备——开局！', sk: '哼，没想到吧！', win: '这一局，拿下。' }, skills: [{ n: '果敢', d: '摸牌阶段，你可以改为获得至多两名其他角色的各一张手牌。' }, { n: '广播', d: '出牌阶段限一次，你可以展示一张手牌：若为冷色牌，你摸一张牌，否则本回合手牌上限+1。' }] },
  xuzhu: { hp: 4, role: '均衡 · 纪律委员', rec: '练习场 / 赋分场', vo: { login: '纪律委员·许铁面前来报到，今天一起加油。', start: '预备——开局！', sk: '冲！', win: '这一局，拿下。' }, skills: [{ n: '博学', d: '摸牌阶段，你可以少摸一张牌。若如此做，当你本轮次内使用〖攻击〗或〖学业对决〗造成伤害时，此伤害+1。' }, { n: '值日', d: '出牌阶段限一次，你可以展示一张手牌：若为暖色牌，你摸一张牌，否则本回合手牌上限+1。' }] },
  guojia: { hp: 3, role: '均衡 · 谋略学神', rec: '排位赛 / 经典场', vo: { login: '谋略学神·郭奇才前来报到，今天一起加油。', start: '预备——开局！', sk: '罢了罢了。', win: '这一局，拿下。' }, skills: [{ n: '审问', d: '当你的裁定牌生效后，你可以获得之。' }, { n: '明理', d: '当你受到1点伤害后，你可以观看牌堆顶的两张牌，然后将其分配给任意角色。' }] },
  ganning: { hp: 3, role: '均衡 · 游侠校草', rec: '排位赛 / 经典场', vo: { login: '游侠校草·甘风前来报到，今天一起加油。', start: '预备——开局！', sk: '接招吧！', win: '这一局，拿下。' }, skills: [{ n: '疾行', d: '你可以将一张冷色牌当做〖抽走笔记〗使用。' }, { n: '队列', d: '出牌阶段限一次，你可以展示一张手牌：若为冷色牌，你摸一张牌，否则本回合手牌上限+1。' }] },
  lvmeng: { hp: 3, role: '均衡 · 图书委员', rec: '经典场 / 排位赛', vo: { login: '图书委员·吕书虫前来报到，今天一起加油。', start: '预备——开局！', sk: '不是不报，时候未到！', win: '这一局，拿下。' }, skills: [{ n: '辩才', d: '弃牌阶段开始时，若你于本轮次的出牌阶段内没有使用或打出过〖攻击〗，则你可以跳过此阶段。' }, { n: '笔记', d: '出牌阶段限一次，你可以展示一张手牌：若为暖色牌，你摸一张牌，否则本回合手牌上限+1。' }] },
};
const SHOP = [
  { id: 's1', name: '卡背 · 学园夜色', type: 'cardback', amount: 1, price: 300, q: '稀有', ico: 'cardback' },
  { id: 's2', name: '头像框 · 学霸专属', type: 'avatarframe', amount: 1, price: 500, q: '稀有', ico: 'avatarframe' },
  { id: 's3', name: '改名卡', type: 'renamecard', amount: 1, price: 500, q: '普通', ico: 'renamecard' },
  { id: 's4', name: '表情 · 加油', type: 'emoji', amount: 1, price: 120, q: '普通', ico: 'emoji' },
  { id: 's5', name: '粉笔 ×5', type: 'chalk', amount: 5, price: 40, q: '普通', ico: 'chalk' },
];
const SHOP_CAT = { s1: '外观', s2: '外观', s4: '外观', s3: '道具', s5: '道具' };
const DECOR_KEYS = ['cardback', 'avatarframe', 'emoji', 'mark'];
const ITEM_META = {
  hero: { name: '学伴卡', desc: '可直接解锁一位学伴，收入学伴图鉴。', q: 'gold', ico: 'hero' },
  cardback: { name: '卡背', desc: '对局中手牌背面的装饰，装备后全局生效。', q: 'purple', ico: 'cardback' },
  avatarframe: { name: '头像框', desc: '大厅头像外框装饰，装备后全局生效。', q: 'purple', ico: 'avatarframe' },
  emoji: { name: '表情包', desc: '对局内互动表情，装备后可在牌桌发送。', q: 'blue', ico: 'emoji' },
  renamecard: { name: '改名卡', desc: '修改大厅昵称的道具卡。', q: 'blue', ico: 'renamecard' },
  recruitcard: { name: '抽卡券', desc: '招募学伴时抵扣奖学金。', q: 'gold', ico: 'recruitcard' },
  mark: { name: '专属印记', desc: '个人资料页专属徽记。', q: 'gold', ico: 'mark' },
  giftpack: { name: '开学礼包', desc: '内含多种开学补给，打开后可获得随机奖励。', q: 'gold', ico: 'giftpack' },
  ap: { name: '学术点', desc: '学阶推进点数，对局、任务与收集均可获得。', q: 'gold', ico: 'medal' },
  lingyun: { name: '学能', desc: '学灵升级材料，对局胜利与聚学斋产出。', q: 'blue', ico: 'orb' },
  evoStone: { name: '升学推荐信', desc: '学灵升学材料，PVE 首通与活动获得。', q: 'purple', ico: 'chest' },
  transmute: { name: '跳级申请表', desc: '学灵跳级材料，成功可提升品质一档。', q: 'gold', ico: 'wishstar' },
  invokeTicket: { name: '招新报名表', desc: '招新台招募学灵的凭证。', q: 'gold', ico: 'recruitcard' },
  spiritShard: { name: '学灵碎片', desc: '重复学灵转化而来，用于学灵进阶。', q: 'purple', ico: 'mark' },
  spiritShardA: { name: '学灵碎片·A', desc: 'A 级学灵碎片，150 片自选合成。', q: 'gold', ico: 'mark' },
  spiritShardB: { name: '学灵碎片·B', desc: 'B/C/D 级学灵碎片，用于自选合成。', q: 'blue', ico: 'mark' },
  spiritShardS: { name: '学灵碎片·S', desc: 'S 级学灵碎片，200 片自选合成。', q: 'gold', ico: 'mark' },
  pickD: { name: 'D 级自选券', desc: '自选 1 只 D 级学灵入学。', q: 'blue', ico: 'hero' },
  pickC: { name: 'C 级自选券', desc: '自选 1 只 C 级学灵入学。', q: 'blue', ico: 'hero' },
  pickB: { name: 'B 级自选券', desc: '自选 1 只 B 级学灵入学。', q: 'purple', ico: 'hero' },
  pickA: { name: 'A 级自选券', desc: '自选 1 只 A 级学灵入学。', q: 'gold', ico: 'hero' },
  pickS: { name: 'S 级自选券', desc: '自选 1 只 S 级学灵入学。', q: 'gold', ico: 'hero' },
  luckyBag: { name: '校园福袋', desc: '鼓起勇气打开，有惊喜。', q: 'gold', ico: 'gift' },
  stoneC: { name: '学能卡·小', desc: '使用后学能 +250。', q: 'blue', ico: 'orb' },
  stoneR: { name: '学能卡·中', desc: '使用后学能 +1000。', q: 'purple', ico: 'orb' },
  stoneL: { name: '学能卡·大', desc: '使用后学能 +5000。', q: 'gold', ico: 'orb' },
  hourglass: { name: '课间十分钟', desc: '研学加速 2 小时 / 个。', q: 'blue', ico: 'clock' },
  paper: { name: '宣纸', desc: '工坊制笔材料。', q: 'blue', ico: 'scroll' },
  cloth: { name: '云锦', desc: '工坊制袍材料。', q: 'blue', ico: 'robe' },
  inkstone: { name: '砚石', desc: '工坊制砚材料。', q: 'blue', ico: 'ink' },
};

/* ---------- 邮箱数据 ---------- */
const EXP_30D = 30 * 24 * 3600 * 1000;
function mailExpired(m) { return !!(m.expiresAt && Date.now() > m.expiresAt); }
function mailClaimable(m) { return !m.deletedAt && !m.claimedAt && m.attachments && m.attachments.length && !mailExpired(m); }
function hasMailRedDot(s = load()) { return s.mails.some(m => !m.deletedAt && (!m.readAt || mailClaimable(m))); }
export function addMail(m) {
  const s = load();
  const mail = Object.assign({ id: 'm' + Date.now() + Math.floor(Math.random() * 999), sender: '校务处', title: '系统信件', body: '', attachments: [], readAt: null, claimedAt: null, expiresAt: 0, deletedAt: null }, m);
  s.mails.push(mail); save(s); renderTop();
  return mail;
}
function ensureNewbieMail(s) {
  if (s.newPlayer) return s;
  s.newPlayer = true;
  if (!s.mails.some(m => m.id === 'newbie')) {
    s.mails.push({ id: 'newbie', sender: '校务处', title: '新生入学礼包',
      body: '欢迎来到校园杀！这是你的入学启动资金，好好利用～\n\n邮箱奖学金已控制在 1 万以内；更多奖学金与资源可通过每日任务、活动中心、对局与 PVE 闯关获得。',
      attachments: [{ type: 'voucher', amount: 10000 }, { type: 'ticket', amount: 2000 }, { type: 'chalk', amount: 10 }],
      readAt: null, claimedAt: null, expiresAt: 0, deletedAt: null, ts: TimeBase.now(), starred: false });
  }
  save(s);
  return s;
}
function mailState(m) {
  if (m.claimedAt) return { k: 'claimed', txt: '已领取' };
  if (mailExpired(m)) return { k: 'expired', txt: '已过期' };
  if (!m.readAt) return { k: 'unread', txt: '未读 · 可领取' };
  return { k: 'read', txt: '可领取' };
}
function mailListOf(s) {
  return s.mails.filter(m => !m.deletedAt).sort((a, b) => {
    const ca = mailClaimable(a) ? 0 : 1, cb = mailClaimable(b) ? 0 : 1;
    if (ca !== cb) return ca - cb;
    return (b.ts || 0) - (a.ts || 0);
  });
}
/* ---------- v19 邮箱：时间 / 过期倒计时 / 品质 / 奖励弹窗工具 ---------- */
function mailTime(ts) {
  const t = ts || TimeBase.now();
  const d = new Date(t), p = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
}
function mailExpiryText(m) {
  if (m.claimedAt) return '已领取';
  if (mailExpired(m)) return '已过期';
  if (!m.expiresAt) return '永久有效';
  const days = Math.max(0, Math.ceil((m.expiresAt - TimeBase.now()) / 86400000));
  return days + '天后过期';
}
function mailDeletable(m) { return !!m.readAt && !m.deletedAt; }
const ITEM_VIS = {
  voucher: 'item_jiangxuejin.webp', ticket: 'item_xuequan.webp', credit: 'item_xuefen.webp', star: 'item_xuexing.webp', chalk: 'item_fenbi.webp',
  coupon: 'item_dijiaquan.webp', spiritShard: 'item_spirit_shard_s.webp', spiritShardA: 'item_spirit_shard_s.webp', spiritShardS: 'item_spirit_shard_s.webp',
  lingyun: 'item_xueneng_m.webp', transmute: 'item_rename_card.webp', evoStone: 'item_exclusive_mark.webp', invokeTicket: 'item_draw_ticket.webp',
  renamecard: 'item_rename_card.webp', mark: 'item_exclusive_mark.webp', recruitcard: 'item_draw_ticket.webp', avatarframe: 'item_exclusive_mark.webp',
  pickD: 'item_draw_ticket.webp', pickC: 'item_draw_ticket.webp', pickB: 'item_draw_ticket.webp', pickA: 'item_draw_ticket.webp', pickS: 'item_draw_ticket.webp',
  luckyBag: 'item_gift_box_2.webp', stoneC: 'item_xueneng_s.webp', stoneR: 'item_xueneng_m.webp', stoneL: 'item_xueneng_l.webp',
  hourglass: 'item_spirit_shard_s.webp', gift: 'item_gift_box_1.webp', hero: 'item_draw_ticket.webp', cardback: 'item_draw_ticket.webp',
};
function itemImg(type) { return 'assets/ui_visual/items/' + (ITEM_VIS[type] || 'item_gift_box_1.webp'); }
function itemQ(type) {
  if (['voucher', 'star', 'coupon', 'pickA', 'pickS', 'luckyBag', 'mark', 'evoStone', 'stoneL', 'transmute'].includes(type)) return 'gold';
  if (['ticket', 'credit', 'spiritShard', 'spiritShardA', 'spiritShardS', 'lingyun', 'invokeTicket', 'recruitcard', 'renamecard', 'stoneR', 'avatarframe'].includes(type)) return 'purple';
  return 'blue';
}
function itemStars(type) { const q = itemQ(type); return q === 'gold' ? 5 : (q === 'purple' ? 4 : 3); }
function rewardPush(arr, type, amount, name) {
  const nm = name || curName(type), key = type + '|' + nm;
  const hit = arr.find(x => x.key === key);
  if (hit) hit.amount += amount; else arr.push({ key, type, amount, name: nm });
}
/* v19 领取奖励弹窗（对标「获得 / 邮件附件」）：汇总展示、点击空白或任意区域关闭 */
function mailRewardModal(items) {
  if (!items || !items.length) return;
  const cards = items.map(it => {
    const q = itemQ(it.type), stars = itemStars(it.type);
    return `<div class="mrw-card q-${q}">
      <span class="mrw-art"><img src="${itemImg(it.type)}" alt=""></span>
      <span class="mrw-starbar">${'★'.repeat(stars)}<i>${'★'.repeat(5 - stars)}</i></span>
      <b class="mrw-amt">×${fmt(it.amount)}</b>
      <span class="mrw-name">${esc(it.name)}</span>
    </div>`;
  }).join('');
  modal(`<div class="mrw" data-act="rewardClose">
    <div class="mrw-hd"><i></i><span class="mrw-sp">✦</span><h2>获得</h2><span class="mrw-sp">✦</span><i></i></div>
    <div class="mrw-sub">邮件附件</div>
    <div class="mrw-grid${items.length > 4 ? ' many' : ''}">${cards}</div>
    <div class="mrw-tip">点击空白区域继续</div>
  </div>`, 'mail-rw-ov');
}
function giftClaimableCount(s = load()) {
  let n = 0;
  for (const g of GIFT_DAYS) {
    if (s.gift.claimed.includes(g.d)) continue;
    if (g.d > 1 && !s.gift.claimed.includes(g.d - 1)) break;
    n++;
  }
  return n;
}

/* ============================================================
 * L1 学伴图鉴（筛选 + 搜索 + 卡墙 + 空态；未获得=灰化图+锁）
 * ============================================================ */
function vHeroes() {
  const s = load();
  const own = (h) => s.collection.includes(h.k) || h.k === 'cs';
  const f = UI.heroF, q = (UI.heroQ || '').trim();
  let list = HEROES.filter(h => (f === 'own' ? own(h) : f === 'none' ? !own(h) : true) && (!q || h.n.includes(q) || h.t.includes(q)));
  if (f === 'all') {
    const hr = (h) => own(h) ? 0 : (HERO_UNLOCK[h.k] ? 2 : 1);
    list = list.map((h, i) => ({ h, i })).sort((a, b) => (hr(a.h) - hr(b.h)) || (a.i - b.i)).map(x => x.h);
  }
  const cnt = HEROES.filter(own).length;
  const cards = list.map(h => {
    const o = own(h);
    const d = HERO_INFO[h.k] || HERO_INFO.cs || {};
    const seg = String(d.role || '均衡').split('·').map(x => x.trim()).filter(Boolean);
    const role = (seg[1] && seg[1] !== h.t) ? seg[1] : (seg[0] || '均衡');
    const stars = h.q === '精英' ? 3 : (h.q === '稀有' ? 2 : 1);
    const badgeTxt = o ? '已拥有' : (HERO_UNLOCK[h.k] ? HERO_UNLOCK[h.k] + ' 学分解锁' : '可招募');
    return `<button class="hcard qf-${qCls(h.q)}${o ? ' owned' : ' unowned'}" data-act="heroOpen" data-k="${h.k}">
      <div class="hc-im"><img src="${h.im}" alt="${h.n}">${o ? '' : `<span class="hc-lock" title="未获得">${svg('lock')}</span>`}<span class="hc-badge ${o ? 'own' : 'no'}">${o ? '已拥有' : badgeTxt}</span><span class="hc-star" aria-label="星级 ${stars}">${'★'.repeat(stars)}</span><span class="hc-role">${role}</span></div>${qb(h.q)}
      <div class="hc-nm"><b>${h.n}</b><span>${h.t} · ${role}</span></div></button>`;
  }).join('');
  const body = list.length ? `<div class="hgrid">${cards}</div>` : emptyBox('cards', '没有符合条件的学伴', '换个筛选条件，或去招生办招募新的学伴', '重置筛选', 'heroReset');
  const filters = pgChips([{ k: 'all', n: '全部' }, { k: 'own', n: '已拥有' }, { k: 'none', n: '未获得' }], f, 'heroF')
    + `<label class="pg-search">${svg('search')}<input id="heroQ" placeholder="搜索学伴名称" value="${esc(q)}" autocomplete="off"></label>`;
  return head({ t: '学伴', s: `已收录 ${cnt}/${HEROES.length} · 已拥有优先排序`, r: balOf('voucher', s.wallet.voucher) })
    + `<div class="pg-filters">${filters}</div><div class="pg-body">${body}</div>`;
}

/* L2 学伴档案：左 45% 立绘 + 右 55% 信息（单主按钮） */
function vHero(k) {
  const h = HEROES.find(x => x.k === k) || HEROES[0];
  const s = load();
  const o = s.collection.includes(h.k) || h.k === 'cs';
  const d = HERO_INFO[h.k] || HERO_INFO.cs;
  const picked = s.heroPick === h.k;
  const cta = o
    ? `<button class="btn ${picked ? 'p is-off' : 'pri'}" data-act="heroPick" data-k="${h.k}">${picked ? '当前出战学伴' : '设为出战'}</button>`
    : (HERO_UNLOCK[h.k]
      ? `<button class="btn pri" data-act="heroUnlock" data-k="${h.k}">学分解锁 · ${HERO_UNLOCK[h.k]}</button>`
      : `<button class="btn pri" data-act="nav" data-to="admissions" data-t="recruit">前往招募</button>`);
  return head({ t: '学伴档案', s: `${h.n} · ${h.q}` })
    + `<div class="pg-body row"><div class="hdet">
      <div class="c hdet-l${o ? '' : ' grayframe'}">
        <div class="hdet-badges"><span>${h.q}</span><span>${h.t}</span><span>${o ? '已拥有' : '未获得'}</span>${(window.CC && CC.cycle && CC.cycle.limitedTag) ? CC.cycle.limitedTag('hero', h.k) : ''}</div>${qb(h.q)}${o ? '' : `<span class="hdet-lock">${svg('lock')}未获得</span>`}
        <img class="${o ? '' : 'gray'}" src="${h.im}" alt="${h.n}">
      </div>
      <div class="hdet-r">
        <div class="hdet-name"><h2>${h.n}</h2><span class="pill">${h.t}</span><span class="pill">${h.q}</span><span class="pill ${o ? 'ok' : 'no'}">${o ? '已拥有' : (HERO_UNLOCK[h.k] ? '未获得 · 学分商店解锁' : '未获得 · 招募获取')}</span></div>
        <div class="c hdet-attrs">
          <div><span>体力</span><b>${'<i class="bead"></i>'.repeat(d.hp)} ${d.hp}</b></div>
          <div><span>定位</span><b>${d.role}</b></div>
          <div><span>推荐模式</span><b>${d.rec}</b></div>
        </div>
        <div class="sect-t">技能（${d.skills.length}）</div>
        ${d.skills.map(sk => `<div class="c skill"><span class="sk-ic">${sk.n[0]}</span><div><b>${sk.n}</b><p>${sk.d}</p></div></div>`).join('')}
        ${d.vo ? `<div class="sect-t">台词（4）</div><div class="c herovo">${[['login', '登录'], ['start', '开局'], ['sk', '技能'], ['win', '胜利']].map(([kk, lb]) => `<button class="hv" type="button" data-act="heroSay" data-t="${esc(d.vo[kk])}" data-c="hero_${h.k}_${kk}" title="点击试听"><span class="hvb">${lb}</span><span>「${d.vo[kk]}」</span><span class="hvs">🔊</span></button>`).join('')}</div>` : ''}
        <div class="c acc">${ic('recruit', 'sq')}<div><b>获取途径</b><p>${o ? '已收录图鉴，重复获得将转化为学分与学券。' : (HERO_UNLOCK[h.k] ? '学分商店解锁：消耗 ' + HERO_UNLOCK[h.k] + ' 学分即可收录（也可在招生办招募中获得）。' : '十连招募必出精英「常胜」；稀有学伴可在招生办招募中获得。')}</p></div></div>
      </div>
    </div></div><div class="pg-foot">${cta}</div>`;
}

/* ============================================================
 * L1 开学福利（5 页签：新生报到 / 七日签到 / 每日任务 / 学阶奖励 / 福利兑换）
 * 新生报到按 M1 三段式奖励轴：条件任务段 → 积分累计段 → 兑换商店段
 * ============================================================ */
function vBenefit(t) {
  UI.benefitT = t = t || UI.benefitT || 'gift';
  const s = load();
  const tabs = pgTabs([{ k: 'gift', n: '新生报到' }, { k: 'sign', n: '七日签到' }, { k: 'task', n: '每日任务' }, { k: 'level', n: '段位奖励' }, { k: 'ex', n: '福利兑换' }], t, 'benefitTab');
  let body = '', foot = '';
  if (t === 'gift') {
    const claimed = s.gift.claimed;
    const days = GIFT_DAYS.map(g => {
      const got = claimed.includes(g.d);
      const locked = g.d > 1 && !claimed.includes(g.d - 1) && !got;
      const rw = g.rewards.map(r => `<span class="rw">${r.type === 'hero' ? svg('hero') : (['voucher', 'ticket', 'credit', 'star', 'chalk'].includes(r.type) ? money(r.type) : svg(r.type))}${r.name || curName(r.type)}×${r.amount}</span>`).join('');
      return `<div class="c drow"><span class="dno">第${g.d}日</span><div class="drew">${rw}</div>
        <button class="btn sm ${got ? 'p is-off' : (locked ? 'p is-off' : 'p rd')}" data-act="giftDay" data-d="${g.d}">${got ? '已领取' : (locked ? '未解锁' : '领取')}</button></div>`;
    }).join('');
    const nodes = GIFT_DAYS.map((g, i) => {
      const done = claimed.includes(g.d);
      const nm = g.rewards.map(r => (r.name || curName(r.type)) + '×' + r.amount).join(' + ');
      return `<div class="anode${done ? ' done' : ''}"><i class="nd">${done ? '✓' : i + 1}</i><b>${g.d} 日节点</b><span>${nm}</span></div>`;
    }).join('');
    const ex = `<div class="exgrid">${EX_ITEMS.map((it, i) => `<div class="c exrow"><span class="exi">${ic(it.ico, 'plain')}</span>
      <b>${it.name}</b><span class="cost">${money('ticket')}${it.need}</span>
      <button class="btn sm p" data-act="exchange" data-i="${i}">兑换</button></div>`).join('')}</div>`;
    const bd = `<div class="benefit">
      <div class="c bleft"><div class="hdet-badges"><span>精英</span><span>全能型</span><span>新生报到</span></div>${qb('精英')}<img src="assets/v6/char_changsheng.jpg" alt="常胜"></div>
      <div class="bright">
        <div class="axis-seg"><div class="seg-h"><b>① 条件任务段</b><span>逐日解锁 · 已领 ${claimed.length} / 3</span></div>${days}</div>
        <div class="axis-seg"><div class="seg-h"><b>② 积分累计段</b><span>每领一日 +1 节点进度</span></div>
          <div class="axis">${nodes}</div>${prog(claimed.length, 3)}</div>
        <div class="axis-seg"><div class="seg-h"><b>③ 兑换商店段</b><span>用学券兑换补给</span></div>${ex}</div>
      </div></div>`;
    body = `<div class="pg-body row">${bd}</div>`;
    foot = `<button class="btn p" data-act="giftTry">前往试用</button><button class="btn pri" data-act="nav" data-to="recharge">立即充值</button><span class="note" style="display:block;margin-top:.6cqh;text-align:center">${STD_NOTATION}</span>`;
  } else if (t === 'sign') {
    body = `<div class="pg-body">${signBlock(s)}</div>`;
    foot = `<button class="btn ${checkinDoneToday(s) ? 'p is-off' : 'pri'}" data-act="checkinClaim">${checkinDoneToday(s) ? '今日已签到' : '立即签到'}</button>`;
  } else if (t === 'task') {
    body = `<div class="pg-body">${bonusAndTasks(s, true)}</div>`;
    foot = `<button class="btn p" data-act="nav" data-to="tasks">查看全部任务与成就</button>`;
  } else if (t === 'level') {
    const lv = 1 + Math.floor((s.stats.battles || 0) / 3);
    const star = s.wallet.star || 0;
    const tiers = [
      { n: '新生', need: 0, rw: '学券 ×200 · 粉笔 ×2', d: '完成 3 场对局' },
      { n: '学霸', need: 100, rw: '奖学金 ×100 · 头像框', d: '累计 100 学星' },
      { n: '学期之星', need: 300, rw: '专属印记 · 奖学金 ×300', d: '累计 300 学星' },
    ];
    const rows = tiers.map((x, i) => `<div class="c tierrow${star >= x.need && (i === 0 || star < (tiers[i + 1] ? tiers[i + 1].need : 1e9)) ? ' now' : ''}">
      <span class="tm">${svg(i === 2 ? 'trophy' : 'medal')}</span>
      <div class="tmid"><b>${x.n} ${star >= x.need ? '<span class="pill ok">已达成</span>' : ''}</b><span>${x.d} · 奖励 ${x.rw}</span>${prog(Math.min(star, x.need || star || 1), x.need || (star || 1))}</div></div>`).join('');
    body = `<div class="pg-body"><div class="c desc-card">当前段位 <b>${star >= 300 ? '学期之星' : (star >= 100 ? '学霸' : '新生')}</b> · 学星 <b>${fmt(star)}</b> · 对局等级 <b>Lv.${lv}</b>。段位由排位赛积累的学星决定，达到即可领取对应奖励。</div>${rows}</div>`;
    foot = `<button class="btn pri" data-act="play" data-mode="rank">去排位赛</button>`;
  } else {
    const ex = `<div class="exgrid">${EX_ITEMS.map((it, i) => `<div class="c exrow"><span class="exi">${ic(it.ico, 'plain')}</span>
      <div class="mid"><b>${it.name}</b><span>${it.type === 'giftpack' ? '开学补给' : '体力补给'}</span></div>
      <span class="cost">${money('ticket')}${it.need}</span>
      <button class="btn sm p" data-act="exchange" data-i="${i}">兑换</button></div>`).join('')}</div>`;
    body = `<div class="pg-body"><div class="c desc-card">当前 <b>学券 ${fmt(s.wallet.ticket)}</b>。福利兑换仅消耗日常获得的学券，不影响奖学金与每日上限；兑换前会二次确认消耗、获得与剩余余额。</div>${ex}</div>`;
  }
  return head({ t: '开学福利', s: '新生报到 · 七日签到 · 每日任务', r: balOf('ticket', s.wallet.ticket) }) + tabs + body + (foot ? `<div class="pg-foot">${foot}</div>` : '');
}

/* ============================================================
 * L1 模拟充值（6 档 3×2 + 二次确认 + 0.6s loading + 结果 + 累计福利节点）
 * ============================================================ */
function vRecharge() {
  const s = load();
  const first = !s.firstRechargeDone;
  const tiers = TIERS.map(t => {
    const withB = Math.round(t.amount * (1 + t.bonus / 100));
    const got = first ? withB * 2 : withB;
    const rec = t.amount === 680;
    return `<div class="c tier${first ? ' first' : ''}${rec ? ' rec' : ''}">${first ? '<span class="corner">首次双倍</span>' : ''}${rec ? '<span class="rec-tag">推荐</span>' : ''}
      <div class="t-amt">${money('voucher')}<b>${fmt(t.amount)}</b></div>
      <div class="t-sub">${t.bonus ? '赠 ' + t.bonus + '%' : '基础档'} · 实到 ${fmt(got)}</div>
      <button class="btn p sm" data-act="rechargeTier" data-amt="${t.amount}">选择此档</button></div>`;
  }).join('');
  const CUM_IMG = { renamecard: 'item_rename_card.webp', avatarframe: 'item_exclusive_mark.webp', recruitcard: 'item_draw_ticket.webp', emoji: 'item_xuexing.webp', mark: 'item_exclusive_mark.webp' };
  const cum = CUM.map((c, i) => {
    const got = s.cumClaimed.includes(i), ok = s.totalRecharged >= c.need;
    const ex = (c.extra || []).map(x => curName(x.type) + '×' + x.amount).join(' + ');
    return `<div class="cnode${got ? ' done' : (ok ? ' reach' : '')}"><img src="assets/ui_visual/items/${CUM_IMG[c.type] || 'item_gift_box_1.webp'}" alt=""><b>${c.name}×${c.amount}</b>${ex ? `<span class="cex">含 ${ex}</span>` : ''}<span>累计 ${fmt(c.need)}</span>
      <button class="btn ${got ? 'p is-off' : 'p'}" data-act="cumClaim" data-i="${i}">${got ? '已领' : (ok ? '领取' : '未达成')}</button></div>`;
  }).join('');
  const ticks = CUM.map(c => `<i class="tick${s.totalRecharged >= c.need ? ' hit' : ''}" style="left:${Math.min(99.6, c.need / 30000 * 100).toFixed(1)}%"></i>`).join('');
  const body = `<div class="pg-body">
    <div class="note" style="text-align:left"><b>游戏内虚拟模拟充值，不涉及任何真实货币交易；无真实支付通道、无广告、无真实内购</b>。无真实金额、无付费通道、无订单；到账数字仅保存在本机浏览器。</div>
    <div class="rech-tiers">${tiers}</div>
    <div class="c cum-panel"><div class="cum-h"><b>累计福利</b><span>累计到账 <b>${fmt(s.totalRecharged)}</b></span></div>
      <div class="progwrap"><div class="prog cum-prog"><i style="width:${Math.min(100, s.totalRecharged / 30000 * 100).toFixed(1)}%"></i>${ticks}</div><span class="pv">${fmt(s.totalRecharged)} / 30,000</span></div>
      <div class="cum-axis">${cum}</div></div>
    <div class="note">首次模拟充值自动点亮「特权卡」三项新生特权，并领取新生报到礼第 1 日奖励。</div>
  </div>`;
  return head({ t: '模拟充值', s: '选择档位 → 二次确认 → 到账', r: `<span class="bal">${money('voucher')}<b data-bal>${fmt(s.wallet.voucher)}</b></span>` }) + body;
}

/* ============================================================
 * L1 邮箱（筛选 + 左列表右详情 + 封蜡印章 + 附件大卡 + 一键领取）
 * ============================================================ */
function vMail() {
  const s = load();
  const all = mailListOf(s);
  const unread = all.filter(m => !m.readAt).length, claimable = all.filter(mailClaimable).length;
  const f = UI.mailF;
  let list = f === 'claim' ? all.filter(mailClaimable) : (f === 'unread' ? all.filter(m => !m.readAt) : all);
  const filters = pgChips([{ k: 'all', n: '全部' }, { k: 'claim', n: '可领取' }, { k: 'unread', n: '未读' }], f, 'mailF');
  const top = `<header class="vm-top">
    <span class="vm-ico">${svg('mail')}</span>
    <div class="vm-head"><h1>邮箱</h1><span class="vm-sub">领取后不会重复到账 · 未读 ${unread} · 可领 ${claimable}</span></div>
    <div class="vm-r">
      <button class="vm-boxbtn" data-act="mailBox">${svg('chest')}<span>邮件珍藏盒</span></button>
      <span class="vm-count">邮件数 <b>${all.length}</b>/1000</span>
      <button class="vm-help" data-act="mailHelp" aria-label="邮箱说明">?</button>
      <button class="vm-close" data-act="back" aria-label="关闭邮箱">${svg('close')}</button>
    </div></header>`;
  if (!all.length) {
    return `<div class="v19-mail" data-mail="1">${top}<div class="vm-empty">
      <span class="vme-art">${svg('mail')}<i></i></span>
      <b>暂无新邮件</b><span>新的校园通知会第一时间送到这里；完成每日任务、活动与对局也能获得奖励</span>
      <div class="vme-sub">所有奖励已领取后，这里也会安静下来</div>
      <button class="btn p" data-act="nav" data-to="tasks">去每日任务</button>
    </div></div>`;
  }
  const delN = all.filter(mailDeletable).length;
  const selObj = list.find(m => m.id === UI.mailSel) || list.find(m => m.id === _mailSel) || list[0];
  const selId = selObj ? selObj.id : '';
  let leftInner;
  if (!list.length) {
    leftInner = `<div class="vm-list-empty">${svg('mail')}<b>这个筛选下没有邮件</b><span>切回「全部」查看其他信件</span><button class="vm-pill" data-act="mailF" data-f="all">查看全部</button></div>`;
  } else {
    const cards = list.map(m => {
      const unread = !m.readAt, star = !!m.starred, on = m.id === selId;
      const first = (m.attachments || [])[0];
      const ico = first ? itemImg(first.type) : 'assets/ui_visual/items/item_gift_box_1.webp';
      const q = first ? itemQ(first.type) : 'gold';
      const expTxt = mailExpiryText(m);
      const expCls = m.claimedAt ? ' got' : (mailExpired(m) ? ' exp' : (m.expiresAt ? ' due' : ' perm'));
      return `<div class="c mcard vm-card${on ? ' on' : ''}${unread ? ' unread' : ''}${star ? ' starred' : ''}" data-act="mailOpen" data-id="${m.id}" role="button" tabindex="0">
        <span class="menv v19-att q-${q}"><img src="${ico}" alt=""><i class="seal"></i>${unread ? '<em class="menew">新</em>' : ''}</span>
        <div class="mmid">
          <b class="vm-ttl">${esc(m.title)}</b>
          <span class="vm-from"><i class="vm-person">${svg('hero')}</i>${esc(m.sender)}</span>
          <span class="vm-exp ${expCls}">${expTxt}</span>
        </div>
        <span class="vm-star${star ? ' on' : ''}" data-act="mailStar" data-id="${m.id}" role="button" aria-label="${star ? '取消收藏' : '收藏邮件'}">${star ? '★' : '☆'}</span>
      </div>`;
    }).join('');
    leftInner = `<div class="mlist vm-list">${cards}</div>`;
  }
  let detail = '';
  const m = selObj;
  if (!m) {
    detail = `<div class="c mdetail vm-detail vm-none"><span class="vmn-art">${svg('mail')}</span><b>请选择左侧邮件</b><span>查看正文与附件奖励</span></div>`;
  } else {
    const exp = mailExpired(m) && !m.claimedAt, can = mailClaimable(m);
    const atts = (m.attachments || []).map(a => {
      const isCp = a.type === 'coupon' && !!a.face;
      const nm = isCp ? '抵价券' : curName(a.type);
      const qty = isCp ? '满' + a.min + '减' + a.face : '×' + fmt(a.amount);
      const q = itemQ(a.type), st = itemStars(a.type);
      const dim = !!(m.claimedAt || exp);
      return `<div class="attc v19-attc q-${q}${dim ? ' exp' : ''}">
        <span class="att-art"><img src="${itemImg(a.type)}" alt=""></span>
        <span class="att-stars">${'★'.repeat(st)}</span>
        <b>${esc(nm)}</b>
        <span class="att-qty">${qty}</span>
        ${m.claimedAt ? '<em class="att-got">已领取</em>' : (exp ? '<em class="att-got">已过期</em>' : '')}
      </div>`;
    }).join('');
    const stateTxt = m.claimedAt ? '已领取' : (exp ? '已过期' : (m.readAt ? '可领取' : '未读 · 可领取'));
    detail = `<div class="c mdetail vm-detail">
      <div class="vm-dhead"><h2 class="md-ttl">${esc(m.title)}</h2><span class="vm-deco"><i></i><em>✦</em><i></i></span></div>
      <div class="md-meta vm-meta"><span><i class="vm-person">${svg('hero')}</i>发件人：${esc(m.sender)}；时间：${mailTime(m.ts)}</span></div>
      <div class="md-body vm-body">${esc(m.body || '（无正文）')}</div>
      <div class="attlbl vm-attlbl">附件${atts ? '' : ' · 无'}</div>
      <div class="attgrid vm-atts">${atts || '<span class="note vm-noatt">该邮件没有附件</span>'}</div>
      <div class="vm-dfoot">
        <span class="vm-dstate">${stateTxt}${m.expiresAt ? ' · 有效期至 ' + new Date(m.expiresAt).toLocaleDateString('zh-CN') : ' · 永久有效'}</span>
        <span class="vm-dact">
          <button class="vm-fav${m.starred ? ' on' : ''}" data-act="mailStar" data-id="${m.id}" aria-label="收藏邮件">${svg('star')}</button>
          <button class="vm-claim${can ? '' : ' is-off'}" data-act="mailClaim" data-id="${m.id}"${can ? '' : ' disabled aria-disabled="true"'}>${m.claimedAt ? '已领取' : (exp ? '已过期' : ((m.attachments || []).length ? '领取' : '无附件'))}<i class="vm-arrow">${svg('down')}</i></button>
        </span>
      </div>
    </div>`;
  }
  const bar = `<div class="vm-bar">
    <button class="vm-pill${claimable ? '' : ' is-off'}" data-act="mailClaimAll"${claimable ? '' : ' disabled'}><i class="vp-ico">${svg('down')}</i><span>全部领取${claimable ? '（' + claimable + '）' : ''}</span></button>
    <button class="vm-pill trash${delN ? '' : ' is-off'}" data-act="mailDeleteRead"${delN ? '' : ' disabled'}><i class="vp-ico">${svg('trash')}</i><span>删除已读${delN ? '（' + delN + '）' : ''}</span></button>
  </div>`;
  return `<div class="v19-mail" data-mail="1" data-sel="${selId}">
    ${top}
    <div class="vm-main">
      <div class="vm-left">
        <div class="vm-chips">${filters}${all.length && !claimable ? `<span class="vm-allclaimed">${svg('check')}所有奖励已领取</span>` : ''}</div>
        ${leftInner}
        ${bar}
      </div>
      <div class="vm-rightcol">${detail}</div>
    </div>
  </div>`;
}

/* ============================================================
 * L1 任务（两页签 + 每日活跃宝箱 + 进度条 x/y + 灰态可点说明）
 * ============================================================ */
function bonusAndTasks(s, compact) {
  const allDone = DAILY_TASKS.every(x => s.daily.taskClaimed.includes(x.id));
  const bonus = `<div class="c bonus"><span class="bic">${svg('chest')}</span>
    <div class="tmid"><b>每日活跃宝箱</b><span class="note" style="color:var(--ink2)">完成全部 5 个每日任务自动发放 · 额外 奖学金 ×50（每日上限 50）</span></div>
    <span class="tval">${money('voucher')}50</span>
    <span class="mstamp ${s.daily.bonus ? 'claimed' : (allDone ? 'read' : 'expired')}">${s.daily.bonus ? '已领取' : (allDone ? '待发放' : '待完成')}</span></div>`;
  const rows = DAILY_TASKS.map(t => {
    const p = taskProgress(s, t), done = p >= t.need, claimed = s.daily.taskClaimed.includes(t.id);
    const txt = claimed ? '已领取' : (done ? '领取' : '未完成');
    return `<div class="c tcard"><span class="tic">${svg(TASK_ICO[t.ev] || 'task')}</span>
      <div class="tmid"><b>${t.name}</b>${prog(p, t.need)}</div>
      <span class="tval">${money(t.type)}${fmt(t.amount)}</span>
      <button class="btn sm ${claimed || !done ? 'p is-off' : 'p rd'}" data-act="taskClaim" data-id="${t.id}">${txt}</button></div>`;
  }).join('');
  return bonus + `<div class="trows">${rows}</div>`;
}
function vTasks(t) {
  UI.taskT = t = t || UI.taskT || 'daily';
  const s = load();
  const tabs = pgTabs([{ k: 'daily', n: '每日任务' }, { k: 'ach', n: '成就' }], t, 'taskTab');
  let body = '';
  if (t === 'daily') body = bonusAndTasks(s, false);
  else {
    body = `<div class="trows">${ACHS.map(a => {
      const got = !!s.granted['ach:' + a.id], ok = a.get(s) >= a.need, p = Math.min(a.get(s), a.need);
      return `<div class="c tcard"><span class="tic">${svg('medal')}</span>
        <div class="tmid"><b>${a.name}${a.extra ? ' <span class="pill">附带头像框</span>' : ''}</b>${prog(p, a.need)}</div>
        <span class="tval">${money(a.type)}${fmt(a.amount)}</span>
        <button class="btn sm ${got || !ok ? 'p is-off' : 'p rd'}" data-act="achClaim" data-id="${a.id}">${got ? '已领取' : (ok ? '领取' : '未达成')}</button></div>`;
    }).join('')}</div>`;
  }
  return head({ t: '任务', s: t === 'daily' ? '每日 0 点重置 · 全勤额外 奖学金 50' : '长期成就 · 达成即可领取' }) + tabs + `<div class="pg-body">${body}</div>`;
}

/* ============================================================
 * L1 活动中心（页签：活动 / 七日签到）
 * ============================================================ */
function signBlock(s) {
  const done = checkinDoneToday(s);
  const phase = ((s.checkin.streak || 0) % 7) || (s.checkin.streak ? 7 : 0);
  const cur = done ? (phase || 7) : (phase % 7) + 1;
  const CKIMG = { ticket: 'item_xuequan.webp', credit: 'item_xuefen.webp', chalk: 'item_rename_card.webp', star: 'item_xuexing.webp', voucher: 'item_jiangxuejin.webp', pickD: 'item_draw_ticket.webp' };
  const cells = CHECKIN.map((c, i) => {
    const got = done ? c.d <= cur : c.d < cur, today = !done && c.d === cur;
    const big = c.d === 5 || c.d === 7;
    const cn = (CURRENCIES.find(x => x.k === c.type) || {}).name || c.type;
    const img = 'assets/ui_visual/items/' + (CKIMG[c.type] || 'item_gift_box_1.webp');
    const exName = (ITEM_META[CHECKIN_D7_EXTRA.type] && ITEM_META[CHECKIN_D7_EXTRA.type].name) || '自选券';
    return `<div class="ck${got ? ' got' : ''}${today ? ' today' : ''}${c.d === 7 ? ' day7' : ''}${big ? ' ckbig' : ''}">
      <span class="d">第${c.d}天${big ? `<i class="ckbig-tag">${c.d === 7 ? '全勤大奖' : '阶段大奖'}</i>` : ''}</span>
      <span class="ckico"><img src="${img}" alt=""></span>
      <b class="ckn">${cn}<em>×${c.amount}</em></b>
      ${c.d === 7 ? `<span class="ckex"><img src="assets/ui_visual/items/item_draw_ticket.webp" alt=""><b>${exName}×${CHECKIN_D7_EXTRA.amount}</b></span>` : ''}
      <span class="ckst">${got ? '已领' : (today ? '今日可领' : '待签')}</span></div>`;
  }).join('');
  return `<div class="c calbar"><span class="note" style="color:var(--ink2)">本周期进度</span>${prog(cur, 7)}</div>
    <div class="cal">${cells}</div>
    <div class="c desc-card">连续签到 <b>${s.checkin.streak || 0}</b> 天 · 第 7 天必得 <b>奖学金 ×100</b> 与 <b>D 级自选券 ×1</b>。每日 0 点（本地）刷新，断签从第 1 天重新循环；签到奖励不占用对局奖学金上限。</div>`;
}
function vEvents(t) {
  UI.eventT = t = t || UI.eventT || 'act';
  const s = load();
  const tabs = pgTabs([{ k: 'act', n: '活动' }, { k: 'sign', n: '七日签到' }], t, 'eventTab');
  if (t === 'sign') {
    const done = checkinDoneToday(s);
    return head({ t: '活动中心', s: '七日签到 · 每日 0 点刷新' }) + tabs + `<div class="pg-body">${signBlock(s)}</div>
      <div class="pg-foot"><button class="btn ${done ? 'p is-off' : 'pri'}" data-act="checkinClaim">${done ? '今日已签到' : '立即签到'}</button></div>`;
  }
  const list = [
    { act: 'nav', to: 'benefit', title: '新生报到', desc: '三日卷轴奖励 · 新生特权', how: '每日领取 1 份新生卷轴', tip: '共 3 日，第 3 日额外赠入学礼包', cap: '永久开放', ban: '../../assets/v6/ban_pack.jpg', rew: ['voucher', 'ticket', 'gift'], p: s.gift.claimed.length, need: 3, btn: '去领取' },
    { act: 'nav', to: 'events', t: 'sign', title: '七日签到', desc: '连续签到第 7 天得奖学金', how: '每日 0 点后点击签到', tip: '断签后从第 1 天重新累计', cap: '每日 0 点刷新', ban: '../../assets/v6/ban_activity.jpg', rew: ['ticket', 'credit', 'voucher'], p: (s.checkin.streak || 0) % 7 || (s.checkin.streak ? 7 : 0), need: 7, btn: '去签到' },
    { soon: '筹备中', title: '限时礼包', desc: '开学季限定礼包 · 每日限购', how: '开放后每日可购 1 次', tip: '筹备中，开放时间见公告', cap: '限时活动', ban: '../../assets/v6/ban_shop.jpg', rew: ['voucher', 'gift', 'recruitcard'], p: 0, need: 10, btn: '即将开放' },
    { soon: '筹备中', title: '竞技场', desc: '三局两胜晋级赛，赢取段位奖', how: '三局两胜制，胜场累计晋级', tip: '休赛期，开放后可参赛', cap: '休赛期', ban: '../../assets/v6/ban_arena.jpg', rew: ['medal', 'star', 'trophy'], p: 0, need: 3, btn: '即将开放' },
  ];
  const cyEv = (window.CC && CC.cycle && CC.cycle.eventsHtml) ? CC.cycle.eventsHtml() : '';
  const cards = list.map(o => `<div class="c acard">
    <div class="ac-art" style="--ban:url('${o.ban}')"><span class="cap${o.cap === '休赛期' ? ' plateau' : ''}">${o.cap}</span>${o.soon ? `<div class="ac-mask">${svg('hourglass')}<b>未开放</b></div>` : ''}</div>
    <div class="ac-bd"><b>${o.title}</b><p>${o.desc}</p>
      <div class="ac-rows"><div><span>参与方式</span><b>${o.how}</b></div><div><span>说明</span><b>${o.tip}</b></div></div>
      <div class="ac-rew">${o.rew.map(r => ['voucher', 'ticket', 'credit', 'star', 'chalk'].includes(r) ? money(r) : svg(r)).join('')}</div>
      <div class="ac-prog">${prog(o.p, o.need)}</div>
      <button class="btn p sm${o.soon ? ' is-off' : ''}" data-act="${o.soon ? 'soonHint' : o.act}"${o.to ? ` data-to="${o.to}"` : ''}${o.t ? ` data-t="${o.t}"` : ''}>${o.btn}</button></div></div>`).join('');
  return head({ t: '活动中心', s: '赛季活动轮换 · 签到 / 任务 / 限时挑战' }) + tabs + `<div class="pg-body">${cyEv ? `<div class="cy-events">${cyEv}</div>` : ''}<div class="agrid" style="min-height:36cqh">${cards}</div></div>`;
}

/* ============================================================
 * L1 招生办（3 页签：学生招募 / 心愿墙 / 学分商店）
 * ============================================================ */
function couponChip() {
  const cy = window.CC && CC.cycle; if (!cy) return '';
  const st = cy.state(); const used = (st.daily && st.daily.couponUsed) || 0; const limit = (cy.config().coupon.dailyUseLimit || 2);
  return `<div class="c desc-card cy-cbar"><b>抵价券</b>：可用 ${cy.coupons().length} 张 · 今日已用 ${used}/${limit} · 单笔限 1 张不叠加（仅学分商店 / 学生招募可用）
    <button class="chip${UI.useCoupon ? ' on' : ''}" data-act="couponToggle">结算自动用券：${UI.useCoupon ? '开' : '关'}</button>
    <button class="btn p sm" data-act="nav" data-to="coupon">券包与规则</button></div>`;
}
function shopCard(it, s) {
  const own = (s.items[it.type] || 0) > 0;
  const isCur = CURRENCIES.some(c => c.k === it.type);
  const orig = Math.round(it.price * 1.2);
  const pic = it.id === 's1' ? `<img src="assets/v5/cardback.png" alt="">` : svg(it.ico);
  const equip = !!(s.equip && s.equip[it.type]);
  const btn = (own && !isCur)
    ? `<button class="btn sm p" data-act="equip" data-k="${it.type}">${equip ? '卸下' : '装备'}</button>`
    : `<button class="btn sm p rd" data-act="shopBuy" data-id="${it.id}">购买</button>`;
  const cpb = (UI.useCoupon && window.CC && CC.cycle) ? CC.cycle.bestCoupon('shop', it.price) : null;
  return `<div class="c sitem qf-${qCls(it.q)}">${qb(it.q)}${own && !isCur ? `<span class="stag">已拥有</span>` : ''}
    <div class="spic">${pic}</div><b>${it.name}</b>
    <span class="spr"><s>${orig}</s>${money('voucher')}${it.price}</span>${cpb ? `<em class="cy-cpd">券后 ${it.price - cpb.face}</em>` : ''}${btn}</div>`;
}
function vAdmissions(t, p = {}) {
  UI.admT = t = t || UI.admT || 'recruit';
  const s = load();
  const tabs = pgTabs([{ k: 'recruit', n: '学生招募' }, { k: 'wish', n: '心愿墙' }, { k: 'shop', n: '学分商店' }], t, 'admTab');
  const right = (t === 'shop') ? balOf('voucher', s.wallet.voucher) : balOf('voucher', s.wallet.voucher);
  const h = head({ t: '招生办', s: t === 'recruit' ? '单抽 160 · 十连 1600 · 十连必出精英' : (t === 'wish' ? '许愿池 · 心愿成真' : '用奖学金兑换装扮与道具'), r: right });
  if (t === 'recruit') {
    const log = (s.recruitLog || []).slice(-8).reverse();
    const logHtml = log.length ? log.map(l => `<div class="reclog"><img src="${l.im || 'assets/v6/char_changsheng.jpg'}" alt=""><b>${l.n}</b><em class="${qCls(l.q)}">${l.q}</em></div>`).join('')
      : `<span class="note" style="color:#7a7165;text-align:left">还没有抽取记录，快来试试手气。</span>`;
    const tenBest = (UI.useCoupon && window.CC && CC.cycle) ? CC.cycle.bestCoupon('recruit', 1600) : null;
    const body = `<div class="pg-body">${couponChip()}<div class="banner slim" style="--ban:url('../../assets/v6/ban_recruit.jpg')"><div class="bx"><b>新生招募季</b><span>十连必出精英「常胜」· 稀有学伴概率提升</span></div></div>
      <div class="rec-wrap">
        <div class="rec-show"><img src="assets/v5/cardback.png" alt="卡背"></div>
        <div class="rec-ops">
          <div class="cost-row"><div class="c cost-card"><span>单抽</span><b>${money('voucher')}奖学金 ×160</b></div><div class="c cost-card"><span>十连</span><b>${money('voucher')}奖学金 ×1600</b></div></div>
          <div class="c guard"><div>${svg('check')}十连招募必出 1 位精英学伴（常胜保底）</div><div>${svg('check')}重复学伴自动转化为学券与学分</div><div>${svg('check')}每次抽取前二次确认消耗、获得与余额</div></div>
          <div class="note" style="text-align:left;color:var(--warm2)">当前余额 ${fmt(s.wallet.voucher)} 奖学金；消耗硬通货前会二次确认。</div>
          <div class="rec-btns"><button class="btn p" data-act="recruit" data-n="1">单抽 · 160</button><button class="btn pri" data-act="recruit" data-n="10">十连 · ${tenBest ? '券后 ' + (1600 - tenBest.face) : '1600'}</button></div>
        </div>
        <div class="c side-panel rec-side"><div class="rh">抽取记录<span>最近 8 条</span></div>${logHtml}</div>
      </div></div>`;
    return h + tabs + body;
  }
  if (t === 'wish') {
    const cards = [
      { ico: 'wish', t: '许愿星', d: '心愿墙池专用代币' }, { ico: 'orb', t: '心愿墙宝珠', d: '十连心愿墙消耗' }, { ico: 'lantern', t: '福灯', d: '心愿墙累计奖励' },
    ].map(c => `<div class="c fcard"><span class="i sq">${svg(c.ico)}</span><b>${c.t}</b><span>${c.d}</span></div>`).join('');
    const body = `<div class="pg-body"><div class="banner slim" style="--ban:url('../../assets/v6/ban_wish.jpg')"><div class="bx"><b>心愿墙池</b><span>投下许愿星，兑取心仪奖励</span></div></div>
      <div class="fcards" style="grid-template-columns:repeat(3,1fr)">${cards}</div>
      <div class="c desc-card">心愿墙池可用许愿星兑换限定学伴与装扮；许愿星通过活动与每日任务获得，兑换记录永久保留。心愿墙将在后续版本上线，开放后将在此公布概率与奖池。</div>
      ${emptyCard({ img: 'assets/ui_visual/posters/poster_lucky_sign.webp', ico: 'wish', t: '心愿池筹备中', tag: '筹备中', d: '心愿墙将在后续版本上线；开放后可查看本期概率与奖励，并用许愿星兑换限定学伴与装扮，开放前不会产生任何消耗。' })}</div>
      <div class="pg-foot"><button class="btn p is-off" data-act="soonHint" data-hint="wish">即将开放</button></div>`;
    return h + tabs + body;
  }
  // 学分商店
  const cats = ['外观', '道具', '礼包'].map(c => `<button class="scat${UI.shopCat === c ? ' on' : ''}" data-act="shopCat" data-cat="${c}">${c}</button>`).join('');
  let main = '';
  if (UI.shopCat === '礼包') {
    const packs = [
      { t: '新生报到礼包', d: '三日卷轴奖励', st: (s.gift.claimed.length ? '已领 ' + s.gift.claimed.length + '/3' : '待领取'), ico: 'giftpack', act: 'nav', to: 'benefit', t2: 'gift', btn: '去看看' },
      { t: '累计福利礼包', d: '累计到账达标即领', st: (s.cumClaimed.length || 0) + '/5', ico: 'chest', act: 'nav', to: 'recharge', btn: '去看看' },
      { t: '学期月卡', d: '每日领取学券', st: (monthInfo(s).active ? '生效中' : '可开通'), ico: 'monthcard', act: 'nav', to: 'month', btn: '看详情' },
      { t: '招募礼包', d: '十连必出稀有', st: '常驻', ico: 'recruitcard', act: 'admTab', tab: 'recruit', btn: '去招募' },
    ];
    main = couponChip() + `<div class="pg-chips">${pgChips([{ k: 'all', n: '全部礼包' }], 'all', 'shopF')}</div>
      <div class="sgrid" style="grid-template-columns:repeat(4,1fr)">${packs.map(p => `<div class="c sitem qf-elite">${qb('精英')}<span class="stag">${p.st}</span>
        <div class="spic">${ic(p.ico, 'sq')}</div><b>${p.t}</b><span style="font-size:calc(1.3*var(--u));color:var(--ink2)">${p.d}</span>
        <button class="btn sm p" data-act="${p.act}"${p.to ? ` data-to="${p.to}"` : ''}${p.t2 ? ` data-t="${p.t2}"` : ''}${p.tab ? ` data-tab="${p.tab}"` : ''}>${p.btn}</button></div>`).join('')}</div>`;
  } else {
    let list = SHOP.filter(it => (SHOP_CAT[it.id] || '道具') === UI.shopCat);
    const ownN = list.filter(it => (s.items[it.type] || 0) > 0).length;
    if (UI.shopF === 'own') list = list.filter(it => (s.items[it.type] || 0) > 0);
    else list = [...list.filter(it => (s.items[it.type] || 0) <= 0), ...list.filter(it => (s.items[it.type] || 0) > 0)];
    const filters = pgChips([{ k: 'all', n: '全部' }, { k: 'own', n: '已拥有' }], UI.shopF, 'shopF')
      + `<span class="note" style="margin-left:auto">本类共 ${SHOP.filter(it => (SHOP_CAT[it.id] || '道具') === UI.shopCat).length} 件 · 已拥有 ${ownN} 件</span>`;
    main = couponChip() + `<div class="pg-filters">${filters}</div>` + (list.length
      ? `<div class="sgrid">${list.map(it => shopCard(it, s)).join('')}</div>`
      : emptyBox('shop', '这里还没有已拥有的商品', '先去「全部」里挑一件喜欢的吧', '查看全部', 'shopF', 'data-f="all"'));
  }
  const wrap = `${head({ t: '招生办', s: '学生招募 · 心愿墙 · 学分商店', r: right })}${tabs}<div class="pg-body row"><div class="shop-wrap"><div class="shop-cats">${cats}</div><div class="shop-main">${main}</div></div></div>`;
  return wrap;
}

/* ============================================================
 * L1 书包（5 货币 + 品质筛选 + 搜索 + 网格 + 详情 + 流水 + 空态）
 * ============================================================ */
function vBag() {
  const s = load();
  const allEntries = Object.entries(s.items).filter(([, v]) => v > 0);
  if (UI.bagK && !allEntries.some(([k]) => k === UI.bagK)) UI.bagK = null;
  if (!UI.bagK && allEntries.length) UI.bagK = allEntries[0][0];
  const q = (UI.bagQ || '').trim();
  let list = allEntries.filter(([k, v]) => {
    const m = ITEM_META[k] || { name: k, q: 'blue' };
    const qn = Q_OF[m.q] || '普通';
    if (UI.bagF !== 'all' && qn !== UI.bagF) return false;
    if (q && !(m.name || k).includes(q)) return false;
    return true;
  });
  const order = { 精英: 0, 稀有: 1, 普通: 2 };
  list = [...list].sort((a, b) => order[Q_OF[(ITEM_META[a[0]] || {}).q || 'blue']] - order[Q_OF[(ITEM_META[b[0]] || {}).q || 'blue']]);
  const curs = CURRENCIES.map(c => `<div class="c cur-card">${money(c.k)}<div><span>${c.name}</span><b>${fmt(s.wallet[c.k])}</b></div></div>`).join('');
  const items = list.map(([k, v]) => {
    const m = ITEM_META[k] || { name: k, desc: '道具', q: 'blue', ico: 'chest' };
    const qn = Q_OF[m.q] || '普通';
    return `<button class="bitem qf-${qCls(qn)}${k === UI.bagK ? ' sel' : ''}" data-act="bagSel" data-k="${k}">${qb(qn)}
      <span class="b-ic">${svg(m.ico)}</span><b>${m.name}</b><span>× ${v}</span></button>`;
  }).join('');
  const filters = pgChips([{ k: 'all', n: '全部' }, { k: '普通', n: '普通' }, { k: '稀有', n: '稀有' }, { k: '精英', n: '精英' }], UI.bagF, 'bagF')
    + `<label class="pg-search">${svg('search')}<input id="bagQ" placeholder="搜索道具" value="${esc(q)}" autocomplete="off"></label>`;
  let detail = '';
  const ck = UI.bagK && allEntries.find(([k]) => k === UI.bagK) ? UI.bagK : null;
  if (ck) {
    const m = ITEM_META[ck] || { name: ck, desc: '道具', q: 'blue', ico: 'chest' };
    const qn = Q_OF[m.q] || '普通';
    detail = `<div class="c bdetail">${qb(qn)}<div class="bd-top" style="margin-top:1.6cqh"><span class="bigic">${svg(m.ico)}</span><div><h3>${m.name}</h3><div class="meta">品质：${qn} · 拥有 ×${s.items[ck]}</div></div></div>
      <p>${m.desc}</p><p style="color:#7a7165">可用于装扮、改名与对局互动；拥有后可在对应页面装备或使用。</p></div>`;
  } else if (allEntries.length) {
    detail = `<div class="c bdetail"><div class="bd-top"><span class="bigic">${svg('backpack')}</span><div><h3>还没有道具</h3><div class="meta">当前筛选下为空</div></div></div><p>切回「全部」查看已拥有的道具，或前往开学福利领取礼包。</p><button class="btn p sm" data-act="bagF" data-f="all">查看全部</button></div>`;
  }
  const led = s.ledger.slice(-8).reverse().map(l => `<div class="ledrow"><b>${l.t}</b><span style="color:#8a8070">${new Date(l.ts).toLocaleDateString('zh-CN')}</span><span class="amt ${l.v > 0 ? 'plus' : 'minus'}">${l.v > 0 ? '+' : ''}${fmt(l.v)} ${curName(l.k)}</span></div>`).join('')
    || `<span class="note" style="text-align:left;color:#7a7165">暂无流水</span>`;
  const right = `<div class="c led"><div class="lh">最近流水</div>${led}</div>`;
  const body = `<div class="pg-body row"><div class="bag-wrap">
    <div class="bag-l"><div class="curs5">${curs}</div><div class="pg-filters">${filters}</div>
      ${items ? `<div class="bgrid">${items}</div>` : (allEntries.length ? emptyBox('backpack', '没有符合条件的道具', '换个品质筛选或清空搜索词试试', '重置筛选', 'bagReset') : emptyBox('backpack', '书包空空的', '开学福利、每日任务与学分商店都能获得道具', '去开学福利', 'nav', 'data-to="benefit"'))}</div>
    <div class="bag-r">${detail}${right}</div></div></div>`;
  return head({ t: '书包', s: '货币、道具与最近流水' }) + body;
}

/* ============================================================
 * L1 装扮（左立绘预览 + 右列表）
 * ============================================================ */
function vDecor() {
  const s = load();
  const cur = DECOR_KEYS.includes(UI.decorK) ? UI.decorK : 'cardback';
  const cm = ITEM_META[cur];
  const list = DECOR_KEYS.map(k => {
    const m = ITEM_META[k], own = (s.items[k] || 0) > 0, eqp = !!(s.equip && s.equip[k]);
    const qn = Q_OF[m.q] || '普通';
    return `<div class="c drowi qf-${qCls(qn)}${cur === k ? ' on' : ''}" data-act="decorSel" data-k="${k}">${qb(qn)}
      <span class="dic">${svg(m.ico)}</span><div class="dmid"><b>${m.name}</b><span>${own ? (eqp ? '已装备' : '已拥有 · 点击预览') : '未拥有 · 可在学分商店获取'}${eqp ? ' <em style="font-style:normal;color:var(--green)">●</em>' : ''}</span></div>
      ${own ? `<button class="btn sm p" data-act="equip" data-k="${k}">${eqp ? '卸下' : '装备'}</button>` : `<button class="btn sm p rd" data-act="nav" data-to="admissions" data-t="shop">去获取</button>`}</div>`;
  }).join('');
  const body = `<div class="pg-body row"><div class="decor-wrap">
    <div class="prev-panel on-${cur}"><span class="pv-cap">${cm.name} · 预览</span>
      <img class="pv-img" src="assets/v6/portrait_linsheng.png" alt="立绘预览">
      <div class="pv-frame"></div><div class="pv-cb"><img src="assets/v5/cardback.png" alt="卡背"></div>
      <div class="pv-em">${svg('emoji')}</div><div class="pv-mark">${svg('mark')}</div></div>
    <div class="dlist">${list}<div class="c desc-card">装扮只改变外观显示，不影响对局平衡；装备状态保存于本机。</div></div>
  </div></div>`;
  return head({ t: '装扮', s: '卡背 · 头像框 · 表情 · 印记' }) + body;
}

/* ============================================================
 * 其余 L1 页：学阶 / 荣耀榜 / 幸运签 / 竞技场 / 校园伙伴 / 社团
 * 限时礼包 / 学生手册 / 特权卡 / 学期月卡 / 更多 / 设置
 * ============================================================ */
function featView(o) {
  const s = o.side ? o.side() : '';
  return head({ t: o.t, s: o.s, r: o.r || '' }) + `<div class="pg-body">
    ${o.ban ? `<div class="banner slim" style="--ban:url('${o.ban}')"><div class="bx"><b>${o.bt}</b><span>${o.bs}</span></div></div>` : ''}
    ${o.desc ? `<div class="c desc-card">${o.desc}</div>` : ''}
    ${o.cards ? `<div class="fcards">${o.cards.map(c => `<div class="c fcard">${ic(c.ico, 'sq')}<b>${c.t}</b><span>${c.d}</span></div>`).join('')}</div>` : ''}
    ${s}${o.empty ? `<div class="empty" style="padding:2cqh 0"><span class="eb">${svg(o.empty.ico)}</span><b>${o.empty.t}</b><span>${o.empty.d}</span></div>` : ''}${o.extra || ''}
  </div>${o.foot ? `<div class="pg-foot">${o.foot}</div>` : ''}`;
}
function vTier() {
  const s = load();
  const star = s.wallet.star || 0;
  const lv = 1 + Math.floor((s.stats.battles || 0) / 3);
  const tiers = [
    { n: '新生', need: 0, rw: '学券 ×200 · 粉笔 ×2', d: '入学即得', badge: 'badge_rank_xueba.webp' },
    { n: '学霸', need: 100, rw: '奖学金 ×100 · 头像框', d: '累计 100 学星', badge: 'badge_rank_kejian.webp' },
    { n: '学期之星', need: 300, rw: '专属印记 · 奖学金 ×300', d: '累计 300 学星', badge: 'badge_rank_zhuangyuan.webp' },
  ];
  let idx = 0; tiers.forEach((t, i) => { if (star >= t.need) idx = i; });
  const rows = tiers.map((x, i) => `<div class="c tierrow v19-tier${i === idx ? ' now' : ''}${i < idx ? ' done' : ''}" data-lv="${i}">
    <span class="tier-axis"><i class="tier-dot">${i < idx ? '✓' : (i + 1)}</i></span>
    <span class="tm"><img class="tier-badge" src="assets/ui_visual/badges/${x.badge}" alt="${x.n}段位徽章"></span>
    <div class="tmid"><b>${x.n} ${i === idx ? '<span class="pill ok">当前段位</span>' : (i < idx ? '<span class="pill ok">已达成</span>' : '<span class="pill no">未达成</span>')}</b>
      <span>${x.d} · 奖励 ${x.rw}</span></div><span class="tval">${fmt(x.need)} 学星</span></div>`).join('');
  return head({ t: '段位阶梯', s: `当前 ${tiers[idx].n} · Lv.${lv}`, r: balOf('star', star) })
    + `<div class="pg-body v19-tierwrap"><div class="c desc-card">段位由排位赛积累的学星决定：每胜一场 +3 学星，失败 +1 学星。段位奖励可在「开学福利 → 段位奖励」查看。</div>
      <div class="v19-ladder">${rows}</div>
      <div class="c desc-card">当前进度：距离下一段位还需 <b>${idx < tiers.length - 1 ? Math.max(0, tiers[idx + 1].need - star) : 0}</b> 学星；已是最高段位时可继续累积学星冲击荣耀榜。</div></div>
      <div class="pg-foot"><button class="btn pri" data-act="play" data-mode="rank">去排位赛</button></div>`;
}
function vRank() {
  const s = load();
  const left = seasonLeftDays();
  return featView({ t: '荣耀榜', s: '暂未开放 · 联机赛季开启后开放', r: balOf('star', s.wallet.star),
    desc: '荣耀榜需要真实的联机赛季数据支撑。当前单机模式不提供全服榜单，也不会展示空列表或全 0 排名；待 Supabase + Render 联机与赛季下发落地后开放。',
    extra: emptyCard({ img: 'assets/ui_visual/badges/badge_rank_zhuangyuan.webp', ico: 'trophy', t: '荣耀榜暂未开放', tag: '暂未开放', d: '联机赛季开启后开放，届时按赛季学星实时排名并发放奖励；开放前不会产生任何消耗。' }) +
      `<div class="c desc-card rank-pre">当前已累计学星：<b>${fmt(s.wallet.star || 0)}</b> · 本赛季剩余 ${left} 天。学星可在「段位阶梯」查看段位进度，单机期间不会清零；联机赛季开启后将自动计入荣耀榜。</div>`,
    foot: `<button class="btn p is-off" data-act="soonHint" data-hint="rank">联机赛季开启后开放</button>` });
}
function vLucky() {
  const cards = [
    { t: '上上签', d: '学券 ×50', ico: 'ticket' }, { t: '上签', d: '奖学金 ×20', ico: 'voucher' }, { t: '中签', d: '粉笔 ×1', ico: 'chalk' },
    { t: '小吉', d: '学星 ×5', ico: 'star' }, { t: '平签', d: '学分 ×30', ico: 'credit' }, { t: '隐藏签', d: '随机道具 ×1', ico: 'key' },
  ];
  const grid = `<div class="lucky-grid">${cards.map(c => `<div class="c lcard"><span class="lsi">${svg(c.ico)}</span><div><b>${c.t}</b><span>${c.d}</span></div></div>`).join('')}</div>`;
  return featView({ t: '幸运签', s: '每日一签 · 好运连连', ban: '../../assets/v6/ban_wish.jpg', bt: '今日幸运签', bs: '摇一支上上签，领一份小幸运',
    desc: '每天可抽一支幸运签，签文随机对应一份小奖励；签筒每日 0 点（本地）刷新，连续参与还有额外惊喜。',
    extra: `${grid}${emptyCard({ img: 'assets/ui_visual/posters/poster_lucky_sign.webp', ico: 'lota', t: '幸运签即将开放', tag: '暂未开放', d: '签到应援活动开放后，每日可在此摇一支幸运签，领取随机小奖励；开放前不会产生任何消耗。' })}`,
    foot: `<button class="btn p is-off" data-act="soonHint" data-hint="lucky">即将开放</button>` });
}
function vArena() {
  const tiers = [
    { n: '新生段', d: '首胜 学券 ×100', ico: 'medal' }, { n: '学霸段', d: '首胜 奖学金 ×100', ico: 'trophy' }, { n: '学期之星', d: '首胜 专属头像框', ico: 'star' },
  ];
  const ladder = ['新生 · 0 学星', '学霸 · 100 学星', '学期之星 · 300 学星'].map((x, i) => `<div class="c tierrow"><span class="no${i === 0 ? ' one' : (i === 1 ? ' two' : ' three')}" style="width:3.6cqh;height:3.6cqh;border-radius:50%;display:grid;place-items:center;font-weight:900">${i + 1}</span><div class="tmid"><b>${x.split(' · ')[0]}</b><span>${x.split(' · ')[1]}</span></div></div>`).join('');
  return featView({ t: '竞技场', s: '三局两胜 · 晋级挑战', ban: '../../assets/v6/ban_arena.jpg', bt: '竞技场', bs: '连胜晋级，冲击学期之星',
    desc: '竞技场采用三局两胜制，连胜可晋级更高段位；每个段位都有对应的首胜奖励，失败不扣段位。',
    cards: tiers.map(c => ({ ico: c.ico, t: c.n, d: c.d })),
    extra: `<div class="sect-t">段位阶梯</div><div class="rank-list">${ladder}</div>`,
    foot: `<button class="btn p is-off" data-act="soonHint" data-hint="arena">即将开放</button>` });
}
function vPartner() {
  const hots = [
    { id: 'study', x: 20, y: 40, ico: 'book', n: '自习室', soon: true },
    { id: 'shop', x: 40, y: 62, ico: 'shop', n: '文具铺' },
    { id: 'duty', x: 62, y: 36, ico: 'task', n: '值日' },
    { id: 'dex', x: 80, y: 60, ico: 'cards', n: '图鉴' },
  ];
  const scene = `<div class="scene v19-scene" style="--ban:url('../../assets/v6/ban_collection.jpg')">${hots.map(h => `<button class="hot${h.soon ? ' soon' : ''}" style="left:${h.x}%;top:${h.y}%" data-act="hot" data-id="${h.id}"><span class="i">${svg(h.ico)}</span><b>${h.n}</b>${h.soon ? '<em class="hot-soon">筹备中</em>' : '<em class="hot-go">已开放</em>'}</button>`).join('')}</div>`;
  return featView({ t: '校园伙伴', s: '书桌场景 · 点热点进入子功能',
    desc: '每位学伴都能成为你的校园伙伴：在书桌场景里点击「自习室 / 文具铺 / 值日 / 图鉴」即可进入对应子功能。默契养成将在后续版本上线。',
    extra: `${scene}<div class="c desc-card">已开放热点：<b>文具铺</b> → 学分商店 · 道具；<b>值日</b> → 每日任务；<b>图鉴</b> → 学伴。<b>自习室</b>与默契养成筹备中，将在后续版本上线。</div>`,
    foot: `<button class="btn p is-off" data-act="soonHint" data-hint="partner">默契养成即将开放</button>` });
}
function vClub() {
  return featView({ t: '班级社团', s: '社团同行 · 即将上线', ban: '../../assets/v6/ban_activity.jpg', bt: '班级社团', bs: '组建社团，一起上分',
    desc: '和同学一起组建班级社团：完成社团任务累积社团贡献，在社团商店兑换专属装扮与称号。',
    cards: [{ ico: 'club', t: '社团等级', d: '贡献值提升社团等级' }, { ico: 'task', t: '社团任务', d: '每周社团协作任务' }, { ico: 'shop', t: '社团商店', d: '贡献兑换专属装扮' }],
    extra: emptyCard({ img: 'assets/ui_visual/scenes/bg_companion_album.webp', ico: 'club', t: '社团系统筹备中', tag: '筹备中', d: '班级社团将在后续版本上线，开放后可组队完成社团任务、累积社团贡献并兑换专属装扮与称号。' }),
    foot: `<button class="btn p is-off" data-act="soonHint" data-hint="club">即将开放</button>` });
}
function vBook() {
  const cards = [
    { ico: 'trophy', t: '练习场', d: '不计段位的教学对局' }, { ico: 'credit', t: '学分场', d: '用学分报名，赢取学分' }, { ico: 'star', t: '排位赛', d: '赢取学星，冲击荣耀榜' },
    { ico: 'cards', t: '经典场', d: '标准规则，4–8 人同桌' }, { ico: 'scroll', t: '妙计', d: '锦囊妙计扭转战局' }, { ico: 'chalk', t: '粉笔', d: '体力道具，每日签到可得' },
  ];
  return featView({ t: '学生手册', s: '新生必读 · 规则速览', ban: '../../assets/v6/ban_activity.jpg', bt: '校园杀规则速览', bs: '出牌 · 妙计 · 打气 · 体力',
    desc: '校园杀以手牌对战为核心：每回合摸牌、出牌，打出妙计影响战局，为同伴打气加油，体力归零即出局。',
    cards, extra: `<div class="c desc-card"><b>每日该做什么：</b>① 签到领学券与奖学金；② 完成每日任务拿全勤宝箱；③ 打几场对局攒今日奖学金（上限 60）；④ 去邮箱领取入学礼包。</div>`,
    foot: `<button class="btn pri" data-act="play" data-mode="practice">去练习场</button>` });
}
function vPrivilege() {
  const s = load();
  const lit = s.firstRechargeDone;
  const items = [{ n: '学分 +10%', d: '对局结算学分加成', ico: 'credit' }, { n: '选将位 +1', d: '开局多一个备选学伴', ico: 'cards' }, { n: '专属印记', d: '个人资料专属徽记', ico: 'mark' }];
  const rows = items.map(x => `<div class="c tierrow${lit ? ' now' : ''}"><span class="tm">${svg(x.ico)}</span><div class="tmid"><b>${x.n} ${lit ? '<span class="pill ok">已点亮</span>' : '<span class="pill no">未点亮</span>'}</b><span>${x.d}</span></div></div>`).join('');
  return featView({ t: '特权卡', s: '新生特权 · 开学季专享', ban: '../../assets/v6/ban_privilege.jpg', bt: '新生特权卡', bs: '一次解锁，长期生效', r: `<span class="bal">${money('voucher')}<b>${fmt(s.wallet.voucher)}</b></span>`,
    desc: '完成首次模拟充值即可点亮全部新生特权：学分加成、选将位 +1 与专属印记；特权长期有效，与月卡互不冲突；首次模拟充值并赠 A 级学灵「星灯·夜读」×1 与学能卡（中）×5。',
    extra: `${rows}<div class="c desc-card">${lit ? '你已解锁全部新生特权，可在对局结算中查看加成。' : '前往模拟充值（游戏内虚拟模拟充值，不涉及任何真实货币交易），首次到账即可自动点亮特权；首次充值同时领取开学福利第 1 日奖励。'}</div>`,
    foot: lit ? `<button class="btn p is-off" data-act="soonHint">特权已全部点亮</button>` : `<button class="btn pri" data-act="nav" data-to="recharge">前往模拟充值</button>` });
}
function vMonth() {
  const s = load(); const info = monthInfo(s); const done = info.active && info.lastDay === dateKey();
  const st = info.active
    ? `<div class="c desc-card"><b>月卡生效中</b> · 第 ${info.day} 天 / 共 30 天 · 剩余 ${info.left} 天<br>今日奖励：学券 ×100 + 粉笔 ×2${done ? '（今日已领）' : ''}；每满 5 日额外领招新报名表 ×1（已领至第 ${info.last5 || 0} 日）。到期不影响已领奖励。</div>`
    : `<div class="c desc-card">尚未开通：奖学金 680 / 30 天，开通立得招新报名表 ×3 + 专属头像框；每日可领学券 ×100 + 粉笔 ×2；每 5 日再领招新报名表 ×1（月共 9 张）。</div>`;
  const foot = info.active
    ? `<button class="btn ${done ? 'p is-off' : 'pri'}" data-act="monthClaim"${done ? ' disabled' : ''}>${done ? '今日已领取' : '领取今日奖励'}</button>`
    : `<button class="btn pri" data-act="monthBuy">奖学金 680 开通月卡</button>`;
  return featView({ t: '学期月卡', s: '30 天 · 每日领取', ban: '../../assets/v6/ban_month.jpg', bt: '学期月卡', bs: '一次开通，每日领取学券',
    desc: '学期月卡有效期内每天可领取学券与粉笔，开通立得招新报名表 ×3 与专属头像框；月卡到期不影响已领取奖励。',
    cards: [{ ico: 'ticket', t: '每日学券 ×100', d: '每日 0 点刷新' }, { ico: 'chalk', t: '每日粉笔 ×2', d: '对局体力补给' }, { ico: 'invokeTicket', t: '每月 9 张招新报名表', d: '开通 3 张 + 每 5 日 1 张' }],
    extra: st, r: `<span class="bal">${money('voucher')}<b>${fmt(s.wallet.voucher)}</b></span>`, foot });
}
function vPack() {
  const s = load(); const info = packInfo(s); const done = info.lastDay === dateKey();
  const st = info.active
    ? `<div class="c desc-card"><b>礼包进行中</b> · 剩余 ${info.leftDays} 天 · 今日${done ? '已购买' : '可购买 1 次'}（奖学金 680）。每次获得：招新报名表 ×5 + 学灵碎片·A ×30 + 学能卡（大）×3。</div>`
    : info.started
      ? `<div class="c desc-card">本期限时礼包已结束，下一次活动开放时重置购买次数。</div>`
      : `<div class="c desc-card">限时礼包为独立活动礼包，不占用每日任务上限；首次购买起 7 天有效，每日可购 1 次（奖学金 680），每日 0 点刷新。</div>`;
  const foot = info.started && !info.active
    ? `<button class="btn p is-off" data-act="soonHint">本期已结束</button>`
    : `<button class="btn ${done ? 'p is-off' : 'pri'}" data-act="packBuy"${done ? ' disabled' : ''}>${done ? '今日已购买' : '奖学金 680 购买礼包'}</button>`;
  return featView({ t: '限时礼包', s: '开学季限定 · 每日限购', ban: '../../assets/v6/ban_pack.jpg', bt: '开学季限定礼包', bs: '限时上架 · 每日 1 次',
    desc: '开学季限时礼包：招新报名表 ×5、学灵碎片·A ×30 与学能卡（大）×3；活动为期 7 天，每日可购一次。',
    cards: [{ ico: 'invokeTicket', t: '招新报名表 ×5', d: '礼包内含' }, { ico: 'spiritShardA', t: '学灵碎片·A ×30', d: '合成 / 跳级必备' }, { ico: 'stoneL', t: '学能卡（大）×3', d: '礼包内含' }],
    extra: st, r: `<span class="bal">${money('voucher')}<b>${fmt(s.wallet.voucher)}</b></span>`, foot });
}
function vMore() {
  /* 构建 #47 UI 优化：25 入口按四组分区，常用前置、低频弱化；兑换码收进「敬请期待」组 */
  const G = [
    { t: '成长养成', items: [
      { to: 'member', ico: 'medal', b: '学籍档案', s: '等级 · 特权 · 成长' }, { to: 'xuejie', ico: 'medal', b: '学阶', s: '学术点 · 阶级特权' },
      { to: 'tasks', ico: 'task', b: '任务', s: '每日与成就' }, { to: 'book', ico: 'book', b: '学生手册', s: '规则速览' },
      { to: 'term', ico: 'book', b: '学期预告', s: '赛季节奏 · 内容前瞻' }, { to: 'ai', ico: 'chat', b: 'AI 同伴', s: '常胜与班主任' },
    ] },
    { t: '竞技排行', items: [
      { to: 'tier', ico: 'trophy', b: '段位阶梯', s: '学星与段位' }, { to: 'rank', ico: 'trophy', b: '荣耀榜', s: '联机赛季后开放' },
      { to: 'season', ico: 'trophy', b: '赛季排位', s: '段位 · 周结算 · 归档' }, { to: 'arena', ico: 'arena', b: '竞技场', s: '晋级挑战' },
    ] },
    { t: '福利商业化', items: [
      { to: 'benefit', ico: 'gift', b: '开学福利', s: '报到礼与签到' }, { to: 'events', ico: 'activity', b: '活动中心', s: '活动 · 七日签到' },
      { to: 'mail', ico: 'mail', b: '邮箱', s: '附件一键领' }, { to: 'admissions', ico: 'recruit', b: '招生办', s: '招募 · 心愿墙 · 商店' },
      { to: 'pack', ico: 'pack', b: '限时礼包', s: '开学季限定' }, { to: 'lucky', ico: 'lota', b: '幸运签', s: '每日一签' },
      { to: 'privilege', ico: 'privilege', b: '特权卡', s: '新生特权' }, { to: 'month', ico: 'month', b: '学期月卡', s: '每日领取' },
      { to: 'coupon', ico: 'ticket', b: '抵价券', s: '券包 · 规则 · 流水' },
    ] },
    { t: '系统与外观', items: [
      { to: 'decor', ico: 'decor', b: '装扮', s: '卡背与头像框' }, { to: 'partner', ico: 'friends', b: '校园伙伴', s: '书桌场景' },
      { to: 'club', ico: 'club', b: '班级社团', s: '社团同行' }, { to: 'cytime', ico: 'clock', b: '时间控制台', s: '跨天/周/月 · 时间校准' },
      { to: 'settings', ico: 'gear', b: '设置', s: '存档与提示 · 音频状态' },
    ] },
    { t: '敬请期待', items: [
      { to: '', ico: 'key', b: '兑换码', s: '即将开放', soon: true },
    ] },
  ];
  const n = G.reduce((a, g) => a + g.items.length, 0);
  const grid = G.map(g =>
    `<div class="mgroup-t"><i></i>${g.t}<span>${g.items.length} 项</span></div>
     <div class="mgrid">${g.items.map(c => `<button class="c mcard2${c.soon ? ' is-off' : ''}" data-act="${c.soon ? 'soonHint' : 'nav'}"${c.to ? ` data-to="${c.to}"` : ''}>${ic(c.ico, 'sq')}<b>${c.b}</b><span>${c.s}</span></button>`).join('')}</div>`
  ).join('');
  return head({ t: '更多', s: '全部功能入口 · 共 ' + n + ' 项' }) + `<div class="pg-body">${grid}</div>`;
}
function vSettings() {
  const s = load();
  return head({ t: '设置', s: '本地存档与提示' }) + `<div class="pg-body">
    <div class="c setrow"><span class="i sq">${svg('backpack')}</span><div class="mid"><b>本地存档</b><span>所有经济数据仅保存在本机浏览器；清空后回到初始状态（赠送入学礼包）</span></div>
      <button class="btn dgr sm" data-act="resetSave">清空存档</button></div>
    <div class="c setrow"><span class="i sq">${svg('chat')}</span><div class="mid"><b>校园喇叭</b><span>大厅提示与公告文案</span></div>
      <button class="btn p sm" data-act="chatShow">查看</button></div>
    <div class="sect-t">周期与时间</div>
    ${(() => { const cy = window.CC && CC.cycle; const si = cy ? cy.seasonInfo() : null; const rb = cy ? cy.state().rollback.locked : false; return `<div class="c setrow"><span class="i sq">${svg('clock')}</span><div class="mid"><b>赛季 / 活动调度 ${rb ? '<span class="pill no">时间回退锁定</span>' : ''}</b><span>${si ? (si.id + ' · ' + si.tier.name + ' · 剩余 ' + si.remainDays + ' 天 · 本地时间调度，无后台常驻定时') : '本地时间调度未加载'}</span></div><button class="btn p sm" data-act="nav" data-to="cytime">时间控制台</button></div>`; })()}
    <div class="sect-t">声音</div>
    ${(() => {
      const mus = window.CCSfx ? window.CCSfx.getVol('music') : Number(localStorage.getItem('cc_vol_music') || 50);
      const sfx = window.CCSfx ? window.CCSfx.getVol('sfx') : Number(localStorage.getItem('cc_vol_sfx') || 70);
      const voi = window.CCSfx ? window.CCSfx.getVol('voice') : Number(localStorage.getItem('cc_vol_voice') || 80);
      const mu = window.CCSfx ? window.CCSfx.isMuted() : localStorage.getItem('cc_vol_muted') === '1';
      const uiv = window.CCSfx ? window.CCSfx.getVol('ui') : Number(localStorage.getItem('cc_vol_ui') || 80);
      const isBM = (k) => window.CCSfx && window.CCSfx.isBusMuted ? window.CCSfx.isBusMuted(k) : false;
      const row = (k, n, v, d) => `<div class="c setrow volrow" data-busrow="${k}"><span class="i sq">${svg(k === 'music' ? 'star' : k === 'ui' ? 'cards' : k === 'sfx' ? 'gear' : 'chat')}</span><div class="mid"><b>${n}<em class="bustag">总线 · ${d}</em></b><input type="range" min="0" max="100" step="5" value="${v}" oninput="if(window.CCSfx)window.CCSfx.setVol('${k}',this.value);var n=this.parentElement&&this.parentElement.nextElementSibling;if(n)n.textContent=this.value"></div><span class="volnum">${v}</span><button class="btn sm ${isBM(k) ? 'p' : 'okb'} busmute" data-act="busMute" data-bus="${k}">${isBM(k) ? '已静音' : '静音'}</button></div>`;
      return `<div class="c setrow volrow"><span class="i sq">${svg('gear')}</span><div class="mid"><b>全部静音（Master）</b><span>开启后音乐、音效、界面、播报全部无声</span></div>
        <button class="btn ${mu ? 'p' : 'okb'} sm" data-act="muteToggle">${mu ? '已静音' : '声音开启'}</button></div>
        ${row('music', '音乐总线', mus, 'Music ← Duck 30%')}${row('sfx', '音效总线', sfx, 'SFX')}${row('ui', '界面总线', uiv, 'UI')}${row('voice', '语音总线', voi, 'Voice')}
        <div class="sect-t">音频状态 · 回退链</div>${audioDebugHtml()}`;
    })()}
    <div class="sect-t">AI 同伴</div>
    <div class="c setrow"><span class="i sq">${svg('chat')}</span><div class="mid"><b>对话模式</b><span>模式 A 离线规则对白（默认·可断网）；模式 B 自带 Key 云端增强；模式 C 隐藏入口。Key 仅存本机、直连厂商，不经过任何自有服务器。</span></div>
      <span class="chips3">${['A', 'B', 'C'].map(m => `<button class="chip${(s.aiMode || 'A') === m ? ' on' : ''}" data-act="aiMode" data-m="${m}">${m === 'A' ? '离线' : m === 'B' ? '云端' : '关闭'}</button>`).join('')}</span></div>
    ${s.aiMode === 'B' ? `<div class="c setrow"><span class="i sq">${svg('key')}</span><div class="mid"><b>云端接口（OpenAI 兼容）</b><span>填自己的 API Key 与端点；仅存本机 localStorage，请求从本机直发厂商。留空自动回落离线对白。</span>
      <div class="aikey"><input id="aiEp" placeholder="接口地址（OpenAI 兼容，留空则用离线对白）" value="${localStorage.getItem('cc_ai_ep') || ''}"><input id="aiModel" placeholder="模型名（留空默认 gpt-3.5-turbo）" value="${localStorage.getItem('cc_ai_model') || ''}"><input id="aiKey" type="password" placeholder="API Key（仅存本机）" value="${localStorage.getItem('cc_ai_key') || ''}"><button class="btn p sm" data-act="aiKeySave">保存</button></div>
      </div></div>` : ''}
    <div class="c desc-card">本大厅为纯本地体验模块：无真实交易、无付费通道、无订单，所有货币与档位均为虚拟演示；不涉及任何真实金额。AI 同伴仅辅助玩法说明，不参与任何数值判定。</div>
  </div>`;
}


/* ---------- P1-6 学分接近解锁线时的二次引导（仅一次） ---------- */
function closeHeroGuide() {
  const g = document.getElementById('lv3NewGuide'); if (g) g.remove();
  const t = document.querySelector('.lv3-tab[data-to="heroes"]'); if (t) t.classList.remove('guide-pulse');
}
function maybeHeroGuide() {
  if (localStorage.getItem('cc_guide_hero600') === '1') return;
  if (currentRoute()) return;
  const mr = document.getElementById('modalRoot'); if (mr && mr.children.length) return;
  const cfg = (window.CC_CONFIG && window.CC_CONFIG.newbieGuide) || { heroCreditThreshold: 540, heroTarget: 'chen' };
  const tgt = cfg.heroTarget || 'chen'; const s = load();
  if ((s.collection || []).includes(tgt)) return;
  const credit = s.wallet.credit || 0; const th = cfg.heroCreditThreshold || 540;
  if (credit < th) return;
  const h = HEROES.find(x => x.k === tgt); const cost = HERO_UNLOCK[tgt] || 600; if (!h) return;
  try { localStorage.setItem('cc_guide_hero600', '1'); } catch (e) {}
  /* v15：不再弹出压住主视觉的大横条，改为右上角公告铃铛提示一次（ui-visual.js 读取 localStorage） */
  try { localStorage.removeItem('v15_bell_credit_seen'); } catch (e) {}
  const tab = document.querySelector('.lv3-tab[data-to="heroes"]'); if (tab) tab.classList.add('guide-pulse');
  try { window.dispatchEvent(new CustomEvent('lv3:bell')); } catch (e) {}
}
/* ---------- P2-9 学期预告 ---------- */
function vTerm() {
  const t = (window.CC_CONFIG && window.CC_CONFIG.term) || {};
  const list = t.schedule || [];
  const rows = list.map((x, i) => {
    const on = x.tag === '进行中';
    return `<div class="c termrow v19-term${on ? ' now' : ' future'}" data-i="${i}">
      <span class="term-axis"><i class="term-dot">${on ? '今' : (i + 1)}</i></span>
      <div class="term-card"><div class="term-th"><span class="termtag${on ? ' on' : ''}">${esc(x.tag || '预告')}</span><b>${esc(x.t)}</b></div><span>${esc(x.d)}</span></div>
    </div>`;
  }).join('');
  return head({ t: '学期预告', s: t.current || '内容节奏 · 学期更新计划' }) + `<div class="pg-body v19-termwrap">
    <div class="c desc-card"><b>更新节奏</b> · ${esc(t.cadence || '每月新增联动学灵与学期限定内容')}。以下为规划预告，开放前不产生消耗与奖励。</div>
    <div class="v19-timeline">${rows}</div>
    <div class="c desc-card">联动学灵与学期限定场景将通过招新台 / 学期活动开放，具体概率与时间以游戏内公告为准。</div>
  </div>`;
}
/* ---------- P0-3 音频调试面板 ---------- */
function audioDebugHtml() {
  const sf = window.CCSfx; if (!sf) return '<div class="c desc-card">音频模块未加载</div>';
  if (!localStorage.getItem('cc_audio_auto')) { try { localStorage.setItem('cc_audio_auto', '1'); setTimeout(runAudioAudit, 500); } catch (e) {} }
  try { const sc = localStorage.getItem('cc_voice_conc'); if (sc && window.CCSfx) window.CCSfx.setConcurrency(+sc); } catch (e) {}
  let d; try { d = sf.debugSummary(); } catch (e) { return ''; }
  const fb = d.fallbacks || [];
  const fbHtml = fb.length
    ? fb.map(x => `<div class="audfb"><b>${esc(x.id)}</b><span>${esc(x.reason)} ×${x.count || 1}</span></div>`).join('')
    : '<div class="audok">无回退条目：全部语音命中真实录音（回退=0）</div>';
  const v = d.voice || {};
  const b = d.buses || {};
  return `<div class="c audcard">
    <div class="audline"><b>总线增益</b><span>${['master', 'music', 'sfx', 'ui', 'voice'].map(k => k + ' ' + Math.round(((b[k] && b[k].gain) || 0) * 100) + '%').join(' · ')}</span></div>
    <div class="audline"><b>语音预算</b><span>并发上限 ${v.max || 1} · 当前 ${v.active || 0} · 窃取 ${(d.stats && d.stats.stolen) || 0} · 丢弃 ${(d.stats && d.stats.dropped) || 0} · 回退 ${(d.stats && d.stats.fallback) || 0}</span></div>
    <div id="audManifest" class="audman">manifest 审计中…</div>
    <div class="audfbwrap">${fbHtml}</div>
    <div class="audline"><b>并发上限</b><span><button class="btn p xs" data-act="voiceConc" data-n="-1">−</button> <b id="audConc">${v.max || 1}</b> <button class="btn p xs" data-act="voiceConc" data-n="1">＋</button>（1~4，存本机）</span></div>
    <div class="audbtns"><button class="btn p sm" data-act="audioAudit">重新审计 manifest</button><button class="btn okb sm" data-act="clearFallback">清空回退记录</button><button class="btn pri sm" data-act="audioPrioTest">测试系统播报优先级</button></div>
    <div id="audPrio" class="audman"></div>
  </div>`;
}
function audioPrioTest() {
  const sf = window.CCSfx; const box = document.getElementById('audPrio');
  if (!sf || !box) return;
  box.textContent = '测试中：先播系统播报，400ms 后普通台词尝试抢占…';
  const b = JSON.parse(JSON.stringify(sf.debugSummary().stats));
  sf.sys('sys_login', '系统播报优先级测试，请勿打断。');
  setTimeout(() => sf.say('这是普通学灵台词，尝试抢占系统播报。'), 400);
  setTimeout(() => {
    const a = sf.debugSummary().stats;
    const dropped = (a.dropped || 0) - (b.dropped || 0);
    const stolen = (a.stolen || 0) - (b.stolen || 0);
    const sysAlive = (sf.getVoiceState().playing || []).some(x => x.prio === 3);
    const blocked = (a.blocked || 0) - (b.blocked || 0);
    const pass = stolen === 0 && (dropped >= 1 || sysAlive);
    if (currentRoute()) rerenderTop();
    const box2 = document.getElementById('audPrio') || box;
    if (pass) box2.innerHTML = '<b class="ok">✅ 通过：系统播报未被抢占（窃取 0 · 丢弃 ' + dropped + ' · 系统语音仍在前台）</b>';
    else if (blocked > 0 && dropped === 0 && stolen === 0) box2.innerHTML = '<b class="note">⚠️ 语音被自动播放策略拦截（' + blocked + '），请点击按钮后重测（真实用户手势）</b>';
    else box2.innerHTML = '<b class="bad">❌ 未通过：窃取 ' + stolen + ' · 丢弃 ' + dropped + ' · 系统语音 ' + (sysAlive ? '在播' : '已结束') + '（若语音总线静音也会显示未通过）</b>';
  }, 1800);
}
function runAudioAudit() {
  const sf = window.CCSfx; const box = document.getElementById('audManifest');
  if (!sf || !box || !sf.auditManifest) return;
  box.textContent = 'manifest 审计中…'; box.classList.remove('bad');
  sf.auditManifest().then(r => {
    if (!r || r.error) { box.innerHTML = '<b class="bad">审计失败：' + esc((r && r.error) || '未知') + '</b>'; return; }
    const rt = r.runtimeFallbacks || [];
    const ms = rt.length ? rt.map(x => esc(x.id)).join('、') : '无';
    box.innerHTML = `<b>${r.ok ? '✓ 通过' : '! 异常'}</b> · manifest ${r.total} 条（系统 ${r.sys} / 学灵 ${r.spirit} / 学伴 ${r.hero}）· 标记 fallback ${r.fallbackUsed} · 运行时回退 ${rt.length}（${ms}）· 目标 ${r.targetLufs} LUFS`;
    if (!r.ok) box.classList.add('bad');
  }).catch(e => { box.textContent = '审计异常：' + (e && e.message); });
}

function renderRoute(name, p) {
  switch (name) {
    case 'heroes': return vHeroes();
    case 'hero': return vHero(p.k);
    case 'benefit': return vBenefit(p.t || 'gift');
    case 'recharge': return vRecharge();
    case 'mail': return vMail();
    case 'tasks': return vTasks(p.t || 'daily');
    case 'events': return vEvents(p.t || 'act');
    case 'admissions': return vAdmissions(p.t || 'recruit', p);
    case 'bag': return vBag();
    case 'decor': return vDecor();
    case 'tier': return vTier();
    case 'rank': return vRank();
    case 'lucky': return vLucky();
    case 'arena': return vArena();
    case 'partner': return vPartner();
    case 'club': return vClub();
    case 'more': return vMore();
    case 'term': return vTerm();
    case 'season': return (window.CC && CC.cycle) ? CC.cycle.page('season', p) : vMore();
    case 'coupon': return (window.CC && CC.cycle) ? CC.cycle.page('coupon', p) : vMore();
    case 'cytime': return (window.CC && CC.cycle) ? CC.cycle.page('cytime', p) : vMore();
    case 'settings': return vSettings();
    case 'member': return vMember(p.t);
    case 'ai': return vAi();
    case 'pack': return vPack();
    case 'book': return vBook();
    case 'privilege': return vPrivilege();
    case 'month': return vMonth();
    case 'xuejie': return (window.CC && CC.rank) ? CC.rank.page(p) : vMore();
    case 'pve': case 'pveMap': case 'pveRogue': case 'pveBio': case 'pveClub': case 'pveEvent':
      return (window.CC && CC.pve) ? CC.pve.page(name) : vMore();
    case 'spirits': case 'spiritDetail': case 'spiritAltar':
    case 'spiritJu': case 'spiritHome': case 'spiritForge': case 'spiritStudy':
    case 'spiritCodex': case 'spiritRank': case 'spiritShop': case 'spiritGrowth':
      return (window.CC && CC.spirit) ? CC.spirit.page(name, p) : vMore();
    default: return vMore();
  }
}

/* ============================================================
 * 弹窗（仅 4 种视觉 + 1 种 Toast）：确认 / 结果 / 全屏抽卡 / 规则
 * ============================================================ */
let _confirmCb = null, _confirmOff = false, _confirmOffMsg = '';
function modal(html, cls = '') {
  const r = $('#modalRoot'); if (!r) return;
  r.innerHTML = `<div class="m-ov ${cls}"><div class="m-box">${html}</div></div>`;
}
function closeModal() { const r = $('#modalRoot'); if (r) r.innerHTML = ''; _confirmCb = null; _confirmOff = false; }
function confirmModal(o) {
  _confirmCb = o.onOk || null; _confirmOff = !!o.off; _confirmOffMsg = o.offMsg || '条件未达成';
  const rows = (o.rows || []).map(([k, v]) => `<div class="mr"><span>${k}</span><b>${v}</b></div>`).join('');
  modal(`<div class="c mc"><div class="mh"><h3>${o.title}</h3><button class="x" data-act="close" aria-label="关闭">${svg('close')}</button></div>
    <div class="mrows">${rows}</div>${o.off ? `<p class="moff">${o.offMsg || '条件未达成'}</p>` : ''}
    <div class="mact"><button class="btn p" data-act="close">取消</button><button class="btn pri" data-act="confirmOk">${o.okText || '确认'}</button></div></div>`);
}
function resultModal(o) {
  modal(`<div class="c mc"><div class="mh"><h3>${o.title}</h3></div>
    ${o.sub ? `<p class="msub">${o.sub}</p>` : ''}
    <div class="rgrid">${(o.rewards || []).map(r => `<div class="rbadge${r.hi ? ' hi' : ''}">${money(r.k)}<b>${curName(r.k)}</b><span>×${fmt(r.amount)}</span></div>`).join('')}</div>
    ${o.extra ? `<p class="mextra">${o.extra}</p>` : ''}
    <div class="mact"><button class="btn pri" data-act="close">确定</button></div></div>`);
}
function rulesModal(title, html) {
  modal(`<div class="c mc rules"><div class="mh"><h3>${title}</h3><button class="x" data-act="close" aria-label="关闭">${svg('close')}</button></div>
    <div class="rbody">${html}</div><div class="mact"><button class="btn p" data-act="close">我知道了</button></div></div>`);
}

/* ============================================================
 * 业务动作（发奖 / 领取 / 结算；数值与 v6 完全一致）
 * ============================================================ */
function claimGiftDay(d) {
  const s = load();
  if (s.gift.claimed.includes(d)) { toast('该日奖励已领取，不会重复到账'); return false; }
  if (d > 1 && !s.gift.claimed.includes(d - 1)) { toast('请先领取第 ' + (d - 1) + ' 日奖励'); return false; }
  const cfg = GIFT_DAYS.find(x => x.d === d);
  cfg.rewards.forEach((r, i) => { grant(r.type, r.amount, { source: '开学福利·第' + d + '日', key: 'gift:' + d + ':' + i }); });
  const s2 = load();
  if (!s2.gift.claimed.includes(d)) s2.gift.claimed.push(d);
  save(s2);
  renderTop(); renderLobby(); if (STACK.length) rerenderTop();
  floatAt(window.innerWidth * 0.5, window.innerHeight * 0.46, '开学福利第' + d + '日奖励已领取');
  toast('第' + d + '日奖励已领取');
  return true;
}
function mailPageRerender() { if (currentRoute() === 'mail') rerenderTop(); renderTop(); renderLobby(); }
function openMailDetail(id) {
  const s = load();
  const m = s.mails.find(x => x.id === id); if (!m) return;
  if (!m.readAt) { m.readAt = Date.now(); save(s); }
  UI.mailSel = id; _mailSel = id;
  mailPageRerender(); if (currentRoute() !== 'mail') nav('mail', {});
}
function grantedKey(k) { const s = load(); return !!(s.granted && s.granted[k]); }
function markGranted(k) { const s = load(); s.granted = s.granted || {}; s.granted[k] = Date.now(); save(s); }
function claimMail(id) {
  const s = load();
  const m = s.mails.find(x => x.id === id); if (!m) return 0;
  if (m.claimedAt) { toast('该邮件已领取，不会重复到账'); return 0; }
  if (mailExpired(m)) { toast('附件已过期'); return 0; }
  const sum = [], rw = [];
  (m.attachments || []).forEach((a, i) => {
    if (a.type === 'coupon' && window.CC && CC.cycle) {
      if (!grantedKey('mail:' + m.id + ':' + i) && CC.cycle.claimAttachment(a, m)) {
        markGranted('mail:' + m.id + ':' + i);
        const nm = '抵价券（满' + a.min + '减' + a.face + '）';
        sum.push(nm); rewardPush(rw, 'coupon', 1, '抵价券 满' + a.min + '减' + a.face);
      }
      return;
    }
    const ok = grant(a.type, a.amount, { source: '邮箱·' + m.title, key: 'mail:' + m.id + ':' + i });
    if (ok) { sum.push(curName(a.type) + '×' + fmt(a.amount)); rewardPush(rw, a.type, a.amount, curName(a.type)); }
  });
  const s2 = load(); const m2 = s2.mails.find(x => x.id === id); if (m2) m2.claimedAt = Date.now(); save(s2);
  UI.mailSel = id; _mailSel = id;
  renderTop(); renderLobby(); if (currentRoute() === 'mail') rerenderTop();
  if (rw.length) { floatAt(window.innerWidth / 2, window.innerHeight * 0.42, '获得 ' + sum.join('、')); toast('已领取：' + sum.join('、')); mailRewardModal(rw); }
  return rw.length;
}
function claimAllMail() {
  const s = load();
  const ids = s.mails.filter(mailClaimable).map(m => m.id);
  let n = 0; const txt = [], rw = [];
  ids.forEach(id => {
    const m = s.mails.find(x => x.id === id);
    (m.attachments || []).forEach((a, i) => {
      if (a.type === 'coupon' && window.CC && CC.cycle) {
        if (!grantedKey('mail:' + m.id + ':' + i) && CC.cycle.claimAttachment(a, m)) {
          markGranted('mail:' + m.id + ':' + i); n++;
          const nm = '抵价券（满' + a.min + '减' + a.face + '）';
          txt.push(nm); rewardPush(rw, 'coupon', 1, '抵价券 满' + a.min + '减' + a.face);
        }
        return;
      }
      if (grant(a.type, a.amount, { source: '邮箱·' + m.title, key: 'mail:' + m.id + ':' + i })) {
        n++; txt.push(curName(a.type) + '×' + fmt(a.amount)); rewardPush(rw, a.type, a.amount, curName(a.type));
      }
    });
  });
  const s2 = load();
  ids.forEach(id => { const m2 = s2.mails.find(x => x.id === id); if (m2) m2.claimedAt = Date.now(); });
  save(s2); UI.mailSel = null; _mailSel = null; renderTop(); renderLobby(); if (currentRoute() === 'mail') rerenderTop();
  if (rw.length) { floatAt(window.innerWidth / 2, window.innerHeight * 0.42, '一键领取 ' + txt.join('、')); toast('一键领取完成'); mailRewardModal(rw); }
  else toast('暂无可领取邮件');
  return n;
}
function openRechargeConfirm(amount) {
  const tier = TIERS.find(t => t.amount === amount); if (!tier) return;
  const s = load(), first = !s.firstRechargeDone;
  const withBonus = Math.round(amount * (1 + tier.bonus / 100));
  const credited = first ? withBonus * 2 : withBonus;
  confirmModal({ title: '确认模拟充值', okText: '确认到账',
    rows: [
      ['到账奖学金', `${money('voucher')} ×${fmt(credited)}${first ? '（首次双倍）' : ''}`],
      ['档位赠比', tier.bonus ? '赠 ' + tier.bonus + '%' : '基础档'],
      ['当前余额', '奖学金 ' + fmt(s.wallet.voucher)],
      ['到账后余额', '奖学金 ' + fmt(s.wallet.voucher + credited)],
      ['费用', '0 · 纯本地虚拟演示'],
    ],
    onOk: () => doRecharge(amount) });
}
function doRecharge(amount) {
  const tier = TIERS.find(t => t.amount === amount); if (!tier) return;
  const r = $('#modalRoot');
  if (r && r.querySelector('.m-ov')) modal(`<div class="c mc"><div class="mh"><h3>模拟充值 · 到账中</h3></div><p class="msub" style="padding:2cqh 0">正在到账，请稍候…</p><div class="mrows"><div class="mr"><span>请稍候</span><b>约 0.6 秒</b></div></div></div>`);
  setTimeout(() => {
    const before = load().wallet.voucher;
    const s = load();
    const first = !s.firstRechargeDone;
    const withBonus = Math.round(tier.amount * (1 + tier.bonus / 100));
    const credited = first ? withBonus * 2 : withBonus;
    s.rechargeSeq = (s.rechargeSeq || 0) + 1;
    grant('voucher', credited, { source: (first ? '首次双倍·' : '') + '模拟充值', key: 'recharge:' + s.rechargeSeq });
    const s2 = load();
    s2.rechargeSeq = s.rechargeSeq;
    s2.totalRecharged = (s2.totalRecharged || 0) + credited;
    s2.firstRechargeDone = true;
    if (first) { try { if (window.CC && window.CC.spirit && window.CC.spirit.giveSpirit) { window.CC.spirit.giveSpirit('star'); grant('stoneR', 5, { source: '首充礼·星灯·夜读' }); } } catch (e) {} }
    /* P1 充值档位赠券（纯虚拟预留，不涉及真实支付） */
    let giftCp = null;
    try {
      if (window.CC && CC.cycle) {
        const g = ((CC.cycle._cfg().coupon || {}).rechargeGift || []).find(x => x.tierAmount === tier.amount);
        if (g) giftCp = CC.cycle.issueCoupon({ face: g.face, min: g.min, days: g.days, src: '模拟充值档位赠券', note: '档位 ' + tier.amount });
      }
    } catch (e) {}
    if (!s2.gift.claimed.includes(1)) {
      save(s2);
      const cfg = GIFT_DAYS.find(x => x.d === 1);
      cfg.rewards.forEach((rw, i) => grant(rw.type, rw.amount, { source: '开学福利·第1日', key: 'gift:1:' + i }));
      const s3 = load(); if (!s3.gift.claimed.includes(1)) s3.gift.claimed.push(1); save(s3);
    } else save(s2);
    const s3 = load();
    renderTop(); renderLobby(); if (STACK.length) rerenderTop();
    coinRain(credited, first);
    toast((first ? '首次双倍！' : '') + '到账 奖学金 ×' + fmt(credited));
    const giftRw = giftCp ? [{ k: 'coupon', amount: 1, hi: false }] : [];
    resultModal({ title: '到账成功', sub: (first ? '首次双倍已生效 · ' : '') + STD_NOTATION,
      rewards: [{ k: 'voucher', amount: credited, hi: true }].concat(giftRw),
      extra: `当前奖学金 ${fmt(s3.wallet.voucher)} · 累计到账 ${fmt(s3.totalRecharged)}${first ? ' · 新生特权已点亮' : ''}${giftCp ? ' · 赠抵价券（满' + giftCp.min + '减' + giftCp.face + ' · ' + (giftCp.note || '') + '）' : ''}` });
    rollNumber($('[data-bal]'), before, s3.wallet.voucher);
  }, 600);
}
function coinRain(n, first) {
  const fx = $('#lv3Fx'); if (!fx) return;
  const count = first ? 42 : 26;
  for (let i = 0; i < count; i++) {
    const c = document.createElement('i');
    c.className = 'lv3-coin';
    c.style.left = (3 + Math.random() * 94) + 'vw';
    c.style.animationDelay = (Math.random() * .7) + 's';
    c.style.animationDuration = (1.5 + Math.random() * 1.1) + 's';
    fx.appendChild(c);
    setTimeout(() => c.remove(), 3200);
  }
  floatAt(window.innerWidth / 2, window.innerHeight * 0.36, '到账 奖学金 ×' + fmt(n));
}
function claimCum(i) {
  const c = CUM[i], s = load();
  if (!c || s.cumClaimed.includes(i)) { toast('该累计福利已领取'); return false; }
  if (s.totalRecharged < c.need) { toast('累计到账未达 ' + fmt(c.need) + '，继续加油'); return false; }
  s.cumClaimed.push(i); save(s);
  grant(c.type, c.amount, { source: '累计福利·' + c.name, key: 'cum:' + i });
  (c.extra || []).forEach((x, j) => grant(x.type, x.amount, { source: '累计福利·' + c.name, key: 'cum:' + i + ':' + j }));
  renderTop(); renderLobby(); if (currentRoute() === 'recharge') rerenderTop();
  floatAt(window.innerWidth / 2, window.innerHeight * 0.4, '获得 ' + c.name + '×' + c.amount);
  toast('已领取 ' + c.name + '×' + c.amount);
  return true;
}
function monthInfo(s) {
  const m = s.month || {}; const t = Date.now();
  const active = !!m.until && m.until > t;
  return { active, day: active ? Math.floor((t - m.start) / 86400000) + 1 : 0, left: active ? Math.ceil((m.until - t) / 86400000) : 0, lastDay: m.lastDay || '', last5: m.last5 || 0, start: m.start || 0 };
}
function monthBuy() {
  const s = load();
  if (monthInfo(s).active) { toast('月卡生效中，到期后可再次开通'); return; }
  if (s.wallet.voucher < 680) { toast('奖学金不足 680，无法开通月卡（可前往模拟充值）'); return; }
  confirmModal({ title: '开通学期月卡', okText: '确认开通（奖学金 680）',
    rows: [['消耗', '奖学金 ×680'], ['有效期', '30 天'], ['立得', '招新报名表 ×3 + 专属头像框'], ['每日', '学券 ×100 + 粉笔 ×2'], ['每 5 日', '招新报名表 ×1（月共 6 张）'], ['说明', '模拟数值，不涉及真实支付']],
    onOk() {
      if (!spend('voucher', 680, '开通学期月卡')) { toast('奖学金不足'); return; }
      const s2 = load(); s2.month = { start: Date.now(), until: Date.now() + 30 * 86400000, lastDay: '', last5: 0 }; save(s2);
      grant('invokeTicket', 3, { source: '学期月卡·开通立得', key: 'month:open:' + s2.month.start });
      grant('avatarframe', 1, { source: '学期月卡·专属头像框', key: 'month:frame:' + s2.month.start });
      try { if (window.CC && window.CC.spirit && window.CC.spirit.addPaidTickets) window.CC.spirit.addPaidTickets(3); } catch (e) {}
      closeModal(); renderTop(); if (currentRoute()) rerenderTop(); toast('月卡已开通：立得招新报名表 ×3 与专属头像框');
    } });
}
function monthClaim() {
  const s = load(); const info = monthInfo(s);
  if (!info.active) { toast('月卡未开通或已到期'); return; }
  if (info.lastDay === dateKey()) { toast('今日月卡奖励已领取，明天再来'); return; }
  const s2 = load(); s2.month.lastDay = dateKey();
  const d = info.day;
  if (d % 5 === 0 && (s2.month.last5 || 0) < d) { s2.month.last5 = d; }
  save(s2);
  grant('ticket', 100, { source: '学期月卡·每日', key: 'month:d:' + dateKey() });
  grant('chalk', 2, { source: '学期月卡·每日', key: 'month:d2:' + dateKey() });
  const m5 = d % 5 === 0 && (load().month.last5 === d);
  if (m5) { grant('invokeTicket', 1, { source: '学期月卡·第' + d + '日', key: 'month:5:' + d }); try { if (window.CC && window.CC.spirit && window.CC.spirit.addPaidTickets) window.CC.spirit.addPaidTickets(1); } catch (e) {} }
  renderTop(); if (currentRoute()) rerenderTop();
  toast('月卡领取：学券 ×100、粉笔 ×2' + (m5 ? '、招新报名表 ×1' : ''));
}
function packInfo(s) {
  const p = s.pack || {}; const t = Date.now();
  const started = !!p.start; const leftDays = started ? Math.max(0, 7 - Math.floor((t - p.start) / 86400000)) : 7;
  return { started, active: started && leftDays > 0, leftDays, lastDay: p.lastDay || '' };
}
function packBuy() {
  const s = load(); const info = packInfo(s);
  if (info.started && !info.active) { toast('限时礼包活动已结束'); return; }
  if (s.wallet.voucher < 680) { toast('奖学金不足 680，无法购买礼包'); return; }
  if (info.lastDay === dateKey()) { toast('今日已购买过，明天 0 点刷新'); return; }
  confirmModal({ title: '购买开学季限时礼包', okText: '确认购买（奖学金 680）',
    rows: [['消耗', '奖学金 ×680'], ['获得', '招新报名表 ×5 + 学灵碎片·A ×30 + 学能卡（大）×3'], ['限购', '每日 1 次 · 限时 7 天'], ['说明', '模拟数值，不涉及真实支付']],
    onOk() {
      if (!spend('voucher', 680, '购买限时礼包')) { toast('奖学金不足'); return; }
      const s2 = load(); s2.pack = s2.pack || {}; if (!s2.pack.start) s2.pack = { start: Date.now(), lastDay: '' }; s2.pack.lastDay = dateKey(); save(s2);
      grant('invokeTicket', 5, { source: '限时礼包·招新报名表', key: 'pack:t:' + dateKey() });
      grant('spiritShardA', 30, { source: '限时礼包·A 碎片', key: 'pack:a:' + dateKey() });
      grant('stoneL', 3, { source: '限时礼包·学能卡（大）', key: 'pack:l:' + dateKey() });
      try { if (window.CC && window.CC.spirit && window.CC.spirit.addPaidTickets) window.CC.spirit.addPaidTickets(5); } catch (e) {}
      closeModal(); renderTop(); if (currentRoute()) rerenderTop(); toast('礼包已到账：招新报名表 ×5、A 碎片 ×30、学能卡（大）×3');
    } });
}
function todayTasks(s) {
  if (s.daily.date !== dateKey()) { s.daily = { date: dateKey(), battleVoucher: 0, pveCount: 0, pveVoucher: 0, tasks: {}, taskClaimed: [], bonus: false }; save(s); }
  return s.daily;
}
export function markTask(ev, n = 1) {
  const s = load(); const d = todayTasks(s);
  DAILY_TASKS.filter(t => t.ev === ev).forEach(t => { d.tasks[t.ev] = (d.tasks[t.ev] || 0) + n; });
  if (ev === 'win') s.stats.wins = (s.stats.wins || 0) + n;
  if (ev === 'battle') s.stats.battles = (s.stats.battles || 0) + n;
  if (ev === 'trick') s.stats.tricks = (s.stats.tricks || 0) + n;
  save(s); renderTop(); renderLobby(); if (STACK.length) rerenderTop();
}
function taskProgress(s, t) { return Math.min(t.need, (s.daily.tasks && s.daily.tasks[t.ev]) || 0); }
function hasTaskClaimable(s = load()) {
  if (s.daily.date !== dateKey()) return false;
  const anyTask = DAILY_TASKS.some(t => taskProgress(s, t) >= t.need && !s.daily.taskClaimed.includes(t.id));
  const allDone = DAILY_TASKS.every(t => s.daily.taskClaimed.includes(t.id));
  return anyTask || (allDone && !s.daily.bonus);
}
function claimTask(id) {
  const t = DAILY_TASKS.find(x => x.id === id), s = load();
  if (!t) return false;
  if (s.daily.taskClaimed.includes(id)) { toast('该任务奖励已领取，不会重复到账'); return false; }
  const p = taskProgress(s, t);
  if (p < t.need) { toast('任务尚未完成：当前 ' + p + ' / ' + t.need + '，完成后即可领取'); return false; }
  grant(t.type, t.amount, { source: '每日任务·' + t.name, key: 'task:' + s.daily.date + ':' + id });
  addGrowth('task', 10);
  const s2 = load(); s2.daily.taskClaimed.push(id); save(s2);
  const allDone = DAILY_TASKS.every(x => s2.daily.taskClaimed.includes(x.id));
  if (allDone && !s2.daily.bonus) {
    s2.daily.bonus = true; save(s2);
    grant('voucher', 50, { source: '每日任务全完成', key: 'taskbonus:' + s2.daily.date });
    addGrowth('taskAll', 30);
    floatAt(window.innerWidth / 2, window.innerHeight * 0.4, '每日任务全完成 额外 奖学金×50');
  }
  renderTop(); renderLobby(); if (STACK.length) rerenderTop();
  floatAt(window.innerWidth / 2, window.innerHeight * 0.44, '获得 ' + curName(t.type) + '×' + t.amount);
  toast('任务奖励已领取');
  return true;
}
function claimAch(id) {
  const a = ACHS.find(x => x.id === id), s = load();
  if (!a) return false;
  if (s.granted['ach:' + id]) { toast('该成就奖励已领取'); return false; }
  if (a.get(s) < a.need) { toast('成就尚未达成：当前 ' + Math.min(a.get(s), a.need) + ' / ' + a.need); return false; }
  grant(a.type, a.amount, { source: '成就·' + a.name, key: 'ach:' + id });
  if (a.extra) grant(a.extra, 1, { source: '成就·' + a.name, key: 'ach:' + id + ':extra' });
  addGrowth('ach', 50);
  renderTop(); renderLobby(); if (STACK.length) rerenderTop();
  floatAt(window.innerWidth / 2, window.innerHeight * 0.4, '成就达成 获得 奖学金×' + a.amount);
  toast('成就奖励已领取');
  return true;
}
function checkinDoneToday(s = load()) { return s.checkin.lastDate === dateKey(); }
function doCheckin() {
  const s = load();
  if (checkinDoneToday(s)) { toast('今天已经签到过啦，明天再来'); return false; }
  s.checkin.streak = (s.checkin.streak || 0) + 1;
  s.checkin.lastDate = dateKey();
  const phase = ((s.checkin.streak - 1) % 7) + 1;
  s.checkin.days.push({ date: dateKey(), phase });
  save(s);
  const r = CHECKIN[phase - 1];
  grant(r.type, r.amount, { source: '签到第' + phase + '天', key: 'checkin:' + dateKey() });
  if (phase === 7) grant(CHECKIN_D7_EXTRA.type, CHECKIN_D7_EXTRA.amount, { source: '签到第7天·额外', key: 'checkin:7:extra:' + dateKey() });
  addGrowth('checkin', 15);
  renderTop(); renderLobby(); if (STACK.length) rerenderTop();
  floatAt(window.innerWidth / 2, window.innerHeight * 0.42, '签到第' + phase + '天 获得 ' + curName(r.type) + '×' + r.amount + (phase === 7 ? ' + ' + (ITEM_META[CHECKIN_D7_EXTRA.type] ? ITEM_META[CHECKIN_D7_EXTRA.type].name : CHECKIN_D7_EXTRA.type) + '×1' : ''));
  toast('签到成功（第' + phase + '天）');
  return true;
}
function openRecruitConfirm(n) {
  const cost = n === 10 ? 1600 : 160;
  const s = load();
  const cp = (UI.useCoupon && window.CC && CC.cycle) ? CC.cycle.bestCoupon('recruit', cost) : null;
  const pay = cp ? cost - cp.face : cost;
  confirmModal({ title: n === 10 ? '确认十连招募' : '确认单抽', okText: '确认招募',
    off: s.wallet.voucher < pay, offMsg: '奖学金不足，可前往模拟充值（'+STD_NOTATION+'）',
    rows: [
      ['消耗', `${money('voucher')} 奖学金 ×${fmt(cost)}` + (cp ? ` − 抵价券 ${cp.face}（满${cp.min}）` : '')],
      ['实付', `${money('voucher')} 奖学金 ×${fmt(pay)}` + (cp ? ' · 单笔限用 1 张' : ' · 未使用抵价券')],
      ['获得', n === 10 ? '学伴 ×10（必出精英·常胜）' : '学伴 ×1'],
      ['当前余额', '奖学金 ' + fmt(s.wallet.voucher)],
      ['招募后', '奖学金 ' + fmt(s.wallet.voucher - pay)],
    ],
    onOk: () => doRecruit(n) });
}
function doRecruit(n) {
  const cost = n === 10 ? 1600 : 160;
  const cp = (UI.useCoupon && window.CC && CC.cycle) ? CC.cycle.bestCoupon('recruit', cost) : null;
  const pay = cp ? cost - cp.face : cost;
  if ((load().wallet.voucher || 0) < pay) { toast('奖学金不足，可前往模拟充值（游戏内虚拟，不涉及真实货币交易）'); return false; }
  if (!spend('voucher', pay, '学生招募·' + (n === 10 ? '十连' : '单抽'))) { toast('奖学金不足，可前往模拟充值'); return false; }
  if (cp && window.CC && CC.cycle) CC.cycle.useCoupon('recruit', cost, cp.id);
  const s = load();
  const res = [];
  for (let i = 0; i < n; i++) res.push(HEROES[1 + Math.floor(Math.random() * (HEROES.length - 1))]);
  if (n === 10 && !res.some(h => h.k === 'cs')) res[Math.floor(Math.random() * res.length)] = HEROES[0];
  res.forEach(h => { if (!s.collection.includes(h.k)) s.collection.push(h.k); });
  save(s);
  const sl = load(); sl.recruitLog = (sl.recruitLog || []).concat(res.map(h => ({ k: h.k, n: h.n, q: h.q, im: h.im, ts: Date.now() }))).slice(-20); save(sl);
  addGrowth('recruit', 30);
  renderTop(); renderLobby(); if (STACK.length) rerenderTop();
  const cards = res.map((h, i) => `<div class="fcard"><div class="flip" style="--d:${(i * .06).toFixed(2)}s"><img class="bk" src="assets/v5/cardback.png" alt=""><img class="out" src="${h.im}" alt="${h.n}"></div><b class="fname">${h.n}</b><span class="fq ${qCls(h.q)}">${h.q}</span></div>`).join('');
  modal(`<div class="fres"><h3>招募结果</h3><div class="fgrid">${cards}</div><div class="mact"><button class="btn pri" data-act="recruitOk">确认收入</button></div></div>`, 'full');
  floatAt(window.innerWidth / 2, window.innerHeight * 0.4, '招募完成 ×' + n);
  return res;
}
function openBuyConfirm(id) {
  const it = SHOP.find(x => x.id === id); if (!it) return;
  const s = load();
  if ((s.items[it.type] || 0) > 0) { toast('已拥有该商品，可在装扮或对应页面装备'); return; }
  const cp = (UI.useCoupon && window.CC && CC.cycle) ? CC.cycle.bestCoupon('shop', it.price) : null;
  const pay = cp ? it.price - cp.face : it.price;
  const ok = s.wallet.voucher >= pay;
  confirmModal({ title: '确认购买', okText: '确认购买', off: !ok, offMsg: '奖学金不足，可前往模拟充值',
    rows: [
      ['消耗', `${money('voucher')} 奖学金 ×${fmt(it.price)}` + (cp ? ` − 抵价券 ${cp.face}（满${cp.min}）` : '')],
      ['实付', `${money('voucher')} 奖学金 ×${fmt(pay)}` + (cp ? ' · 单笔限用 1 张' : ' · 未使用抵价券')],
      ['获得', `${it.name} ×${it.amount}`],
      ['当前余额', '奖学金 ' + fmt(s.wallet.voucher)],
      ['购买后', '奖学金 ' + fmt(s.wallet.voucher - pay)],
    ],
    onOk: () => {
      const cp2 = (UI.useCoupon && window.CC && CC.cycle) ? CC.cycle.bestCoupon('shop', it.price) : null;
      const pay2 = cp2 ? it.price - cp2.face : it.price;
      if ((load().wallet.voucher || 0) < pay2) { toast('奖学金不足'); return; }
      if (!spend('voucher', pay2, '学分商店·' + it.name)) { toast('奖学金不足'); return; }
      if (cp2 && window.CC && CC.cycle) CC.cycle.useCoupon('shop', it.price, cp2.id);
      grant(it.type, it.amount, { source: '学分商店·' + it.name, key: 'shop:' + id + ':' + Date.now() });
      closeModal(); renderTop(); renderLobby(); if (STACK.length) rerenderTop();
      floatAt(window.innerWidth / 2, window.innerHeight * 0.42, '获得 ' + it.name);
      toast('购买成功：' + it.name);
    } });
}
function buyShop(id) {
  const it = SHOP.find(x => x.id === id); if (!it) return false;
  const cp = (UI.useCoupon && window.CC && CC.cycle) ? CC.cycle.bestCoupon('shop', it.price) : null;
  const pay = cp ? it.price - cp.face : it.price;
  if ((load().wallet.voucher || 0) < pay) { toast('奖学金不足，可前往模拟充值'); return false; }
  if (!spend('voucher', pay, '学分商店·' + it.name)) { toast('奖学金不足，可前往模拟充值'); return false; }
  if (cp && window.CC && CC.cycle) CC.cycle.useCoupon('shop', it.price, cp.id);
  grant(it.type, it.amount, { source: '学分商店·' + it.name, key: 'shop:' + id + ':' + Date.now() });
  renderTop(); renderLobby(); if (STACK.length) rerenderTop();
  floatAt(window.innerWidth / 2, window.innerHeight * 0.42, '获得 ' + it.name);
  toast('购买成功：' + it.name);
  return true;
}
function equipItem(k) {
  const s = load();
  if (!((s.items[k] || 0) > 0)) { toast('尚未拥有该装扮，可前往学分商店获取'); return false; }
  s.equip = s.equip || {};
  if (s.equip[k]) { delete s.equip[k]; toast('已卸下'); } else { s.equip[k] = true; toast('已装备'); }
  save(s);
  if (currentRoute() === 'decor' || currentRoute() === 'admissions') rerenderTop();
  return true;
}
function openExchange(i) {
  const it = EX_ITEMS[i]; if (!it) return;
  const s = load();
  const ok = s.wallet.ticket >= it.need;
  confirmModal({ title: '确认兑换', okText: '确认兑换', off: !ok, offMsg: '学券不足，可通过每日任务与签到获得',
    rows: [
      ['消耗', `${money('ticket')} 学券 ×${it.need}`],
      ['获得', it.name],
      ['当前余额', '学券 ' + fmt(s.wallet.ticket)],
      ['兑换后', '学券 ' + fmt(s.wallet.ticket - it.need)],
    ],
    onOk: () => {
      if (!spend('ticket', it.need, '福利兑换·' + it.name)) { toast('学券不足'); return; }
      grant(it.type, it.amount, { source: '福利兑换·' + it.name, key: 'ex:' + it.id + ':' + Date.now() });
      closeModal(); renderTop(); renderLobby(); if (STACK.length) rerenderTop();
      floatAt(window.innerWidth / 2, window.innerHeight * 0.42, '获得 ' + it.name);
      toast('兑换成功：' + it.name);
    } });
}
function openResetConfirm() {
  confirmModal({ title: '确认清空本地存档', okText: '确认清空',
    rows: [['影响', '货币、道具、邮件、图鉴、签到与任务进度'], ['保留', '无（清空后重新赠送入学礼包）'], ['范围', '仅本机浏览器，不影响其他数据']],
    onOk: () => {
      localStorage.removeItem(SKEY); _lastWallet = null;
      ensureNewbieMail(load());
      closeModal(); closeAll(); renderLobby(); toast('存档已清空，欢迎重新入学');
    } });
}

/* ---------- 对局 / PVE 结算掉落（battleId 幂等；每日上限） ---------- */
export function settleBattle(battleId, result = 'win', opts = {}) {
  const s0 = load();
  const key = 'battle:' + battleId;
  if (s0.granted[key]) return { duplicate: true, voucher: 0, ticket: 0, credit: 0, star: 0 };
  const s = load(); const d = todayTasks(s);
  const win = result === 'win' || result === 'pve-clear';
  const out = { voucher: 0, ticket: 0, credit: 0, star: 0, capped: false };
  const mode = opts.mode || 'pvp';
  if (mode === 'pve') {
    const pid = opts.pveId || 'stage1';
    const firstClear = !s.pveCleared.includes(pid);
    if (firstClear) { out.voucher = 30; s.pveCleared.push(pid); }
    else if ((d.pveCount || 0) < 5 && (d.pveVoucher || 0) < 25) {
      const v = Math.min(5, 25 - (d.pveVoucher || 0));
      out.voucher = v; d.pveCount = (d.pveCount || 0) + 1; d.pveVoucher = (d.pveVoucher || 0) + v;
    } else { out.ticket = 30; out.credit = 20; out.capped = true; }
  } else {
    const want = win ? 10 : 3;
    const cap = 60 + ((window.CC && CC.rank && CC.rank.voucherBonus) ? CC.rank.voucherBonus() : 0);
    const left = cap - (d.battleVoucher || 0);
    if (left > 0) { out.voucher = Math.min(want, left); d.battleVoucher = (d.battleVoucher || 0) + out.voucher; }
    else { out.ticket = win ? 40 : 15; out.credit = 10; out.capped = true; }
    out.ticket += win ? 30 : 10; out.credit += win ? 20 : 8; out.star += win ? 3 : 1;
  }
  s.stats.battles = (s.stats.battles || 0) + 1;
  if (win) s.stats.wins = (s.stats.wins || 0) + 1;
  save(s);
  addGrowth('battle', 20);
  if (win) addGrowth('win', 15);
  if (mode === 'pve' && out.voucher === 30) addGrowth('pveFirst', 50);
  if (window.CC && CC.rank && CC.rank.onBattle) CC.rank.onBattle(win, mode);
  if (window.CC && CC.spirit && CC.spirit.onBattle) CC.spirit.onBattle(win);
  try {
    if (window.CC && CC.cycle) {
      if (mode === 'pve') { if (!s0.pveCleared.includes(opts.pveId || 'stage1')) CC.cycle.onPveFirst({ pveId: opts.pveId || 'stage1' }); CC.cycle.onPveClear(); }
      CC.cycle.onBattle({ win, mode });
    }
  } catch (e) {}
  const s2 = load(); d.tasks = d.tasks || {};
  d.tasks.battle = (d.tasks.battle || 0) + 1;
  if (win) d.tasks.win = (d.tasks.win || 0) + 1;
  save(s2);
  const s3 = load(); s3.granted[key] = Date.now(); save(s3);
  Object.keys(out).forEach(k => { if (k !== 'capped' && k !== 'voucher' && out[k] > 0) grant(k, out[k], { source: '对局结算', key: key + ':' + k }); });
  if (out.voucher > 0) grant('voucher', out.voucher, { source: mode === 'pve' ? 'PVE 结算' : '对局结算', key: key + ':voucher' });
  renderTop(); renderLobby(); if (STACK.length) rerenderTop();
  return out;
}
function showBattleResult(out, extra = {}) {
  const rows = CURRENCIES.filter(c => out[c.k] > 0);
  const max = Math.max(1, ...rows.map(c => out[c.k]));
  resultModal({ title: '本局获得', sub: (extra.mode === 'pve' ? 'PVE 掉落' : '对局结算') + (out.capped ? ' · 今日奖学金已达上限，超出部分转为学券/学分' : ''),
    rewards: rows.map(c => ({ k: c.k, amount: out[c.k], hi: rows.length > 1 && out[c.k] === max })),
    extra: rows.length ? '每日上限：对局 60 / PVE 25 / 任务 50（本地 0 点重置）；同一 battleId 重复结算不会重复发奖。' : '本局无货币掉落；每日上限内的对局才会产出奖学金。' });
}

/* ============================================================
 * 兼容 v6 open* API（全部改为路由跳转）
 * ============================================================ */
let _shopTab = '外观', _decorSel = 'cardback', _taskTab = 'daily', _mailSel = null;
const openGift = () => nav('benefit', { t: 'gift' });
const openRecharge = () => nav('recharge', {});
const openMail = () => nav('mail', {});
const openTasks = (tab = 'daily') => { UI.taskT = tab; nav('tasks', { t: tab }); };
const openCheckin = () => nav('events', { t: 'sign' });
const openActivity = () => nav('events', { t: 'act' });
const openCollection = () => nav('heroes', {});
const openHeroDetail = (k) => { if (STACK[STACK.length - 1] && STACK[STACK.length - 1].name === 'hero') nav('hero', { k }); else push('hero', { k: k || 'cs' }); };
const openRecruit = () => nav('admissions', { t: 'recruit' });
const openShop = (tab) => { if (tab) UI.shopCat = tab; nav('admissions', { t: 'shop' }); };
const openBag = () => nav('bag', {});
const openDecor = (sel) => { if (sel && DECOR_KEYS.includes(sel)) UI.decorK = sel; nav('decor', {}); };
const openPack = () => nav('pack', {});
const openBook = () => nav('book', {});
const openRank = () => nav('rank', {});
const openLucky = () => nav('lucky', {});
const openArena = () => nav('arena', {});
const openWish = () => nav('admissions', { t: 'wish' });
const openPrivilege = () => nav('privilege', {});
const openMonth = () => nav('month', {});
const openPet = () => nav('partner', {});
const openClub = () => nav('club', {});
const openMore = () => nav('more', {});
const openSettings = () => nav('settings', {});
const openPlaceholder = (title = '功能') => rulesModal(title + ' · 即将开放', '<p>该功能正在筹备中，先在大厅或「更多」里逛逛其他入口吧。</p>');
const closeSheet = () => closeModal();
const openTier = () => nav('tier', {});

/* ============================================================
 * 事件分发
 * ============================================================ */
function handleAct(act, el, e) {
  // v10 模块分发（pve / 学阶 / 学灵，模块代码在独立文件）
  if (act && act.indexOf('pve') === 0 && act !== 'pveMenu') { if (window.CC && CC.pve) CC.pve.act(act, el, e); return; }
  if (act && (act.indexOf('rk') === 0 || act === 'xuejie')) { if (window.CC && CC.rank) CC.rank.act(act, el, e); return; }
  if (act && act.indexOf('spirit') === 0) { if (window.CC && CC.spirit) CC.spirit.act(act, el, e); return; }
  if (act && act.indexOf('cy') === 0) { if (window.CC && CC.cycle) CC.cycle.act(act, el, e); return; }
  switch (act) {
    case 'back': back(); break;
    case 'close': closeModal(); break;
    case 'confirmOk':
      if (_confirmOff) { toast(_confirmOffMsg || '条件未达成'); break; }
      { const cb = _confirmCb; closeModal(); if (cb) cb(); }
      break;
    case 'nav': {
      const to = el.dataset.to || 'more';
      if (to === 'admissions') { UI.admT = el.dataset.t || 'recruit'; nav('admissions', { t: el.dataset.t || 'recruit' }); }
      else if (to === 'events') { nav('events', { t: el.dataset.t || 'act' }); }
      else if (to === 'benefit') { nav('benefit', { t: el.dataset.t || 'gift' }); }
      else if (to === 'tasks') { nav('tasks', { t: el.dataset.t || 'daily' }); }
      else nav(to, {});
      break;
    }
    case 'curDrawer': toggleCurPop(); break;
    case 'curGo': closeCurPop(); handleAct('nav', el, e); break;
    case 'tabLobby': closeAll(); break;
    case 'mode': {
      const m = el.dataset.mode; const s = load(); s.mode = m; save(s);
      $$('#lv3Modes .lv3-mode').forEach(x => x.classList.toggle('on', x.dataset.mode === m));
      break;
    }
    case 'pveMenu': UI.pveMenu = !UI.pveMenu; renderLobby(); break;
    case 'startBattle': goBattle(load().mode || 'rank'); break;
    case 'play': goBattle(el.dataset.mode || 'practice'); break;
    case 'gift': openGift(); break;
    case 'recharge': if (el.closest('.m-ov')) closeModal(); openRecharge(); break;
    case 'rechargeTier': openRechargeConfirm(+el.dataset.amt); break;
    case 'mail': openMail(); break;
    case 'mailF': UI.mailF = el.dataset.f; UI.mailSel = null; rerenderTop(); break;
    case 'mailOpen': openMailDetail(el.dataset.id); break;
    case 'mailClaim': { const id = el.dataset.id; claimMail(id); if (currentRoute() === 'mail') { UI.mailSel = id; rerenderTop(); } break; }
    case 'mailClaimAll': { const n = claimAllMail(); if (!n) toast('暂无可领取的附件'); if (currentRoute() === 'mail') rerenderTop(); break; }
    case 'mailStar': {
      const s = load(); const m = s.mails.find(x => x.id === el.dataset.id);
      if (m) {
        m.starred = !m.starred; save(s);
        const wrap = el.closest('.v19-mail');
        if (wrap && wrap.dataset.sel) UI.mailSel = wrap.dataset.sel;
        renderTop(); if (currentRoute() === 'mail') rerenderTop();
        toast(m.starred ? '已收藏该邮件' : '已取消收藏');
      }
      break;
    }
    case 'mailDeleteRead': {
      const s = load(); const del = s.mails.filter(mailDeletable);
      if (!del.length) { toast('没有已读邮件可删除'); break; }
      const now = Date.now(); del.forEach(m => { m.deletedAt = now; }); save(s);
      UI.mailSel = null; _mailSel = null; renderTop(); if (currentRoute() === 'mail') rerenderTop();
      toast('已删除 ' + del.length + ' 封已读邮件');
      break;
    }
    case 'mailBox': {
      const s = load(); const all = mailListOf(s); const got = all.filter(m => m.claimedAt).length;
      rulesModal('邮件珍藏盒', `<p>邮件珍藏盒用于保存已领取的邮件与纪念信件；当前版本可在邮箱中回看全部已领取邮件。</p><p>邮箱容量：<b>${all.length}/1000</b> · 已领取 <b>${got}</b> 封 · 可领取 <b>${all.filter(mailClaimable).length}</b> 封。</p>`);
      break;
    }
    case 'mailHelp': rulesModal('邮箱说明', '<p>· 附件每封只到账一次，领取后不会重复发放。<br>· 未读邮件会显示红点与「新」标记，打开后自动消除。<br>· 「全部领取」会一次领取所有可领取附件，并汇总展示所有获得物品。<br>· 「删除已读」只清理已打开过的邮件，不影响未读邮件。<br>· 邮件过期后附件不可领取，请及时查看。</p>'); break;
    case 'rewardClose': closeModal(); break;
    case 'mailDelete': {
      const s = load(); const m = s.mails.find(x => x.id === el.dataset.id);
      if (m) { m.deletedAt = Date.now(); save(s); }
      UI.mailSel = null; renderTop(); if (currentRoute() === 'mail') rerenderTop(); toast('已处理该邮件');
      break;
    }
    case 'giftDay': claimGiftDay(+el.dataset.d); break;
    case 'giftTry': closeAll(); toast('正在前往试用对局…'); setTimeout(() => { window.location.href = 'index.html?trial=changSheng&from=lobby-v3'; }, 320); break;
    case 'cumClaim': claimCum(+el.dataset.i); break;
    case 'monthBuy': monthBuy(); break;
    case 'monthClaim': monthClaim(); break;
    case 'packBuy': packBuy(); break;
    case 'tasks': openTasks(); break;
    case 'taskTab': nav('tasks', { t: el.dataset.tab }); break;
    case 'taskClaim': claimTask(el.dataset.id); break;
    case 'achClaim': claimAch(el.dataset.id); break;
    case 'checkin': openCheckin(); break;
    case 'checkinClaim': doCheckin(); break;
    case 'activity': openActivity(); break;
    case 'eventTab': nav('events', { t: el.dataset.tab }); break;
    case 'benefitTab': nav('benefit', { t: el.dataset.tab }); break;
    case 'admTab': nav('admissions', { t: el.dataset.tab }); break;
    case 'collection': openCollection(); break;
    case 'heroF': UI.heroF = el.dataset.f; rerenderTop(); break;
    case 'heroReset': UI.heroF = 'all'; UI.heroQ = ''; rerenderTop(); break;
    case 'heroOpen': openHeroDetail(el.dataset.k); break;
    case 'heroPick': {
      const s = load(); s.heroPick = el.dataset.k; save(s); rerenderTop(); toast('已设为出战学伴');
      break;
    }
    case 'recruit': openRecruitConfirm(+el.dataset.n); break;
    case 'recruitOk': closeModal(); toast('已收入学伴图鉴'); if (currentRoute() === 'admissions') rerenderTop(); break;
    case 'shop': openShop(); break;
    case 'shopCat': UI.shopCat = el.dataset.cat; UI.shopF = 'all'; rerenderTop(); break;
    case 'shopF': UI.shopF = el.dataset.f; rerenderTop(); break;
    case 'shopBuy': openBuyConfirm(el.dataset.id); break;
    case 'exchange': openExchange(+el.dataset.i); break;
    case 'equip': equipItem(el.dataset.k); break;
    case 'decor': openDecor(); break;
    case 'decorSel': UI.decorK = el.dataset.k; rerenderTop(); break;
    case 'bag': openBag(); break;
    case 'bagSel': UI.bagK = el.dataset.k; rerenderTop(); break;
    case 'bagF': UI.bagF = el.dataset.f; rerenderTop(); break;
    case 'bagReset': UI.bagF = 'all'; UI.bagQ = ''; rerenderTop(); break;
    case 'pack': openPack(); break;
    case 'book': openBook(); break;
    case 'rank': openRank(); break;
    case 'lucky': openLucky(); break;
    case 'arena': openArena(); break;
    case 'wish': openWish(); break;
    case 'privilege': openPrivilege(); break;
    case 'month': openMonth(); break;
    case 'pet': openPet(); break;
    case 'club': openClub(); break;
    case 'more': openMore(); break;
    case 'settings': openSettings(); break;
    case 'tier': openTier(); break;
    case 'member': nav('member', {}); break;
    case 'memberTab': nav('member', { t: el.dataset.tab }); break;
    case 'memberStep': UI.memberStep = +el.dataset.lv; rerenderTop(); break;
    case 'memberClaim': { const lv = +el.dataset.lv; if (el.dataset.off) { toast('成长值未达该等级，完成对局/任务/签到可积累成长值'); break; } claimMemberPack(lv); break; }
    case 'ai': nav('ai', {}); break;
    case 'aiPersona': { const st = load(); st.aiPersona = el.dataset.k; save(st); rerenderTop(); break; }
    case 'aiMode': { const st = load(); st.aiMode = el.dataset.m; save(st); rerenderTop(); toast('AI 同伴模式已切换为 ' + (el.dataset.m === 'A' ? '离线' : el.dataset.m === 'B' ? '云端' : '关闭')); break; }
    case 'aiKeySave': {
      const ep = ($('#aiEp') || {}).value || '', md = ($('#aiModel') || {}).value || '', ky = ($('#aiKey') || {}).value || '';
      try { localStorage.setItem('cc_ai_ep', ep.trim()); localStorage.setItem('cc_ai_model', md.trim()); localStorage.setItem('cc_ai_key', ky.trim()); } catch (x) {}
      toast(ky.trim() ? '云端配置已保存（仅存本机）' : '已保存；无 Key 时自动回落离线对白'); rerenderTop(); break;
    }
    case 'aiQuick': case 'aiSend': {
      const inp = $('#aiInput');
      const q = act === 'aiQuick' ? el.dataset.q : ((inp && inp.value) || '').trim();
      if (!q) { toast('先输入想聊的内容吧'); break; }
      if (inp) inp.value = '';
      UI.aiMsgs = (UI.aiMsgs || []).concat([{ who: 'me', text: q }]);
      const st = load();
      const finish = (text, act2) => {
        UI.aiTyping = false;
        UI.aiMsgs = (UI.aiMsgs || []).concat([{ who: 'ai', text: aiFilter(text), act: act2 || '' }]);
        rerenderTop();
        const lst = $('#aiList'); if (lst) lst.scrollTop = lst.scrollHeight;
      };
      UI.aiTyping = true; rerenderTop();
      const local = () => { const r = aiLocalReply(q); finish(r.a, r.act); };
      if (st.aiMode === 'B' && localStorage.getItem('cc_ai_key') && localStorage.getItem('cc_ai_ep')) {
        aiCloudReply(q).then(t => finish(t)).catch(() => local());
      } else {
        if (st.aiMode === 'B') toast('云端 AI 未配置接口地址/密钥，本次用离线对白');
        setTimeout(local, 420 + Math.random() * 380);
      }
      break;
    }
    case 'soonHint': {
      const HINT = {
        rank: ['荣耀榜 · 暂未开放', '<p>荣耀榜需要真实的联机赛季数据支撑。当前单机模式不提供全服榜单，也不会展示空列表或全 0 排名。</p><p><b>解锁条件：</b>Supabase + Render 联机与赛季下发落地后开放；届时按赛季学星实时排名并发放奖励。</p><p>现在可以先去<b>段位阶梯</b>查看学星段位，学星不会清零。</p>'],
        lucky: ['幸运签 · 暂未开放', '<p>幸运签将在<b>签到应援活动开放后</b>上线，届时每日可摇一支幸运签领取随机小奖励。</p><p>开放前不会产生任何消耗，也不会发放额外奖励；可以先完成<b>每日任务</b>与<b>七日签到</b>。</p>'],
        partner: ['默契养成 · 即将开放', '<p>默契养成将在<b>后续版本</b>上线：与学伴一起自习、完成任务提升默契度。</p><p>当前可在书桌场景点击<b>文具铺</b>、<b>值日</b>、<b>图鉴</b>进入已开放子功能。</p>'],
        wish: ['心愿池 · 筹备中', '<p>心愿墙将在<b>后续版本</b>上线，开放后可查看本期概率与奖池，并用许愿星兑换限定学伴与装扮。</p><p>开放前不会产生任何消耗，也不会发放额外奖励。</p>'],
        club: ['班级社团 · 筹备中', '<p>班级社团将在<b>后续版本</b>上线，开放后可组队完成社团任务、累积社团贡献并兑换专属装扮。</p><p>开放前不会产生任何消耗，也不会发放额外奖励。</p>'],
        arena: ['竞技场 · 筹备中', '<p>竞技场正在筹备，开放后可参与三局两胜晋级赛并领取段位首胜奖励。</p><p>当前可先去<b>排位赛</b>积累学星，冲击段位阶梯。</p>'],
        pack: ['限时礼包 · 筹备中', '<p>下一期限时礼包开放时间以游戏内公告为准；开放前不会产生任何消耗。</p>'],
      };
      const h = el.dataset.hint && HINT[el.dataset.hint];
      if (h) { rulesModal(h[0], h[1]); break; }
      rulesModal('即将开放', '<p>该活动正在筹备中，开放时间以校园喇叭公告为准；开放前不会产生任何消耗，也不会发放额外奖励。</p><p>可以先看看已开放的内容：<b>开学福利</b>、<b>七日签到</b>、<b>每日任务</b>、<b>学生招募</b>与<b>学分商店</b>。</p>'); break;
    }
    case 'hot': {
      const id = el.dataset.id;
      if (id === 'study') rulesModal('自习室 · 筹备中', '<p>自习室正在布置中（筹备中）：开放后可供学伴自习提升默契度，当前版本不产出奖励。</p><p>默契养成将在后续版本上线，敬请期待。</p>');
      else if (id === 'shop') { UI.shopCat = '道具'; UI.admT = 'shop'; nav('admissions', { t: 'shop' }); }
      else if (id === 'duty') nav('tasks', { t: 'daily' });
      else if (id === 'dex') nav('heroes', {});
      break;
    }
    case 'resetSave': openResetConfirm(); break;
    case 'heroUnlock': {
      const k = el.dataset.k; const cost = HERO_UNLOCK[k]; if (!cost) break;
      const h = HEROES.find(x => x.k === k); const st = load();
      if (st.collection.includes(k)) { toast('已拥有该学伴'); break; }
      if ((st.wallet.credit || 0) < cost) { toast('学分不足：需要 ' + cost + '，当前 ' + (st.wallet.credit || 0)); break; }
      confirmModal({ title: '学分解锁 · ' + h.n, rows: [['学伴', h.n + '（' + h.t + '）'], ['消耗', '学分 ' + cost + '（当前 ' + (st.wallet.credit || 0) + '）'], ['结果', '收录图鉴，可设为出战学伴']], okText: '确认解锁', onOk: () => {
        const s2 = load(); if ((s2.wallet.credit || 0) < cost) return; s2.wallet.credit -= cost; if (!s2.collection.includes(k)) s2.collection.push(k); save(s2);
        toast('已解锁学伴「' + h.n + '」'); renderTop(); renderLobby(); rerenderTop();
      } });
      break;
    }
    case 'couponToggle': { UI.useCoupon = !UI.useCoupon; if (currentRoute()) rerenderTop(); toast(UI.useCoupon ? '结算时自动使用 1 张抵价券（单笔限 1 张、每日 2 张）' : '已关闭抵价券自动抵扣'); break; }
    case 'sideToggle': { UI.sideMini = !UI.sideMini; try { localStorage.setItem('cc_side_mini', UI.sideMini ? '1' : '0'); } catch (e) {} renderLobby(); break; }
    case 'busMute': {
      const b = el.dataset.bus; try { const sf = window.CCSfx; if (sf && sf.setBusMute) { const now = sf.isBusMuted(b); sf.setBusMute(b, !now); toast(b + (now ? ' 已开启' : ' 已静音')); } } catch (e) {}
      if (currentRoute()) rerenderTop(); break;
    }
    case 'audioAudit': runAudioAudit(); break;
    case 'audioPrioTest': audioPrioTest(); break;
    case 'voiceConc': {
      const sf = window.CCSfx; if (!sf) break;
      const cur = sf.getConcurrency(); const nx = Math.max(1, Math.min(4, cur + (+el.dataset.n || 1)));
      sf.setConcurrency(nx); try { localStorage.setItem('cc_voice_conc', String(nx)); } catch (e) {}
      const bc = document.getElementById('audConc'); if (bc) bc.textContent = nx;
      toast('语音并发上限 = ' + nx); break;
    }
    case 'clearFallback': try { if (window.CCSfx && window.CCSfx.clearFallbacks) window.CCSfx.clearFallbacks(); } catch (e) {} if (currentRoute()) rerenderTop(); toast('语音回退记录已清空'); break;
    case 'guideHeroGo': { const cfg = (window.CC_CONFIG && window.CC_CONFIG.newbieGuide) || {}; const tg = cfg.heroTarget || 'chen'; closeHeroGuide(); nav('hero', { k: tg }); break; }
    case 'guideHeroClose': closeHeroGuide(); break;
    case 'muteToggle': { try { const sf = window.CCSfx; const m = sf ? sf.isMuted() : (localStorage.getItem('cc_vol_muted') === '1'); if (sf) sf.setMuted(!m); else localStorage.setItem('cc_vol_muted', !m ? '1' : '0'); } catch (e) {} if (currentRoute()) rerenderTop(); break; }
    case 'heroSay': { const line = el.dataset.t || ''; if (line) { try { if (window.CCSfx) window.CCSfx.say(line, 'hero', el.dataset.c || ''); } catch (e) {} toast('「' + line + '」'); } break; }
    case 'sfxToggle': { const s = load(); s.sfx = s.sfx === false ? true : false; save(s); rerenderTop(); toast(s.sfx ? '提示音效已开启' : '提示音效已关闭'); break; }
    case 'chatShow': rulesModal('校园喇叭', '<p>新生报到礼已开启：可在「开学福利」领取三日卷轴奖励；每日 0 点签到刷新，连续 7 天可得奖学金 ×100。</p>'); break;
    case 'plus': { const k = el.dataset.k; if (k === 'voucher') openRecharge(); else if (k === 'ticket') openTasks(); else if (k === 'credit') openTasks('ach'); else toast(curName(k) + '：可通过签到 / 对局 / 任务获得'); break; }
    case 'placeholder': break;
    case 'chat': toast('校园喇叭：新生报到礼已开启，记得去「开学福利」领取～'); break;
    default: break;
  }
}
function bind() {
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) {
      const ov = e.target.closest('.m-ov');
      if (ov && e.target === ov && !ov.classList.contains('full')) { closeModal(); return; }
      if (UI.curOpen && !e.target.closest('#curPop') && !e.target.closest('[data-act="curDrawer"]')) closeCurPop();
      return;
    }
    handleAct(el.dataset.act, el, e);
  });
  document.addEventListener('input', (e) => {
    if (e.target.id === 'heroQ') { UI.heroQ = e.target.value; const v = e.target.value; rerenderTop(); const n = $('#heroQ'); if (n) { n.focus(); n.setSelectionRange(v.length, v.length); } }
    else if (e.target.id === 'bagQ') { UI.bagQ = e.target.value; const v = e.target.value; rerenderTop(); const n = $('#bagQ'); if (n) { n.focus(); n.setSelectionRange(v.length, v.length); } }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const ov = $('#modalRoot .m-ov');
      if (ov) { if (!ov.classList.contains('full')) closeModal(); return; }
      if (UI.curOpen) { closeCurPop(); return; }
      if (STACK.length) { back(); return; }
    }
  });
  $('#lv3Center') && $('#lv3Center').addEventListener('click', (e) => {
    if (e.target.closest('#lv3Dots')) return;
    openGift();
  });
  window.addEventListener('cc:battle-end', (e) => {
    const d = e.detail || {};
    const out = settleBattle(d.battleId || ('b' + Date.now()), d.result || 'win', d.opts || {});
    if (!out.duplicate && d.showResult !== false) showBattleResult(out, { mode: (d.opts || {}).mode || 'pvp' });
  });
}

/* ---------- 初始化 ---------- */
function init() {
  const root = $('#lv3'); if (!root) return;
  let s = ensureNewbieMail(load());
  s.stats.loginDays = (s.stats.loginDays || 0) + (s.stats.lastLogin === dateKey() ? 0 : 1);
  s.stats.lastLogin = dateKey(); save(s);
  s = load();
  // 提前暴露 __LV3（v10 模块 rank/spirit/pve 经此访问共享工具与经济）
  window.__LV3 = {
    load, save, grant, spend, fmt, fmtHMS, settleBattle, markTask, addMail,
    openGift, openRecharge, openMail, openTasks, openCheckin, openBag, openMore, openActivity, openSettings, openCollection, openRecruit, openShop,
    openPack, openBook, openRank, openLucky, openArena, openWish, openDecor, openPrivilege, openMonth, openPet, openClub, openHeroDetail, equipItem,
    closeSheet, claimMail, claimAllMail, claimGiftDay, doRecharge, claimTask, claimAch, doCheckin, doRecruit, buyShop, claimCum, showBattleResult,
    render: renderLobby, toast, dateKey, TIERS, CUM, GIFT_DAYS, CHECKIN, DAILY_TASKS, ACHS, SHOP, CURRENCIES, HEROES,
    nav, push, replace, back, closeAll, openTier, openTierPage: openTier, openEvents: openActivity, route: currentRoute, stack: () => STACK.length,
    addGrowth, openMember: () => nav('member', {}), openAi: () => nav('ai', {}), memberInfo, claimMemberPack,
    TimeBase, SEASON, MEMBERSHIP, GROWTH_SRC, seasonInfo, chalkRegen, rerenderTop,
    ui: { head, pgTabs, pgChips, svg, ic, money, prog, emptyBox, esc, balOf, qb, modal, closeModal, confirmModal, resultModal, rulesModal },
    // 弹窗便捷别名：模块内 u.confirmModal / u.resultModal / u.rulesModal / u.modal 可直接调用
    modal, closeModal, confirmModal, resultModal, rulesModal,
  };
  setupAudioUI();
  try { if (window.CC && CC.cycle) CC.cycle.boot(); } catch (e) { console.warn('[cycle] boot failed', e); }
  /* 构建 #45：载入可热更配置表（assets/campus-config.json）并应用音频预算 / 数据断言 */
  try {
    if (window.CCConfig) CCConfig.load().then(function () {
      try { if (window.CCSfx && window.CCSfx.setConcurrency) { const _saved = localStorage.getItem('cc_voice_conc'); const _v = _saved ? +_saved : (((window.CC_CONFIG.audio || {}).voiceMaxConcurrent) || ((window.CC_CONFIG.voice || {}).maxConcurrent) || 1); window.CCSfx.setConcurrency(_v); } } catch (e) {}
      renderLobby(); renderTop();
    });
  } catch (e) {}
  setTimeout(function () { try { if (window.CC && window.CC.spirit && window.CC.spirit.auditAll) window.CC.spirit.auditAll(); } catch (e) {} }, 900);
  try { if (window.CCSfx) setTimeout(function () { window.CCSfx.sys('sys_login', '欢迎回到校园。'); }, 600); } catch (e) {}
  initEmber();
  bind();
  /* 构建 #47 UI 优化：小横屏（≤900px 且横屏）自动折叠两侧栏为图标列，
     防止赛季信息卡 / 开始对局按钮 / 中央主视觉在窄横屏互相叠压；
     用户手动切换过折叠态（cc_side_mini 已写入）则尊重用户选择 */
  try {
    const narrowLandscape = () => (window.innerWidth <= 900 && window.innerWidth >= window.innerHeight);
    if (narrowLandscape() && localStorage.getItem('cc_side_mini') === null) UI.sideMini = true;
    let _rzT = 0;
    window.addEventListener('resize', function () {
      clearTimeout(_rzT);
      _rzT = setTimeout(function () { try { if (!currentRoute() || currentRoute() === 'lobby') renderLobby(); } catch (e) {} }, 200);
    });
  } catch (e) {}
  const deep = parseHash();
  history.replaceState({ d: 0 }, '', deep ? hashOf(deep.name, deep.p) : '#/lobby');
  renderLobby();
  try { if (window.CCBgm) { window.CCBgm.switch && window.CCBgm.switch('bgm_hall_main'); const un = () => { try { window.CCBgm.unlock && window.CCBgm.unlock(); window.CCBgm.switch && window.CCBgm.switch('bgm_hall_main'); } catch (e) {} document.removeEventListener('pointerdown', un); }; document.addEventListener('pointerdown', un); } } catch (e) {}
  if (deep) {
    if (deep.name === 'admissions') UI.admT = deep.p.t;
    if (deep.name === 'events') UI.eventT = deep.p.t;
    if (deep.name === 'benefit') UI.benefitT = deep.p.t;
    push(deep.name, deep.p);
  }
  TimeBase.calibrate();
  { /* 构建 #46：赛季切换与归档统一由 CC.cycle.settle() 处理（S1 锚点 / 月度赛季 / 继承规则） */ }
  /* v15：新生报到礼提醒收敛到右上角公告铃铛，不再弹顶部悬浮条遮挡主视觉 */
  try { window.dispatchEvent(new CustomEvent('lv3:bell')); } catch (e) {}
  // 立绘轮播（5.2s 自动切换；圆点为指示器不可点）
  if (!initEmber._timer) initEmber._timer = setInterval(() => {
    if (STACK.length) return;
    const st = load(); st.slide = (st.slide + 1) % 3; save(st); updateSlides();
  }, 5200);
  root.dataset.ready = '1';
  // PVE 结算桥：读取牌局侧（campus-skin onover）落盘的 cc_pve_run
  try { if (window.CC && CC.pve && CC.pve.onSettle) CC.pve.onSettle(); } catch (x) {}
  window.dispatchEvent(new CustomEvent('lv3:ready'));
}
init();
