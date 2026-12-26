// 校园杀 · PVE 五关（S3）— 接本体 mode（single·normal 通道）的自定义剧本
// 位置：extension/校园杀/mode/campus_pve.js
// 铁律：
//   1) 不引社区 PVE 整包；技能全部来自 ../skills_campus.js（全原创，禁 inherit）。
//   2) 学灵"助战天赋"仅在本 PVE 模式生效，不进 PVP（红线）。数据见 ../spirits_talent.js。
//   3) 不写布局坐标：只做剧本/规则/结算，界面复用内核原生 DOM 与一块结算浮层。
// 入口协议（localStorage）：
//   cc_pve5 = "pending" → 内核页写 single/normal + directstart 后 reload
//   cc_pve5 = "playing" → 本模块接管选将（强制学伴）与剧本
//   cc_pve5_level = 1..5 ｜ cc_pve5_clear = [1,2,...] ｜ cc_pve5_spirit = 学灵 id（可选）

import { lib, game, ui, get, _status } from "noname";
import { SPIRIT_TALENTS } from "../spirits_talent.js";
import { patchCampusHeroes } from "../skills_campus.js";

export const PVE_KEYS = {
  state: "cc_pve5",
  level: "cc_pve5_level",
  clear: "cc_pve5_clear",
  spirit: "cc_pve5_spirit",
};

/* ============================================================
 * 一、五关剧本
 *   id / name / tip / hero(我方) / enemy(敌方) / enemyHp / first / hand / enemyHand
 *   rule: invigilate(监考限制出牌) | mobile(高机动多摸) | boss2(两阶段)
 * ============================================================ */
import { CAMPUS_PVE_LEVELS } from "../pve_levels.js";
export { CAMPUS_PVE_LEVELS };


/* ============================================================
 * 二、PVE 专属规则技能（同样原创，仅本模式添加）
 * ============================================================ */
function ensurePveSkills() {
  if (lib.skill.cc_pve_invigilate) return;
  // 监考：你的回合开始时，若手卡多于 3 张，弃置 1 张
  lib.skill.cc_pve_invigilate = {
    trigger: { player: "phaseBegin" },
    forced: true,
    popup: false,
    async content(event, trigger, player) {
      if (player.countCards("h") > 3) {
        await player.chooseToDiscard({ prompt: "监考收卷：手卡超过 3 张，弃置 1 张", forced: true, position: "h" });
      }
    },
  };
  // 高机动：摸牌阶段多摸 1 张
  lib.skill.cc_pve_mobile = {
    trigger: { player: "phaseDrawBegin2" },
    forced: true,
    popup: false,
    filter(event, player) {
      return !event.numFixed;
    },
    async content(event, trigger, player) {
      trigger.num += 1;
    },
  };
  // 班主任 · 二阶段：精力 ≤2 时回复 1 点精力、摸 2 张、获得【快攻上篮】与高机动光环
  lib.skill.cc_pve_boss2 = {
    trigger: { player: "changeHpAfter" },
    forced: true,
    popup: false,
    filter(event, player) {
      return !player.storage.cc_pve_boss2 && player.hp <= 2 && player.hp > 0;
    },
    async content(event, trigger, player) {
      player.storage.cc_pve_boss2 = true;
      await player.recover(1);
      await player.draw(2);
      if (!player.hasSkill("cc_kuaigong")) player.addSkill("cc_kuaigong");
      if (!player.hasSkill("cc_pve_mobile")) player.addSkill("cc_pve_mobile");
      try {
        game.logv(player, "班主任进入二阶段：回复 1 点精力、摸 2 张、解锁【快攻上篮】并每回合多摸 1 张");
      } catch (e) {}
    },
  };
  // 学灵护身：入场获得 1 层护身，首次受到的伤害 -1
  lib.skill.cc_spirit_shield = {
    trigger: { player: "damageBegin4" },
    forced: true,
    popup: false,
    filter(event, player) {
      return (player.storage.cc_spirit_shield | 0) > 0 && event.num > 1;
    },
    async content(event, trigger, player) {
      player.storage.cc_spirit_shield = Math.max(0, (player.storage.cc_spirit_shield | 0) - 1);
      trigger.num -= 1;
      if (!player.storage.cc_spirit_shield) {
        try {
          player.removeSkill("cc_spirit_shield");
        } catch (e) {}
      }
    },
  };
  ["cc_pve_invigilate", "cc_pve_mobile", "cc_pve_boss2", "cc_spirit_shield"].forEach((k) => {
    try {
      lib.skilllist?.add?.(k);
    } catch (e) {}
  });
  lib.translate.cc_spirit_shield = "学灵护身";
  lib.translate.cc_spirit_shield_info = "PVE 学灵助战：入场获得 1 层护身（首次受到的伤害 -1）。";
  lib.translate.cc_pve_invigilate = "监考收卷";
  lib.translate.cc_pve_invigilate_info = "PVE 规则：你的回合开始时，若手卡多于 3 张，弃置 1 张。";
  lib.translate.cc_pve_mobile = "高机动";
  lib.translate.cc_pve_mobile_info = "PVE 规则：摸牌阶段多摸 1 张。";
  lib.translate.cc_pve_boss2 = "班主任·二阶段";
  lib.translate.cc_pve_boss2_info = "PVE 规则：精力降到 2 及以下时回复 1 点精力、摸 2 张，并获得【快攻上篮】与【高机动】光环。";
}

