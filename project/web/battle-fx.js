/* 校园杀 · 对局反馈层（表现层，不改内核结算）
   battle-fx.js —— 与 campus-skin.js 的 HUD 一同装载：
   1) 顶部状态栏合并（牌堆 | 回合 | 计时 ‖ 环境 日间）+ 右上静音（持久化）
   2) 教学/目标提示 → 手牌上方窄条横幅（不截断）；倒计时 → 手牌上方 4px 细进度条
   3) 手牌动态重叠平铺（≤5 舒适 / 6-10 压缩 / >10 最小间距 + 横向滑动 + 展开列表）
      可出牌浅金描边、不可出牌置灰 50%；悬停/选中上抬 20px 放大 1.15
   4) 右下按钮组：技能（号召/武艺）为主、整理手牌为辅助、手牌数徽章独立置顶
   5) 出牌反馈：弧线飞牌 340ms / 非法点击抖动+红闪+低哔 / 命中白闪+弹+屏震+暴击顿帧+粒子 /
      伤害数字（普通白、暴击金 1.4×、护盾灰）/ 合成音效 + 震动触觉
   6) 濒死交互：KO 红框置灰骷髅脉冲 → 顶部红黑紧急横幅（帮助救援 / 放弃）→ 救援 500ms 内救活反馈
   所有写操作只触及表现层（DOM/class/局部样式）与外壳存档 cc_save_v2.wallet.rescue（救援次数） */

const K_MUTE = 'cc_sfx_muted';
const K_SAVE = 'cc_save_v2';

let BFX = null;

export function installBattleFx(ctx) {
  if (typeof document === 'undefined' || !ctx) return;
  if (BFX && BFX.ctx === ctx) return;
  if (window.__ccBattleFx && window.__ccBattleFx.ctx === ctx) { BFX = window.__ccBattleFx; return; }
  BFX = {
    ctx,
    muted: readMuted(),
    audio: null,
    hand: new Map(),
    handLastCount: -1,
    players: {},
    playerOrderSig: '',
    dying: { shown: false, player: null, node: null, key: '', dismissed: new Set(), resolved: false },
    pendingRescue: null,
    lastDyingAuto: 0,
    lastPlayAt: 0,
    fx: 0,
    overHook: false,
  };
  window.__ccBattleFx = BFX;
  injectStyle();
  bindAudioUnlock();
  installMuteButton();
  ensureEnvChip();
  installIllegalCapture();
  installOverHook();

  window.__ccHandLayout = handLayout;
  window.__ccBfxIllegal = (target) => illegalFromTarget(target);
  window.__ccBfxState = () => snapshot();

  if (BFX.timer) clearInterval(BFX.timer);
  BFX.timer = setInterval(tick, 80);
  requestAnimationFrame(() => tick());
  tick();
}

/* ============================== 基础工具 ============================== */
function $(s) { return document.querySelector(s); }
function $$(s, r) { return Array.from((r || document).querySelectorAll(s)); }
function readMuted() { try { return localStorage.getItem(K_MUTE) === '1'; } catch (e) { return false; } }
function writeMuted(v) { try { localStorage.setItem(K_MUTE, v ? '1' : '0'); } catch (e) {} }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function readSave() { try { return JSON.parse(localStorage.getItem(K_SAVE) || '{}') || {}; } catch (e) { return {}; } }
function writeSave(s) { try { localStorage.setItem(K_SAVE, JSON.stringify(s)); } catch (e) {} }
function getRescue() {
  const s = readSave();
  s.wallet = s.wallet || {};
  if (typeof s.wallet.rescue !== 'number' || !isFinite(s.wallet.rescue)) { s.wallet.rescue = 3; writeSave(s); }
  return Math.max(0, s.wallet.rescue | 0);
}
function spendRescue() {
  const s = readSave(); s.wallet = s.wallet || {};
  s.wallet.rescue = Math.max(0, (s.wallet.rescue | 0) - 1); writeSave(s); return s.wallet.rescue;
}
function haptic(pattern) { try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (e) {} }

