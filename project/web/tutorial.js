// 校园杀 · 新手引导 5 关 1V1 实战（外壳对接内核）
// 设计：不重写内核流程，只做四件事：
//  1) 单挑（single·新1v1）模式载入后包装 game.chooseCharacter → 强制指定双方学伴，跳过选将界面；
//  2) 用内核原生 card 对象预设双方手牌（directgain），跳过摸牌阶段，保证每个教学点都有对应牌；
//  3) 在牌局 DOM 上叠加“步骤引导层”：提示条 + 高亮允许操作的元素 + 锁定其它可点区域，点错无效；
//  4) 观察内核状态推进步骤；本关胜利由内核 lib.onover 通知 → 下一关 / 发奖回引导页。
// 双层映射：后台 key 用无名杀角色 key（guanyu/sunquan…）与牌名 key（sha/shan/tao…），
//          显示由 campus-skin 的 lib.translate/立绘覆盖提供校园名。

const K_DUEL = "cc_guide_duel";
const K_HERO = "cc_guide_hero";
const K_LEVEL = "cc_guide_level";
const K_TUT = "cc_guide_tut";
/* 五虎学伴顺序：与引导页 5 张卡从左到右一致；5 关依次各试炼一位（起点由引导页所选决定） */
const HERO_ORDER = ["guanyu", "zhangfei", "zhaoyun", "machao", "huangzhong"];

// 五关剧本：对手 / 先手 / 手牌（c=牌名 key，suit/number 仅用于显示）
export const TUTORIAL_LEVELS = [
  {
    n: 1,
    title: "出牌与选目标",
    enemy: "sunquan",
    enemyName: "孙明",
    first: "me",
    hand: [
      { c: "sha", suit: "spade", num: 8 },
      { c: "shan", suit: "heart", num: 2 },
      { c: "tao", suit: "heart", num: 3 },
    ],
    enemyHand: [],
  },
  {
    n: 2,
    title: "闪避响应",
    enemy: "huangyueying",
    enemyName: "黄巧匠",
    first: "enemy",
    hand: [
      { c: "sha", suit: "club", num: 9 },
      { c: "shan", suit: "diamond", num: 2 },
      { c: "tao", suit: "heart", num: 4 },
    ],
    enemyHand: [{ c: "sha", suit: "spade", num: 5 }],
  },
  {
    n: 3,
    title: "补给回血",
    enemy: "zhouyu",
    enemyName: "周律",
    first: "enemy",
    hand: [
      { c: "sha", suit: "spade", num: 10 },
      { c: "tao", suit: "heart", num: 9 },
      { c: "shan", suit: "diamond", num: 3 },
    ],
    enemyHand: [{ c: "sha", suit: "club", num: 4 }],
  },
  {
    n: 4,
    title: "妙计辅助",
    enemy: "luxun",
    enemyName: "陆儒",
    first: "me",
    hand: [
      { c: "wuzhong", suit: "heart", num: 7 },
      { c: "sha", suit: "diamond", num: 9 },
      { c: "shan", suit: "diamond", num: 7 },
    ],
    enemyHand: [],
  },
  {
    n: 5,
    title: "综合演练",
    enemy: "lvmeng",
    enemyName: "吕书虫",
    first: "me",
    hand: [
      { c: "wuzhong", suit: "heart", num: 8 },
      { c: "sha", suit: "club", num: 11 },
      { c: "tao", suit: "heart", num: 3 },
    ],
    enemyHand: [],
  },
];

let state = null;

function isTutOn() {
  try {
    return localStorage.getItem(K_TUT) === "1" && localStorage.getItem(K_DUEL) === "playing";
  } catch (e) {
    return false;
  }
}

