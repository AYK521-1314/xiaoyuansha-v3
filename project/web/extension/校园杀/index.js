// 校园杀 · 玩法内核 v7 安装入口
// 被 campus-skin.js 在 applySchoolSkin() 末尾动态 import 后调用（接入钩子一处）。
// 职责：注册原创本领（S1）→ 装本地规则 AI（S2）→ PVE 五关（S3）→ 学灵天赋数据（S4）。
// 红线：只改 extension/校园杀/；不改本体 / 十周年UI 源码；不写布局坐标。

import { lib, game, get, ui, _status } from "noname";
import { registerCampusSkills, patchCampusHeroes, SKILL_CARDS } from "./skills_campus.js";
import { registerRosterSkills, ROSTER_PATCH, ROSTER_DESCS } from "./skills_roster.js";
import { installCampusAI } from "./campus_ai.js";
import { installCampusPve, isCampusPveActive, CAMPUS_PVE_LEVELS, PVE_KEYS } from "./mode/campus_pve.js";
import { SPIRIT_TALENTS, SPIRIT_TALENT_LIST, spiritTalent } from "./spirits_talent.js";

export const CAMPUS_CORE_VERSION = "v7.0.0";

export function installCampusCore() {
  try {
    if (typeof window !== "undefined" && window.CampusCore && window.CampusCore.__installed) {
      return window.CampusCore;
    }
  } catch (e) {}

  let skillReport = { skills: [], report: [] };
  try {
    skillReport = registerCampusSkills();
  } catch (e) {
    console.error("[校园杀][内核v7] 原创本领注册失败", e);
  }
  let rosterReport = { skills: [], roster: [] };
  try {
    rosterReport = registerRosterSkills();
  } catch (e) {
    console.error("[校园杀][内核v7] 学伴名册本领注册失败", e);
  }

  // 学伴技能补丁：立即打一次；单挑池建立后再打一次（arenaReady = UI 创建后、开局前）
  let heroReport = [];
  const doPatchHeroes = () => {
    try {
      heroReport = patchCampusHeroes();
      const core = (typeof window !== "undefined" && window.CampusCore) || null;
      if (core) {
        core.heroes = heroReport;
        core.rosterLeftover = (typeof window !== "undefined" && window.__ccRosterLeftover) || [];
      }
    } catch (e) {
      console.error("[校园杀][内核v7] 学伴技能补丁失败", e);
    }
  };
  doPatchHeroes();
  try {
    if (Array.isArray(lib.arenaReady)) lib.arenaReady.push(doPatchHeroes);
  } catch (e) {}

  let ai = null;
  try {
    ai = installCampusAI();
  } catch (e) {
    console.error("[校园杀][内核v7] 本地规则 AI 装载失败", e);
  }

  // 若当前正处于 PVE 对局（campus-skin 已触发或页面重载），补挂 PVE 引擎
  let pve = null;
  try {
    if (isCampusPveActive()) {
      pve = installCampusPve({ lib, game, get, ui, _status });
    }
  } catch (e) {
    console.error("[校园杀][内核v7] PVE 引擎装载失败", e);
  }

  const core = {
    __installed: true,
    version: CAMPUS_CORE_VERSION,
    skills: skillReport.skills || [],
    rosterSkills: rosterReport.skills || [],
    rosterHeroes: Object.keys(ROSTER_PATCH),
    heroes: heroReport,
    skillCards: SKILL_CARDS,
    pveLevels: CAMPUS_PVE_LEVELS.map((l) => ({ id: l.id, name: l.name })),
    pveActive: isCampusPveActive(),
    spirits: SPIRIT_TALENT_LIST.length,
    spiritTalent,
    ai,
    pve,
    keys: PVE_KEYS,
    // 验收/自动化句柄：仅暴露内核上下文，不改变任何游戏逻辑
    ctx: { lib, game, get, ui, _status },
  };
  try {
    window.CampusCore = core;
  } catch (e) {}
  console.log(
    `[校园杀][内核v7] 已挂载：首批本领 ${core.skills.length} 个 + 学伴名册本领 ${core.rosterSkills.length} 个（覆盖 ${core.rosterHeroes.length} 位学伴，已替换 ${core.heroes.length} 处）；技能卡 ${SKILL_CARDS.length} 张；AI 规则 ${ai ? "✓" : "✗"}；PVE ${CAMPUS_PVE_LEVELS.length} 关${core.pveActive ? "（进行中）" : ""}；学灵天赋 ${core.spirits} 条`
  );
  return core;
}

export default { installCampusCore, CAMPUS_CORE_VERSION };