/* ============================== 样式注入 ============================== */
function injectStyle() {
  if (document.getElementById('cc-bfx-style')) return;
  const el = document.createElement('style');
  el.id = 'cc-bfx-style';
  el.textContent = `
/* ---------- 顶部状态栏：合并为一条（左 牌堆/回合/计时 ‖ 环境状态） ---------- */
#cc-hud{left:calc(18px * var(--cc-u,1))!important;top:calc(18px * var(--cc-u,1))!important;height:calc(40px * var(--cc-u,1))!important;
  padding:0 calc(14px * var(--cc-u,1))!important;gap:calc(8px * var(--cc-u,1))!important;
  border-radius:999px!important;background:rgba(22,14,6,.82)!important;border:1px solid rgba(247,215,116,.42)!important;
  font:700 calc(14px * var(--cc-u,1))/1 "PingFang SC","Microsoft YaHei",sans-serif!important;color:#ffe9a8!important;
  box-shadow:0 3px 12px rgba(0,0,0,.42),inset 0 1px 0 rgba(255,238,198,.10)!important;backdrop-filter:blur(8px);}
#cc-hud b{font:900 calc(16px * var(--cc-u,1))/1 "DIN Alternate","PingFang SC",sans-serif!important;color:#fff3cf!important;margin-left:calc(4px * var(--cc-u,1));}
#cc-hud .sep{width:1px!important;height:calc(17px * var(--cc-u,1))!important;background:rgba(247,215,116,.34)!important;flex:0 0 auto;}
#cc-hud .tm{font:900 calc(16px * var(--cc-u,1))/1 "DIN Alternate","PingFang SC",sans-serif!important;color:#ffe9a8!important;letter-spacing:1px;}
#cc-hud .tm.warn{color:#ff9a7a!important;}
#cc-hud .bfx-env{display:inline-flex;align-items:center;gap:calc(5px * var(--cc-u,1));font:600 calc(12.5px * var(--cc-u,1))/1 "PingFang SC",sans-serif;color:rgba(255,233,168,.82);white-space:nowrap;}
#cc-hud .bfx-env b{font:800 calc(13.5px * var(--cc-u,1))/1 "PingFang SC",sans-serif;color:#fff3cf;margin:0;}
#cc-hud .bfx-env svg{width:calc(13px * var(--cc-u,1));height:calc(13px * var(--cc-u,1));fill:none;stroke:#f7d774;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;}

/* 右上：菜单 + 静音（同类胶囊、≥12px 安全边距；用 --cc-u 抵消内核 body 缩放，各分辨率视觉尺寸一致） */
#cc-go-lobby{right:calc(18px * var(--cc-u,1))!important;top:calc(18px * var(--cc-u,1))!important;height:calc(40px * var(--cc-u,1))!important;
  padding:0 calc(15px * var(--cc-u,1)) 0 calc(12px * var(--cc-u,1))!important;border-radius:999px!important;
  font-size:calc(14px * var(--cc-u,1))!important;gap:calc(6px * var(--cc-u,1))!important;background:rgba(22,14,6,.82)!important;backdrop-filter:blur(8px);}
#cc-go-lobby .ico{font-size:calc(16px * var(--cc-u,1))!important;}
#cc-mute{position:fixed;right:calc(104px * var(--cc-u,1));top:calc(18px * var(--cc-u,1));z-index:99999;
  width:calc(40px * var(--cc-u,1));height:calc(40px * var(--cc-u,1));box-sizing:border-box;border-radius:50%;
  display:none;align-items:center;justify-content:center;cursor:pointer;background:rgba(22,14,6,.82);
  border:1px solid rgba(247,215,116,.45);color:#ffe9a8;box-shadow:0 3px 12px rgba(0,0,0,.4);backdrop-filter:blur(8px);
  -webkit-tap-highlight-color:transparent;padding:0;}
#cc-mute.on{display:flex;}
#cc-mute svg{width:calc(18px * var(--cc-u,1));height:calc(18px * var(--cc-u,1));fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;}
#cc-mute.off{color:rgba(255,233,168,.5);}
#cc-mute .slash{display:none;}
#cc-mute.off .slash{display:block;stroke:#ff7a63;}
#cc-mute:active{transform:scale(.94);}

/* ---------- 教学/目标提示：手牌区上方窄条横幅（高 30px ≤ 8% 屏高，完整显示不截断） ---------- */
html body #cc-tut-banner{position:fixed!important;left:50%!important;right:auto!important;top:auto!important;
  bottom:calc(var(--cc-hand-off,150px) + 94px)!important;transform:translateX(-50%)!important;
  width:auto!important;max-width:min(88vw,820px)!important;height:34px!important;min-height:34px!important;
  padding:0 15px 0 10px!important;border-radius:8px!important;display:flex!important;align-items:center!important;gap:9px!important;
  background:linear-gradient(90deg,rgba(20,12,5,.94),rgba(30,18,8,.88))!important;
  border:1px solid rgba(247,215,116,.42)!important;border-left:4px solid #ffd76a!important;
  box-shadow:0 4px 16px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,238,198,.08)!important;
  color:#ffe9a8!important;text-align:left!important;overflow:visible!important;white-space:nowrap!important;
  -webkit-line-clamp:unset!important;-webkit-box-orient:horizontal!important;line-height:1!important;
  font:600 17px/1 "PingFang SC","Microsoft YaHei",sans-serif!important;pointer-events:none!important;z-index:99988!important;}
html body #cc-tut-banner .lv{display:inline-flex!important;align-items:center;height:24px;padding:0 10px!important;margin:0!important;
  border-radius:999px!important;background:linear-gradient(180deg,#f0cf7f,#c79333)!important;color:#241402!important;
  font:900 15px/1 "PingFang SC",sans-serif!important;flex:0 0 auto;}
html body #cc-tut-banner .tt{font:800 17px/1 "PingFang SC",sans-serif!important;color:#fff3cf!important;margin:0!important;flex:0 0 auto;white-space:nowrap;}
html body #cc-tut-banner .ps{font:600 17px/1 "PingFang SC",sans-serif!important;color:#ffe9a8!important;
  white-space:nowrap!important;overflow:visible!important;text-overflow:clip!important;flex:0 1 auto;}
html body #cc-tut-banner.flash{animation:bfxFlasher .35s ease;}
@keyframes bfxFlash{0%,100%{transform:translateX(-50%) scale(1)}50%{transform:translateX(-50%) scale(1.03);border-color:#ff8a6a!important}}
@keyframes bfxFlasher{0%,100%{transform:translateX(-50%) scale(1)}50%{transform:translateX(-50%) scale(1.03);border-color:#ff8a6a!important}}

/* ---------- 倒计时：手牌区上方 4px 细进度条 + 右端数字（无大段文字） ---------- */
#cc-turnbar{left:50%!important;bottom:calc(var(--cc-hand-off,130px) + 10px)!important;transform:translateX(-50%)!important;
  width:min(46vw,430px)!important;height:24px!important;z-index:99988!important;}
#cc-turnbar .lbl{height:15px!important;top:0!important;justify-content:flex-end!important;gap:0!important;
  font-size:0!important;line-height:0!important;}
#cc-turnbar .lbl span{display:none!important;}
#cc-turnbar .lbl em{font:900 14px/15px "DIN Alternate","PingFang SC",sans-serif!important;color:#ffe9a8!important;min-width:0!important;text-align:right!important;
  text-shadow:0 1px 4px rgba(0,0,0,.9)!important;padding-right:1px;}
#cc-turnbar .track{bottom:0!important;height:5px!important;border-radius:999px!important;
  background:rgba(18,11,5,.72)!important;border:1px solid rgba(247,215,116,.30)!important;box-shadow:0 1px 4px rgba(0,0,0,.4)!important;}
#cc-turnbar .fill{height:100%!important;border-radius:999px!important;transition:width .16s linear,background .3s linear!important;
  background:linear-gradient(90deg,#f7c952,#ffe9a8)!important;}

/* 原生动作控件条上移，给手牌上方的倒计时细条让位；教学锁定期间隐藏（由教学横幅/手势引导，避免半透明旧按钮压住倒计时） */
#window #arena > #control,
#window #arena.phone > #control,
#window #arena.ipad > #control,
#window #arena.discard-player-card > #control,
#window #arena.gain-player-card > #control,
#window #arena.choose-player-card > #control,
#window #arena.choose-to-move > #control,
#window #arena.phone.discard-player-card > #control,
#window #arena.phone.gain-player-card > #control,
#window #arena.phone.choose-player-card > #control,
#window #arena.phone.choose-to-move > #control{
  bottom:calc(var(--cc-hand-h, 130px) + 66px)!important;}
html.cc-tut-lock #control > *{display:none!important;}
/* 内核原生动作控件（结束轮次 / 武艺等）：统一暗金胶囊，避免米色大块抢画面 */
#control .control{background:linear-gradient(180deg,rgba(58,39,16,.94),rgba(24,15,7,.94))!important;
  border:1px solid rgba(247,215,116,.55)!important;border-radius:999px!important;color:#ffe9a8!important;
  box-shadow:0 3px 10px rgba(0,0,0,.42),inset 0 1px 0 rgba(255,238,198,.14)!important;min-height:0!important;}
#control .control>div{padding:5px 14px!important;font:700 14px/1.1 "PingFang SC",sans-serif!important;letter-spacing:1px;}

/* ---------- 手牌动态重叠平铺（禁止固定扇形；保留内核点选/多选/拖拽） ---------- */
#handcards1{overflow:visible;z-index:30;transform:translateY(-10px);box-sizing:border-box!important;white-space:nowrap;}
#handcards1 .handcards{position:relative;height:100%;}
#handcards1 .card{transform-origin:50% 88%!important;transition:transform .14s cubic-bezier(.2,.8,.2,1),filter .16s,box-shadow .16s;will-change:transform;
  transform:translateX(var(--cc-tx,0px))!important;}
#handcards1 .card:hover{z-index:999!important;transform:translateX(var(--cc-tx,0px)) translateY(calc(-20px * var(--cc-u,1))) scale(1.15)!important;
  box-shadow:0 12px 26px rgba(0,0,0,.55),0 0 0 2px rgba(255,226,150,.85)!important;}
#handcards1 .card.selected{z-index:998!important;transform:translateX(var(--cc-tx,0px)) translateY(calc(-20px * var(--cc-u,1))) scale(1.15)!important;
  box-shadow:0 14px 28px rgba(0,0,0,.58),0 0 0 2.5px #ffd76a,0 0 18px rgba(247,215,116,.5)!important;}
/* 出牌窗口：可出牌浅金描边；不可出牌置灰 50% */
.handcards.bfx-choosing .card.selectable{box-shadow:0 0 0 2px rgba(255,224,150,.88),0 0 12px rgba(247,215,116,.42),0 3px 8px rgba(0,0,0,.4)!important;}
.handcards.bfx-choosing .card:not(.selectable){filter:grayscale(.75) brightness(.82)!important;opacity:.5!important;}
.handcards.bfx-choosing .card:not(.selectable):hover{transform:translateX(var(--cc-tx,0px)) translateY(calc(-8px * var(--cc-u,1))) scale(1.03)!important;box-shadow:none!important;}
/* 超多手牌：横向滑动容器 + 上抬余量，禁止出屏 */
#handcards1.cc-hand-scroll{box-sizing:content-box!important;padding-top:44px;overflow-x:auto!important;overflow-y:hidden!important;
  -webkit-overflow-scrolling:touch;scrollbar-width:none;z-index:31;}
#handcards1.cc-hand-scroll::-webkit-scrollbar{display:none;}
#handcards1.cc-crowded .card:hover{transform:translateX(var(--cc-tx,0px)) translateY(calc(-28px * var(--cc-u,1))) scale(1.32)!important;}
/* 手牌展开列表浮层（查看用，不替代内核操作） */
#cc-hand-expand{position:fixed;right:calc(var(--cc-tray-w,190px) + 4px);bottom:150px;z-index:99992;display:none;height:calc(36px * var(--cc-u,1));padding:0 calc(14px * var(--cc-u,1));
  align-items:center;justify-content:center;
  border-radius:999px;border:1px solid rgba(247,215,116,.5);background:rgba(22,14,6,.92);color:#ffe9a8;
  font-weight:700;font-size:calc(13.5px * var(--cc-u,1));line-height:1;font-family:"PingFang SC",sans-serif;cursor:pointer;letter-spacing:1px;box-shadow:0 3px 10px rgba(0,0,0,.4);}
#cc-hand-expand.on{display:flex;}
#cc-hand-grid{position:fixed;inset:0;z-index:99996;display:none;align-items:center;justify-content:center;
  background:rgba(4,3,8,.72);backdrop-filter:blur(6px);padding:calc(env(safe-area-inset-top,0px) + 52px) 20px 20px;}
#cc-hand-grid.on{display:flex;}
/* 内核全局 div{display:inline-block;position:absolute} 会把内层 div 全部绝对定位 → 必须显式重置为流内布局 */
#cc-hand-grid .gridbox{position:relative!important;display:block!important;width:min(92vw,720px);box-sizing:border-box;
  max-height:100%;overflow:auto;background:rgba(18,11,5,.96);border:1px solid rgba(247,215,116,.5);
  border-radius:12px;padding:12px;box-shadow:0 18px 50px rgba(0,0,0,.7);}
#cc-hand-grid .gridhead{position:static!important;display:flex!important;align-items:center;justify-content:space-between;margin-bottom:10px;color:#ffe9a8;
  font:700 14px/1 "PingFang SC",sans-serif;}
#cc-hand-grid .gridhead button{background:rgba(247,215,116,.14);border:1px solid rgba(247,215,116,.5);color:#ffe9a8;
  border-radius:999px;height:28px;padding:0 14px;font:700 13px/1 "PingFang SC",sans-serif;cursor:pointer;}
#cc-hand-grid .gridwrap{position:static!important;display:grid!important;grid-template-columns:repeat(auto-fill,minmax(66px,1fr));gap:10px;}
#cc-hand-grid .gcell{position:relative!important;display:block!important;aspect-ratio:11/20;border-radius:6px;overflow:hidden;border:1px solid rgba(247,215,116,.45);
  box-shadow:0 3px 8px rgba(0,0,0,.45);background:#efe4c8;}
#cc-hand-grid .gcell>*{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;transform:none!important;}

/* ---------- 右下按钮组：技能为主、整理为辅、手牌数独立徽章 ---------- */
#cc-skillbar{right:calc(var(--cc-tray-w,190px) + 4px)!important;bottom:calc(15px + 54px)!important;gap:8px!important;align-items:flex-end!important;}
.cc-skillchip{min-width:74px!important;height:48px!important;padding:0 15px!important;border-radius:12px!important;
  font:800 16px/46px "PingFang SC",sans-serif!important;border:1px solid rgba(247,215,116,.66)!important;
  background:linear-gradient(180deg,rgba(64,43,18,.96),rgba(26,16,7,.96))!important;
  box-shadow:0 3px 10px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,235,180,.14)!important;letter-spacing:1px;}
#cc-handbar{right:calc(var(--cc-tray-w,190px) + 4px)!important;bottom:15px!important;gap:0!important;height:38px!important;}
#cc-handbar .cc-sortbtn{height:38px!important;padding:0 15px!important;border-radius:999px!important;
  border:1px solid rgba(247,215,116,.30)!important;background:rgba(22,14,6,.72)!important;color:rgba(255,233,168,.78)!important;
  font:600 13px/36px "PingFang SC",sans-serif!important;box-shadow:0 2px 6px rgba(0,0,0,.32)!important;letter-spacing:1px;}
#cc-handbar .cc-handnum{display:none!important;}
#cc-handbadge{position:fixed;right:calc(var(--cc-tray-w,190px) + 4px);bottom:110px;z-index:99993;display:none;
  min-width:54px;height:28px;box-sizing:border-box;padding:0 11px;border-radius:999px;
  background:rgba(18,11,5,.94);border:1px solid rgba(247,215,116,.66);color:#fff3cf;
  font:900 15px/26px "DIN Alternate","PingFang SC",sans-serif;text-align:center;letter-spacing:.5px;
  box-shadow:0 2px 8px rgba(0,0,0,.45),0 0 10px rgba(247,215,116,.18);pointer-events:none;white-space:nowrap;}
#cc-handbadge.on{display:block;}
#cc-handbadge.over{color:#ff9a7a;border-color:rgba(255,120,90,.85);}

/* ---------- 濒死 KO 状态：红框 + 立绘置灰 + 骷髅 + 1.2s 脉冲 ---------- */
#arena .player.bfx-ko{outline:2px solid #ff4a3a!important;outline-offset:2px;border-radius:8px;
  box-shadow:0 0 0 2px rgba(255,60,40,.32),0 0 22px rgba(255,50,30,.6)!important;
  animation:bfxKoPulse 1.2s ease-in-out infinite;z-index:9;}
#arena .player.bfx-ko .avatar{filter:grayscale(1) brightness(.52) contrast(.92)!important;}
#arena .player.bfx-ko .name{color:#ffb3a6!important;text-shadow:0 1px 3px #000!important;}
@keyframes bfxKoPulse{0%,100%{box-shadow:0 0 0 2px rgba(255,60,40,.26),0 0 12px rgba(255,50,30,.4)}
  50%{box-shadow:0 0 0 3px rgba(255,90,70,.55),0 0 30px rgba(255,50,30,.8)}}
.bfx-skull{position:absolute;left:50%;top:calc(-12px * var(--cc-u,1));transform:translateX(-50%);z-index:12;width:calc(28px * var(--cc-u,1));height:calc(28px * var(--cc-u,1));border-radius:50%;
  display:flex;align-items:center;justify-content:center;pointer-events:none;
  background:rgba(26,6,4,.94);border:1.5px solid #ff6b55;color:#ffe1d8;font-size:calc(16px * var(--cc-u,1));line-height:1;
  box-shadow:0 0 10px rgba(255,70,50,.7);animation:bfxSkullPulse 1.2s ease-in-out infinite;}
@keyframes bfxSkullPulse{0%,100%{transform:translateX(-50%) scale(1)}50%{transform:translateX(-50%) scale(1.14)}}
.bfx-skull.break{animation:bfxSkullBreak .32s ease-out forwards;}
@keyframes bfxSkullBreak{0%{transform:translateX(-50%) scale(1);opacity:1}
  55%{transform:translateX(-50%) scale(1.5) rotate(16deg);opacity:.9}
  100%{transform:translateX(-50%) scale(.4) rotate(-28deg);opacity:0}}

/* 濒死弹窗期间：屏幕边缘轻红 vignette */
body.bfx-dying-open::after{content:"";position:fixed;inset:0;z-index:99980;pointer-events:none;
  box-shadow:inset 0 0 110px 26px rgba(190,24,12,.46);animation:bfxVig 1.2s ease-in-out infinite;}
@keyframes bfxVig{0%,100%{box-shadow:inset 0 0 90px 20px rgba(190,24,12,.32)}50%{box-shadow:inset 0 0 130px 34px rgba(210,30,14,.58)}}

/* ---------- 濒死紧急横幅（红黑渐变，宽 80%，约 112px 高，不遮手牌区） ---------- */
#cc-dying{position:fixed;left:50%;top:var(--cc-dying-top,120px);transform:translateX(-50%);width:80%;max-width:none;
  height:calc(112px * var(--cc-u,1));box-sizing:border-box;z-index:99994;display:none;align-items:center;gap:calc(14px * var(--cc-u,1));padding:calc(12px * var(--cc-u,1)) calc(18px * var(--cc-u,1)) calc(12px * var(--cc-u,1)) calc(22px * var(--cc-u,1));
  border-radius:12px;border:1.5px solid rgba(255,110,88,.85);border-left:6px solid #ff5a45;
  background:linear-gradient(100deg,rgba(98,16,12,.96) 0%,rgba(46,9,8,.95) 44%,rgba(18,5,4,.96) 100%);
  box-shadow:0 12px 36px rgba(0,0,0,.62),0 0 26px rgba(255,70,45,.30),inset 0 1px 0 rgba(255,190,170,.16);
  backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);}
#cc-dying.on{display:flex;animation:bfxDyingIn .28s cubic-bezier(.16,1,.3,1) both;}
#cc-dying.dissolve{animation:bfxDyingOut .38s ease-out forwards;}
#cc-dying.abandon{animation:bfxDyingFade .18s ease-out forwards;}
@keyframes bfxDyingIn{from{opacity:0;transform:translateX(-50%) translateY(-12px) scale(.97)}to{opacity:1;transform:translateX(-50%) translateY(0) scale(1)}}
@keyframes bfxDyingOut{0%{opacity:1;filter:blur(0);transform:translateX(-50%) scale(1)}
  100%{opacity:0;filter:blur(8px);transform:translateX(-50%) translateY(-8px) scale(1.04)}}
@keyframes bfxDyingFade{to{opacity:0}}
/* 内核 layout/default/layout.css 有全局 div{display:inline-block;position:absolute;transition:.5s} 规则，
   横幅内部三个 div 必须显式 static，否则全部绝对定位重叠成一团 */
#cc-dying > div{position:static!important;}
#cc-dying .dy-ico{flex:0 0 auto;width:calc(44px * var(--cc-u,1));height:calc(44px * var(--cc-u,1));border-radius:50%;display:flex;align-items:center;justify-content:center;
  background:rgba(24,4,3,.9);border:2px solid #ff6b55;color:#ffd9cf;font-size:calc(23px * var(--cc-u,1));box-shadow:0 0 18px rgba(255,70,50,.55);
  animation:bfxDyIco 1.2s ease-in-out infinite;}
@keyframes bfxDyIco{0%,100%{transform:scale(1)}50%{transform:scale(1.08)}}
#cc-dying .dy-txt{flex:1 1 auto;min-width:0;display:block;}
/* 濒死横幅期间让位：隐藏倒计时条与教学横幅，避免与紧急横幅重叠 */
body.bfx-dying-open #cc-turnbar,
body.bfx-dying-open #cc-tut-banner{display:none!important;}
#cc-dying h3{font-weight:800;font-size:calc(20px * var(--cc-u,1));line-height:1.2;font-family:"PingFang SC","Microsoft YaHei",sans-serif;color:#fff1e6;letter-spacing:.5px;
  margin:0 0 calc(5px * var(--cc-u,1));text-shadow:0 1px 4px #000;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
#cc-dying p{font-weight:500;font-size:calc(15px * var(--cc-u,1));line-height:1.35;font-family:"PingFang SC",sans-serif;color:#ffd0c2;margin:0;letter-spacing:.3px;}
#cc-dying .dy-acts{flex:0 0 auto;display:flex;align-items:center;gap:calc(10px * var(--cc-u,1));}
#cc-dying button{height:calc(42px * var(--cc-u,1));padding:0 calc(19px * var(--cc-u,1));border-radius:10px;cursor:pointer;font-weight:800;font-size:calc(15px * var(--cc-u,1));line-height:1;font-family:"PingFang SC",sans-serif;
  letter-spacing:1px;transition:transform .14s,filter .14s,box-shadow .14s;-webkit-tap-highlight-color:transparent;white-space:nowrap;}
#cc-dying .dy-help{color:#2a1602;border:1px solid rgba(255,244,208,.9);
  background:linear-gradient(180deg,#fff0c2 0%,#f3c75c 48%,#d99a2e 100%);
  box-shadow:0 4px 14px rgba(0,0,0,.45),0 0 18px rgba(247,215,116,.42),inset 0 1px 0 rgba(255,252,236,.85);}
#cc-dying .dy-help:hover{filter:brightness(1.06);}
#cc-dying .dy-help:active{transform:scale(.96);}
#cc-dying .dy-drop{color:#e6dccd;border:1.5px solid rgba(210,200,186,.55);background:linear-gradient(180deg,rgba(62,56,50,.92),rgba(30,26,23,.94));
  box-shadow:0 4px 12px rgba(0,0,0,.4);}
#cc-dying .dy-drop:hover{border-color:rgba(255,255,255,.8);}
#cc-dying .dy-drop:active{transform:scale(.96);}
#cc-dying.shake-x{animation:bfxShakeX .2s linear;}
@keyframes bfxShakeX{0%,100%{transform:translateX(-50%)}20%{transform:translateX(calc(-50% - 4px))}40%{transform:translateX(calc(-50% + 4px))}60%{transform:translateX(calc(-50% - 4px))}80%{transform:translateX(calc(-50% + 4px))}}
/* 原生濒死对话框/取消按钮在横幅期间隐藏（保留 DOM，供内核/教程读取与程序化取消；需压过控件的 !important 样式） */
html body .bfx-native-dying,
html body #control .control.bfx-native-dying{opacity:0!important;visibility:hidden!important;pointer-events:none!important;}
.bfx-native-dying + .bfx-hide-ctl{opacity:0!important;pointer-events:none!important;}

/* ---------- 出牌飞行 / 命中 / 非法点击 / 伤害数字 / 粒子 ---------- */
.bfx-fly{position:fixed;z-index:99990;pointer-events:none;overflow:hidden;border-radius:6px;box-shadow:0 8px 24px rgba(0,0,0,.5);}
.bfx-fly>*{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;margin:0!important;transform:none!important;max-width:none!important;}
.bfx-flash{position:fixed;z-index:99991;pointer-events:none;background:#fff;border-radius:6px;mix-blend-mode:screen;}
.bfx-dmg{position:fixed;z-index:99995;pointer-events:none;font-weight:900;font-size:calc(24px * var(--cc-u,1));line-height:1;font-family:"DIN Alternate","PingFang SC",sans-serif;color:#fff;
  text-shadow:0 2px 6px rgba(0,0,0,.85),0 0 10px rgba(0,0,0,.6);will-change:transform,opacity;white-space:nowrap;}
.bfx-dmg.crit{color:#ffd76a;font-size:calc(33.6px * var(--cc-u,1));text-shadow:0 2px 8px rgba(0,0,0,.9),0 0 16px rgba(255,190,70,.75);}
.bfx-dmg.shield{color:#cfd4dd;font-size:calc(19px * var(--cc-u,1));}
.bfx-dmg.heal{color:#7dffa6;text-shadow:0 2px 6px rgba(0,0,0,.85),0 0 14px rgba(70,255,140,.5);}
.bfx-p{position:fixed;z-index:99992;pointer-events:none;border-radius:50%;will-change:transform,opacity;}
.card.bfx-illegal{animation:bfxShakeX4 .2s linear!important;box-shadow:0 0 0 2px rgba(255,70,50,.9),0 0 14px rgba(255,60,40,.75)!important;}
@keyframes bfxShakeX4{0%,100%{margin-left:0}12%{margin-left:-4px}25%{margin-left:4px}37%{margin-left:-4px}50%{margin-left:4px}62%{margin-left:-4px}75%{margin-left:4px}87%{margin-left:-4px}}
.card.bfx-redflash{filter:brightness(1.25) drop-shadow(0 0 8px rgba(255,60,40,.9))!important;}
#arena.bfx-shake-s{animation:bfxShakeS .08s linear;}
#arena.bfx-shake-m{animation:bfxShakeM .12s linear;}
@keyframes bfxShakeS{0%,100%{margin-left:0}25%{margin-left:-2px}50%{margin-left:2px}75%{margin-left:-1px}}
@keyframes bfxShakeM{0%,100%{margin-left:0}20%{margin-left:-4px}40%{margin-left:4px}60%{margin-left:-3px}80%{margin-left:3px}}
#arena.bfx-hitstop{animation:bfxHitstop .07s steps(2,end);}
@keyframes bfxHitstop{0%{filter:brightness(1.22) contrast(1.1)}100%{filter:none}}
#arena .player.bfx-hitglow{filter:brightness(1.22) drop-shadow(0 0 10px rgba(255,255,255,.55));}
#arena .player.bfx-healglow{filter:brightness(1.15) drop-shadow(0 0 12px rgba(90,255,150,.6));}
.bfx-toast{position:fixed;left:50%;top:24%;transform:translate(-50%,-8px);z-index:99997;background:rgba(18,10,4,.94);
  border:1px solid rgba(247,215,116,.6);border-radius:999px;padding:9px 18px;color:#ffe9a8;
  font-weight:700;font-size:calc(15px * var(--cc-u,1));line-height:1.2;font-family:"PingFang SC",sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.5);opacity:0;pointer-events:none;
  transition:opacity .18s,transform .18s;white-space:nowrap;}
.bfx-toast.on{opacity:1;transform:translate(-50%,0);}

/* ================= v7 视觉焕新：玻璃拟态 · 异形斜切 · 信息分层 · 等宽数字 ================= */
:root{
  --cc-g-bg:linear-gradient(180deg,rgba(26,30,38,.44),rgba(6,8,12,.46));
  --cc-g-bg2:linear-gradient(180deg,rgba(18,22,28,.52),rgba(4,6,10,.56));
  --cc-g-line:rgba(255,255,255,.12);
  --cc-g-hi:rgba(255,255,255,.16);
  --cc-g-shadow:0 8px 24px rgba(0,0,0,.34);
  --cc-gold:#f7d774; --cc-gold2:#ffb648; --cc-red:#ff5a45; --cc-cool:#a9c6dd;
  --cc-cut:7px;
}
/* ---- 顶部状态栏：单条斜切玻璃胶囊 [牌堆图标+数字 | 第X轮 | 计时 | 环境图标]，≤25vw / ≤7dvh ---- */
/* ---- 对局舞台背景：v7 暗调国潮校园夜景（覆盖 long2 layout 的旧米色水墨底） ---- */
html body #window #arena{
  background:
    linear-gradient(180deg,rgba(4,6,10,.46) 0%,rgba(4,6,10,.16) 22%,rgba(4,6,10,.10) 58%,rgba(4,6,10,.62) 100%),
    url("assets/v7/bg_arena.webp") center center / cover no-repeat,
    #07090d!important;
}
html{background:#07090d url("assets/v7/bg_arena.webp") center/cover no-repeat!important;}
html body #cc-hud{
  left:calc(12px*var(--cc-u,1))!important;top:calc(10px*var(--cc-u,1))!important;
  height:calc(24px*var(--cc-u,1))!important;max-width:25vw!important;
  padding:0 calc(9px*var(--cc-u,1))!important;gap:calc(6px*var(--cc-u,1))!important;
  border:0!important;border-radius:0!important;
  background:var(--cc-g-bg)!important;
  box-shadow:inset 0 1px 0 var(--cc-g-hi),inset 0 0 0 1px rgba(255,255,255,.10),inset 3px 0 0 rgba(247,215,116,.92),inset 0 0 22px rgba(247,215,116,.05)!important;
  -webkit-backdrop-filter:blur(12px) saturate(1.35)!important;backdrop-filter:blur(12px) saturate(1.35)!important;
  clip-path:polygon(calc(var(--cc-cut)*var(--cc-u,1)) 0,100% 0,calc(100% - calc(var(--cc-cut)*var(--cc-u,1))) 100%,0 100%);
  font:500 calc(10.5px*var(--cc-u,1))/1 "PingFang SC","Microsoft YaHei",sans-serif!important;
  color:rgba(255,240,206,.78)!important;letter-spacing:.04em;overflow:hidden;white-space:nowrap;
}
html body #cc-hud .hd-deck{display:inline-flex!important;align-items:center;gap:calc(3px*var(--cc-u,1));flex:0 0 auto;}
html body #cc-hud .hd-ic{width:calc(11px*var(--cc-u,1));height:calc(11px*var(--cc-u,1));flex:0 0 auto;fill:none;stroke:var(--cc-gold);stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;}
html body #cc-hud b{font:800 calc(12.5px*var(--cc-u,1))/1 "DIN Alternate","Bahnschrift","PingFang SC",sans-serif!important;color:#fff7e0!important;margin-left:0!important;font-variant-numeric:tabular-nums;font-feature-settings:"tnum" 1;letter-spacing:.04em;}
html body #cc-hud .hd-rd{display:inline-flex!important;align-items:center;flex:0 0 auto;font-weight:500;white-space:nowrap;}
html body #cc-hud .sep{width:1px!important;height:calc(10px*var(--cc-u,1))!important;background:rgba(255,255,255,.22)!important;flex:0 0 auto;}
html body #cc-hud .tm{font:800 calc(12.5px*var(--cc-u,1))/1 "DIN Alternate","Bahnschrift","PingFang SC",sans-serif!important;color:#ffedbf!important;letter-spacing:.06em!important;font-variant-numeric:tabular-nums;font-feature-settings:"tnum" 1;}
html body #cc-hud .tm.warn{color:#ff8b74!important;}
html body #cc-hud .bfx-env{display:inline-flex!important;align-items:center!important;gap:0!important;flex:0 0 auto;font-size:0!important;line-height:0!important;margin-left:auto;}
html body #cc-hud .bfx-env svg{width:calc(11px*var(--cc-u,1))!important;height:calc(11px*var(--cc-u,1))!important;margin:0!important;fill:none;stroke:#ffd98a!important;stroke-width:1.8!important;stroke-linecap:round;stroke-linejoin:round;opacity:.95;}

/* ---- 右上：菜单 / 静音 → 同类斜切玻璃胶囊 ---- */
html body #cc-go-lobby{
  right:calc(12px*var(--cc-u,1))!important;top:calc(10px*var(--cc-u,1))!important;
  height:calc(24px*var(--cc-u,1))!important;padding:0 calc(11px*var(--cc-u,1)) 0 calc(9px*var(--cc-u,1))!important;
  gap:calc(4px*var(--cc-u,1))!important;border:0!important;border-radius:0!important;
  background:var(--cc-g-bg)!important;
  box-shadow:inset 0 1px 0 var(--cc-g-hi),inset 0 0 0 1px rgba(255,255,255,.10)!important;
  -webkit-backdrop-filter:blur(12px) saturate(1.35)!important;backdrop-filter:blur(12px) saturate(1.35)!important;
  clip-path:polygon(calc(var(--cc-cut)*var(--cc-u,1)) 0,100% 0,calc(100% - calc(var(--cc-cut)*var(--cc-u,1))) 100%,0 100%);
  font:600 calc(11px*var(--cc-u,1))/1 "PingFang SC",sans-serif!important;color:#ffe9b8!important;letter-spacing:.06em;
}
html body #cc-go-lobby .ico{font-size:calc(11px*var(--cc-u,1))!important;color:var(--cc-gold)!important;}
#cc-mute{
  right:calc(76px*var(--cc-u,1))!important;top:calc(10px*var(--cc-u,1))!important;
  width:calc(24px*var(--cc-u,1))!important;height:calc(24px*var(--cc-u,1))!important;
  border:0!important;border-radius:0!important;background:var(--cc-g-bg)!important;
  box-shadow:inset 0 1px 0 var(--cc-g-hi),inset 0 0 0 1px rgba(255,255,255,.10)!important;
  -webkit-backdrop-filter:blur(12px) saturate(1.35)!important;backdrop-filter:blur(12px) saturate(1.35)!important;
  clip-path:polygon(calc(5px*var(--cc-u,1)) 0,100% 0,calc(100% - calc(5px*var(--cc-u,1))) 100%,0 100%);
  color:#ffe9a8;
}
#cc-mute svg{width:calc(12.5px*var(--cc-u,1))!important;height:calc(12.5px*var(--cc-u,1))!important;}
#cc-mute.off .slash{stroke:#ff7a63;}

/* ---- 教学/目标提示条：玻璃 + 斜切，倒计时出现时自动弱化 ---- */
html body #cc-tut-banner{
  height:calc(28px*var(--cc-u,1))!important;min-height:28px!important;
  bottom:calc(var(--cc-hand-off,150px) + 32px*var(--cc-u,1))!important;
  padding:0 calc(12px*var(--cc-u,1))!important;gap:calc(7px*var(--cc-u,1))!important;
  border:0!important;border-radius:0!important;
  background:var(--cc-g-bg2)!important;
  box-shadow:inset 0 1px 0 var(--cc-g-hi),inset 0 0 0 1px rgba(255,255,255,.10),inset 3px 0 0 var(--cc-gold)!important;
  -webkit-backdrop-filter:blur(12px) saturate(1.3)!important;backdrop-filter:blur(12px) saturate(1.3)!important;
  clip-path:polygon(0 0,calc(100% - calc(8px*var(--cc-u,1))) 0,100% 100%,0 100%);
  transition:opacity .18s ease,filter .18s ease;
  font:500 calc(13.5px*var(--cc-u,1))/1 "PingFang SC","Microsoft YaHei",sans-serif!important;color:#fff2d2!important;letter-spacing:.02em;
}
html body #cc-tut-banner .lv{
  height:calc(18px*var(--cc-u,1))!important;padding:0 calc(7px*var(--cc-u,1))!important;border-radius:0!important;
  background:linear-gradient(90deg,#ffd76a,#ffab35)!important;color:#1b1102!important;
  font:800 calc(11px*var(--cc-u,1))/calc(18px*var(--cc-u,1)) "PingFang SC",sans-serif!important;letter-spacing:.03em;
  clip-path:polygon(calc(4px*var(--cc-u,1)) 0,100% 0,calc(100% - calc(4px*var(--cc-u,1))) 100%,0 100%);
}
html body #cc-tut-banner .tt{font:800 calc(13.5px*var(--cc-u,1))/1 "PingFang SC",sans-serif!important;color:#fff6de!important;}
html body #cc-tut-banner .ps{font:500 calc(13.5px*var(--cc-u,1))/1 "PingFang SC",sans-serif!important;color:#ffe8b8!important;}
body.bfx-timer-on #cc-tut-banner{opacity:.8;}
body.bfx-timer-urgent #cc-tut-banner{opacity:.26;filter:saturate(.55);}
body.bfx-dying-open #cc-tut-banner{opacity:0;}

/* ---- 倒计时细条：紧贴手牌上方 5px 渐变（金→红），右端等宽数字 ---- */
#cc-turnbar{
  left:50%!important;bottom:calc(var(--cc-hand-off,130px) + 6px*var(--cc-u,1))!important;
  width:min(52vw,480px)!important;height:calc(20px*var(--cc-u,1))!important;
  transform:translateX(-50%)!important;z-index:99988!important;
}
#cc-turnbar .lbl{height:calc(14px*var(--cc-u,1))!important;top:0!important;justify-content:flex-end!important;gap:0!important;}
#cc-turnbar .lbl span{display:none!important;}
#cc-turnbar .lbl em{
  font:800 calc(12px*var(--cc-u,1))/1 "DIN Alternate","Bahnschrift","PingFang SC",sans-serif!important;
  color:#ffe9a8!important;min-width:0!important;text-align:right!important;padding-right:1px!important;
  letter-spacing:.06em!important;font-variant-numeric:tabular-nums;font-feature-settings:"tnum" 1;
  text-shadow:0 1px 4px rgba(0,0,0,.85)!important;
}
#cc-turnbar .track{
  bottom:0!important;height:calc(5px*var(--cc-u,1))!important;border:0!important;border-radius:0!important;
  background:rgba(8,10,14,.46)!important;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.16),inset 0 0 0 1px rgba(255,255,255,.12),0 4px 12px rgba(0,0,0,.28)!important;
  -webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);
  clip-path:polygon(calc(3px*var(--cc-u,1)) 0,100% 0,calc(100% - calc(3px*var(--cc-u,1))) 100%,0 100%);
  overflow:hidden!important;
}
#cc-turnbar .fill{height:100%!important;border-radius:0!important;transition:width .16s linear!important;}
#cc-turnbar .fill.low{filter:brightness(1.08) saturate(1.08);}

/* ---- 手牌区磨砂底板：托住手牌、与战场分层（伪元素置于手牌后） ---- */
#handcards1 .handcards{position:relative;}
#handcards1 .handcards::before{
  content:"";position:absolute;z-index:-1;pointer-events:none;
  left:calc(-12px*var(--cc-u,1));right:calc(-12px*var(--cc-u,1));
  top:calc(-14px*var(--cc-u,1));bottom:calc(-12px*var(--cc-u,1));
  border-radius:calc(12px*var(--cc-u,1)) calc(12px*var(--cc-u,1)) 0 0;
  background:linear-gradient(180deg,rgba(8,10,14,.05) 0%,rgba(8,10,14,.20) 30%,rgba(8,10,14,.42) 100%);
  -webkit-backdrop-filter:blur(10px) saturate(1.12);backdrop-filter:blur(10px) saturate(1.12);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.15),inset 0 0 0 1px rgba(255,255,255,.05);
}

/* ---- 右下按钮组 / 徽章 / 展开：玻璃 + 斜切 ---- */
#cc-hand-expand{
  border:0!important;border-radius:0!important;background:var(--cc-g-bg)!important;color:#ffe9a8!important;
  box-shadow:inset 0 1px 0 var(--cc-g-hi),inset 0 0 0 1px rgba(255,255,255,.12)!important;
  -webkit-backdrop-filter:blur(12px)!important;backdrop-filter:blur(12px)!important;
  clip-path:polygon(calc(6px*var(--cc-u,1)) 0,100% 0,calc(100% - calc(6px*var(--cc-u,1))) 100%,0 100%);
  font:700 calc(12.5px*var(--cc-u,1))/1 "PingFang SC",sans-serif!important;letter-spacing:.06em;
}
#cc-handbadge{
  border:0!important;border-radius:0!important;background:var(--cc-g-bg2)!important;color:#fff3cf!important;
  box-shadow:inset 0 1px 0 var(--cc-g-hi),inset 0 0 0 1px rgba(255,255,255,.12)!important;
  -webkit-backdrop-filter:blur(12px)!important;backdrop-filter:blur(12px)!important;
  clip-path:polygon(4px 0,100% 0,calc(100% - 4px) 100%,0 100%);
  font-variant-numeric:tabular-nums;letter-spacing:.04em!important;
}
#cc-handbar .cc-sortbtn{
  border:0!important;border-radius:0!important;background:var(--cc-g-bg)!important;color:rgba(255,236,196,.9)!important;
  box-shadow:inset 0 1px 0 var(--cc-g-hi),inset 0 0 0 1px rgba(255,255,255,.10)!important;
  -webkit-backdrop-filter:blur(12px)!important;backdrop-filter:blur(12px)!important;
  clip-path:polygon(6px 0,100% 0,calc(100% - 6px) 100%,0 100%);
  font:600 13px/36px "PingFang SC",sans-serif!important;letter-spacing:.06em;
}
.cc-skillchip{
  min-width:70px!important;height:40px!important;border:0!important;border-radius:0!important;padding:0 14px!important;
  background:var(--cc-g-bg)!important;color:#fff2cc!important;
  box-shadow:inset 0 1px 0 var(--cc-g-hi),inset 0 0 0 1px rgba(255,255,255,.13),inset 3px 0 0 rgba(247,215,116,.85)!important;
  -webkit-backdrop-filter:blur(12px) saturate(1.3)!important;backdrop-filter:blur(12px) saturate(1.3)!important;
  clip-path:polygon(0 0,100% 0,calc(100% - 8px) 100%,0 100%);
  font:700 15px/40px "PingFang SC",sans-serif!important;letter-spacing:.05em;
}
.cc-skillchip:active{background:rgba(255,210,110,.2)!important;}
#cc-skilltip{
  border:0!important;border-radius:0!important;background:var(--cc-g-bg2)!important;color:#f4ead2!important;
  box-shadow:inset 0 1px 0 var(--cc-g-hi),inset 0 0 0 1px rgba(255,255,255,.12),0 10px 30px rgba(0,0,0,.45)!important;
  -webkit-backdrop-filter:blur(14px)!important;backdrop-filter:blur(14px)!important;
  clip-path:polygon(0 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%);
  font:500 13px/1.6 "PingFang SC",sans-serif!important;
}
#cc-skilltip b{color:#ffe9a8!important;font-size:15px!important;font-weight:800!important;letter-spacing:.05em;}
#cc-menu-pop{
  border:0!important;border-radius:0!important;background:var(--cc-g-bg2)!important;
  box-shadow:inset 0 1px 0 var(--cc-g-hi),inset 0 0 0 1px rgba(255,255,255,.12),0 12px 32px rgba(0,0,0,.5)!important;
  -webkit-backdrop-filter:blur(14px)!important;backdrop-filter:blur(14px)!important;
  clip-path:polygon(0 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%);
}
#cc-menu-pop button{
  border:0!important;border-radius:0!important;background:rgba(255,255,255,.06)!important;color:#ffe9b8!important;
  box-shadow:inset 0 0 0 1px rgba(255,255,255,.10)!important;
  font:600 14px/1.2 "PingFang SC",sans-serif!important;min-height:38px!important;padding:10px 16px!important;min-width:140px!important;
  clip-path:polygon(5px 0,100% 0,calc(100% - 5px) 100%,0 100%);
}

/* ---- 手牌一览浮层 ---- */
#cc-hand-grid{background:rgba(4,5,8,.58)!important;-webkit-backdrop-filter:blur(10px)!important;backdrop-filter:blur(10px)!important;}
#cc-hand-grid .gridbox{
  background:linear-gradient(180deg,rgba(22,26,34,.62),rgba(6,8,12,.66))!important;
  border:0!important;border-radius:0!important;padding:calc(12px*var(--cc-u,1))!important;
  box-shadow:inset 0 1px 0 var(--cc-g-hi),inset 0 0 0 1px rgba(255,255,255,.12),0 18px 50px rgba(0,0,0,.55)!important;
  -webkit-backdrop-filter:blur(16px) saturate(1.3);backdrop-filter:blur(16px) saturate(1.3);
  clip-path:polygon(0 0,calc(100% - 14px) 0,100% 14px,100% 100%,14px 100%,0 calc(100% - 14px));
}
#cc-hand-grid .gridhead{font:800 14px/1 "PingFang SC",sans-serif!important;color:#ffedc4!important;letter-spacing:.08em;}
#cc-hand-grid .gridhead button{
  height:26px!important;padding:0 12px!important;border:0!important;border-radius:0!important;
  background:linear-gradient(180deg,rgba(255,214,120,.22),rgba(255,170,60,.16))!important;color:#ffe9a8!important;
  box-shadow:inset 0 0 0 1px rgba(255,220,150,.45)!important;
  clip-path:polygon(4px 0,100% 0,calc(100% - 4px) 100%,0 100%);
  font:700 12px/1 "PingFang SC",sans-serif!important;letter-spacing:.05em;
}
#cc-hand-grid .gcell{
  border:0!important;border-radius:3px!important;background:#0d0f13!important;
  box-shadow:0 4px 12px rgba(0,0,0,.5),inset 0 0 0 1px rgba(255,255,255,.14)!important;
}

/* ---- 原生动作控件：玻璃斜切 ---- */
#control .control{
  border:0!important;border-radius:0!important;background:var(--cc-g-bg)!important;color:#ffe9a8!important;
  box-shadow:inset 0 1px 0 var(--cc-g-hi),inset 0 0 0 1px rgba(255,255,255,.12)!important;
  -webkit-backdrop-filter:blur(12px)!important;backdrop-filter:blur(12px)!important;
  clip-path:polygon(6px 0,100% 0,calc(100% - 6px) 100%,0 100%);
}
#control .control>div{font:600 13px/1.1 "PingFang SC",sans-serif!important;letter-spacing:.05em!important;}

/* ---- 濒死紧急横幅：玻璃拟态 + 异形切角 + 主按钮暖金呼吸 / 次按钮冷色描边 ---- */
#cc-dying{
  width:min(86vw,720px)!important;height:calc(88px*var(--cc-u,1))!important;
  padding:calc(10px*var(--cc-u,1)) calc(16px*var(--cc-u,1)) calc(10px*var(--cc-u,1)) calc(20px*var(--cc-u,1))!important;
  gap:calc(12px*var(--cc-u,1))!important;border:0!important;border-radius:0!important;
  background:linear-gradient(100deg,rgba(88,20,15,.44) 0%,rgba(32,13,12,.42) 46%,rgba(8,10,14,.48) 100%)!important;
  box-shadow:inset 0 1px 0 rgba(255,225,214,.18),inset 0 0 0 1px rgba(255,255,255,.11),inset 4px 0 0 #ff5a45,inset 0 0 34px rgba(255,70,45,.14)!important;
  -webkit-backdrop-filter:blur(14px) saturate(1.35)!important;backdrop-filter:blur(14px) saturate(1.35)!important;
  clip-path:polygon(0 0,calc(100% - calc(16px*var(--cc-u,1))) 0,100% calc(16px*var(--cc-u,1)),100% 100%,calc(16px*var(--cc-u,1)) 100%,0 calc(100% - calc(16px*var(--cc-u,1))));
}
#cc-dying .dy-ico{
  width:calc(34px*var(--cc-u,1))!important;height:calc(34px*var(--cc-u,1))!important;border:0!important;border-radius:0!important;
  background:rgba(255,90,69,.16)!important;color:#ffd7cd!important;font-size:calc(17px*var(--cc-u,1))!important;
  box-shadow:inset 0 0 0 1px rgba(255,130,110,.6),0 0 14px rgba(255,70,45,.35)!important;
  clip-path:polygon(6px 0,100% 0,100% calc(100% - 6px),calc(100% - 6px) 100%,0 100%,0 6px);
}
#cc-dying h3{font:900 calc(17px*var(--cc-u,1))/1.2 "PingFang SC",sans-serif!important;letter-spacing:.06em!important;margin-bottom:calc(4px*var(--cc-u,1))!important;color:#fff3ea!important;}
#cc-dying p{font:500 calc(12.5px*var(--cc-u,1))/1.35 "PingFang SC",sans-serif!important;color:#ffd3c8!important;letter-spacing:.02em!important;}
#cc-dying .dy-acts{gap:calc(8px*var(--cc-u,1))!important;}
#cc-dying button{
  height:calc(36px*var(--cc-u,1))!important;padding:0 calc(18px*var(--cc-u,1))!important;border:0!important;border-radius:0!important;
  font:800 calc(13px*var(--cc-u,1))/1 "PingFang SC",sans-serif!important;letter-spacing:.1em!important;
  clip-path:polygon(calc(7px*var(--cc-u,1)) 0,100% 0,calc(100% - calc(7px*var(--cc-u,1))) 100%,0 100%);
}
#cc-dying .dy-help{color:#211400!important;background:linear-gradient(180deg,#ffe7a4 0%,#ffc14e 48%,#f08a1c 100%)!important;box-shadow:inset 0 1px 0 rgba(255,252,235,.9)!important;animation:bfxHelpBreath 1.8s ease-in-out infinite;}
@keyframes bfxHelpBreath{0%,100%{filter:drop-shadow(0 0 3px rgba(255,190,90,.35))}50%{filter:drop-shadow(0 0 11px rgba(255,186,80,.9))}}
#cc-dying .dy-drop{color:#c9dcec!important;background:rgba(120,160,200,.10)!important;box-shadow:inset 0 0 0 1px rgba(176,210,238,.55),inset 0 1px 0 rgba(255,255,255,.12)!important;}
#cc-dying .dy-drop:hover{background:rgba(120,160,200,.18)!important;}


/* ---- 内核弹窗 / 动作控件：统一玻璃拟态 + 斜切（覆盖 long2 layout 舊样式） ---- */
html body #window #arena:not(.choose-character) > .dialog:not(.fullheight):not(.fullwidth):not(.menu-buttons),
html body #window #arena:not(.choose-character) > .dialog.cc-compact-dialog:not(.fullheight):not(.fullwidth):not(.menu-buttons),
html body #window #arena:not(.choose-character) > .dialog.cc-compact-dialog.cc-skill-dialog:not(.fullheight):not(.fullwidth):not(.menu-buttons){
  background:linear-gradient(180deg,rgba(20,24,32,.64),rgba(6,8,12,.70))!important;
  border:0!important;border-radius:0!important;
  box-shadow:inset 0 1px 0 var(--cc-g-hi),inset 0 0 0 1px rgba(255,255,255,.13),0 14px 36px rgba(0,0,0,.55)!important;
  -webkit-backdrop-filter:blur(14px) saturate(1.3)!important;backdrop-filter:blur(14px) saturate(1.3)!important;
  clip-path:polygon(12px 0,100% 0,100% calc(100% - 12px),calc(100% - 12px) 100%,0 100%,0 12px)!important;
  color:#f3e9d4!important;
}
html body #window #arena:not(.choose-character) > .dialog .caption{color:#fff2cd!important;font-weight:800!important;letter-spacing:.03em!important;}
html body #window #arena:not(.choose-character) > .dialog .text{color:#eee2cb!important;font-weight:500!important;}
html body #window #arena #control .control,
html body #window #arena #control .control.stayleft{
  height:calc(38px*var(--cc-u,1))!important;line-height:calc(36px*var(--cc-u,1))!important;
  padding:0 calc(18px*var(--cc-u,1))!important;border:0!important;border-radius:0!important;
  background:var(--cc-g-bg)!important;color:#ffeab4!important;
  font:700 calc(14px*var(--cc-u,1))/calc(36px*var(--cc-u,1)) "PingFang SC",sans-serif!important;letter-spacing:.06em!important;
  box-shadow:inset 0 1px 0 var(--cc-g-hi),inset 0 0 0 1px rgba(255,255,255,.14),0 4px 14px rgba(0,0,0,.35)!important;
  -webkit-backdrop-filter:blur(12px) saturate(1.3)!important;backdrop-filter:blur(12px) saturate(1.3)!important;
  clip-path:polygon(7px 0,100% 0,calc(100% - 7px) 100%,0 100%);
}
html body #window #arena #control .control.cc-multi-ctl{
  background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important;
  clip-path:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;
}
html body #window #arena.cc-dialog-open > #control .control.cc-multi-ctl > div,
html body #window #arena.cc-dialog-open > #control .control.cc-option-ctl.cc-multi-ctl > div{
  height:calc(38px*var(--cc-u,1))!important;line-height:calc(36px*var(--cc-u,1))!important;
  padding:0 calc(18px*var(--cc-u,1))!important;margin:0!important;border:0!important;border-radius:0!important;
  background:var(--cc-g-bg)!important;color:#ffeab4!important;
  font:700 calc(14px*var(--cc-u,1))/calc(36px*var(--cc-u,1)) "PingFang SC",sans-serif!important;letter-spacing:.06em!important;
  box-shadow:inset 0 1px 0 var(--cc-g-hi),inset 0 0 0 1px rgba(255,255,255,.14),0 4px 14px rgba(0,0,0,.35)!important;
  clip-path:polygon(7px 0,100% 0,calc(100% - 7px) 100%,0 100%);
}
html body #window #arena.cc-dialog-open > #control .control.cc-confirm-ctl > div:first-child:not(:last-child),
html body #window #arena.cc-dialog-open > #control .control.cc-option-ctl.cc-multi-ctl > div:not(.cc-opt-cancel){
  background:linear-gradient(180deg,#ffe09a 0%,#ffb648 52%,#f08a1c 100%)!important;color:#211400!important;
  box-shadow:inset 0 1px 0 rgba(255,252,235,.85)!important;
}
html body #window #arena.cc-dialog-open > #control .control.cc-confirm-ctl.cc-multi-ctl > div:last-child:not(:first-child),
html body #window #arena.cc-dialog-open > #control .control.cc-option-ctl.cc-multi-ctl > div.cc-opt-cancel{
  background:rgba(120,160,200,.12)!important;color:#c9dcec!important;
  box-shadow:inset 0 0 0 1px rgba(176,210,238,.5)!important;
}
html body #window #arena.cc-dialog-open > #control .control.cc-option-ctl:not(.cc-multi-ctl){
  height:calc(38px*var(--cc-u,1))!important;line-height:calc(36px*var(--cc-u,1))!important;
  padding:0 calc(18px*var(--cc-u,1))!important;border:0!important;border-radius:0!important;
  background:rgba(120,160,200,.12)!important;color:#c9dcec!important;
  font:700 calc(14px*var(--cc-u,1))/calc(36px*var(--cc-u,1)) "PingFang SC",sans-serif!important;letter-spacing:.06em!important;
  box-shadow:inset 0 0 0 1px rgba(176,210,238,.5),0 4px 14px rgba(0,0,0,.35)!important;
  -webkit-backdrop-filter:blur(12px)!important;backdrop-filter:blur(12px)!important;
  clip-path:polygon(7px 0,100% 0,calc(100% - 7px) 100%,0 100%);
}
/* ---- Toast ---- */
.bfx-toast{
  border:0!important;border-radius:0!important;background:var(--cc-g-bg2)!important;color:#fff0cc!important;
  box-shadow:inset 0 1px 0 var(--cc-g-hi),inset 0 0 0 1px rgba(255,255,255,.12),0 8px 22px rgba(0,0,0,.4)!important;
  -webkit-backdrop-filter:blur(12px)!important;backdrop-filter:blur(12px)!important;
  clip-path:polygon(6px 0,100% 0,calc(100% - 6px) 100%,0 100%);
  font:600 13px/1.2 "PingFang SC",sans-serif!important;letter-spacing:.03em;
}
/* ---- 伤害数字：等宽 + 适度字距 ---- */
.bfx-dmg{font-variant-numeric:tabular-nums;letter-spacing:.02em;}
`;

  document.head.appendChild(el);
}

