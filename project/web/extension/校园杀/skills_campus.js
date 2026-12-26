// 校园杀 · 玩法内核 v7 — 原创本领（S1）
// 铁律：
//   1) 只放在 extension/校园杀/ 下；不改无名杀本体 / 十周年UI 源码，不写布局坐标。
//   2) 禁 inherit 任何三国技能；每个本领 = 由头 / 时机 / 效果 / 代价 / 反例，效果与描述逐字一致。
//   3) 每个本领都带 ai 字段（本地规则 AI 兜底会读取，见 campus_ai.js）。
// 键名约定：cc_ 前缀 + 拼音，避免与内核技能键冲突。

import { lib, game, get, ai } from "noname";
import { ROSTER_PATCH } from "./skills_roster.js";
import { SKILL_CARDS } from "./cards_data.js";

/* ============================================================
 * 一、原创本领定义（3 个，S1 首批）
 * ============================================================ */

const SKILLS_CAMPUS = {
  /* ------------------------------------------------------------
   * 1 · 晨读发言（学习委员 · 沈知遥 / 角色键 zhugeliang）
   * 由头：早读被点名朗读，读得好全班跟着记
   * 时机：出牌阶段开始时（每回合限一次）
   * 效果：展示一张手卡并念点数：场上没有其他角色手卡含此点数 → 你摸一张；
   *       否则你与一名拥有同点数手卡的角色各摸一张，然后你弃一张手卡。
   * 代价：撞点要弃牌，逼迫读场
   * 反例：没有手卡时不能发动；同点数只按"手卡"统计，装备/判定区不算
   * ------------------------------------------------------------ */
  cc_chendu: {
    audio: 0,
    trigger: { player: "phaseUseBegin" },
    logTarget: "player",
    filter(event, player) {
      return player.countCards("h") > 0;
    },
    check(event, player) {
      // 只要手里有牌就值得念一次：无同点纯赚，有同点也是 1 换 1 还能给队友过牌
      return true;
    },
    async content(event, trigger, player) {
      const pick = await player
        .chooseCard({
          prompt: "晨读发言：展示并念出一张手卡（点数决定谁能跟着记）",
          filterCard: () => true,
        })
        .forResult();
      if (!pick || !pick.bool || !pick.cards || !pick.cards.length) return;
      const card = pick.cards[0];
      await player.showCards(card, `${get.translation(player)}发动了【晨读发言】`);
      const num = card.number;
      const same = game.filterPlayer(
        (p) => p !== player && p.getCards("h").some((c) => c.number === num)
      );
      await player.draw(1);
      if (same.length) {
        let chosen = same[0];
        if (same.length > 1) {
          const r = await player
            .chooseTarget({
              prompt: `晨读发言：选择一名拥有点数 ${num} 手卡的角色，与其各摸一张`,
              filterTarget: (c, p, target) => same.includes(target),
              ai(target) {
                return get.attitude(player, target);
              },
            })
            .forResult();
          if (r && r.bool && r.targets && r.targets.length) chosen = r.targets[0];
        }
        await chosen.draw(1);
        const drop = await player
          .chooseCard({
            prompt: `晨读发言：点数被 ${get.translation(chosen)} 撞上，弃置一张手卡`,
            filterCard: () => true,
          })
          .forResult();
        if (drop && drop.bool && drop.cards && drop.cards.length) await player.discard(drop.cards);
      }
    },
    ai: {
      value: 3,
      threaten: 0.5,
      order: 3,
      expose: 0.1,
      skillTagFilter(player) {
        return player.countCards("h") > 0;
      },
    },
  },

  /* ------------------------------------------------------------
   * 2 · 靶场瞄准（射箭社长 · 程亦舟 / 角色键 huangzhong）
   * 由头：拉弓前先测风向与距离
   * 时机：你打出的【点】指定目标后、结算前
   * 效果：可展示一张手卡作"测距"：
   *        点数 > 目标手卡数 → 此【点】不可被【到】响应（directHit）；
   *        否则 → 目标本回合此【点】需多打出一张【到】（shanRequired +1），且你弃置这张测距卡。
   * 代价：测错自弃牌，非无脑强命
   * 反例：目标不在点范围/未指定目标时不触发；已被"不可响应"时不重复触发
   * ------------------------------------------------------------ */
  cc_bachang: {
    audio: 0,
    trigger: { player: "useCardToPlayered" },
    logTarget: "target",
    filter(event, player) {
      if (!event.card || event.card.name !== "sha") return false;
      if (!player.countCards("h")) return false;
      const parent = event.getParent();
      if (parent && parent.directHit && parent.directHit.includes(event.target)) return false;
      return true;
    },
    check(event, player) {
      // 打的是敌人、手里有牌就值得测一次；牌多时更稳
      return get.attitude(player, event.target) < 0;
    },
    async content(event, trigger, player) {
      const target = trigger.target;
      const pick = await player
        .chooseCard({
          prompt: `靶场瞄准：展示一张手卡测距（目标 ${get.translation(target)} 手牌 ${target.countCards("h")} 张，点数更大即不可到）`,
          filterCard: () => true,
        })
        .forResult();
      if (!pick || !pick.bool || !pick.cards || !pick.cards.length) return;
      const card = pick.cards[0];
      await player.showCards(card, `${get.translation(player)}发动了【靶场瞄准】`);
      const parent = trigger.getParent();
      if (card.number > target.countCards("h")) {
        if (parent && parent.directHit && !parent.directHit.includes(target)) parent.directHit.push(target);
        await game.logv(player, "靶场瞄准：测距成功，此【点】不可被【到】响应");
      } else {
        // 测距失败：目标需要多打出一张【到】才能抵消
        const id = target.playerid;
        const map = parent && parent.customArgs;
        if (id != null && map) {
          if (!map[id]) map[id] = {};
          if (typeof map[id].shanRequired === "number") map[id].shanRequired++;
          else map[id].shanRequired = 2;
        }
        await player.discard(card);
      }
    },
    ai: {
      value: 2.5,
      threaten: 0.6,
      directHit_ai: true,
      skillTagFilter(player, tag, arg) {
        if (!arg || !arg.target || !arg.card || arg.card.name !== "sha") return false;
        return player.countCards("h") > 0 && get.attitude(player, arg.target) < 0;
      },
    },
  },

  /* ------------------------------------------------------------
   * 3 · 快攻上篮（篮球社长 · 郝子昂 / 角色键 zhangfei）
   * 由头：抢断后连续快攻
   * 时机：你造成伤害时（伤害结算前）
   * 效果：若本回合你已使用/打出过至少两张【点】（含当前这张），可令此伤害 +1，
   *       然后本回合你不能再使用或打出【点】。
   * 代价：爆发后自锁，防无脑连斩
   * 反例：本回合使用【点】不足两张不触发；已进入自锁时不能再触发
   * ------------------------------------------------------------ */
  cc_kuaigong: {
    audio: 0,
    trigger: { source: "damageBegin1" },
    filter(event, player) {
      if (player.hasSkill("cc_kuaigong_lock")) return false;
      if (!event.card || event.card.name !== "sha") return false;
      // 找到当前这张【点】的 useCard 事件，统计"之前"已使用的【点】数量
      let cur = event.getParent();
      while (cur && cur.name !== "useCard") cur = cur.getParent();
      const before = player
        .getHistory("useCard")
        .filter((evt) => evt !== cur && evt.card && evt.card.name === "sha").length;
      // 当前这张 + 之前 ≥1 张 ⇒ 本回合累计 ≥2 张
      return before >= 1;
    },
    check(event, player) {
      return true;
    },
    async content(event, trigger, player) {
      trigger.num += 1;
      player.addTempSkill("cc_kuaigong_lock", "phaseEnd");
      await game.logv(player, "快攻上篮：伤害 +1，本回合不能再使用或打出【点】");
    },
    ai: {
      value: 3,
      threaten: 0.4,
      damageBonus: true,
    },
  },
  // 快攻上篮的自锁（本回合不能再使用/打出【点】）
  cc_kuaigong_lock: {
    charlotte: true,
    popup: false,
    silent: true,
    mod: {
      cardEnabled(card) {
        if (card.name === "sha") return false;
      },
      cardRespondable(card) {
        if (card.name === "sha") return false;
      },
      ignoredHandcard(card) {
        if (get.name(card) === "sha") return true;
      },
      cardDiscardable(card, player, name) {
        if (name === "phaseDiscard" && get.name(card) === "sha") return false;
      },
    },
  },
};