export function installTutorial(ctx) {
  const { lib, game, ui, _status } = ctx;
  if (localStorage.getItem(K_DUEL) !== "playing") return;
  if (localStorage.getItem(K_TUT) !== "1") return;
  let level = parseInt(localStorage.getItem(K_LEVEL) || "1", 10);
  if (!(level >= 1 && level <= 5)) level = 1;
  const startKey = localStorage.getItem(K_HERO) || "guanyu";
  const startIdx = Math.max(0, HERO_ORDER.indexOf(startKey));
  const hero = HERO_ORDER[(startIdx + level - 1) % HERO_ORDER.length];
  const def = TUTORIAL_LEVELS[level - 1];

  state = { hero, level, def, ctx, started: false, over: false, stepId: null, locked: false };
  window.__ccTut = state;

  // 0) 教学关禁用「出牌阶段超时自动托管」：新手需要时间读引导，不能被 AI 接管出牌或自动跳过濒死询问
  try {
    if (!ui.click.__ccTutAutoHooked) {
      const rawAuto = ui.click.auto;
      ui.click.auto = function () {
        // 教学关期间屏蔽一切自动托管入口（超时 forced / 其他无参调用）；引导层自带的「取消」自动点击不经过这里
        if (isTutOn()) return;
        return rawAuto.apply(this, arguments);
      };
      ui.click.__ccTutAutoHooked = true;
    }
  } catch (e) {
    console.error("[校园杀][教程] hook 自动托管失败", e);
  }

  // 1) 拦截单挑模式对 game.chooseCharacter 的赋值：开局直接强制指定双方学伴
  let stored;
  const makeWrapper = (fn) =>
    function () {
      if (isTutOn()) {
        tutorialChoose(state);
      } else {
        return fn.apply(this, arguments);
      }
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
    console.error("[校园杀][教程] hook chooseCharacter 失败", e);
  }

  // 2) 对局结束：本关胜利 → 下一关 / 发奖；失败 → 重试
  try {
    if (Array.isArray(lib.onover)) {
      lib.onover.push(function (result) {
        if (!isTutOn() || !state.started || state.over) return;
        state.over = true;
        tutorialOnOver(state, !!result);
      });
    }
  } catch (e) {
    console.error("[校园杀][教程] hook onover 失败", e);
  }
  console.log("[校园杀][教程] 引导引擎已挂载 第" + level + "关 出战=" + hero + " 对手=" + def.enemy);
}

// 从内核牌堆取牌（保持牌堆守恒：手工发牌不再凭空造牌，HUD 牌堆数 = 实际剩余）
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
      // 精确花色/点数未命中 → 取同名牌（仍从牌堆扣除）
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