/* ============================== 静音按钮 / 环境状态 ============================== */
function installMuteButton() {
  let btn = document.getElementById('cc-mute');
  if (!btn) {
    btn = document.createElement('button');
    btn.id = 'cc-mute';
    btn.type = 'button';
    btn.setAttribute('aria-label', '音效静音切换');
    btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.2L12 18.5V5.5L7.2 9.5H4Z"/>' +
      '<path class="wave" d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.6a7.5 7.5 0 0 1 0 10.8"/>' +
      '<path class="slash" d="M4 4l16 16"/></svg>';
    (document.body || document.documentElement).appendChild(btn);
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      BFX.muted = !BFX.muted;
      writeMuted(BFX.muted);
      syncMuteUi();
      if (!BFX.muted) { ensureAudio(); playTone(760, 0.05, 'triangle', 0.07); }
    });
  }
  btn.classList.add('on');
  syncMuteUi();
  function syncMuteUi() {
    btn.classList.toggle('off', BFX.muted);
    btn.setAttribute('aria-pressed', BFX.muted ? 'true' : 'false');
    btn.title = BFX.muted ? '已静音（点击开启音效）' : '音效开启（点击静音）';
  }
  BFX.syncMuteUi = syncMuteUi;
}

function ensureEnvChip() {
  const hud = document.getElementById('cc-hud');
  if (!hud) return;
  if (!hud.querySelector('.bfx-env')) {
    // v7：环境不再占文字，仅保留一枚 11px 极简图标（日/月），由 aria-label 说明
    const env = document.createElement('span'); env.className = 'bfx-env';
    env.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' +
      '<g class="ic-sun"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4L17 7M7 17l-1.6 1.6"/></g>' +
      '<path class="ic-moon" d="M20.2 14.8A8.7 8.7 0 0 1 9.2 3.8a8.7 8.7 0 1 0 11 11Z"/></svg>';
    hud.appendChild(env);
  }
  const env = hud.querySelector('.bfx-env');
  if (!env) return;
  const h = new Date().getHours();
  const night = !(h >= 6 && h < 18);
  const t = night ? '夜间' : '日间';
  if (env.dataset.env !== t) {
    env.dataset.env = t;
    env.setAttribute('title', '环境 · ' + t);
    env.setAttribute('aria-label', '环境：' + t);
  }
  const sun = env.querySelector('.ic-sun'), moon = env.querySelector('.ic-moon');
  if (sun) sun.style.display = night ? 'none' : '';
  if (moon) moon.style.display = night ? '' : 'none';
}