/* ============================================================
 * 二、技能卡数据（3 张基础技能卡 + S4 的 24 张扩展卡，卡面见 cards/）
 * ============================================================ */

/* ============================================================
 * 三、学伴 → 原创本领挂载表（替换原三国技能，不 inherit）
 * ============================================================ */
const HERO_SKILL_PATCH = {
  // 沈知遥：晨读发言 替换 观星；静心自习（kongcheng）暂留原效果，S4 再全量原创
  zhugeliang: { replace: { guanxing: "cc_chendu" } },
  // 程亦舟：靶场瞄准 替换 烈弓
  huangzhong: { replace: { sgliegong: "cc_bachang", liegong: "cc_bachang" } },
  // 郝子昂：快攻上篮 替换 咆哮
  zhangfei: { replace: { paoxiao: "cc_kuaigong" } },
};

const SKILL_NAMES = {
  cc_chendu: "晨读发言",
  cc_bachang: "靶场瞄准",
  cc_kuaigong: "快攻上篮",
  cc_kuaigong_lock: "快攻上篮·自锁",
};
const SKILL_DESCS = {
  cc_chendu:
    "出牌阶段开始时，你可展示一张手卡并念出点数：若场上没有其他角色手卡含此点数，你摸一张牌；否则你与一名拥有此点数手卡的角色各摸一张牌，然后你弃置一张手卡。每回合限一次。",
  cc_bachang:
    "当你打出的【点】指定目标后，你可展示一张手卡作为测距：若其点数大于该目标的手卡数，此【点】不可被【到】响应；否则该目标需多打出一张【到】，且你弃置这张测距卡。",
  cc_kuaigong:
    "当你造成伤害时，若本回合你已使用或打出过至少两张【点】，你可令此伤害+1，然后本回合你不能再使用或打出【点】。",
  cc_kuaigong_lock: "快攻上篮：本回合不能再使用或打出【点】。",
};

