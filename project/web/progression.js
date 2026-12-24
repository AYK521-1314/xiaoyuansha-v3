// 校园杀 · 课间对决 — 学阶 & 选将 系统总规 V1（外壳规则层）
// 红线：本文件只服务“外层规则”（学阶 / 学伴池 / 禁用 / 选将框数量）；
//      牌局逻辑、事件结算、GameEvent 时序一律不动。
// 命名铁律：学阶、学灵、总学阶值、学伴、学段、校区；不出现任何旧式等级称谓。

/* ============================ 一、学阶系统（38 小阶 / 10 大阶 · 双轨） ============================ */

// 术语铁律（唯一口径）：
//   总学值 = 总声望 = 累计荣誉（honor，只增不减，主曲线）
//   将　灵 = 子资源池（spirit，总学值的子集，池上限 1,340 万硬约束）
//   学　灵 = 升阶消耗（入账即同时累计总学值与将灵；攒满双门槛自动升阶）
// 品质词表（普通/稀有/史诗/传说/限定）与学阶职务词表严禁混用。

// 将灵池上限（硬约束，任何路径不得超过）
export const SPIRIT_POOL_CAP = 13400000;

// 38 小阶双轨门槛（累计口径：达到该总学值/将灵即进入该小阶）
// 权威锚点：1 新生 0/0 · 12 课代表 176.6万/0 · 13 学生会干事 198.9万/20万
//   20 学生会部长 398.0万/41.9万 · 28 校务助理 751.0万/143.6万
//   32 校董助理 999.6万/328.3万 · 37 校务委员 1404.0万/1100万
//   38 名誉校长 1500万/1200万（封顶）
export const RANK_STAGES = [
  { level: 1, total: 0, spirit: 0 },
  { level: 2, total: 112400, spirit: 0 },
  { level: 3, total: 234400, spirit: 0 },
  { level: 4, total: 366000, spirit: 0 },
  { level: 5, total: 507300, spirit: 0 },
  { level: 6, total: 658200, spirit: 0 },
  { level: 7, total: 818700, spirit: 0 },
  { level: 8, total: 988900, spirit: 0 },
  { level: 9, total: 1168700, spirit: 0 },
  { level: 10, total: 1358100, spirit: 0 },
  { level: 11, total: 1557200, spirit: 0 },
  { level: 12, total: 1766000, spirit: 0 },
  { level: 13, total: 1989000, spirit: 200000 },
  { level: 14, total: 2226400, spirit: 212131 },
  { level: 15, total: 2479500, spirit: 243417 },
  { level: 16, total: 2748300, spirit: 286195 },
  { level: 17, total: 3032700, spirit: 332805 },
  { level: 18, total: 3332800, spirit: 375583 },
  { level: 19, total: 3648500, spirit: 406869 },
  { level: 20, total: 3980000, spirit: 419000 },
  { level: 21, total: 4336200, spirit: 462699 },
  { level: 22, total: 4716800, spirit: 577906 },
  { level: 23, total: 5121600, spirit: 740785 },
  { level: 24, total: 5550700, spirit: 927500 },
  { level: 25, total: 6004100, spirit: 1114215 },
  { level: 26, total: 6481800, spirit: 1277094 },
  { level: 27, total: 6983700, spirit: 1392301 },
  { level: 28, total: 7510000, spirit: 1436000 },
  { level: 29, total: 8080100, spirit: 1724594 },
  { level: 30, total: 8684500, spirit: 2359500 },
  { level: 31, total: 9323100, spirit: 2994406 },
  { level: 32, total: 9996000, spirit: 3283000 },
  { level: 33, total: 10715700, spirit: 4085568 },
  { level: 34, total: 11480000, spirit: 5999384 },
  { level: 35, total: 12288800, spirit: 8283616 },
  { level: 36, total: 13142100, spirit: 10197432 },
  { level: 37, total: 14040000, spirit: 11000000 },
  { level: 38, total: 15000000, spirit: 12000000 },
];