/* ============================================================
 * 三、牌局引擎（选将接管 / 发牌 / 回合规则 / 结算）
 * ============================================================ */
function readLevel() {
  let lv = parseInt(localStorage.getItem(PVE_KEYS.level) || "1", 10);
  if (!(lv >= 1 && lv <= CAMPUS_PVE_LEVELS.length)) lv = 1;
  return lv;
}
function readClear() {
  try {
    const arr = JSON.parse(localStorage.getItem(PVE_KEYS.clear) || "[]");
    return Array.isArray(arr) ? arr : [];
  } catch (e) {
    return [];
  }
}
function writeClear(arr) {
  try {
    localStorage.setItem(PVE_KEYS.clear, JSON.stringify(arr));
  } catch (e) {}
}
export function isCampusPveActive() {
  return localStorage.getItem(PVE_KEYS.state) === "playing";
}

function takePileCard(game, ui, d) {
  try {
    const pile = ui && ui.cardPile;
    if (pile && pile.childNodes && pile.childNodes.length) {
      for (const node of [...pile.childNodes]) {
        if (!node || node.name !== d.c) continue;
        if (d.suit && node.suit !== d.suit) continue;
        if (d.num && node.number !== d.num) continue;
        if (node.parentNode) node.parentNode.removeChild(node);
        return node;
      }
      for (const node of [...pile.childNodes]) {
        if (!node || node.name !== d.c) continue;
        if (node.parentNode) node.parentNode.removeChild(node);
        return node;
      }
    }
  } catch (e) {}
  return game.createCard2(d.c, d.suit, d.num);
}

function giveCards(game, ui, player, list) {
  const cards = (list || []).map((d) => takePileCard(game, ui, d));
  if (cards.length) player.directgain(cards);
  player._start_cards = player.getCards("h");
}

/* 学灵助战：仅在 PVE 生效（红线） */
function applySpiritAssist(me) {
  let sid = "";
  try {
    sid = localStorage.getItem(PVE_KEYS.spirit) || "";
  } catch (e) {}
  if (!sid) return { id: "", name: "", text: "", extraDraw: 0 };
  const t = SPIRIT_TALENTS[sid];
  if (!t) return { id: "", name: "", text: "", extraDraw: 0 };
  const out = { id: sid, name: t.name, text: t.text || t.desc || "", extraDraw: 0 };
  try {
    if (t.kind === "draw1") {
      // 开局多摸 1 张：在发牌回调里补发，避免在选将阶段提前触发摸牌事件
      out.extraDraw = 1;
    } else if (t.kind === "maxhp1") {
      me.maxHp += 1;
      me.hp += 1;
      me.update();
    } else if (t.kind === "heal1") {
      if (me.hp < me.maxHp) {
        me.hp += 1;
        me.update();
      }
    } else if (t.kind === "shield") {
      // 开局护身：给 1 层护身（本关首次受伤 -1）
      me.storage.cc_spirit_shield = 1;
      try {
        ensurePveSkills();
        me.addSkill("cc_spirit_shield");
      } catch (e) {}
    }
  } catch (e) {}
  return out;
}