/* ============================== 手牌布局（动态重叠平铺） ============================== */
function handCards() {
  const wrap = document.querySelector('#handcards1 .handcards');
  if (!wrap) return [];
  return Array.from(wrap.children).filter((el) => el && el.classList && el.classList.contains('card') && !el.classList.contains('removing'));
}

function handLayout() {
  const h1 = document.getElementById('handcards1');
  if (!h1) return;
  const wrap = h1.querySelector('.handcards');
  if (!wrap) return;
  const cards = handCards();
  if (!cards.length) {
    wrap.style.width = '';
    h1.classList.remove('cc-hand-scroll', 'cc-crowded');
    h1.style.width = '';
    return;
  }
  const cw = cards[0].offsetWidth || 82;
  const W = window.innerWidth || 844;
  const sc = BFX.sc || 1;
  const selfCard = document.querySelector('#arena > .player[data-position="0"]');
  const selfLeft = selfCard ? selfCard.getBoundingClientRect().left : W * 0.88;
  const h1w = Math.max(200, h1.getBoundingClientRect().width / sc || 793); // 手牌容器可视宽度（CSS 单位）
  const avail = Math.max(cw * 2.4, Math.min((selfLeft - 24) / sc, h1w));
  const n = cards.length;
  let pitch;
  if (n <= 5) pitch = Math.min(cw * 0.92, (avail - cw) / Math.max(1, n - 1));
  else if (n <= 10) pitch = Math.max(cw * 0.34, Math.min(cw * 0.72, (avail - cw) / (n - 1)));
  else pitch = Math.min(cw * 0.34, Math.max(cw * 0.26, (avail - cw) / (n - 1)));
  pitch = Math.round(pitch);
  const overflow = n > 10 && (pitch * (n - 1) + cw) > avail + 2;
  h1.classList.toggle('cc-hand-scroll', overflow);
  h1.classList.toggle('cc-crowded', n > 10);
  for (let i = 0; i < n; i++) {
    const c = cards[i];
    const tx = i * pitch;
    const want = tx + 'px';
    if (c.style.getPropertyValue('--cc-tx') !== want) c.style.setProperty('--cc-tx', want);
    c.dataset.bfxIdx = String(i);
    c.style.zIndex = String(i + 1);
    // 清掉内核/旧布局写入的行内 transform，统一交给 CSS 变量变换
    if (c.style.transform) c.style.transform = '';
    c._transform = 'translateX(' + tx + 'px)';
  }
  if (wrap.style.width !== (pitch * (n - 1) + cw) + 'px') wrap.style.width = (pitch * (n - 1) + cw) + 'px';
  // 水平定位：普通手牌在「12px 安全边距 ~ 己方角色卡左侧 12px」之间居中；超多手牌横向滑动时贴左起排
  // 用 #handcards1 的 padding-left 实现（.handcards 是内核 inline-block，left 不生效且大坐标会干扰内核自适应）
  // 内核 `#window #arena:not(.chess) > #me #handcards1{padding:0!important}` 会压掉普通行内 padding，
  // 必须用 setProperty(..., 'important') 才能生效。
  if (overflow) {
    if (h1.style.getPropertyValue('padding-left')) h1.style.removeProperty('padding-left');
  } else {
    const rr = wrap.getBoundingClientRect();
    const cs = getComputedStyle(h1);
    const curPad = parseFloat(cs.paddingLeft) || 0;
    const centerV = (12 + (selfLeft - 12)) / 2;
    const wantLeftV = centerV - rr.width / 2;
    const delta = (wantLeftV - rr.left) / sc;
    if (isFinite(delta) && Math.abs(delta) > 0.5) {
      const newPad = Math.max(0, Math.round(curPad + delta));
      if (h1.style.getPropertyValue('padding-left') !== newPad + 'px')
        h1.style.setProperty('padding-left', newPad ? newPad + 'px' : '0px', 'important');
    }
  }
  // 保存给断言/自检
  BFX.handLayoutInfo = { n: n, pitch: pitch, cw: cw, avail: Math.round(avail), mode: n <= 5 ? 'comfort' : (n <= 10 ? 'compress' : 'dense'), scroll: overflow, sc: sc, centerV: Math.round((12 + (selfLeft - 12)) / 2) };
}