// 10 大阶（称号词表固定，与品质词表严禁混用）；区间为小阶 level 闭区间
export const RANK_TIERS = [
  { id: "freshman", name: "新生", seg: "新生学段", from: 1, to: 1, 加框: 0, 进阶池: false, 可禁: false },
  { id: "classrep", name: "班委", seg: "新生学段", from: 2, to: 6, 加框: 0, 进阶池: false, 可禁: false },
  { id: "courserep", name: "课代表", seg: "骨干学段", from: 7, to: 12, 加框: 0, 进阶池: false, 可禁: true },
  { id: "unionmem", name: "学生会干事", seg: "骨干学段", from: 13, to: 16, 加框: 0, 进阶池: false, 可禁: true },
  { id: "unionmin", name: "学生会部长", seg: "管理学段", from: 17, to: 20, 加框: 0, 进阶池: true, 可禁: true },
  { id: "unionpre", name: "学生会主席", seg: "管理学段", from: 21, to: 24, 加框: 0, 进阶池: true, 可禁: true },
  { id: "affair", name: "校务助理", seg: "校务学段", from: 25, to: 28, 加框: 0, 进阶池: true, 可禁: true },
  { id: "boardast", name: "校董助理", seg: "校务学段", from: 29, to: 32, 加框: 1, 进阶池: true, 可禁: true },
  { id: "committee", name: "校务委员", seg: "荣誉学段", from: 33, to: 37, 加框: 1, 进阶池: true, 可禁: true, sub: ["风纪", "学务", "活动"] },
  { id: "honorary", name: "名誉校长", seg: "荣誉学段", from: 38, to: 38, 加框: 2, 进阶池: true, 可禁: true, frame: "gold", arena: "专属阵面" },
];

// 5 大学段（单线递进）
export const RANK_SEGMENTS = ["新生学段", "骨干学段", "管理学段", "校务学段", "荣誉学段"];

// 选将框（学伴池）扩容上限
export const MAX_BOXES = 12;

// 总学值的全局门槛（荣誉榜入围 / 排行门槛）= 顶阶总学值
export const HONOR_GATE = 15000000;

// 1.5 “?”说明弹窗文案
export const RANK_HELP =
  "「学阶」= 你在校园的身份等级（38 小阶 / 10 大阶），靠积累【学灵】升级。" +
  "· 总学值=累计荣誉（只增不减）；将灵=子资源池（上限 1,340 万）。" +
  "· 达到“课代表”（小阶 7）：可禁用不想用的学伴；" +
  "· 达到“学生会部长”（小阶 17）：解锁进阶学伴池；" +
  "· 达到“校董助理”（小阶 29）：选将框 +1；" +
  "· 登顶“名誉校长”（小阶 38）：获专属金色阵面与金框卡面，选将框再 +1。";

// 学伴/学阶相关的校园称谓（旧称谓迁移时一并清理）
export const RANK_TIER_NAMES = RANK_TIERS.map((t) => t.name);

/** 不变量断言（开发/自检用）：任何一阶 总学值≥将灵；将灵≤池上限；
 *  总学值单调递增且小阶间隔严格递增；大阶词表固定 10 个。返回错误列表（空=通过）。 */
export function assertRankInvariants() {
  const errs = [];
  if (RANK_STAGES.length !== 38) errs.push("小阶数必须为 38，实际 " + RANK_STAGES.length);
  if (RANK_TIERS.length !== 10) errs.push("大阶数必须为 10，实际 " + RANK_TIERS.length);
  const names = ["新生", "班委", "课代表", "学生会干事", "学生会部长", "学生会主席", "校务助理", "校董助理", "校务委员", "名誉校长"];
  RANK_TIERS.forEach((t, i) => { if (t.name !== names[i]) errs.push("大阶词表错位: " + t.name); });
  let prevTotal = -1, prevGap = -1, prevSpirit = -1;
  for (const s of RANK_STAGES) {
    if (s.total < s.spirit) errs.push("倒挂(总学值<将灵) 小阶" + s.level);
    if (s.spirit > SPIRIT_POOL_CAP) errs.push("将灵超池上限 小阶" + s.level);
    if (s.total <= prevTotal) errs.push("总学值非递增 小阶" + s.level);
    if (s.spirit < prevSpirit) errs.push("将灵非递增 小阶" + s.level);
    const gap = s.total - prevTotal;
    if (prevTotal >= 0 && gap <= prevGap) errs.push("小阶间隔非递增 小阶" + s.level);
    prevTotal = s.total; prevGap = gap; prevSpirit = s.spirit;
  }
  const top = RANK_STAGES[37];
  if (top.total !== 15000000 || top.spirit !== 12000000) errs.push("顶阶锚点应为 1500万/1200万");
  return errs;
}

