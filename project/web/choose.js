// 校园杀 · 正式对局「选将界面」（外壳 UI，对接内核单挑 1v1 选将）
// 规则全部来自 progression.js（V1 总规）：
//   合格池 = 赛季/模式/学阶池 ∩ 已拥有(含临时) ∩ 未禁用 ∩ 非系统禁用
//   选将框 = 从合格池纯随机抽 N 个（N = 模式基础框 + 学阶加框 + 特权加框，上限 12）
// 本文件只接管“选谁出场”，不触碰牌局逻辑/结算/时序：确认后调用内核原生 player.init()。
import {
  genChoiceBoxes,
  collapseVariants,
  buildEligiblePool,
  SEASON_POOLS,
  ADV_POOLS,
  SYSTEM_BANNED,
  进阶池已解锁,
  学阶加框数,
  特权加框数,
  MAX_BOXES,
  BASE_BOXES,
  playerView,
  campusOf,
  shuffle,
  MATCH_MODES,
} from "./progression.js";

const SAVE_KEY = "cc_save_v2";
const COUNTDOWN = 35; // 秒，到点自动确认
const FALLBACK_OWNED = ["guanyu", "zhangfei", "zhaoyun", "machao", "huangzhong"];

let state = null;

function readSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return { heroes: FALLBACK_OWNED.slice(), rank: { level: 1, spirit: 0, honor: 0 }, banned: {} };
}

function currentMatch() {
  let mode = "1v1";
  let name = "课间对决";
  try {
    const m = localStorage.getItem("cc_match_mode");
    const n = localStorage.getItem("cc_match_name");
    if (m && MATCH_MODES[m]) {
      mode = MATCH_MODES[m].pool;
      name = MATCH_MODES[m].name;
    } else if (m && SEASON_POOLS[m]) {
      mode = m;
    }
    if (n) name = n;
  } catch (e) {}
  return { mode, name };
}