/* ============================== 每拍调度 ============================== */
function tick() {
  try {
    if (!BFX || !BFX.ctx) return;
    const root = document.documentElement;
    ensureEnvChip();

    // 内核小屏适配用 body{transform:scale(z)}（rect 为视觉像素，CSS 长度会再缩 z 倍）→ 统一换算
    const sc = (() => { try { const bd = document.body; const rw = bd.getBoundingClientRect().width, ow = bd.offsetWidth; return (rw && ow && rw < ow) ? Math.max(0.5, rw / ow) : 1; } catch (e) { return 1; } })();
    BFX.sc = sc;
    const u = String(Math.round((1 / sc) * 1000) / 1000);
    if (root.style.getPropertyValue('--cc-u') !== u) root.style.setProperty('--cc-u', u);

    // 手牌几何 → 供横幅/倒计时定位（换算为 CSS 布局单位，fixed 的 bottom 才会落在视觉同一位置）
    const h1 = document.getElementById('handcards1');
    if (h1) {
      const r = h1.getBoundingClientRect();
      if (r.height > 20) {
        const off = Math.round((innerHeight - r.top) / sc);
        if (root.style.getPropertyValue('--cc-hand-off') !== off + 'px') root.style.setProperty('--cc-hand-off', off + 'px');
      }
    }
    handLayout();
    updateHandChoosing();
    trackHand();
    updateBadgeAndExpand();
    updateTurnBar();
    trackPlayers();
    updateDying();
    const hudEl = document.getElementById('cc-hud');
    const muteBtn = document.getElementById('cc-mute');
    if (muteBtn) muteBtn.classList.toggle('on', !!(hudEl && hudEl.classList.contains('on')));
  } catch (e) { BFX.lastTickErr = String((e && e.stack) || e).slice(0, 400); /* 表现层出错不影响内核 */ }
}