// —— 门槛函数（总规 1.4）——
function stageIndex(player) {
  // 兼容：传入存档对象 / 带 rankIndex 的玩家视图 / 直接传小阶序号数字
  if (typeof player === "number") return Math.max(0, Math.min(37, player | 0));
  if (!player) return 0;
  if (typeof player.rankIndex === "number") return Math.max(0, Math.min(37, player.rankIndex | 0));
  const lv = (player.rank && player.rank.level) || 1;
  return Math.max(0, Math.min(37, (lv | 0) - 1));
}
/** 小阶序号(0-37) → 大阶下标(0-9) */
export function tierIndexOfStage(stageIdx) {
  const lv = stageIdx + 1;
  for (let i = 0; i < RANK_TIERS.length; i++) {
    if (lv >= RANK_TIERS[i].from && lv <= RANK_TIERS[i].to) return i;
  }
  return RANK_TIERS.length - 1;
}
function tierIndex(player) {
  return tierIndexOfStage(stageIndex(player));
}

/** 进阶学伴池是否已解锁（≥ 学生会部长 大阶5 / 小阶17） */
export function 进阶池已解锁(player) {
  return RANK_TIERS[tierIndex(player)].进阶池;
}
/** 学阶加框数（校董助理 +1，名誉校长 +2） */
export function 学阶加框数(player) {
  return RANK_TIERS[tierIndex(player)].加框;
}
/** 是否可禁用学伴（≥ 课代表 大阶3 / 小阶7） */
export function 可禁用(player) {
  return RANK_TIERS[tierIndex(player)].可禁;
}
/** 特权加框数（预留：月卡/校园热线等特权；无则 0） */
export function 特权加框数(player) {
  if (!player) return 0;
  const p = player.privilege || (player.rank && player.rank.privilege) || null;
  const n = p && (p.extraBoxes | 0);
  return n > 0 ? n : 0;
}

/** 默认学阶存档 */
export function defaultRank() {
  return { level: 1, spirit: 0, honor: 0, seat: "风纪" };
}

/** 迁移旧学阶存档（旧 {level(1-10大阶),spirit,honor,seat} → 新 {level(1-38小阶),spirit,honor,seat}） */
export function migrateRank(save) {
  const r = (save && save.rank) || {};
  let out;
  if (typeof r.spirit === "number" && typeof r.honor === "number" && typeof r.level === "number") {
    let lv = Math.max(1, r.level | 0);
    if (lv <= 10 && save && save.__rankVer !== 2) {
      // 旧 1-10 大阶口径 → 映射到该大阶起始小阶
      const map = [1, 2, 7, 13, 17, 21, 25, 29, 33, 38];
      lv = map[Math.min(9, lv - 1)];
    }
    out = {
      level: Math.max(1, Math.min(38, lv)),
      spirit: Math.max(0, Math.min(SPIRIT_POOL_CAP, Math.floor(r.spirit))),
      honor: Math.max(0, Math.floor(r.honor)),
      seat: r.sub || r.seat || "风纪",
    };
  } else {
    // 旧结构：等级折算大阶→起始小阶，旧成长值折算为已积累的将灵/总学值
    const oldLv = Math.min(10, Math.max(1, parseInt(r.level, 10) || 1));
    const map = [1, 2, 7, 13, 17, 21, 25, 29, 33, 38];
    const oldExp = Math.max(0, parseInt(r.exp, 10) || 0);
    out = { level: map[oldLv - 1], spirit: Math.min(SPIRIT_POOL_CAP, oldExp), honor: oldExp, seat: "风纪" };
  }
  // 将灵是总学值的子集 + 池上限（双约束）
  out.spirit = Math.min(out.spirit, out.honor, SPIRIT_POOL_CAP);
  if (out.seat !== "风纪" && out.seat !== "学务" && out.seat !== "活动") out.seat = "风纪";
  if (save) { save.rank = out; save.__rankVer = 2; }
  return out;
}