export function installCampusChoose(ctx) {
  const { game } = ctx;
  if (localStorage.getItem("cc_guide_duel") === "playing" && localStorage.getItem("cc_guide_tut") === "1") return; // 引导关走 tutorial.js
  let stored;
  const makeWrapper = (fn) =>
    function () {
      try {
        if (!state || state.done) {
          state = { ctx, done: false, phase: "idle" };
          campusChoose(state);
          return;
        }
      } catch (e) {
        console.error("[校园杀][选将] 自定义选将异常，回退内核选将", e);
        closeOverlay(state);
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
    console.log("[校园杀][选将] 选将引擎已挂载");
  } catch (e) {
    console.error("[校园杀][选将] hook chooseCharacter 失败", e);
  }
}

/* ---------------------------------- 主流程 ---------------------------------- */

function campusChoose(st) {
  const { game, lib } = st.ctx;
  const me = game.me;
  const enemy = game.players.find((p) => p !== me);
  if (!me || !enemy) {
    // 没有对手（非 1v1 流程）→ 不接管
    st.state = null;
    return;
  }
  st.me = me;
  st.enemy = enemy;
  st.done = false;
  st.phase = "choosing";
  st.selected = null;
  st.ctxMode = currentMatch();
  st.deadline = Date.now() + COUNTDOWN * 1000;
  // 行动顺序：与内核单挑一致随机决定先手（zhu 为先手），选将时提前告知
  if (!me.identity || !enemy.identity) {
    const meFirst = Math.random() < 0.5;
    me.identity = meFirst ? 'zhu' : 'fan';
    enemy.identity = meFirst ? 'fan' : 'zhu';
  }

  const save = readSave();
  const view = playerView(save);
  st.save = save;
  st.view = view;

  // 合格池（仅用于兜底判断；框内只放抽出的 N 个）
  const list = Array.isArray(st.ctx._status.characterlist) ? st.ctx._status.characterlist : null;
  let eligible = buildEligiblePool(st.ctxMode.mode, view);
  if (list) eligible = eligible.filter((k) => list.indexOf(k) >= 0);
  let boxes = genChoiceBoxes(st.ctxMode.mode, view);
  if (list) boxes = boxes.filter((k) => list.indexOf(k) >= 0);
  if (!boxes.length) {
    // 兜底：合格池为空（理论上不会出现，新手必发 5 位）→ 从内核角色表随机补足
    const all = collapseVariants(list ? list.slice() : Object.keys(lib.character || {}));
    boxes = shuffle(all).slice(0, Math.min(MAX_BOXES, (BASE_BOXES[st.ctxMode.mode] || 3)));
  }
  st.eligible = eligible;
  st.boxes = boxes;

  const exists = typeof game.createEvent === "function";
  if (!exists) {
    applySelection(st, boxes[0]);
    return;
  }
  const next = game.createEvent("chooseCharacter");
  next.showConfig = true;
  next.setContent(async function () {
    await new Promise((resolve) => {
      st.resolve = resolve;
      openOverlay(st);
    });
  });
}

function finish(st, chosen) {
  if (st.done) return;
  st.done = true;
  st.phase = "done";
  applySelection(st, chosen || st.boxes[0] || "guanyu");
  closeOverlay(st);
  if (st.resolve) {
    const r = st.resolve;
    st.resolve = null;
    r();
  }
}

/** 把选中的学伴写回内核：与单挑 normal 分支一致的最小步骤（不改任何牌局逻辑） */
function applySelection(st, chosen) {
  const { game, ui, lib, _status } = st.ctx;
  const me = st.me || game.me;
  const enemy = st.enemy || game.players.find((p) => p !== me);
  const mode = st.ctxMode ? st.ctxMode.mode : "1v1";

  // 身份：与内核单挑一致，随机决定先手（zhu 为先手）
  if (!me.identity || !enemy.identity) {
    const meFirst = Math.random() < 0.5;
    me.identity = meFirst ? "zhu" : "fan";
    enemy.identity = meFirst ? "fan" : "zhu";
  }
  try {
    me.showIdentity();
    enemy.showIdentity();
  } catch (e) {}
  me.enemy = enemy;
  enemy.enemy = me;
  game.zhu = me.identity === "zhu" ? me : enemy;

  // 对手学伴：从本模式学伴池（含已解锁的进阶池）随机
  const list = Array.isArray(_status.characterlist) ? _status.characterlist : null;
  let epool = (SEASON_POOLS[mode] || []).concat(进阶池已解锁(st.view) ? ADV_POOLS[mode] || [] : []);
  const sys = SYSTEM_BANNED[mode] || [];
  epool = collapseVariants(epool).filter((k) => k !== chosen && sys.indexOf(k) < 0);
  if (list) epool = epool.filter((k) => list.indexOf(k) >= 0);
  if (!epool.length) epool = collapseVariants((list || Object.keys(lib.character || {})).filter((k) => k !== chosen));
  const enemyPick = shuffle(epool)[0] || "sunquan";

  try {
    me.init(chosen);
    enemy.init(enemyPick);
    // 跳过正常选将后补齐单挑阵亡判定依赖的数据（空列表 → 分出胜负即结算，无替补）
    _status.characterChoice = { zhu: [], fan: [], all: [] };
    me.dieAfter2 = function () {};
    enemy.dieAfter2 = function () {};
    if (ui && ui.arena) ui.arena.classList.remove("choose-character");
  } catch (e) {
    console.error("[校园杀][选将] 初始化出场学伴失败", e);
  }
  st.enemyPick = enemyPick;
  console.log("[校园杀][选将] 我方=" + chosen + " 对手=" + enemyPick + " 框数=" + (st.boxes || []).length + " 池=" + (st.eligible || []).length);
}

/* ---------------------------------- 界面 ---------------------------------- */

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}
function stripTags(s) {
  return String(s == null ? "" : s)
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function heroInfo(st, key) {
  const { lib, get } = st.ctx;
  const c = (lib.character && lib.character[key]) || {};
  const tr = (id) => {
    try {
      const v = typeof get === "object" && get && get.translation ? get.translation(id) : lib.translate[id];
      return v != null ? String(v) : id;
    } catch (e) {
      return (lib.translate && lib.translate[id]) || id;
    }
  };
  const name = tr(key);
  const hp = c.hp || 4;
  const campus = campusOf(c.group);
  const skills = (c.skills || []).map((sk) => ({
    name: stripTags(tr(sk)),
    desc: stripTags(tr(sk + "_info") || lib.translate[sk + "_info"] || ""),
  }));
  const img = (c.img && String(c.img)) || "assets/char_lizhi/cc_fine_" + key + ".jpg";
  return { key, name, hp, campus, skills, img, rarity: c.rarity || "" };
}

function injectStyle() {
  if (document.getElementById("cc-choose-style")) return;
  const css = `
  #cc-choose,#cc-choose *{box-sizing:border-box;}
  #cc-choose{position:fixed;inset:0;z-index:10000000;background:radial-gradient(circle at 50% 38%,rgba(46,30,10,.96),rgba(6,4,2,.99) 72%);
    display:flex;align-items:center;justify-content:center;overflow:hidden;font-family:"PingFang SC","Microsoft YaHei",sans-serif;color:#f6ecd2;user-select:none;}
  #cc-choose .cc-stage{position:absolute;display:block;left:0;top:0;width:100%;height:100%;transform-origin:0 0;overflow:hidden;}
  #cc-choose .cc-stage::before{content:"";position:absolute;inset:0;background:
    radial-gradient(1200px 500px at 50% 0%,rgba(247,215,116,.10),transparent 70%),
    radial-gradient(900px 420px at 50% 100%,rgba(247,215,116,.06),transparent 70%);pointer-events:none;}
  /* 顶栏 */
  .cc-top{position:absolute;display:flex;left:0;top:0;width:100%;height:96px;align-items:center;justify-content:space-between;padding:0 56px;
    background:linear-gradient(180deg,rgba(8,5,2,.94),rgba(8,5,2,.55) 70%,transparent);z-index:3;}
  .cc-top .ttl{position:relative;display:flex;align-items:baseline;gap:18px;}
  .cc-top .ttl b{font:900 40px/1 "STKaiti","KaiTi",serif;color:#ffe9a8;letter-spacing:4px;}
  .cc-top .ttl span{font-size:20px;color:rgba(246,236,210,.72);letter-spacing:2px;}
  .cc-top .times{position:relative;display:flex;align-items:center;gap:12px;padding:8px 22px;border:1px solid rgba(247,215,116,.45);border-radius:999px;background:rgba(10,7,3,.7);}
  .cc-top .times i{font-style:normal;font-size:18px;color:rgba(246,236,210,.7);}
  .cc-top .times b{font:900 34px/1 "DIN Alternate","PingFang SC",sans-serif;color:#ffe9a8;min-width:58px;text-align:right;}
  .cc-top .times.warn b{color:#ff8a6a;}
  /* 对手区（独立容器，选完前为背面/剪影） */
  .cc-enemy{position:absolute;display:block;right:56px;top:126px;width:232px;padding:14px 14px 12px;border:1px solid rgba(247,215,116,.32);border-radius:16px;background:rgba(14,10,5,.86);text-align:center;}
  .cc-enemy .cap{position:relative;display:block;font-size:16px;color:rgba(246,236,210,.6);letter-spacing:2px;margin-bottom:10px;}
  .cc-enemy .back{position:relative;display:block;width:100%;height:236px;border-radius:10px;overflow:hidden;border:1px solid rgba(247,215,116,.35);
    background:repeating-linear-gradient(45deg,#1a1108 0 14px,#22160a 14px 28px);}
  .cc-enemy .back::after{content:"";position:absolute;left:50%;top:50%;width:96px;height:96px;margin:-48px 0 0 -48px;border-radius:50%;
    border:2px solid rgba(247,215,116,.5);background:radial-gradient(circle,rgba(247,215,116,.25),transparent 70%);}
  .cc-enemy .back span{position:absolute;left:0;right:0;top:50%;margin-top:-27px;text-align:center;font:900 54px/54px "STKaiti","KaiTi",serif;color:#f3d886;text-shadow:0 2px 10px #000;}
  .cc-enemy .who{position:relative;display:block;margin-top:10px;font-size:15px;color:rgba(246,236,210,.7);}
  /* 我方候选区：只放抽出的 N 个候选框 */
  .cc-boxwrap{position:absolute;display:flex;left:0;right:0;top:186px;flex-direction:column;align-items:center;gap:16px;padding:0 330px 0 56px;}
  .cc-lead{position:relative;display:block;font-size:20px;color:rgba(246,236,210,.78);letter-spacing:1px;text-align:center;}
  .cc-lead b{color:#ffe9a8;}
  .cc-boxes{position:relative;display:flex;justify-content:center;align-items:flex-end;gap:26px;min-height:352px;}
  .cc-ch{position:relative;display:block;width:216px;height:318px;border-radius:14px;overflow:hidden;cursor:pointer;flex:0 0 auto;
    border:2px solid rgba(247,215,116,.34);background:#120c06;box-shadow:0 12px 30px rgba(0,0,0,.65);transition:transform .16s ease,border-color .16s,box-shadow .16s;
    animation:ccChIn .32s ease both;}
  @keyframes ccChIn{from{opacity:0;transform:translateY(26px) scale(.94)}to{opacity:1;transform:none}}
  .cc-ch img{position:absolute;display:block;inset:0;width:100%;height:100%;object-fit:cover;object-position:top center;}
  .cc-ch .shade{position:absolute;display:block;inset:0;background:linear-gradient(180deg,rgba(6,4,2,.25) 0%,transparent 30%,rgba(6,4,2,.92) 100%);}
  .cc-ch .nm{position:absolute;display:block;left:0;right:0;bottom:12px;padding:0 10px;text-align:center;font-size:21px;font-weight:900;color:#fff8e4;text-shadow:0 2px 8px #000;line-height:1.25;}
  .cc-ch .sub{position:absolute;display:block;left:10px;top:10px;padding:3px 10px;border-radius:8px;font-size:14px;font-weight:800;color:#2a1a04;background:linear-gradient(180deg,#ffe9a8,#e8b13c);}
  .cc-ch .hpp{position:absolute;display:block;right:10px;top:10px;padding:3px 9px;border-radius:8px;font-size:14px;font-weight:800;color:#ffe9a8;background:rgba(10,7,3,.78);border:1px solid rgba(247,215,116,.45);}
  .cc-ch:hover{transform:translateY(-6px);border-color:rgba(247,215,116,.8);}
  .cc-ch.sel{border-color:#ffd34d;box-shadow:0 0 0 3px rgba(255,211,77,.35),0 0 34px rgba(255,211,77,.75),0 14px 34px rgba(0,0,0,.7);transform:translateY(-10px);}
  .cc-ch.sel::after{content:"已选";position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);padding:8px 26px;border-radius:999px;font-size:24px;font-weight:900;color:#2a1a04;background:linear-gradient(180deg,#ffe9a8,#e8b13c);box-shadow:0 4px 18px rgba(0,0,0,.5);}
  /* 详情区：点中候选才弹 */
  .cc-detail{position:absolute;display:flex;left:56px;right:56px;bottom:120px;height:282px;gap:26px;padding:18px 26px;border-radius:18px;
    border:1px solid rgba(247,215,116,.3);background:rgba(14,10,5,.9);box-shadow:0 10px 30px rgba(0,0,0,.5);}
  .cc-detail .por{position:relative;display:block;width:184px;height:246px;flex:0 0 184px;border-radius:12px;overflow:hidden;border:1px solid rgba(247,215,116,.4);background:#0c0804;}
  .cc-detail .por img{position:absolute;display:block;inset:0;width:100%;height:100%;object-fit:cover;object-position:top center;}
  .cc-detail .info{position:relative;flex:1;min-width:0;display:flex;flex-direction:column;gap:10px;}
  .cc-detail .hd{position:relative;display:flex;align-items:baseline;gap:16px;flex-wrap:wrap;}
  .cc-detail .hd b{font:900 38px/1.1 "STKaiti","KaiTi",serif;color:#ffe9a8;letter-spacing:2px;}
  .cc-detail .tag{font-size:17px;padding:3px 12px;border-radius:999px;border:1px solid rgba(247,215,116,.45);color:#ffe9a8;background:rgba(247,215,116,.08);}
  .cc-detail .skl{position:relative;flex:1;overflow:auto;display:flex;flex-direction:column;gap:8px;padding-right:6px;}
  .cc-detail .skl::-webkit-scrollbar{width:8px}.cc-detail .skl::-webkit-scrollbar-thumb{background:#8a6b2a;border-radius:6px}
  .cc-detail .sk{position:relative;display:block;font-size:18px;line-height:1.55;color:rgba(246,236,210,.88);}
  .cc-detail .sk b{color:#ffd97a;margin-right:2px;font-weight:800;}
  .cc-detail .empty{position:relative;display:flex;flex:1;align-items:center;justify-content:center;color:rgba(246,236,210,.55);font-size:22px;letter-spacing:2px;}
  /* 底栏 */
  .cc-bottom{position:absolute;display:flex;left:0;right:0;bottom:24px;flex-direction:column;align-items:center;gap:6px;}
  .cc-btn{position:relative;display:block;min-width:300px;padding:15px 46px;font-size:26px;font-weight:900;letter-spacing:6px;color:#2a1a04;border:none;border-radius:12px;cursor:pointer;font-family:inherit;
    background:linear-gradient(180deg,#fff0b8,#f0c24c 48%,#c9931f);box-shadow:0 8px 24px rgba(0,0,0,.55),0 0 26px rgba(247,215,116,.45);}
  .cc-btn:disabled{filter:grayscale(.85) brightness(.55);cursor:default;box-shadow:none;}
  .cc-btn:not(:disabled):active{transform:scale(.97);}
  .cc-hint{position:relative;display:block;font-size:15px;color:rgba(246,236,210,.55);letter-spacing:1px;}
  .cc-gold .cc-ch{border-color:rgba(255,211,77,.75);}
  `;
  const el = document.createElement("style");
  el.id = "cc-choose-style";
  el.textContent = css;
  document.head.appendChild(el);
}

function fitStage(root) {
  const stage = root.querySelector(".cc-stage");
  if (!stage) return;
  const vw = window.innerWidth,
    vh = window.innerHeight;
  // 左上角锚定，按屏幕高度等比缩放，宽度随屏幕比例扩展，不锁死 1920
  const s = vh / 1080;
  stage.style.left = "0";
  stage.style.top = "0";
  stage.style.width = Math.ceil(vw / s) + "px";
  stage.style.height = "1080px";
  stage.style.transformOrigin = "0 0";
  stage.style.transform = "scale(" + s + ")";
}

function openOverlay(st) {
  injectStyle();
  const root = document.createElement("div");
  root.id = "cc-choose";
  st.root = root;
  const base = (BASE_BOXES[st.ctxMode.mode] || 3);
  root.innerHTML =
    '<div class="cc-stage">' +
    '<div class="cc-top"><div class="ttl"><b>' + esc(st.ctxMode.name) + ' · 选择出战学伴</b><span>1v1 · 学伴选择</span></div>' +
    '<div class="times" id="ccTutTimes"><i>倒计时</i><b>' + COUNTDOWN + '</b>s</div></div>' +
    '<div class="cc-enemy"><div class="cap">对手学伴 · 待揭晓</div><div class="back"><span>?</span></div><div class="who">选出学伴后开赛</div></div>' +
    '<div class="cc-boxwrap"><div class="cc-lead">你是' + (st.me.identity === 'zhu' ? '第 1 个行动（先手）' : '第 2 个行动（后手）') + ' · 本次随机抽出的 <b>' + st.boxes.length + '</b> 位候选学伴（基础框 ' + base + ' · 学阶加框 +' + 加框提示(st) + '）</div>' +
    '<div class="cc-boxes" id="ccBoxes"></div></div>' +
    '<div class="cc-detail" id="ccDetail"><div class="empty">点击上方候选学伴，查看立绘 · 精力 · 校区 · 技能说明</div></div>' +
    '<div class="cc-bottom"><button class="cc-btn" id="ccConfirm" disabled>确认出战</button><div class="cc-hint">未选择时不可确认 · 倒计时结束将自动确认首位候选</div></div>' +
    "</div>";
  (document.body || document.documentElement).appendChild(root);

  const boxWrap = root.querySelector("#ccBoxes");
  st.boxes.forEach((k, idx) => {
    const info = heroInfo(st, k);
    const el = document.createElement("div");
    el.className = "cc-ch";
    el.dataset.key = k;
    el.style.animationDelay = idx * 60 + "ms";
    el.innerHTML =
      '<img src="' + esc(info.img) + '" alt="">' +
      '<div class="shade"></div>' +
      '<span class="sub">' + esc(info.campus) + '</span>' +
      '<span class="hpp">精力 ' + info.hp + '</span>' +
      '<div class="nm">' + esc(info.name) + "</div>";
    el.addEventListener("click", () => selectCandidate(st, k));
    boxWrap.appendChild(el);
  });

  root.querySelector("#ccConfirm").addEventListener("click", () => {
    if (!st.selected) return;
    finish(st, st.selected);
  });

  const onResize = () => fitStage(root);
  window.addEventListener("resize", onResize);
  st.onResize = onResize;
  if ((st.view && (st.view.rankIndex | 0) + 1 >= 10)) root.classList.add('cc-gold');
  fitStage(root);

  // 倒计时
  const times = root.querySelector("#ccTutTimes");
  st.timer = setInterval(() => {
    if (st.done) return clearInterval(st.timer);
    const left = Math.max(0, Math.ceil((st.deadline - Date.now()) / 1000));
    const b = times.querySelector("b");
    if (b && b.textContent !== String(left)) b.textContent = String(left);
    if (left <= 8) times.classList.add("warn");
    if (left <= 0) {
      clearInterval(st.timer);
      // 到点自动确认：未选则确认首位候选
      finish(st, st.selected || st.boxes[0]);
    }
  }, 200);
}

function 加框提示(st) {
  return 学阶加框数(st.view) + 特权加框数(st.view);
}

function selectCandidate(st, key) {
  if (st.done) return;
  st.selected = key;
  const root = st.root;
  root.querySelectorAll(".cc-ch").forEach((n) => n.classList.toggle("sel", n.dataset.key === key));
  const btn = root.querySelector("#ccConfirm");
  if (btn) btn.disabled = false;
  const info = heroInfo(st, key);
  const detail = root.querySelector("#ccDetail");
  if (detail) {
    detail.innerHTML =
      '<div class="por"><img src="' + esc(info.img) + '" alt=""></div>' +
      '<div class="info"><div class="hd"><b>' + esc(info.name) + '</b>' +
      '<span class="tag">精力 ' + info.hp + '</span><span class="tag">' + esc(info.campus) + '</span></div>' +
      '<div class="skl">' +
      (info.skills.length
        ? info.skills.map((s) => '<div class="sk"><b>' + esc(s.name) + "：</b>" + esc(s.desc) + "</div>").join("")
        : '<div class="sk">该学伴暂无技能说明</div>') +
      "</div></div>";
  }
}

function closeOverlay(st) {
  try {
    if (st && st.timer) clearInterval(st.timer);
  } catch (e) {}
  try {
    if (st && st.onResize) window.removeEventListener("resize", st.onResize);
  } catch (e) {}
  try {
    const r = document.getElementById("cc-choose");
    if (r) r.remove();
  } catch (e) {}
  if (st) st.root = null;
}