function tutorialChoose(st) {
  const { game, ui, lib, _status } = st.ctx;
  const def = st.def;
  const me = game.me;
  const enemy = game.players.find((p) => p !== me);
  if (!me || !enemy) return;

  // 身份/先手：默认玩家先手；学闪避/补给的关卡由对手先手出招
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

  me.init(st.hero);
  enemy.init(def.enemy);
  // 教学关固定体力：我方 4，对手 1（保证每个教学点完成后一击收尾）
  me.maxHp = 4;
  me.hp = 4;
  me.update();
  enemy.maxHp = 1;
  enemy.hp = 1;
  enemy.update();
  // 对手不发动技能，避免 AI 用技能打乱教学
  try {
    enemy.clearSkills && enemy.clearSkills(true);
  } catch (e) {}

  try {
    ui.arena.classList.remove("choose-character");
  } catch (e) {}

  // 跳过正常选将后，补上单挑模式“阵亡判定”依赖的数据：
  // characterChoice 为空数组 → dieAfter 立即 checkResult（本关分出胜负）；
  // dieAfter2 置空 → 不做“替补学伴出场”，保持 1 人 1 关的纯净教学。
  try {
    _status.characterChoice = { zhu: [], fan: [], all: [] };
    me.dieAfter2 = function () {};
    enemy.dieAfter2 = function () {};
  } catch (e) {}

  // 构建内核原生牌堆（本关脚本跳过了正常摸牌流程，这里补齐，用于 HUD「牌堆」计数与后续摸牌）
  try {
    if (ui.cardPile && !ui.cardPile.hasChildNodes() && typeof ui.create.cards === "function") {
      ui.create.cards();
    }
  } catch (e) {}

  // 预设手牌（跳过内核固定牌堆抽牌过程，直接按剧本发牌）
  game.gameDraw = function () {
    giveCards(game, ui, me, def.hand);
    giveCards(game, ui, enemy, def.enemyHand || []);
  };

  // 观察技能：每回合跳过摸牌；玩家出牌阶段开始时启动步骤引导
  try {
    lib.skill.cc_tut_watch = {
      trigger: { player: ["phaseBegin", "phaseZhunbeiBegin", "phaseUseBegin"] },
      forced: true,
      silent: true,
      popup: false,
      async content(event, trigger, player) {
        if (trigger.name === "phaseZhunbei") {
          player.skip("phaseDraw");
          return;
        }
        // 任一角色回合开始（含敌方先手的回合）就启动引导层：
        // 第 2/3 关敌方先手出【攻击】，响应窗口出现在敌方回合内，引导条必须提前就位
        if (trigger.name === "phase" && player === (game.zhu || game.players[0])) {
          if (!st.started) {
            st.started = true;
            startLevelUI(st);
          }
          return;
        }
        if (trigger.name === "phaseUse" && player === game.me) {
          if (!st.started) {
            st.started = true;
            startLevelUI(st);
          }
        }
      },
    };
    me.addSkill("cc_tut_watch");
    enemy.addSkill("cc_tut_watch");
  } catch (e) {
    console.error("[校园杀][教程] 观察技能挂载失败", e);
  }
  // 引导层开场即就位：部分学伴技能会在 phaseBefore/enterGame 就发起询问（如【冲刺】【号召】），
  // 需要引导层先启动，才能自动跳过这些与教学无关的技能询问。
  try {
    if (!st.started && !st.over) {
      st.started = true;
      startLevelUI(st);
    }
  } catch (e) {}
  console.log("[校园杀][教程] 已跳过选将：我方=" + me.name + " 对手=" + enemy.name);
}

/* ============================ 步骤引导层 ============================ */