/** 当前学阶信息（小阶/大阶、双轨门槛、双进度百分比） */
export function rankInfo(save) {
  const r = (save && save.rank) || defaultRank();
  const idx = Math.max(0, Math.min(37, (r.level | 0) - 1));
  const ti = tierIndexOfStage(idx);
  const tier = RANK_TIERS[ti];
  const stage = RANK_STAGES[idx];
  const nextStage = RANK_STAGES[idx + 1] || null;
  const spirit = Math.max(0, Math.min(SPIRIT_POOL_CAP, r.spirit | 0));
  const honor = Math.max(0, r.honor | 0);
  const pct = nextStage ? Math.max(0, Math.min(100, (honor / nextStage.total) * 100)) : 100;
  const spiritPct = nextStage
    ? (nextStage.spirit > 0 ? Math.max(0, Math.min(100, (spirit / nextStage.spirit) * 100)) : 100)
    : 100;
  return {
    index: idx,          // 小阶序号 0-37
    level: idx + 1,      // 小阶 1-38
    stage,
    tierIndex: ti,
    tier,
    name: tier.name,
    seg: tier.seg,
    next: nextStage,
    need: nextStage ? nextStage.total : 0,        // 下一小阶总学值门槛
    needSpirit: nextStage ? nextStage.spirit : 0, // 下一小阶将灵门槛
    spirit,
    honor,
    pct,
    spiritPct,
    maxed: !nextStage,
  };
}

/**
 * 获得学灵：同时累计总学值与将灵（总学值只增不减；将灵=总学值子集且≤池上限）；
 * 双门槛攒满（总学值≥下一阶门槛 且 将灵≥下一阶门槛）→ 自动晋升下一小阶（可连升）。
 * @returns {{up:boolean, from:number, to:number}} 晋升结果
 */
export function addSpirit(save, n) {
  const amt = Math.max(0, n | 0);
  if (!save.rank) save.rank = defaultRank();
  if (!save.__rankVer) migrateRank(save);
  const r = save.rank;
  r.honor = Math.max(0, (r.honor | 0) + amt);
  r.spirit = Math.min(r.honor, SPIRIT_POOL_CAP, Math.max(0, (r.spirit | 0) + amt));
  const from = r.level | 0;
  while (r.level < 38) {
    const next = RANK_STAGES[r.level]; // level=1 → 下一小阶下标 1（小阶2）
    if (r.honor >= next.total && r.spirit >= next.spirit) {
      r.level++;
    } else break;
  }
  return { up: r.level > from, from, to: r.level };
}

/** 学阶名（带小阶序号）用于文案 */
export function tierLabel(level) {
  const idx = Math.max(0, Math.min(37, (level | 0) - 1));
  const t = RANK_TIERS[tierIndexOfStage(idx)];
  return t.name + "（小阶" + (idx + 1) + "）";
}

/* ============================ 二、选将系统 ============================ */

// 2.6 模式基础选将框数（同名变体只占 1 框）
export const BASE_BOXES = { identity: 4, "1v1": 3, doudizhu: 3 };

// 2.5 系统全局禁用名单（硬名单，强制剔除；与玩家禁用相互独立）
export const SYSTEM_BANNED = { identity: [], "1v1": [], doudizhu: [] };

// 2.4 最少保留数：可禁数量 = 已拥有数 − 最少保留数（按模式独立）
export const MIN_KEEP = { identity: 5, "1v1": 4, doudizhu: 4 };