function updateHandChoosing() {
  const wrap = document.querySelector('#handcards1 .handcards');
  if (!wrap) return;
  const choosing = isChoosingWindow();
  wrap.classList.toggle('bfx-choosing', choosing);
}
function isChoosingWindow() {
  try {
    const visCtl = $$('#control .control').filter((c) => {
      const r = c.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && getComputedStyle(c).opacity !== '0';
    });
    if (visCtl.length) return true;
    const tb = document.getElementById('cc-turnbar');
    if (tb && tb.classList.contains('on')) return true;
  } catch (e) {}
  return false;
}

/* ---------- 手牌增删 → 抽牌音 / 出牌飞行 ---------- */
function trackHand() {
  const cards = handCards();
  const now = new Map();
  const rect = (el) => { const r = el.getBoundingClientRect(); return { l: r.left, t: r.top, w: r.width, h: r.height }; };
  cards.forEach((el) => now.set(el, rect(el)));
  if (BFX.handLastCount >= 0) {
    // 出牌：上一拍有、这一拍没了
    const gone = [];
    BFX.hand.forEach((info, el) => {
      if (!now.has(el)) gone.push({ el: el, rect: info.rect });
    });
    const played = Math.max(0, BFX.handLastCount - cards.length);
    if (played > 0 && gone.length) {
      gone.slice(0, played).forEach((g) => playCardFly(g.el, g.rect));
      BFX.lastPlayAt = Date.now();
    }
    if (cards.length > BFX.handLastCount) {
      sfxDraw();
    }
  }
  BFX.hand = new Map();
  cards.forEach((el, i) => BFX.hand.set(el, { rect: now.get(el), idx: i }));
  BFX.handLastCount = cards.length;
}

function playCardFly(oldEl, r) {
  if (!r || r.w < 10) return;
  const arena = document.getElementById('arena');
  const ar = arena ? arena.getBoundingClientRect() : { left: 0, top: 0, width: innerWidth, height: innerHeight };
  const tx = ar.left + ar.width * 0.5;
  const ty = ar.top + ar.height * 0.36;
  const sx = r.l + r.w / 2, sy = r.t + r.h / 2;
  const inv = 1 / (BFX.sc || 1);
  const dx = (tx - sx) * inv, dy = (ty - sy) * inv;
  const wrap = document.createElement('div');
  wrap.className = 'bfx-fly';
  wrap.style.cssText = `left:${r.l * inv}px;top:${r.t * inv}px;width:${r.w * inv}px;height:${r.h * inv}px;`;
  try {
    const clone = oldEl.cloneNode(true);
    clone.classList.remove('bfx-illegal', 'selected', 'cc-tut-hl', 'cc-tut-allow', 'bfx-redflash');
    clone.style.transform = '';
    clone.removeAttribute('style');
    wrap.appendChild(clone);
  } catch (e) { return; }
  (document.body || document.documentElement).appendChild(wrap);
  // 沿弧线飞向战场：340ms 缓出，飞行中缩小 + 起始微旋转回正至水平
  const peakY = Math.min(-46, dy * 0.5 - 30);
  try {
    const anim = wrap.animate([
      { transform: 'translate(0px,0px) rotate(-7deg) scale(1)', opacity: 1, offset: 0 },
      { transform: `translate(${dx * 0.52}px,${dy * 0.52 + peakY}px) rotate(-3deg) scale(0.82)`, opacity: 1, offset: 0.55 },
      { transform: `translate(${dx}px,${dy}px) rotate(0deg) scale(0.58)`, opacity: 0.92, offset: 1 }
    ], { duration: 340, easing: 'cubic-bezier(.18,.78,.24,1)', fill: 'forwards' });
    anim.onfinish = () => { wrap.remove(); };
  } catch (e) { wrap.remove(); }
  sfxPlay();
}

/* ---------- 徽章（手牌数）与展开手牌 ---------- */
function updateBadgeAndExpand() {
  const bar = document.getElementById('cc-skillbar');
  const handbar = document.getElementById('cc-handbar');
  const show = !!(bar && bar.classList.contains('on'));
  let badge = document.getElementById('cc-handbadge');
  if (!badge) {
    badge = document.createElement('div'); badge.id = 'cc-handbadge';
    (document.body || document.documentElement).appendChild(badge);
  }
  const numEl = document.getElementById('cc-hand-num');
  const text = numEl ? (numEl.textContent || '0/0') : '';
  if (badge.textContent !== text) badge.textContent = text;
  badge.classList.toggle('over', !!(numEl && numEl.classList.contains('over')));
  const sc = BFX.sc || 1;
  if (bar && show) {
    const r = bar.getBoundingClientRect();
    const right = Math.round((innerWidth - r.right) / sc);
    const bottom = Math.round((innerHeight - r.top + 6) / sc);
    badge.style.right = Math.max(15, right) + 'px';
    badge.style.bottom = Math.max(20, bottom) + 'px';
  }
  badge.classList.toggle('on', show && !!text);
  // 展开按钮（>10 张时出现）
  let exp = document.getElementById('cc-hand-expand');
  const n = handCards().length;
  if (!exp) {
    exp = document.createElement('button');
    exp.id = 'cc-hand-expand'; exp.type = 'button'; exp.textContent = '展开手牌';
    exp.addEventListener('click', (e) => { e.stopPropagation(); openHandGrid(); });
    (document.body || document.documentElement).appendChild(exp);
  }
  exp.classList.toggle('on', show && n > 10);
  if (show && n > 10) {
    const bar2 = document.getElementById('cc-handbar');
    if (bar2) {
      const r = bar2.getBoundingClientRect();
      exp.style.right = Math.max(15, Math.round((innerWidth - r.right) / sc)) + 'px';
      exp.style.bottom = Math.max(20, Math.round((innerHeight - r.top) / sc + 8)) + 'px';
    }
  }
}

function openHandGrid() {
  let g = document.getElementById('cc-hand-grid');
  if (!g) {
    g = document.createElement('div'); g.id = 'cc-hand-grid';
    g.innerHTML = '<div class="gridbox"><div class="gridhead"><span>手牌一览</span><button type="button" id="cc-hand-grid-close">关闭</button></div><div class="gridwrap" id="cc-hand-grid-wrap"></div></div>';
    (document.body || document.documentElement).appendChild(g);
    g.addEventListener('click', (e) => { if (e.target === g || e.target.id === 'cc-hand-grid-close') g.classList.remove('on'); });
  }
  const wrap = g.querySelector('#cc-hand-grid-wrap');
  wrap.innerHTML = '';
  handCards().forEach((c) => {
    const cell = document.createElement('div'); cell.className = 'gcell';
    try {
      const clone = c.cloneNode(true);
      clone.classList.remove('selected', 'bfx-illegal', 'cc-tut-hl', 'cc-tut-allow');
      clone.removeAttribute('style');
      cell.appendChild(clone);
    } catch (e) {}
    wrap.appendChild(cell);
  });
  g.classList.add('on');
}

/* ---------- 倒计时细条：颜色随剩余时间金→红 ---------- */
function updateTurnBar() {
  const fill = document.getElementById('cc-turnbar-fill');
  if (!fill) return;
  const w = parseFloat(fill.style.width || '100');
  const pct = clamp(isFinite(w) ? w : 100, 0, 100) / 100;
  // v7 信息分层：计时进行时弱化教学横幅；紧迫（≤28%）进一步压暗，避免与细条抢注意力
  try {
    const bar = document.getElementById('cc-turnbar');
    const on = !!(bar && bar.classList.contains('on'));
    const em = document.getElementById('cc-turnbar-sec');
    const urgent = on && pct <= 0.28 && (!em || (em.textContent || '').trim() !== '∞');
    document.body.classList.toggle('bfx-timer-on', on);
    document.body.classList.toggle('bfx-timer-urgent', urgent);
  } catch (e) {}
  // 金 #f7d774 → 橙 #f09a44 → 红 #ff4b3a
  let r = 255, g, b;
  if (pct > 0.5) {
    const t = (1 - pct) / 0.5; // 0 → 1
    g = Math.round(215 - 45 * t); b = Math.round(116 - 30 * t);
  } else {
    const t = pct / 0.5;
    r = 255; g = Math.round(154 - 79 * t); b = Math.round(68 - 10 * t);
  }
  const grad = `linear-gradient(90deg, rgb(${Math.round(r*0.84)},${Math.round(g*0.76)},${Math.round(b*0.62)}), rgb(${r},${g},${b}))`;
  if (fill.dataset.bfxBg !== grad) { fill.dataset.bfxBg = grad; fill.style.background = grad; }
  const em = document.getElementById('cc-turnbar-sec');
  if (em) {
    const warn = pct <= 0.3 && (em.textContent || '').trim() !== '∞';
    if (em.dataset.warn !== String(warn)) {
      em.dataset.warn = String(warn);
      em.style.color = warn ? '#ff8a72' : '#ffe9a8';
    }
  }
}

/* ============================== 角色状态跟踪 / 命中反馈 ============================== */
function playerNode(p, idx) {
  if (!p) return null;
  // 未传 idx 时用 game.players 的座位顺序自动对应 .player[data-position]
  if (idx == null) {
    try {
      const g = BFX.ctx && BFX.ctx.game;
      if (g && g.players && g.players.length) {
        const i = g.players.indexOf(p);
        if (i >= 0) idx = i;
      }
    } catch (e) {}
  }
  if (idx != null) {
    const byAttr = document.querySelector(`#arena > .player[data-position="${idx}"]`);
    if (byAttr) return byAttr;
  }
  const nm = (p.name && BFX.ctx.lib && BFX.ctx.lib.translate && BFX.ctx.lib.translate[p.name]) || '';
  const byName = nm ? $$('#arena > .player').find((n) => (n.innerText || '').indexOf(nm) >= 0) : null;
  if (byName) return byName;
  // 兜底：单挑/双人场景，取唯一的非己方玩家节点
  const all = $$('#arena > .player');
  if (all.length === 2) return all.find((n) => n.dataset.position !== '0') || null;
  return null;
}

function trackPlayers() {
  const game = BFX.ctx.game;
  if (!game || !game.players || !game.players.length) return;
  const nodes = $$('#arena > .player');
  const sig = nodes.length + '|' + game.players.map((p) => p.name).join(',');
  if (BFX.playerOrderSig !== sig) {
    BFX.playerOrderSig = sig;
    BFX.players = {};
  }
  game.players.forEach((p, i) => {
    const node = playerNode(p, i);
    if (!node) return;
    const prev = BFX.players[p.name];
    const hp = p.hp | 0;
    const hujia = (p.hujia | 0);
    if (!prev) {
      BFX.players[p.name] = { hp: hp, hujia: hujia, node: node };
    } else {
      const dh = hp - prev.hp;
      const dhu = hujia - prev.hujia;
      prev.hp = hp; prev.hujia = hujia; prev.node = node;
      if (dh < 0) {
        onHit(node, p, -dh, prev.node === node);
      } else if (dh > 0) {
        const viaRescue = BFX.pendingRescue === p.name;
        if (viaRescue) BFX.pendingRescue = null;
        healFx(node, p, dh, viaRescue);
      }
      if (dhu < 0 && dh === 0) {
        damageNumber(node, '护盾 ' + dhu, 'shield');
        sfxBlock();
      }
    }
    // 注意：内核在濒死流程里会给濒死者标 out=true（但 dead 仍为 false），不可用 !p.out 过滤，否则 KO/濒死全失效
    const ko = hp <= 0 && !p.dead && node.isConnected;
    setKO(node, ko);
  });
}

function setKO(node, on, breaking) {
  if (!node) return;
  const has = node.classList.contains('bfx-ko');
  if (on && !has) {
    node.classList.add('bfx-ko');
    if (!node.querySelector('.bfx-skull')) {
      const sk = document.createElement('div'); sk.className = 'bfx-skull'; sk.textContent = '☠';
      node.appendChild(sk);
    }
  } else if (!on && has) {
    const sk = node.querySelector('.bfx-skull');
    if (sk) {
      if (breaking) {
        sk.classList.add('break');
        setTimeout(() => sk.remove(), 340);
      } else sk.remove();
    }
    node.classList.remove('bfx-ko');
  }
}

function centerOf(node) {
  const r = node.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r };
}