function injectStyle() {
  if (document.getElementById("cc-tut-style")) return;
  const css = `
  /* v19 防遮挡：教学横幅固定右上（菜单胶囊下方、宽 30vw 上限 560px），绝不压顶部中央角色卡；
     提示过长自动换行（最多两行截断），不与左侧 HUD 打架 */
  #cc-tut-banner{position:fixed;right:12px;top:74px;z-index:99990;pointer-events:none;
    max-width:min(30vw,560px);padding:10px 18px;border-radius:14px;background:rgba(16,11,4,.92);
    border:1.5px solid #f7d774;color:#ffe9a8;text-align:right;
    box-shadow:0 4px 16px rgba(0,0,0,.5),0 0 18px rgba(247,215,116,.22);
    font:700 22px/1.4 "PingFang SC","Microsoft YaHei",sans-serif;
    display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;}
  #cc-tut-banner .lv{display:inline-block;margin-right:8px;padding:3px 12px;border-radius:999px;vertical-align:middle;
    background:linear-gradient(180deg,#C9973F,#9A6B22);color:#2a1a04;font-weight:900;font-size:22px;}
  #cc-tut-banner .tt{color:#fff3cf;font-weight:900;margin-right:8px;font-size:26px;}
  #cc-tut-banner .ps{display:inline;color:#ffe9a8;font-size:22px;}
  #cc-tut-banner.flash{animation:ccTutFlash .35s ease;}
  @keyframes ccTutFlash{0%,100%{transform:scale(1)}50%{transform:scale(1.05);background:rgba(90,36,8,.95);}}
  html.cc-tut-lock #handcards1 .card:not(.cc-tut-allow),
  html.cc-tut-lock #handcards2 .card:not(.cc-tut-allow),
  html.cc-tut-lock .player:not(.cc-tut-allow){pointer-events:none!important;}
  html.cc-tut-lock #control > *:not(.cc-tut-allow){pointer-events:none!important;opacity:.4!important;}
  html.cc-tut-lock #system{pointer-events:none!important;opacity:.35!important;}
  html.cc-tut-lock .cc-tut-allow{pointer-events:auto!important;}
  /* v1.0.22：教学高亮=柔和金色外发光 + scale1.06 呼吸脉冲(1s 循环)；弃荧光黄双实线硬框 */
  .cc-tut-hl{outline:2px solid #E9C77E!important;outline-offset:3px!important;
    box-shadow:0 0 12px rgba(233,199,126,.75),0 0 32px rgba(240,209,138,.45)!important;
    animation:ccTutBreathe 1s ease-in-out infinite!important;border-radius:12px;}
  @keyframes ccTutBreathe{0%,100%{transform:scale(1.06);box-shadow:0 0 12px rgba(233,199,126,.75),0 0 32px rgba(240,209,138,.45)!important}
    50%{transform:scale(1);box-shadow:0 0 6px rgba(233,199,126,.5),0 0 18px rgba(240,209,138,.28)!important}}
  #cc-tut-clear{position:fixed;inset:0;z-index:99995;display:flex;align-items:center;justify-content:center;
    background:rgba(4,3,8,.82);pointer-events:none;}
  #cc-tut-clear .in{text-align:center;padding:28px 60px;border-radius:18px;border:2px solid #f7d774;
    background:rgba(20,13,5,.95);box-shadow:0 0 60px rgba(247,215,116,.35);}
  #cc-tut-clear h2{font:900 60px/1.2 "STKaiti","KaiTi",serif;color:#ffe9a8;letter-spacing:8px;margin:0 0 10px;}
  #cc-tut-clear p{font:600 26px/1.4 sans-serif;color:#f0e2bd;margin:0;}`;
  const el = document.createElement("style");
  el.id = "cc-tut-style";
  el.textContent = css;
  document.head.appendChild(el);
}

function startLevelUI(st) {
  injectStyle();
  const el = document.createElement("div");
  el.id = "cc-tut-banner";
  el.innerHTML =
    '<span class="lv">第 ' + st.level + " / 5 关</span>" +
    '<span class="tt">' + st.def.title + "</span>" +
    '<span class="ps"></span>';
  (document.body || document.documentElement).appendChild(el);
  st.banner = el;

  // 拦截错点：捕获阶段阻止非高亮元素触发内核点击，并闪一下提示
  document.addEventListener(
    "click",
    function (e) {
      if (!st.started || st.over || !st.locked) return;
      const t = e.target;
      if (!t || !t.closest) return;
      if (t.closest(".cc-tut-allow") || t.closest("#cc-go-lobby") || t.closest("#cc-menu-pop") || t.closest("#cc-tut-clear") || t.closest(".cc-skillchip") || t.closest(".cc-sortbtn") || t.closest("#cc-dying") || t.closest("#cc-mute") || t.closest("#cc-hand-expand") || t.closest("#cc-hand-grid")) return;
      e.stopPropagation();
      e.preventDefault();
      try { if (window.__ccBfxIllegal) window.__ccBfxIllegal(t); } catch (e2) {}
      flashBanner(st);
    },
    true
  );

  st.timer = setInterval(() => drive(st), 120);
  drive(st);
  console.log("[校园杀][教程] 第" + st.level + "关步骤引导已启动");
}

function flashBanner(st) {
  if (!st.banner) return;
  st.banner.classList.remove("flash");
  void st.banner.offsetWidth;
  st.banner.classList.add("flash");
}