function pveChoose(st) {
  const { game, ui, lib, _status } = st.ctx;
  const def = st.def;
  const me = game.me;
  const enemy = game.players.find((p) => p !== me);
  if (!me || !enemy) return;

  // 开局前再打一次学伴技能补丁，确保 init 取到的是原创本领
  try {
    patchCampusHeroes();
  } catch (e) {}

  const firstEnemy = def.first === "enemy";
  me.identity = firstEnemy ? "fan" : "zhu";
  enemy.identity = firstEnemy ? "zhu" : "fan";
  try {
    me.showIdentity();
    enemy.showIdentity();
  } catch (e) {}
  me.enemy = enemy;
  enemy.enemy = me;
  game.zhu = firstEnemy ? enemy : me;

  me.init(def.hero);
  enemy.init(def.enemy);
  // 我方精力：前两关标准 4 精力，后三关 5 精力（关卡剧本 myHp；学灵 maxhp1 可再 +1）
  const myHp = def.myHp || 4;
  me.maxHp = myHp;
  me.hp = myHp;
  me.update();
  // 敌方：按关卡设置精力与技能
  enemy.maxHp = def.enemyHp;
  enemy.hp = def.enemyHp;
  enemy.update();
  if (Array.isArray(def.enemySkills)) {
    try {
      enemy.clearSkills && enemy.clearSkills(true);
      if (def.enemySkills.length) def.enemySkills.forEach((sk) => enemy.addSkill(sk));
    } catch (e) {}
  }

  try {
    ui.arena.classList.remove("choose-character");
  } catch (e) {}
  try {
    _status.characterChoice = { zhu: [], fan: [], all: [] };
    me.dieAfter2 = function () {};
    enemy.dieAfter2 = function () {};
  } catch (e) {}
  try {
    if (ui.cardPile && !ui.cardPile.hasChildNodes() && typeof ui.create.cards === "function") {
      ui.create.cards();
    }
  } catch (e) {}

  // 学灵助战（仅 PVE）：先结算入场效果，再挂发牌回调
  st.assist = applySpiritAssist(me);

  // 预设手牌（学灵助战的"开局多摸 1 张"在发牌后补发）
  game.gameDraw = function () {
    giveCards(game, ui, me, def.hand);
    giveCards(game, ui, enemy, def.enemyHand || []);
    if (st.assist && st.assist.extraDraw > 0) {
      try {
        me.draw(st.assist.extraDraw);
      } catch (e) {}
    }
  };

  // 关卡规则
  ensurePveSkills();
  if (def.rule === "invigilate") {
    try {
      me.addSkill("cc_pve_invigilate");
    } catch (e) {}
  }
  if (def.rule === "mobile") {
    try {
      enemy.addSkill("cc_pve_mobile");
    } catch (e) {}
  }
  if (def.rule === "boss2") {
    try {
      enemy.addSkill("cc_pve_boss2");
    } catch (e) {}
  }


  // v8：删除自创顶栏长横幅，回十周年原生提示（showPveBanner 不再调用）
  try {
    console.log(
      `[校园杀][PVE] 第${def.id}关 ${def.name}｜我方=${me.name} 敌方=${enemy.name}(hp=${enemy.maxHp})`
    );
  } catch (e) {}
}