// 2.2 赛季学伴池（换赛季只改这张表，不改代码）
//     key ∈ {赛季学伴池}：正式赛季可在 SEASON_POOLS 内整表替换
export const SEASON_POOLS = {
  "1v1": [
    "guanyu", "zhangfei", "zhaoyun", "machao", "huangzhong",
    "caocao", "simayi", "xiahoudun", "zhangliao", "xuzhu",
    "guojia", "sunquan", "ganning", "lvmeng", "huanggai", "huatuo",
  ],
  identity: [
    "guanyu", "zhangfei", "zhaoyun", "machao", "huangzhong",
    "caocao", "simayi", "xiahoudun", "zhangliao", "xuzhu",
    "guojia", "sunquan", "ganning", "lvmeng", "huanggai", "huatuo",
  ],
  doudizhu: [
    "guanyu", "zhangfei", "zhaoyun", "machao", "huangzhong",
    "caocao", "simayi", "xiahoudun", "zhangliao", "xuzhu",
    "guojia", "sunquan", "ganning", "lvmeng", "huanggai", "huatuo",
  ],
};

// 2.2 进阶学伴池：学阶达到「学生会部长」（5 阶）后并入合格池
export const ADV_POOLS = {
  "1v1": [
    "zhenji", "zhugeliang", "huangyueying", "zhouyu", "luxun", "daqiao",
    "sunshangxiang", "lvbu", "diaochan", "menghuo", "zhurong", "sunjian", "jiangwei",
  ],
  identity: [
    "zhenji", "zhugeliang", "huangyueying", "zhouyu", "luxun", "daqiao",
    "sunshangxiang", "lvbu", "diaochan", "menghuo", "zhurong", "sunjian", "jiangwei",
  ],
  doudizhu: [
    "zhenji", "zhugeliang", "huangyueying", "zhouyu", "luxun", "daqiao",
    "sunshangxiang", "lvbu", "diaochan", "menghuo", "zhurong", "sunjian", "jiangwei",
  ],
};

// 同名变体分组（同名变体只占 1 框）：key → 归一化后的本体 id
const VARIANT_PREFIX = /^(shen|old|std|xin|re|sp|jd|mp|yj|sb|ol|tw|nzry|diy|zhi|cl|ling|dc|dcy|drlt|gz|scl|huan|ice|mb|os|ps|wn|xx|zq|x_)_/;
export function variantBase(key) {
  let k = String(key || "");
  for (let i = 0; i < 3; i++) {
    const nk = k.replace(VARIANT_PREFIX, "");
    if (nk === k) break;
    k = nk;
  }
  return k;
}

function uniq(arr) {
  const out = [];
  for (const x of arr) if (x && out.indexOf(x) < 0) out.push(x);
  return out;
}

/** 玩家在某模式下被禁用的学伴（按模式独立，存档结构 save.banned = { "1v1":[...] }） */
export function getBanned(save, mode) {
  const b = (save && save.banned) || null;
  if (!b) return [];
  if (Array.isArray(b)) return b.slice();
  return Array.isArray(b[mode]) ? b[mode].slice() : [];
}

/** 可禁数量上限 = 已拥有数 − 最少保留数（未拥有不可禁；保留数按模式） */
export function banQuota(save, mode) {
  const owned = ((save && save.heroes) || []).length;
  return Math.max(0, owned - (MIN_KEEP[mode] || 4));
}

/** 切换禁用某学伴；返回 {ok, reason} */
export function toggleBan(save, mode, key) {
  if (!可禁用(save)) return { ok: false, reason: "达到「课代表」（3 阶）后才可禁用学伴" };
  if (((save.heroes || []).indexOf(key)) < 0) return { ok: false, reason: "未拥有的学伴不可禁用" };
  if (!save.banned || Array.isArray(save.banned)) save.banned = {};
  const list = Array.isArray(save.banned[mode]) ? save.banned[mode] : (save.banned[mode] = []);
  const i = list.indexOf(key);
  if (i >= 0) {
    list.splice(i, 1);
    return { ok: true, banned: false };
  }
  const quota = banQuota(save, mode);
  if (list.length >= quota) {
    return { ok: false, reason: "最多可禁用 " + quota + " 位（需保留 " + (MIN_KEEP[mode] || 4) + " 位出战学伴）" };
  }
  list.push(key);
  return { ok: true, banned: true };
}