function showClear(st, win, last) {
  try {
    st.timer && clearInterval(st.timer);
  } catch (e) {}
  document.documentElement.classList.remove("cc-tut-lock");
  [...document.querySelectorAll(".cc-tut-allow,.cc-tut-hl")].forEach((n) => n.classList.remove("cc-tut-allow", "cc-tut-hl"));
  if (document.getElementById("cc-tut-clear")) return;
  const box = document.createElement("div");
  box.id = "cc-tut-clear";
  const h = win ? (last ? "五关全部通过" : "第 " + st.level + " 关通过") : "再试一次";
  const p = win ? (last ? "五星学伴奖励已解锁" : "即将进入下一关…") : "本关未通过，正在重新开始…";
  box.innerHTML = '<div class="in"><h2>' + h + "</h2><p>" + p + "</p></div>";
  (document.body || document.documentElement).appendChild(box);
}

/* 依据内核牌局状态推导当前步骤 */
function getStep(st) {
  const my = st.ctx.game && st.ctx.game.me;
  if (!my) return null;
  // 0) 新手救援成功：教学目的已达成（对手被救活），不再要求继续出牌，直接引导本关通过
  const bfx = window.__ccBattleFx;
  if (bfx && bfx.dying && bfx.dying.resolved && !st.over) {
    return { id: "rescued_pass", prompt: "已救活对手！本关完成，即将进入下一关…" };
  }
  const cards = [...document.querySelectorAll("#handcards1 .card, #handcards2 .card")];
  const findCard = (name) => cards.find((c) => c.getAttribute("data-card-name") === name) || null;
  const has = (name) => !!findCard(name);
  // 内核的「确定/取消」可能是同一个 .control 里的两个子节点，需按子节点文本匹配
  const cancelBtn = findCancelBtn();
  const playBtn = [...document.querySelectorAll("#control .control")].find(
    (e) => (e.textContent || "").trim().indexOf("结束") !== -1
  );

  const dialogTxt = [...document.querySelectorAll(".dialog")]
    .filter((d) => getComputedStyle(d).display !== "none")
    .map((d) => d.innerText || "")
    .join("\n");

  // 1) 濒死询问：对手体力归零时，点击【取消】不救场 → 对手出局，本关结束
  if (cancelBtn && dialogTxt.indexOf("濒死") !== -1) {
    return {
      id: "rescue_cancel",
      prompt: "对手濒死！可选「帮助救援」消耗 1 点救援次数，或「放弃」结束本关",
      cancel: true,
    };
  }

  // 2) 对手出【攻击】时的响应窗口
  if (cancelBtn) {
    if (st.level === 2 && has("shan")) {
      return {
        id: "resp_shan",
        prompt: "对手对你使用了【攻击】！点击手牌中的【闪避】抵消",
        card: "shan",
      };
    }
    if (st.level === 3) {
      return {
        id: "resp_cancel",
        prompt: "对手使用了【攻击】！本关先点击【取消】硬吃伤害，学习用【补给】回血",
        cancel: true,
      };
    }
    // 非教学环节的技能发动询问（如【冲刺】【号召】【弘毅】【烈弓】）：自动点【取消】跳过，不打断教学节奏
    if (/发动【|是否发动|是否使用|\d+\/\d+/.test(dialogTxt)) {
      return { id: "auto_decline", prompt: "本关无需发动这个技能，已自动跳过…", autoCancel: true };
    }
    return { id: "resp_wait", prompt: "等待对手行动…" };
  }

  // 2) 我方出牌阶段
  if (!playBtn) return null;
  if (st.level === 4 || st.level === 5) {
    if (has("wuzhong")) {
      return {
        id: "pick_wuzhong",
        prompt: "点击【妙计·无中生有】，使用妙计摸两张牌",
        card: "wuzhong",
      };
    }
  }
  if (st.level === 3 && has("tao")) {
    return {
      id: "pick_tao",
      prompt: "体力受损！点击【补给】回复 1 点体力",
      card: "tao",
    };
  }
  if (has("sha")) {
    const shaEl = findCard("sha");
    if (shaEl && shaEl.classList.contains("selected")) {
      return {
        id: "pick_target",
        prompt: "已选中【攻击】！点击对手【" + st.def.enemyName + "】出牌",
        target: true,
      };
    }
    return {
      id: "pick_sha",
      prompt: "点击手牌中的【攻击】",
      card: "sha",
    };
  }
  return { id: "wait", prompt: "等待结算…" };
}