/* 结算浮层 */
function showPveResult(win, st) {
  try {
    if (document.getElementById("cc-pve-result")) return;
    const def = st.def;
    const total = CAMPUS_PVE_LEVELS.length;
    const clear = readClear();
    if (win && !clear.includes(def.id)) {
      clear.push(def.id);
      writeClear(clear);
      try {
        localStorage.setItem("cc_pve5_last", String(def.id));
      } catch (e) {}
    }
    const allDone = CAMPUS_PVE_LEVELS.every((l) => clear.includes(l.id));
    const next = CAMPUS_PVE_LEVELS.find((l) => l.id === def.id + 1);
    const el = document.createElement("div");
    el.id = "cc-pve-result";
    el.style.cssText =
      "position:fixed;inset:0;z-index:9996;display:flex;align-items:center;justify-content:center;background:rgba(6,10,8,.72)";
    el.innerHTML = `
      <div style="width:min(460px,86vw);padding:26px 28px;border-radius:14px;background:linear-gradient(180deg,#1b2a23,#101a15);border:1px solid rgba(232,196,106,.6);color:#f2e6c8;text-align:center;box-shadow:0 18px 50px rgba(0,0,0,.55)">
        <div style="font-size:13px;letter-spacing:4px;color:#c9b277">自习残局 · 第 ${def.id} 关</div>
        <div style="font-size:30px;font-weight:700;margin:10px 0 6px;color:${win ? "#f7d774" : "#e58a7a"}">${win ? (allDone ? "全部通关" : "过关") : "未通过"}</div>
        <div style="font-size:14px;color:#cbbf9f;line-height:1.7;margin-bottom:8px">${win
        ? allDone
          ? "五关全部完成：开学摸底 → 小组作业 → 月考周 → 运动会 → 期末考。"
          : `已通关：${clear.sort((a, b) => a - b).join(" / ")}（共 ${total} 关）`
        : "别灰心，调整出牌顺序再试一次：先保命，再用本领抢节奏。"}</div>
        <div style="font-size:13px;color:#9fae9c;margin-bottom:16px">${def.name} · ${def.tip}</div>
        <div style="display:flex;gap:10px;justify-content:center">
          ${win && next && !allDone
            ? `<button id="ccPveNext" style="padding:10px 22px;border-radius:8px;border:1px solid #f7d774;background:linear-gradient(180deg,#f7d774,#c99a1f);color:#2a1c00;font-weight:700;cursor:pointer">下一关</button>`
            : ""}
          ${!win || allDone ? `<button id="ccPveRetry" style="padding:10px 22px;border-radius:8px;border:1px solid rgba(232,196,106,.6);background:transparent;color:#f2e6c8;cursor:pointer">${allDone ? "再战一回" : "重试本关"}</button>` : ""}
          <button id="ccPveBack" style="padding:10px 22px;border-radius:8px;border:1px solid rgba(232,196,106,.3);background:transparent;color:#cbbf9f;cursor:pointer">返回大厅</button>
        </div>
      </div>`;
    (document.body || document.documentElement).appendChild(el);
    el.querySelector("#ccPveNext")?.addEventListener("click", () => {
      localStorage.setItem(PVE_KEYS.level, String(next.id));
      localStorage.setItem(PVE_KEYS.state, "playing");
      location.reload();
    });
    el.querySelector("#ccPveRetry")?.addEventListener("click", () => {
      localStorage.setItem(PVE_KEYS.level, String(def.id));
      localStorage.setItem(PVE_KEYS.state, "playing");
      location.reload();
    });
    el.querySelector("#ccPveBack")?.addEventListener("click", () => {
      localStorage.removeItem(PVE_KEYS.state);
      location.href = "hall.html";
    });
  } catch (e) {
    console.error("[校园杀][PVE] 结算浮层失败", e);
  }
}

/* ============================================================
 * 四、挂载入口（由 campus-skin.js 在单挑通道内调用）
 * ============================================================ */
let pveState = null;

export function installCampusPve(ctx) {
  if (!isCampusPveActive()) return null;
  if (pveState) return pveState;
  const level = readLevel();
  const def = CAMPUS_PVE_LEVELS[level - 1];
  const st = { ctx, def, level, started: false, over: false };
  pveState = st;
  window.__ccPve = st;

  // 1) 接管选将：直接强制双方学伴
  let stored;
  const makeWrapper = (fn) =>
    function () {
      if (isCampusPveActive() && !st.over) {
        pveChoose(st);
        st.started = true;
        return;
      }
      return fn.apply(this, arguments);
    };
  try {
    if (typeof game.chooseCharacter === "function") {
      stored = makeWrapper(game.chooseCharacter);
      Object.defineProperty(game, "chooseCharacter", { configurable: true, writable: true, value: stored });
    } else {
      Object.defineProperty(game, "chooseCharacter", {
        configurable: true,
        set(fn) {
          stored = makeWrapper(fn);
        },
        get() {
          return stored;
        },
      });
    }
  } catch (e) {
    console.error("[校园杀][PVE] hook chooseCharacter 失败", e);
  }

  // 2) 结算
  try {
    if (Array.isArray(lib.onover)) {
      lib.onover.push(function (result) {
        if (!isCampusPveActive() || !st.started || st.over) return;
        st.over = true;
        showPveResult(!!result, st);
      });
    }
  } catch (e) {
    console.error("[校园杀][PVE] hook onover 失败", e);
  }
  console.log(`[校园杀][PVE] 五关引擎已挂载 第${level}关「${def.name}」`);
  return st;
}

export default { installCampusPve, isCampusPveActive, CAMPUS_PVE_LEVELS, PVE_KEYS };