function onHit(node, p, amount, sameNode) {
  amount = Math.max(1, Math.min(9, amount | 0));
  const isCrit = amount >= 2;
  const c = centerOf(node);
  // 白闪 50ms
  const inv = 1 / (BFX.sc || 1);
  const fl = document.createElement('div');
  fl.className = 'bfx-flash';
  fl.style.cssText = `left:${c.r.left * inv}px;top:${c.r.top * inv}px;width:${c.r.width * inv}px;height:${c.r.height * inv}px;opacity:.95;`;
  document.body.appendChild(fl);
  const flAnim = fl.animate([{ opacity: 0.95 }, { opacity: 0 }], { duration: isCrit ? 70 : 50, easing: 'linear', fill: 'forwards' });
  flAnim.onfinish = () => fl.remove();
  // 后弹 8px 弹性位移：沿受击方向（远离攻击方）
  const meNode = (BFX.ctx.game && BFX.ctx.game.me) ? BFX.players[BFX.ctx.game.me.name] : null;
  let kx = 0, ky = -8;
  if (meNode && meNode.node) {
    const m = centerOf(meNode.node);
    const vx = c.x - m.x, vy = c.y - m.y, len = Math.hypot(vx, vy) || 1;
    kx = Math.round((vx / len) * 8); ky = Math.round((vy / len) * 8);
  }
  if (kx === 0 && Math.abs(ky) < 4) ky = -8;
  kx = Math.round(kx * inv); ky = Math.round(ky * inv);
  try {
    node.animate([
      { transform: 'translate(0,0)' },
      { transform: `translate(${kx}px,${ky}px)`, offset: 0.32 },
      { transform: `translate(${-kx * 0.35}px,${-ky * 0.35}px)`, offset: 0.68 },
      { transform: 'translate(0,0)' }
    ], { duration: isCrit ? 320 : 240, easing: 'cubic-bezier(.2,1.6,.4,1)' });
  } catch (e) {}
  // 屏幕震动
  const arena = document.getElementById('arena');
  if (arena) {
    arena.classList.remove('bfx-shake-s', 'bfx-shake-m', 'bfx-hitstop');
    void arena.offsetWidth;
    arena.classList.add(isCrit ? 'bfx-shake-m' : 'bfx-shake-s');
    setTimeout(() => arena.classList.remove('bfx-shake-s', 'bfx-shake-m'), isCrit ? 140 : 100);
    if (isCrit) {
      setTimeout(() => {
        arena.classList.add('bfx-hitstop');
        setTimeout(() => arena.classList.remove('bfx-hitstop'), 72);
      }, 18);
    }
  }
  // 伤害数字
  damageNumber(node, '-' + amount, isCrit ? 'crit' : 'normal');
  // 粒子爆散
  burst(c.x, c.y, isCrit ? 11 : 6, isCrit ? ['#ffd76a', '#ffe9a8', '#ff9a6a'] : ['#fff3d6', '#ffd9a8']);
  // 音效 / 触觉
  if (isCrit) { sfxCrit(amount); haptic(30); } else { sfxHit(amount); haptic(12); }
  // 受击发光
  node.classList.add('bfx-hitglow');
  setTimeout(() => node.classList.remove('bfx-hitglow'), 130);
}

function healFx(node, p, amount, viaRescue) {
  try { setKO(node, false, !!viaRescue); } catch (e) {}
  if (!node) return;
  const c = centerOf(node);
  damageNumber(node, '+' + amount, 'heal');
  burst(c.x, c.y, viaRescue ? 12 : 7, ['#6dffa0', '#b6ffd0', '#fff3c4']);
  node.classList.add('bfx-healglow');
  setTimeout(() => node.classList.remove('bfx-healglow'), 520);
  sfxHeal(viaRescue);
  haptic(10);
  if (viaRescue) bfxToast('已救活 · 恢复 1 点体力');
}

function damageNumber(node, text, kind) {
  if (!node) return;
  const c = centerOf(node);
  const inv = 1 / (BFX.sc || 1);
  const d = document.createElement('div');
  d.className = 'bfx-dmg ' + (kind === 'crit' ? 'crit' : (kind === 'shield' ? 'shield' : (kind === 'heal' ? 'heal' : 'normal')));
  d.textContent = text;
  d.style.left = (c.x * inv) + 'px'; d.style.top = ((c.r.top - 6) * inv) + 'px';
  document.body.appendChild(d);
  const up = (kind === 'crit' ? -44 : -34) * inv;
  try {
    const a = d.animate([
      { transform: `translate(-50%,${8 * inv}px) scale(.55)`, opacity: 0, offset: 0 },
      { transform: `translate(-50%,${up}px) scale(1.12)`, opacity: 1, offset: 0.26 },
      { transform: `translate(-50%,${up + 4 * inv}px) scale(1)`, opacity: 1, offset: 0.62 },
      { transform: `translate(-50%,${up + 22 * inv}px) scale(.96)`, opacity: 0, offset: 1 }
    ], { duration: kind === 'crit' ? 950 : 820, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' });
    a.onfinish = () => d.remove();
  } catch (e) { setTimeout(() => d.remove(), 800); }
}

function burst(x, y, count, colors) {
  const inv = 1 / (BFX.sc || 1);
  for (let i = 0; i < count; i++) {
    const p = document.createElement('span');
    p.className = 'bfx-p';
    const size = (3 + Math.random() * 4) * inv;
    p.style.cssText = `left:${x * inv}px;top:${y * inv}px;width:${size}px;height:${size}px;background:${colors[i % colors.length]};box-shadow:0 0 ${8 * inv}px ${colors[i % colors.length]};`;
    document.body.appendChild(p);
    const ang = (Math.PI * 2 * i) / count + Math.random() * 0.5;
    const dist = (36 + Math.random() * 34) * inv;
    const dx = Math.cos(ang) * dist, dy = Math.sin(ang) * dist - 8 * inv;
    try {
      const a = p.animate([
        { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
        { transform: `translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(.3)`, opacity: 0 }
      ], { duration: 400 + Math.random() * 140, easing: 'cubic-bezier(.16,.8,.3,1)', fill: 'forwards' });
      a.onfinish = () => p.remove();
    } catch (e) { p.remove(); }
  }
}

function bfxToast(msg) {
  let t = document.getElementById('cc-bfx-toast');
  if (!t) {
    t = document.createElement('div'); t.id = 'cc-bfx-toast'; t.className = 'bfx-toast';
    (document.body || document.documentElement).appendChild(t);
  }
  t.textContent = msg; t.classList.add('on');
  clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('on'), 2200);
}

/* ============================== 濒死交互 ============================== */
function findDyingDialog() {
  return $$('#arena .dialog, .dialog').find((el) => {
    if (!el || el.classList.contains('bfx-native-dying')) return false;
    if (getComputedStyle(el).display === 'none') return false;
    return /濒死/.test(el.textContent || '');
  }) || null;
}

function dismissNativeDying() {
  const st = BFX.ctx && BFX.ctx._status;
  const ev = st && st.event;
  // 仅当内核当前等待的确实是「濒死救助」询问（type=dying / 带 dying 字段）时才取消；
  // 救援成功后流程会立即切到出牌阶段 chooseToUse(type=phase)，此时再 cancel 会把出牌阶段事件误取消导致手牌点不动
  if (!ev || !(ev.type === 'dying' || ev.dying)) return;
  // 不排除 .removing：recover() 后内核会立刻把原控件置 removing，但等待中的 chooseToUse 仍需被取消才会 resume
  const ctls = $$('#control .control');
  const ctl = ctls.find((e) => /取消/.test(e.textContent || '')) || ctls.find((e) => e.classList.contains('bfx-native-dying'));
  if (!ctl) return;
  // 内核把点击监听绑在 .control 的子节点上（touchscreen 下是 touchend），且 control2 只在恰好 1 个子节点时转发；
  // 直接调用内核自身的 ui.click.cancel（与点击原生【取消】完全等效）最稳，事件派发作兜底
  const inner = ctl.querySelector('div') || ctl;
  try {
    const ui = BFX.ctx && BFX.ctx.ui;
    if (ui && ui.click && typeof ui.click.cancel === 'function') {
      ui.click.cancel(inner);
      return;
    }
  } catch (e) {}
  const fire = (el) => {
    try { el.dispatchEvent(new Event('touchend', { bubbles: false, cancelable: true })); } catch (e) {}
    try { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window })); } catch (e) {}
    try { el.click(); } catch (e) {}
  };
  fire(inner);
}

function updateDying() {
  const D = BFX.dying;
  const ctx = BFX.ctx;
  const dy = (ctx._status && ctx._status.dying) ? ctx._status.dying.filter((p) => p && p.hp <= 0 && !p.dead) : [];
  if (!dy.length) {
    if (D.shown) closeDyingOverlay(false);
    else {
      // 濒死已解除（救援/放弃/自然恢复）但原生询问节点可能尚未关闭：保持隐藏并程序化取消，避免原生「取消」按钮闪现；
      // 若该 dialog 已不含濒死文案（被复用为结算等），立即去掉隐藏标记放行。
      const dlg = document.querySelector('.dialog.bfx-native-dying');
      const ctl = document.querySelector('#control .control.bfx-native-dying');
      if (dlg && /濒死/.test(dlg.textContent || '')) {
        const paused = !!(ctx._status && ctx._status.paused);
        const now = Date.now();
        if (paused && now - BFX.lastDyingAuto > 600) { BFX.lastDyingAuto = now; dismissNativeDying(); }
      } else {
        if (dlg) dlg.classList.remove('bfx-native-dying');
        if (ctl && !/取消/.test(ctl.textContent || '')) ctl.classList.remove('bfx-native-dying');
        if (!dlg) D.nativeDlg = null;
        if (!ctl || !/取消/.test(ctl.textContent || '')) D.nativeCtl = null;
      }
    }
    return;
  }
  const p = dy[0];
  const game = ctx.game || {};
  const key = p.name + '|' + (game.roundNumber || 0) + '|' + (p.phaseNumber || 0);
  if (!D.shown) {
    const dlg = findDyingDialog();
    if (!dlg) return; // 等内核询问框出现（此时 KO 已在卡面可见）
    if (D.dismissed.has(key)) {
      // 本回合已放弃过：不再重复弹横幅；对内核可能再次弹出的原生询问立即隐藏并自动取消
      dlg.classList.add('bfx-native-dying');
      const ctl = $$('#control .control').find((e) => /取消/.test(e.textContent || ''));
      if (ctl) ctl.classList.add('bfx-native-dying');
      const now = Date.now();
      const paused = !!(ctx._status && ctx._status.paused);
      if (paused && now - BFX.lastDyingAuto > 500) { BFX.lastDyingAuto = now; dismissNativeDying(); }
      return;
    }
    showDyingOverlay(p, key, dlg);
  }
}

function showDyingOverlay(p, key, dlg) {
  const D = BFX.dying;
  const node = playerNode(p);
  if (!node) return;
  D.shown = true; D.player = p; D.node = node; D.key = key; D.resolved = false;
  let box = document.getElementById('cc-dying');
  if (!box) {
    box = document.createElement('div');
    box.id = 'cc-dying';
    box.setAttribute('role', 'alertdialog');
    box.innerHTML =
      '<div class="dy-ico" aria-hidden="true">☠</div>' +
      '<div class="dy-txt"><h3 id="cc-dying-title"></h3><p id="cc-dying-sub"></p></div>' +
      '<div class="dy-acts">' +
        '<button type="button" class="dy-help" id="cc-dying-help">帮助救援</button>' +
        '<button type="button" class="dy-drop" id="cc-dying-drop">放弃</button>' +
      '</div>';
    (document.body || document.documentElement).appendChild(box);
    box.querySelector('#cc-dying-help').addEventListener('click', (e) => { e.stopPropagation(); doRescue(); });
    box.querySelector('#cc-dying-drop').addEventListener('click', (e) => { e.stopPropagation(); doAbandon(); });
  }
  const domName = (node.querySelector('.name') && node.querySelector('.name').textContent.trim()) ||
    ((BFX.ctx.lib && BFX.ctx.lib.translate && BFX.ctx.lib.translate[p.name]) || p.name);
  box.querySelector('#cc-dying-title').textContent = domName + ' 濒死';
  box.querySelector('#cc-dying-sub').textContent = '当前体力：' + Math.max(0, p.hp | 0) + ' · 是否消耗1点救援次数帮助？';
  // 定位：不遮挡手牌区（敌方卡下方 ~ 手牌上方之间）
  const enemyRect = (() => {
    const others = $$('#arena > .player').filter((n) => n !== node);
    if (!others.length) return null;
    return others.map((n) => n.getBoundingClientRect()).sort((a, b) => a.top - b.top)[0];
  })();
  const h1 = document.getElementById('handcards1');
  const handTop = h1 && h1.getBoundingClientRect().height ? h1.getBoundingClientRect().top : innerHeight * 0.72;
  const H = 112;
  let top = enemyRect ? Math.round(enemyRect.bottom + 10) : Math.round(innerHeight * 0.30);
  top = Math.max(54, Math.min(top, Math.round(handTop - H - 20)));
  if (top < 54) top = 54;
  box.style.setProperty('--cc-dying-top', Math.round(top / (BFX.sc || 1)) + 'px');
  box.classList.remove('dissolve', 'abandon', 'shake-x');
  box.classList.add('on');
  document.body.classList.add('bfx-dying-open');
  // 隐藏原生弹窗与取消控件（保留 DOM 供内核/教程读取）
  dlg.classList.add('bfx-native-dying');
  D.nativeDlg = dlg;
  const ctl = $$('#control .control').find((e) => /取消/.test(e.textContent || ''));
  if (ctl) { ctl.classList.add('bfx-native-dying'); D.nativeCtl = ctl; }
  playDyingSfx();
}

function restoreNativeDying() {
  const D = BFX.dying;
  try {
    if (D.nativeDlg) D.nativeDlg.classList.remove('bfx-native-dying');
    if (D.nativeCtl) D.nativeCtl.classList.remove('bfx-native-dying');
    $$('.bfx-native-dying').forEach((n) => n.classList.remove('bfx-native-dying'));
  } catch (e) {}
  D.nativeDlg = null; D.nativeCtl = null;
}

function closeDyingOverlay(dissolve) {
  const D = BFX.dying;
  const box = document.getElementById('cc-dying');
  D.shown = false;
  if (box) {
    // 保留 .on（display:flex）让淡出/溶解动画真正播放，动画结束后再隐藏
    box.classList.remove('shake-x');
    box.classList.add(dissolve ? 'dissolve' : 'abandon');
    setTimeout(() => box.classList.remove('on', 'dissolve', 'abandon'), 420);
  }
  document.body.classList.remove('bfx-dying-open');
}