function drive(st) {
  if (!st.started || st.over) return;
  const step = getStep(st);
  const html = document.documentElement;
  if (!step || !step.id) {
    // 无操作步骤：仍锁定可点区域，等待内核动画/结算
    html.classList.add("cc-tut-lock");
    st.locked = true;
    clearAllow();
    setPrompt(st, "请稍候…");
    return;
  }
  html.classList.add("cc-tut-lock");
  st.locked = true;
  clearAllow();
  setPrompt(st, step.prompt);

  if (step.id === "rescued_pass") {
    // 救援成功即完成本关（避免补牌后同回合无法再出【攻击】而卡在引导循环）
    if (!st.rescuePassed) {
      st.rescuePassed = true;
      setTimeout(() => {
        if (st.over) return;
        st.over = true;
        tutorialOnOver(st, true);
      }, 700);
    }
    return;
  }

  if (step.card) {
    const el = [...document.querySelectorAll("#handcards1 .card, #handcards2 .card")].find(
      (c) => c.getAttribute("data-card-name") === step.card
    );
    if (el) markAllow(el);
  } else if (step.autoCancel) {
    const btn = findCancelBtn();
    if (btn) {
      const now = Date.now();
      if (!st.lastAuto || now - st.lastAuto > 600) {
        st.lastAuto = now;
        btn.classList.add("cc-tut-allow");
        // 真机 touchscreen 模式下内核控件监听的是 touchend，纯 .click() 不会触发；
        // 只在按钮自身派发不冒泡的 touchend，避免触发文档级触摸手势处理器（它们依赖真实 Touch 对象）
        try {
          btn.dispatchEvent(new Event("touchend", { bubbles: false, cancelable: true }));
        } catch (e) {}
        try { btn.click(); } catch (e) {}
      }
    }
  } else if (step.target) {
    const target = document.querySelector('.player[data-position="1"]') || null;
    if (target) markAllow(target);
  } else if (step.cancel) {
    const btn = findCancelBtn();
    if (btn) markAllow(btn);
  }
  st.stepId = step.id;
}

function findCancelBtn() {
  return (
    [...document.querySelectorAll("#control .control > div")].find((e) => (e.textContent || "").trim() === "取消") ||
    [...document.querySelectorAll("#control .control")].find((e) => (e.textContent || "").trim() === "取消") ||
    null
  );
}

function setPrompt(st, text) {
  if (!st.banner) return;
  const ps = st.banner.querySelector(".ps");
  if (ps && ps.textContent !== text) ps.textContent = text;
}

function clearAllow() {
  document.querySelectorAll(".cc-tut-allow").forEach((n) => n.classList.remove("cc-tut-allow", "cc-tut-hl"));
}
function markAllow(el) {
  el.classList.add("cc-tut-allow", "cc-tut-hl");
}

function tutorialOnOver(st, win) {
  const lv = st.level;
  console.log("[校园杀][教程] 对局结束 level=" + lv + " win=" + win);
  const game = st.ctx.game;
  if (win) {
    if (lv < 5) {
      showClear(st, true, false);
      localStorage.setItem(K_LEVEL, String(lv + 1));
      setTimeout(() => {
        try {
          game.reload();
        } catch (e) {
          location.reload();
        }
      }, 1700);
    } else {
      showClear(st, true, true);
      localStorage.setItem(K_DUEL, "done");
      localStorage.removeItem(K_TUT);
      setTimeout(() => {
        location.href = "guide.html";
      }, 1800);
    }
  } else {
    showClear(st, false, false);
    setTimeout(() => {
      try {
        game.reload();
      } catch (e) {
        location.reload();
      }
    }, 1500);
  }
}