/* ============================================================
 * 四、注册入口
 * ============================================================ */
export function registerCampusSkills() {
  for (const [name, skill] of Object.entries(SKILLS_CAMPUS)) {
    // 记录发动轨迹（window.__ccSkillLog），供验收脚本核对"技能确实触发"
    if (typeof skill.content === "function" && !skill.__ccWrapped) {
      const orig = skill.content;
      skill.content = async function (event, trigger, player) {
        try {
          const log = (window.__ccSkillLog = window.__ccSkillLog || []);
          if (log.length < 500) log.push(name);
        } catch (e) {}
        return orig.call(this, event, trigger, player);
      };
      skill.__ccWrapped = true;
    }
    lib.skill[name] = skill;
    try {
      if (typeof lib.skilllist?.add === "function") lib.skilllist.add(name);
    } catch (e) {}
  }
  for (const [k, v] of Object.entries(SKILL_NAMES)) lib.translate[k] = v;
  for (const [k, v] of Object.entries(SKILL_DESCS)) lib.translate[`${k}_info`] = v;
  return { skills: Object.keys(SKILLS_CAMPUS) };
}

/**
 * 把学伴的原三国技能替换为原创本领（幂等，可重复调用）。
 * 单挑池 lib.characterSingle 在模式加载后才建立，因此 installCampusCore 会：
 *   ① 立即调用一次；② push 到 lib.arenaReady 再调用一次（UI 创建后、开局前）。
 */
export function patchCampusHeroes() {
  const pools = [];
  if (lib.characterSingle) pools.push(["single", lib.characterSingle]);
  if (lib.character) pools.push(["character", lib.character]);
  const report = [];
  const heroKeys = Object.keys(ROSTER_PATCH);

  // 1) 精确键替换：29 位学伴的技能整组换成本领（ROSTER_PATCH 全量）
  for (const [tag, pool] of pools) {
    for (const hero of heroKeys) {
      const ch = pool[hero];
      if (!ch || !Array.isArray(ch.skills)) continue;
      const next = ROSTER_PATCH[hero].slice();
      if (next.join("|") !== ch.skills.join("|")) {
        ch.skills = next;
        report.push(`${hero}@${tag}`);
      }
    }
  }
  // 2) 带前缀的角色键（如 re_zhugeliang / old_huangzhong）：按 "_<学伴id>" 结尾匹配
  for (const [tag, pool] of pools) {
    for (const [key, ch] of Object.entries(pool)) {
      if (!ch || !Array.isArray(ch.skills)) continue;
      if (ROSTER_PATCH[key]) continue;
      let hitHero = null;
      for (const hero of heroKeys) {
        if (key.endsWith("_" + hero)) {
          hitHero = hero;
          break;
        }
      }
      if (!hitHero) continue;
      const next = ROSTER_PATCH[hitHero].slice();
      if (next.join("|") !== ch.skills.join("|")) {
        ch.skills = next;
        report.push(`${key}@${tag}`);
      }
    }
  }
  const uniq = Array.from(new Set(report));
  // 校验：29 位学伴是否还残留非 cc_ 本领（应为 0）
  const leftover = [];
  for (const [tag, pool] of pools) {
    for (const [key, ch] of Object.entries(pool)) {
      if (!ch || !Array.isArray(ch.skills)) continue;
      let hitHero = null;
      for (const hero of Object.keys(ROSTER_PATCH)) {
        if (key === hero || key.endsWith("_" + hero)) {
          hitHero = hero;
          break;
        }
      }
      if (!hitHero) continue;
      const bad = ch.skills.filter((sk) => !String(sk).startsWith("cc_"));
      if (bad.length) leftover.push(`${key}@${tag}:${bad.join(",")}`);
    }
  }
  try {
    if (typeof window !== "undefined") {
      window.__ccHeroReport = uniq;
      window.__ccRosterLeftover = leftover;
    }
  } catch (e) {}
  return uniq;
}

export { SKILLS_CAMPUS, SKILL_CARDS, HERO_SKILL_PATCH, SKILL_NAMES, SKILL_DESCS };
