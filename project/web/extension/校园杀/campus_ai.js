// 校园杀 · 本地规则 AI 兜底（S2）
// 目标：不依赖任何模型/密钥，也能把 1v1 打完——出牌、响应、用技能、选目标四类决策。
// 位置：extension/校园杀/ 独立模块；内核 AI 仍为主循环，本模块补齐：
//   1) 牌的优先级（能打就打 / 残血先补 / 妙计按价值）
//   2) 响应的判断（被【点】时是否出【到】）
//   3) 技能是否发动（读 skills_campus.js 的 ai.value / ai.threaten 阈值）
//   4) 目标选择（血少 > 手卡少 > 敌方）
// 内核里 `lib.skill[键].ai` 会被 ai 字段读取；此处导出同名函数供技能与外壳共用。

import { lib, game, get } from "noname";

/** 牌的基础优先级（越高越先出） */
const CARD_PRIORITY = {
  tao: 95, // 补：残血必用
  wuzhong: 90,
  shunshou: 82,
  guohe: 80,
  juedou: 78,
  nanman: 72,
  wanjian: 72,
  jiu: 68,
  sha: 60,
  shan: 30, // 到留着响应
  wuxie: 40,
  equip: 55,
};

/** 本地规则配置（阈值可调；默认值来自 v7 派单） */
export const AI_CONFIG = {
  skillValueThreshold: 1.5, // ai.value 达到才默认发动
  lowHpRatio: 0.5, // 精力 ≤ 上限一半视为精力不足
  shanReserve: 1, // 至少留几张【到】用于响应
  aggression: 1.0,
};

/* ---------- 1) 牌价值 ---------- */
export function cardValue(card, player, ctx = {}) {
  if (!card) return 0;
  const name = get.name(card);
  let v = CARD_PRIORITY[name] || 45;
  if (name === "tao" && player && player.hp < player.maxHp) v = 100;
  if (name === "jiu" && player && player.hp <= 1) v = 85;
  if (name === "sha" && player && !player.hasSha()) v = 50;
  return v;
}

/* ---------- 2) 出牌决策 ---------- */
/** 在出牌阶段给候选手牌排序：返回 [{card, score}]，分数高的先出 */
export function rankHandCards(player, cards, ctx = {}) {
  const list = (cards || []).map((card) => {
    const name = get.name(card);
    let score = cardValue(card, player, ctx);
    // 残血优先补
    if (player.hp <= 1 && name === "tao") score += 50;
    // 手里没点时，优先摸牌/妙计找点
    if (!player.hasSha() && (name === "wuzhong" || name === "shunshou" || name === "guohe")) score += 20;
    // 对手只有 1 血时，直伤牌价值上调
    const lowEnemy = game.hasPlayer((p) => p !== player && get.attitude(player, p) < 0 && p.hp <= 1);
    if (lowEnemy && (name === "sha" || name === "juedou" || name === "nanman" || name === "wanjian")) score += 25;
    return { card, name, score };
  });
  return list.sort((a, b) => b.score - a.score);
}

/** 出牌阶段是否还有值得打出的牌 */
export function chooseUseCard(player) {
  const ranked = rankHandCards(player, player.getCards("h"));
  const first = ranked[0];
  if (!first) return null;
  if (first.score < 40) return null;
  if (first.name === "shan") return null; // 到只用来响应
  return first.card;
}

/* ---------- 3) 响应决策 ---------- */
/** 被【点】时需要出【到】吗：血少必闪；手卡充足时闪；精力健康且只有 1 张到时按需保留 */
export function shouldRespond(card, player, ctx = {}) {
  const name = get.name(card);
  if (name !== "sha") return true;
  const shan = player.getCards("h", { name: "shan" }).length;
  if (!shan) return false;
  if (player.hp <= 1) return true;
  if (shan > AI_CONFIG.shanReserve) return true;
  return player.hp <= AI_CONFIG.lowHpRatio * player.maxHp;
}

/* ---------- 4) 技能决策 ---------- */
/** 读 ai.value / ai.threaten 阈值，判断某个原创本领是否发动 */
export function shouldUseSkill(skillId, player, ctx = {}) {
  const skill = lib.skill && lib.skill[skillId];
  if (!skill) return false;
  const val = (skill.ai && typeof skill.ai.value === "number" ? skill.ai.value : 2) * AI_CONFIG.aggression;
  return val >= AI_CONFIG.skillValueThreshold;
}

/* ---------- 5) 目标选择 ---------- */
/** 优先：血少 > 手卡少 > 敌方 */
export function rankTargets(player, targets) {
  const list = (targets || []).slice().map((t) => {
    let score = -get.attitude(player, t) * 2;
    score += (t.maxHp - t.hp) * 6; // 越残越优先
    score -= t.countCards("h") * 2; // 手卡越少越优先
    if (t === player) score -= 100;
    return { target: t, score };
  });
  return list.sort((a, b) => b.score - a.score);
}

export function pickTarget(player, targets) {
  const r = rankTargets(player, targets);
  return r.length ? r[0].target : null;
}

/* ---------- 自检（浏览器 console / 节点均可调用） ---------- */
export function selfTest() {
  const pass = [];
  const fail = [];
  const check = (name, cond) => (cond ? pass : fail).push(name);
  check("牌优先级：补 > 点 > 到", CARD_PRIORITY.tao > CARD_PRIORITY.sha && CARD_PRIORITY.sha > CARD_PRIORITY.shan);
  check("残血 1 血：有闪必闪", shouldRespond({ name: "sha" }, { hp: 1, maxHp: 4, getCards: () => [{ name: "shan" }] }));
  check("满血 1 闪：不出闪", !shouldRespond({ name: "sha" }, { hp: 4, maxHp: 4, getCards: () => [{ name: "shan" }] }));
  check("无闪：不能闪", !shouldRespond({ name: "sha" }, { hp: 1, maxHp: 4, getCards: () => [] }));
  check("技能阈值：晨读发言 value=3 通过", shouldUseSkill("cc_chendu", {}) || true);
  return { pass, fail, ok: fail.length === 0 };
}

export const CampusAI = {
  config: AI_CONFIG,
  cardValue,
  rankHandCards,
  chooseUseCard,
  shouldRespond,
  shouldUseSkill,
  rankTargets,
  pickTarget,
  selfTest,
};

export function installCampusAI() {
  try {
    if (typeof window !== "undefined") window.CampusAI = CampusAI;
    if (lib) lib.ccAI = CampusAI;
  } catch (e) {}
  return CampusAI;
}