/**
 * 2.1 四层 AND 过滤：
 *  ① 当前赛季 + 当前模式 + 当前学阶的学伴池（进阶池按学阶并入）
 *  ② 已拥有 or 临时可用（tempOwned 白名单）
 *  ③ 未被玩家禁用（该模式独立）
 *  ④ 不在系统全局禁用名单
 */
export function buildEligiblePool(mode, player) {
  const m = mode || "1v1";
  let pool = uniq((SEASON_POOLS[m] || []).concat(进阶池已解锁(player) ? ADV_POOLS[m] || [] : []));
  const owned = (player && player.owned) || [];
  const temp = (player && player.tempOwned) || [];
  pool = pool.filter((k) => owned.indexOf(k) >= 0 || temp.indexOf(k) >= 0);
  const banned = Array.isArray(player && player.banned) ? player.banned : getBanned(player, m);
  pool = pool.filter((k) => banned.indexOf(k) < 0);
  const sys = SYSTEM_BANNED[m] || [];
  pool = pool.filter((k) => sys.indexOf(k) < 0);
  return pool;
}

/** 同名变体只占 1 框：按变体本体去重（保留随机命中的那一个） */
export function collapseVariants(list) {
  const seen = {};
  const out = [];
  // 先随机打乱，保证保留下来的变体是随机的
  const arr = shuffle(list.slice());
  for (const k of arr) {
    const base = variantBase(k);
    if (seen[base]) continue;
    seen[base] = true;
    out.push(k);
  }
  return out;
}

export function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = arr[i];
    arr[i] = arr[j];
    arr[j] = t;
  }
  return arr;
}

/** 从合格池纯随机抽取 N 个（随机范围扩大只靠加框，不做权重/保底） */
export function genChoiceBoxes(mode, player) {
  const m = mode || "1v1";
  const eligible = collapseVariants(buildEligiblePool(m, player));
  const n = Math.min(
    (BASE_BOXES[m] || 3) + 学阶加框数(player) + 特权加框数(player),
    MAX_BOXES,
    eligible.length
  );
  return shuffle(eligible.slice()).slice(0, Math.max(0, n));
}

/** 把存档整理成选将引擎需要的“玩家视图” */
export function playerView(save) {
  const s = save || {};
  if (!s.rank) migrateRank(s);
  return {
    owned: Array.isArray(s.heroes) ? s.heroes : [],
    tempOwned: Array.isArray(s.tempOwned) ? s.tempOwned : [],
    banned: s.banned || {},
    privilege: s.privilege || null,
    rankIndex: rankIndex(s),
  };
}

export function rankIndex(save) {
  return tierIndex(save);
}

// 校区（原“势力”换皮）：group key → 校区名
export const CAMPUS_BY_GROUP = {
  wei: "北校区",
  shu: "西校区",
  wu: "东校区",
  qun: "中心校区",
  jin: "附中校区",
  shen: "实验校区",
};

export function campusOf(group) {
  return CAMPUS_BY_GROUP[group] || "校本部";
}

// 大厅模式 → 选将模式池
export const MATCH_MODES = {
  kewen: { pool: "1v1", name: "课间赛" },
  jinji: { pool: "1v1", name: "晋级赛" },
  yanxue: { pool: "1v1", name: "研学场" },
  jiangxue: { pool: "1v1", name: "奖学金场" },
  kaifang: { pool: "1v1", name: "开房间" },
};

export default {
  RANK_TIERS,
  RANK_STAGES,
  RANK_SEGMENTS,
  RANK_HELP,
  HONOR_GATE,
  SPIRIT_POOL_CAP,
  MAX_BOXES,
  BASE_BOXES,
  SYSTEM_BANNED,
  MIN_KEEP,
  SEASON_POOLS,
  ADV_POOLS,
  MATCH_MODES,
  assertRankInvariants,
  tierIndexOfStage,
  进阶池已解锁,
  学阶加框数,
  可禁用,
  特权加框数,
  defaultRank,
  migrateRank,
  rankInfo,
  addSpirit,
  getBanned,
  banQuota,
  toggleBan,
  buildEligiblePool,
  genChoiceBoxes,
  collapseVariants,
  playerView,
  rankIndex,
  campusOf,
};