function doRescue() {
  const D = BFX.dying;
  const p = D.player, node = D.node;
  if (!p || !D.shown) return;
  if (getRescue() <= 0) {
    const box = document.getElementById('cc-dying');
    if (box) {
      box.classList.remove('shake-x'); void box.offsetWidth; box.classList.add('shake-x');
      setTimeout(() => box && box.classList.remove('shake-x'), 260);
    }
    bfxToast('救援次数不足，无法帮助');
    sfxIllegal(); hapticError();
    return;
  }
  spendRescue();
  D.resolved = true;
  // 恢复体力（内核原生 API：changeHp 会自动移除濒死并结束 _save 流程）
  try {
    if (typeof p.recover === 'function') p.recover(1);
    else { p.hp = Math.max(1, (p.hp | 0) + 1); if (typeof p.update === 'function') p.update(); }
    // 兜底：若已进入求桃失败（hp 可能为负），保证「恢复至少 1 点体力」并立即解除濒死
    if ((p.hp | 0) <= 0) { p.hp = 1; if (typeof p.update === 'function') p.update(); }
  } catch (e) {
    console.warn('[校园杀][反馈] 救援恢复失败', e);
  }
  // 教学关：对手被救回后补一张【攻击】，避免引导流程卡死（外壳逻辑，不影响内核结算）
  try {
    const tut = window.__ccTut;
    const game = BFX.ctx.game;
    if (tut && tut.ctx && game && game.me && typeof game.createCard2 === 'function') {
      const hasSha = $$('#handcards1 .card').some((c) => c.getAttribute('data-card-name') === 'sha');
      if (!hasSha) {
        const c = game.createCard2('sha', 'spade', 7);
        if (typeof game.me.directgain === 'function') game.me.directgain([c]);
      }
    }
  } catch (e) {}
  // 500ms 内：弹窗溶解（保留 .on 播放 bfxDyingOut 380ms）
  const box = document.getElementById('cc-dying');
  if (box) {
    box.classList.add('dissolve');
    setTimeout(() => box.classList.remove('on', 'dissolve', 'abandon'), 420);
  }
  D.shown = false;
  document.body.classList.remove('bfx-dying-open');
  // 先保持原生询问透明并取消它；之后由 updateDying 在濒死队列清空时统一还原，避免任何原生弹窗闪现
  // 立即（及 140ms 后再兜底一次）取消仍在等待的内核濒死询问，否则游戏停在 paused，后续点击手牌无响应
  dismissNativeDying();
  setTimeout(dismissNativeDying, 140);
  // 救援直接改 hp 走的是外壳路径，内核不会自动重算手牌可出状态（缺 .selectable 导致点牌无反应）→ 主动 uncheck/check
  const recheck = () => { try { const g = BFX.ctx && BFX.ctx.game; if (g && typeof g.check === 'function') { if (typeof g.uncheck === 'function') g.uncheck(); g.check(); } } catch (e) {} };
  setTimeout(recheck, 180);
  setTimeout(recheck, 460);
  // 立即执行救活特效（同时 trackPlayers 会补一次 KO 状态解除）
  try { if (node) { setKO(node, false, true); healFxRescueOnly(node, p); } } catch (e) {}
}

function healFxRescueOnly(node, p) {
  // 立即反馈（<500ms）；trackPlayers 因 hp 上升而走 healFx 时会再次缓解 KO（幂等）
  const c = centerOf(node);
  damageNumber(node, '+1', 'heal');
  burst(c.x, c.y, 12, ['#6dffa0', '#b6ffd0', '#fff3c4']);
  node.classList.add('bfx-healglow');
  setTimeout(() => node.classList.remove('bfx-healglow'), 520);
  sfxHeal(true);
  haptic(10);
  bfxToast('已救活 · 恢复 1 点体力');
  // 防止 trackPlayers 再触发一次 healFx 重复播报：标记该角色已达到目标血量
  try { if (BFX.players[p.name]) BFX.players[p.name].hp = p.hp | 0; } catch (e) {}
}

function doAbandon() {
  const D = BFX.dying;
  if (!D.shown) return;
  if (D.key) D.dismissed.add(D.key);
  D.shown = false;
  const box = document.getElementById('cc-dying');
  if (box) {
    // 保留 .on 播放 bfxDyingFade（180ms）后再隐藏
    box.classList.add('abandon');
    setTimeout(() => box.classList.remove('on', 'abandon', 'dissolve'), 220);
  }
  document.body.classList.remove('bfx-dying-open');
  // 放弃：保持 KO，不消耗资源；先保持原生询问透明并关闭它，同回合后续询问由 updateDying 隐藏并自动取消
  setTimeout(dismissNativeDying, 80);
}

/* ============================== 非法点击 ============================== */
function installIllegalCapture() {
  document.addEventListener('click', (e) => {
    if (!BFX) return;
    const card = e.target && e.target.closest ? e.target.closest('#handcards1 .card') : null;
    if (!card) return;
    if (card.classList.contains('bfx-illegal')) return;
    const choose = isChoosingWindow();
    const locked = document.documentElement.classList.contains('cc-tut-lock');
    if ((choose && !card.classList.contains('selectable')) || (locked && !card.classList.contains('cc-tut-allow'))) {
      illegalFeedback(card);
      e.stopPropagation();
      e.preventDefault();
    }
  }, true);
}

function illegalFromTarget(target) {
  if (!BFX || !target || !target.closest) return;
  const card = target.closest('#handcards1 .card, #handcards2 .card');
  if (card) illegalFeedback(card);
  else if (target.closest('.tooltip, .menu, .config')) {}
}

function illegalFeedback(card) {
  if (!card) return;
  try { card.classList.remove('bfx-illegal'); void card.offsetWidth; card.classList.add('bfx-illegal'); } catch (e) {}
  try { card.classList.add('bfx-redflash'); } catch (e) {}
  setTimeout(() => { try { card.classList.remove('bfx-illegal', 'bfx-redflash'); } catch (e) {} }, 215);
  sfxIllegal(); hapticError();
}

/* ============================== 合成音效（WebAudio，零外部素材） ============================== */
function bindAudioUnlock() {
  const unlock = () => { ensureAudio(); };
  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('touchstart', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });
}

function ensureAudio() {
  if (!BFX || BFX.audio) { if (BFX && BFX.audio && BFX.audio.ctx && BFX.audio.ctx.state === 'suspended') { try { BFX.audio.ctx.resume(); } catch (e) {} } return BFX && BFX.audio; }
  try {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    const ac = new C();
    const master = ac.createGain();
    master.gain.value = 0.55;
    master.connect(ac.destination);
    BFX.audio = { ctx: ac, master: master, noiseBuf: null };
    if (ac.state === 'suspended') { try { ac.resume(); } catch (e) {} }
  } catch (e) { BFX.audio = null; }
  return BFX.audio;
}
function audioReady() {
  if (!BFX || BFX.muted) return null;
  const a = BFX.audio || ensureAudio();
  if (!a || !a.ctx) return null;
  if (a.ctx.state === 'suspended') { try { a.ctx.resume(); } catch (e) {} }
  return a;
}
function noiseBufOf(a) {
  if (a.noiseBuf) return a.noiseBuf;
  const len = Math.floor(a.ctx.sampleRate * 0.25);
  const buf = a.ctx.createBuffer(1, len, a.ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  a.noiseBuf = buf; return buf;
}
function playTone(freq, dur, type, gain, when, slideTo) {
  const a = audioReady(); if (!a) return;
  try {
    const t = a.ctx.currentTime + (when || 0);
    const o = a.ctx.createOscillator(); const g = a.ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(Math.max(20, freq), t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + Math.min(0.012, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.master);
    o.start(t); o.stop(t + dur + 0.02);
  } catch (e) {}
}
function playNoise(dur, gain, filterType, freq, q, when) {
  const a = audioReady(); if (!a) return;
  try {
    const t = a.ctx.currentTime + (when || 0);
    const src = a.ctx.createBufferSource(); src.buffer = noiseBufOf(a);
    const f = a.ctx.createBiquadFilter(); f.type = filterType || 'bandpass'; f.frequency.value = freq || 1200; f.Q.value = q || 0.8;
    const g = a.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(a.master);
    src.start(t); src.stop(t + dur + 0.02);
  } catch (e) {}
}

function sfxDraw() {
  const r = 1 + (Math.random() * 0.08 - 0.04); // 音高 ±4% 随机
  playNoise(0.085, 0.16, 'bandpass', 2100 * r, 0.9);
  playNoise(0.045, 0.09, 'highpass', 3200 * r, 0.6, 0.035);
}
function sfxPlay() {
  playNoise(0.055, 0.2, 'lowpass', 620, 0.7);
  playTone(165, 0.085, 'triangle', 0.18, 0, 110);
}
function sfxHit(dmg) {
  const base = clamp(250 - dmg * 34, 78, 250);
  playNoise(0.05, 0.22, 'lowpass', 900, 0.8);
  playTone(base, 0.14, 'sine', 0.3, 0, base * 0.42);
  playTone(base * 0.5, 0.16, 'triangle', 0.16, 0.01, base * 0.28);
}
function sfxCrit(dmg) {
  sfxHit(dmg);
  playTone(58, 0.2, 'sine', 0.34, 0.01, 34);
  playNoise(0.09, 0.2, 'highpass', 3000, 0.7, 0.02);
  playTone(1280, 0.07, 'square', 0.06, 0.01, 860);
}
function sfxBlock() {
  playTone(880, 0.09, 'square', 0.11, 0, 1320);
  playNoise(0.1, 0.2, 'highpass', 2600, 0.9, 0.005);
  playTone(420, 0.12, 'triangle', 0.08, 0.01, 300);
}
function sfxIllegal() {
  playTone(92, 0.14, 'square', 0.16, 0, 74);
  playNoise(0.05, 0.08, 'lowpass', 420, 0.7);
}
function sfxHeal(big) {
  const notes = big ? [523.25, 659.25, 783.99, 1046.5] : [523.25, 659.25, 783.99];
  notes.forEach((f, i) => playTone(f, 0.16, 'sine', 0.16, i * 0.06));
  playNoise(0.18, 0.06, 'highpass', 3600, 0.6, 0.02);
}
function playDyingSfx() {
  playTone(220, 0.22, 'sawtooth', 0.12, 0, 110);
  playTone(110, 0.34, 'triangle', 0.16, 0.06, 70);
  playNoise(0.22, 0.1, 'lowpass', 500, 0.8, 0.02);
}
function sfxWin() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => { playTone(f, 0.2, 'triangle', 0.2, i * 0.13); playTone(f / 2, 0.2, 'sine', 0.1, i * 0.13); }); }
function sfxLose() { [392, 329.63, 261.63, 196].forEach((f, i) => playTone(f, 0.26, 'triangle', 0.18, i * 0.16)); }
function hapticError() { haptic([22, 30, 22]); }

function installOverHook() {
  if (!BFX || BFX.overHook) return;
  const lib = BFX.ctx && BFX.ctx.lib;
  if (!lib || !Array.isArray(lib.onover)) return;
  BFX.overHook = true;
  lib.onover.push(function (result) {
    try {
      setTimeout(() => { if (result) sfxWin(); else sfxLose(); }, 320);
    } catch (e) {}
  });
}

/* ============================== 自检快照（供自动化断言） ============================== */
function snapshot() {
  if (!BFX) return null;
  const box = document.getElementById('cc-dying');
  const banner = document.getElementById('cc-tut-banner');
  const turn = document.getElementById('cc-turnbar');
  const hud = document.getElementById('cc-hud');
  const ar = document.getElementById('arena');
  return {
    err: BFX.lastTickErr || '',
    muted: BFX.muted,
    rescue: getRescue(),
    hand: BFX.handLayoutInfo || null,
    handCount: handCards().length,
    handScroll: !!document.querySelector('#handcards1.cc-hand-scroll'),
    choosing: !!(document.querySelector('#handcards1 .handcards.bfx-choosing')),
    ko: $$('#arena > .player.bfx-ko').length,
    dying: { shown: !!(box && box.classList.contains('on')), title: box ? (box.querySelector('#cc-dying-title') || {}).textContent : '', sub: box ? (box.querySelector('#cc-dying-sub') || {}).textContent : '', top: box ? box.getBoundingClientRect().top : 0, bottom: box ? box.getBoundingClientRect().bottom : 0, dismissCount: BFX.dying.dismissed.size },
    banner: banner ? { h: Math.round(banner.getBoundingClientRect().height), w: Math.round(banner.getBoundingClientRect().width), bottom: Math.round(banner.getBoundingClientRect().bottom), scrollW: banner.scrollWidth, clientW: banner.clientWidth, text: banner.innerText } : null,
    turnbar: turn ? { h: Math.round(turn.getBoundingClientRect().height), bottom: Math.round(turn.getBoundingClientRect().bottom), fill: turn.querySelector('.fill') ? turn.querySelector('.fill').style.background : '' } : null,
    hud: hud ? { h: Math.round(hud.getBoundingClientRect().height), text: hud.innerText.replace(/\s+/g, ' ').trim(), env: !!hud.querySelector('.bfx-env') } : null,
    badge: (() => { const b = document.getElementById('cc-handbadge'); return b ? { on: b.classList.contains('on'), text: b.textContent } : null; })(),
    bannerOverlapHand: (() => {
      if (!banner || !document.getElementById('handcards1')) return false;
      return banner.getBoundingClientRect().bottom > document.getElementById('handcards1').getBoundingClientRect().top;
    })(),
    dyingOverlapHand: (() => {
      if (!box || !box.classList.contains('on') || !document.getElementById('handcards1')) return false;
      return box.getBoundingClientRect().bottom > document.getElementById('handcards1').getBoundingClientRect().top - 4;
    })(),
    arenaShake: ar ? ar.className : ''
  };
}
