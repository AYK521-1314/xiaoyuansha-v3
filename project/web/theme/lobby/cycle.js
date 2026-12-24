/* ============================================================
 * 校园杀 v3.0 · 本地周期系统 cycle.js（构建 #46）
 * 赛季 / 排位周结算 / 活动轮换 / 抵价券 / 本地时间调度
 * ------------------------------------------------------------
 * 架构要点：
 *   · 全局只保留 4 个核心时间戳（anchors）：
 *       current_season_id / season_start_ts / last_settle_ts / last_claim_reset_day
 *   · 不做后台常驻轮询；启动 / 切前台 / 回到页面时统一走 settle(reason)
 *     一次性补算离线期间的跨天、跨周、跨赛季、活动开始/结束与券到期
 *   · 时间回退保护：当前设备时间明显早于 last_settle_ts → 锁定并暂停结算
 *   · 所有周期配置来自 assets/cycle-config.json（可热更，不改代码）
 *   · 抵价券发放/消耗/过期全部写本地流水；邮件统一承载发券与结算账单
 * ============================================================ */
(function () {
  'use strict';
  window.CC = window.CC || {};
  var DAY = 86400000;
  var SK = 'cc_cycle_v1';

  /* ---------- 配置（与 assets/cycle-config.json 保持一致；JSON 覆盖） ---------- */
  var DEFAULTS = {
    version: 1,
    time: { rollbackToleranceMs: 300000, maxOfflineCatchupDays: 45 },
    season: {
      firstId: 'S1', namePattern: 'S{idx} · 校园赛季', periodDays: 30,
      inherit: { mode: 'soft', keepRatio: 0.3, maxKeepTier: 3 },
      tiers: [
        { k: 'kj', name: '课间', need: 0, rewards: [] },
        { k: 'dkj', name: '大课间', need: 40, rewards: [{ type: 'voucher', amount: 150 }, { type: 'coupon', face: 300, min: 800, days: 14 }] },
        { k: 'yk', name: '月考', need: 100, rewards: [{ type: 'ticket', amount: 120 }, { type: 'coupon', face: 400, min: 1000, days: 14 }] },
        { k: 'qz', name: '期中考', need: 180, rewards: [{ type: 'voucher', amount: 300 }, { type: 'coupon', face: 600, min: 1500, days: 14 }] },
        { k: 'qm', name: '期末考', need: 280, rewards: [{ type: 'voucher', amount: 500 }, { type: 'coupon', face: 800, min: 2000, days: 14 }] },
        { k: 'xb', name: '学霸', need: 420, rewards: [{ type: 'voucher', amount: 800 }, { type: 'coupon', face: 1200, min: 2500, days: 21 }] },
        { k: 'zy', name: '状元', need: 600, rewards: [{ type: 'voucher', amount: 1500 }, { type: 'coupon', face: 1888, min: 2000, days: 30 }, { type: 'spiritShardS', amount: 50 }] }
      ],
      seasonRewards: [
        { tier: 0, rewards: [] },
        { tier: 1, rewards: [{ type: 'ticket', amount: 100 }, { type: 'coupon', face: 300, min: 800, days: 7 }] },
        { tier: 2, rewards: [{ type: 'voucher', amount: 150 }, { type: 'coupon', face: 400, min: 1000, days: 7 }] },
        { tier: 3, rewards: [{ type: 'voucher', amount: 250 }, { type: 'coupon', face: 600, min: 1500, days: 7 }] },
        { tier: 4, rewards: [{ type: 'voucher', amount: 400 }, { type: 'coupon', face: 800, min: 2000, days: 7 }] },
        { tier: 5, rewards: [{ type: 'voucher', amount: 700 }, { type: 'coupon', face: 1200, min: 2500, days: 7 }] },
        { tier: 6, rewards: [{ type: 'voucher', amount: 1200 }, { type: 'coupon', face: 1888, min: 2000, days: 7 }, { type: 'spiritShardS', amount: 60 }] }
      ],
      limited: { label: '赛季限定获取', heroes: ['baix', 'shuj'], spirits: ['qin', 'cat', 'shu'] }
    },
    rank: {
      points: { win: 12, lose: 3, firstWin: 5 },
      weekly: {
        resetWeekday: 1, resetHour: 0,
        rewards: [
          { minPoints: 1, label: '参与奖', title: '', rewards: [{ type: 'credit', amount: 100 }] },
          { minPoints: 24, label: '勤学奖', title: '勤学之星', rewards: [{ type: 'ticket', amount: 120 }, { type: 'coupon', face: 300, min: 800, days: 14 }] },
          { minPoints: 60, label: '上榜奖', title: '排位周榜·前列', rewards: [{ type: 'voucher', amount: 200 }, { type: 'coupon', face: 600, min: 1500, days: 14 }] },
          { minPoints: 120, label: '周冠军', title: '周冠军', rewards: [{ type: 'voucher', amount: 400 }, { type: 'coupon', face: 1200, min: 2000, days: 21 }] }
        ]
      },
      s1FirstPve: { label: 'S1 首通限定', rewards: [{ type: 'coupon', face: 500, min: 1200, days: 30, note: 'S1 首赛季 · PVE 首通限定' }] }
    },
    coupon: {
      dailyUseLimit: 2, maxPerOrder: 1, stack: false, carryOver: false,
      whitelist: ['shop', 'recruit'], blocklist: ['pack', 'month', 'privilege', 'flash'],
      expireWarnDays: 2,
      dailyRebate: { threshold: 200, baseFace: 200, min: 500, days: 7 },
      rechargeGift: [
        { tierAmount: 60, face: 60, min: 200, days: 7 },
        { tierAmount: 300, face: 300, min: 600, days: 10 },
        { tierAmount: 680, face: 600, min: 1200, days: 10 },
        { tierAmount: 1280, face: 1200, min: 2000, days: 14 },
        { tierAmount: 3280, face: 2000, min: 3000, days: 14 },
        { tierAmount: 6480, face: 3000, min: 4000, days: 21 }
      ],
      streakMultipliers: [{ days: 1, mul: 1 }, { days: 2, mul: 1.2 }, { days: 4, mul: 1.5 }, { days: 7, mul: 2 }],
      pullMilestones: [{ count: 20, face: 200, min: 500, days: 14 }, { count: 50, face: 500, min: 1200, days: 14 }, { count: 100, face: 1000, min: 2000, days: 21 }]
    },
    activity_schedule: [
      {
        id: 's1_preheat', name: 'S1 开学预热 · 签到', desc: '每日登录领取预热奖励，第 5 日赠 S1 限定抵价券', type: 'sign',
        window: { type: 'season_day', from: 0, to: 6 },
        days: [
          { rewards: [{ type: 'ticket', amount: 80 }] }, { rewards: [{ type: 'credit', amount: 120 }] },
          { rewards: [{ type: 'coupon', face: 200, min: 500, days: 10, note: 'S1 预热签到' }] }, { rewards: [{ type: 'voucher', amount: 100 }] },
          { rewards: [{ type: 'coupon', face: 500, min: 1200, days: 14, note: 'S1 预热签到·第5日' }, { type: 'spiritShardB', amount: 20 }] },
          { rewards: [{ type: 'ticket', amount: 100 }] },
          { rewards: [{ type: 'voucher', amount: 150 }, { type: 'coupon', face: 600, min: 1500, days: 14, note: 'S1 预热签到·全勤' }] }
        ],
        onEnd: 'mail', endRewards: [{ type: 'credit', amount: 60 }]
      },
      {
        id: 'weekly_rank_push', name: '每周排位加练', desc: '每周一轮换开放：完成对局 / 排位胜场 / 学分消耗任务领取抵价券', type: 'task',
        window: { type: 'weekly', weekday: 1, durationDays: 7 },
        tasks: [
          { id: 'battle3', name: '完成 3 场对局', metric: 'battles', need: 3, rewards: [{ type: 'credit', amount: 100 }] },
          { id: 'rankwin2', name: '排位获胜 2 场', metric: 'rankWins', need: 2, rewards: [{ type: 'coupon', face: 300, min: 800, days: 14, note: '排位加练任务' }] },
          { id: 'spend200', name: '消耗 200 学分（学灵商店 / 工坊 / 合成）', metric: 'spendCredit', need: 200, rewards: [{ type: 'ticket', amount: 60 }] }
        ],
        onEnd: 'mail', endRewards: [{ type: 'credit', amount: 50 }]
      },
      {
        id: 'weekend_sign', name: '周末加餐 · 签到', desc: '每周五至周日开放，连续 3 日签到领券', type: 'sign',
        window: { type: 'weekly', weekday: 5, durationDays: 3 },
        days: [
          { rewards: [{ type: 'ticket', amount: 80 }] },
          { rewards: [{ type: 'coupon', face: 300, min: 800, days: 14, note: '周末加餐签到' }] },
          { rewards: [{ type: 'credit', amount: 150 }, { type: 'voucher', amount: 80 }] }
        ],
        onEnd: 'expire'
      },
      {
        id: 'pve_return_mid', name: '限时挑战 · 期中统考返场', desc: '每 14 天轮换 7 天，通关 PVE 1 次领抵价券与学能卡', type: 'pve',
        window: { type: 'cycle', cycleDays: 14, phase: 6, durationDays: 7 }, stage: '期中统考', metric: 'pve', need: 1,
        rewards: [{ type: 'coupon', face: 500, min: 1200, days: 14, note: '限时挑战返场' }, { type: 'stoneR', amount: 3 }],
        onEnd: 'expire'
      },
      {
        id: 'pve_return_final', name: '限时挑战 · 期末统考返场', desc: '每赛季第 20~27 天开放，通关 PVE 1 次领大额抵价券', type: 'pve',
        window: { type: 'season_day', from: 20, to: 27 }, stage: '期末统考', metric: 'pve', need: 1,
        rewards: [{ type: 'coupon', face: 800, min: 2000, days: 14, note: '限时挑战·期末返场' }, { type: 'stoneL', amount: 2 }],
        onEnd: 'mail', endRewards: [{ type: 'coupon', face: 300, min: 800, days: 10, note: '限时挑战补发' }]
      }
    ]
  };
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function merge(dst, src) {
    if (!src || typeof src !== 'object') return dst;
    Object.keys(src).forEach(function (k) {
      var v = src[k];
      if (v && typeof v === 'object' && !Array.isArray(v) && dst[k] && typeof dst[k] === 'object' && !Array.isArray(dst[k])) merge(dst[k], v);
      else dst[k] = v;
    });
    return dst;
  }
  window.CYCLE_CONFIG = merge(clone(DEFAULTS), {});
  function cfg() { return window.CYCLE_CONFIG; }

  /* ---------- 小工具 ---------- */
  function L3() { return window.__LV3; }
  function esc(x) { var u = L3() && L3().ui; return u ? u.esc(x) : String(x == null ? '' : x); }
  function fmt(ts) {
    var d = new Date(ts); var p = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function fmtDate(ts) { return fmt(ts).slice(0, 10); }
  function dateKey(ts) { return fmtDate(ts == null ? now() : ts); }
  function startOfDay(ts) { var d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function dayDiff(aKey, bKey) { var a = new Date(aKey + 'T00:00:00'), b = new Date(bKey + 'T00:00:00'); return Math.round((b - a) / DAY); }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function fmtLeft(ms) {
    if (ms <= 0) return '已结束';
    var s = Math.floor(ms / 1000), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60;
    if (d >= 1) return d + '天' + h + '小时';
    return pad2(h) + ':' + pad2(m) + ':' + pad2(sec);
  }
  var CN = { voucher: '奖学金', ticket: '学券', credit: '学分', star: '学星', chalk: '粉笔', coupon: '抵价券', stoneC: '学能卡·小', stoneR: '学能卡·中', stoneL: '学能卡·大', spiritShardA: '学灵碎片·A', spiritShardB: '学灵碎片·B', spiritShardS: '学灵碎片·S', invokeTicket: '招新报名表', evoStone: '升学推荐信', transmute: '跳级申请表' };
  function rname(k) { return CN[k] || k; }
  function rwText(r) { return r.type === 'coupon' ? '抵价券(满' + r.min + '减' + r.face + '·' + (r.days || 14) + '天)' : rname(r.type) + '×' + r.amount; }
  /* v15：奖励缩略图（活动中心大物品图 + 任务奖励缩略图） */
  function rwImg(r) {
    var m = { ticket: 'item_xuequan.webp', credit: 'item_xuefen.webp', voucher: 'item_jiangxuejin.webp', chalk: 'item_rename_card.webp', star: 'item_xuexing.webp', coupon: 'item_dijiaquan.webp', spiritShardB: 'item_spirit_shard_b.webp', spiritShardS: 'item_spirit_shard_s.webp', spiritShard: 'item_spirit_shard_s.webp', recruitcard: 'item_draw_ticket.webp', invokeTicket: 'item_draw_ticket.webp', giftpack: 'item_gift_box_1.webp', pickD: 'item_draw_ticket.webp', pickS: 'item_draw_ticket.webp', pickA: 'item_draw_ticket.webp', pickB: 'item_draw_ticket.webp', renamecard: 'item_rename_card.webp', mark: 'item_exclusive_mark.webp', stoneL: 'item_xueneng_l.webp', xueneng: 'item_xueneng_m.webp' };
    return 'assets/ui_visual/items/' + (m[r.type] || 'item_gift_box_1.webp');
  }
  function rwThumb(r) {
    var tag = r.type === 'coupon' ? ('满' + r.min + '减' + r.face) : ('×' + r.amount);
    return '<span class="cy-rw" title="' + esc(rwText(r)) + '"><img src="' + rwImg(r) + '" alt=""><b>' + esc(tag) + '</b></span>';
  }
  function money(k) { var u = L3() && L3().ui; return u ? u.money(k) : ''; }
  function icon(n) { var u = L3() && L3().ui; return u ? u.svg(n) : ''; }

  /* ---------- 状态 ---------- */
  function defState() {
    return {
      version: 1,
      anchors: { current_season_id: '', season_start_ts: 0, last_settle_ts: 0, last_claim_reset_day: '' },
      firstLaunchAt: 0,
      seasons: {}, archive: [], lastWeekKey: '',
      coupons: [], couponSeq: 0, couponLog: [],
      streak: { days: 0, lastDate: '', best: 0 },
      daily: { date: '', spendCredit: 0, couponUsed: 0, rebateSent: false, rankFirstWin: false, signIn: {} },
      metrics: {}, acts: {}, granted: {}, titles: [],
      log: [], debug: { offsetMs: 0 }, rollback: { locked: false, at: 0, clock: 0 }, pendingMails: []
    };
  }
  function loadState() {
    try {
      var raw = localStorage.getItem(SK); if (raw) {
        var s = JSON.parse(raw); var d = defState();
        Object.keys(d).forEach(function (k) { if (s[k] === undefined || s[k] === null) s[k] = d[k]; });
        if (!s.anchors) s.anchors = d.anchors;
        if (!s.rollback) s.rollback = d.rollback;
        if (!s.debug) s.debug = d.debug;
        return s;
      }
    } catch (e) {}
    return defState();
  }
  function saveState(s) { try { localStorage.setItem(SK, JSON.stringify(s)); } catch (e) {} }
  function now() { var s = loadState(); return Date.now() + ((s.debug && s.debug.offsetMs) || 0); }
  function realNow() { return Date.now(); }
  function freshDaily(dk) { return { date: dk, spendCredit: 0, couponUsed: 0, rebateSent: false, rankFirstWin: false, signIn: {} }; }
  function pushLog(s, text) {
    s.log = s.log || [];
    s.log.push({ at: now(), text: String(text) });
    if (s.log.length > 40) s.log = s.log.slice(-40);
  }

  /* ---------- 赛季 / 周 时间与段位 ---------- */
  function tiers() { return cfg().season.tiers || []; }
  function tierIdxOf(points) { var ts = tiers(); var idx = 0; for (var i = 0; i < ts.length; i++) { if ((points || 0) >= ts[i].need) idx = i; else break; } return idx; }
  function tierOf(points) { return tiers()[tierIdxOf(points)] || { name: '课间', need: 0 }; }
  function seasonRewardsFor(idx) {
    var arr = cfg().season.seasonRewards || []; var best = null;
    arr.forEach(function (x) { if (x.tier <= idx && (!best || x.tier > best.tier)) best = x; });
    return best ? best.rewards || [] : [];
  }
  function weekStartMs(ts) {
    var hour = (cfg().rank.weekly.resetHour || 0);
    var d = new Date(ts); var dow = (d.getDay() + 6) % 7;
    var s = new Date(d.getFullYear(), d.getMonth(), d.getDate() - dow, hour, 0, 0, 0);
    var ms = s.getTime();
    if (ms > ts) ms -= 7 * DAY;
    return ms;
  }
  function weekEndMs(ts) { return weekStartMs(ts) + 7 * DAY; }
  function weekKey(ts) { return dateKey(weekStartMs(ts == null ? now() : ts)); }
  function recAt(s, t) {
    var rec = s.seasons[s.anchors.current_season_id];
    return rec || null;
  }
  /* 按时间点找赛季档案：跨赛季结算周账单时，上周应归属当时的赛季 */
  function recAtTime(s, t) {
    var keys = Object.keys(s.seasons || {});
    for (var i = 0; i < keys.length; i++) {
      var r = s.seasons[keys[i]];
      if (r && t >= r.startAt && t < (r.endAt || Infinity)) return r;
    }
    return recAt(s, t);
  }
  function seasonInfo(ts) {
    var s = loadState(); var t = ts == null ? now() : ts; var rec = recAt(s, t) || ensureSeasonFor(s, s.anchors.season_start_ts || t);
    var ti = Math.min(rec.tierIdx || 0, tiers().length - 1);
    var tier = tiers()[ti] || tiers()[0]; var next = tiers()[ti + 1] || null;
    return {
      id: rec.id, name: rec.name, idx: rec.idx, state: rec.state || 'active', startAt: rec.startAt, endAt: rec.endAt,
      remainMs: Math.max(0, rec.endAt - t), remainDays: Math.max(0, Math.ceil((rec.endAt - t) / DAY)),
      points: rec.points || 0, peakPoints: rec.peakPoints || 0, tier: tier, tierIdx: ti, next: next,
      bestTierIdx: rec.bestTierIdx || 0, bestTier: tiers()[rec.bestTierIdx || 0] || tiers()[0],
      progress: next ? Math.min(1, Math.max(0, ((rec.points || 0) - tier.need) / Math.max(1, next.need - tier.need))) : 1
    };
  }
  function weeklyInfo(ts) {
    var s = loadState(); var t = ts == null ? now() : ts; var rec = recAt(s, t); var wk = (rec && rec.weekly) || { key: weekKey(t), points: 0, wins: 0, battles: 0, best: 0 };
    var start = weekStartMs(t), end = weekEndMs(t);
    return {
      key: weekKey(t), startAt: start, endAt: end, remainMs: Math.max(0, end - t),
      points: wk.points || 0, wins: wk.wins || 0, battles: wk.battles || 0, best: (rec && rec.weekly && rec.weekly.best) || 0,
      history: ((rec && rec.history) || []).filter(function (x) { return x.type === 'week'; }),
      rewards: cfg().rank.weekly.rewards || []
    };
  }
  function weeklyRecFor(s) { var rec = recAt(s, now()); if (!rec) return null; if (!rec.weekly) rec.weekly = { key: weekKey(now()), points: 0, wins: 0, battles: 0, best: 0 }; return rec.weekly; }
  function weeklyRewardsFor(points) {
    var arr = cfg().rank.weekly.rewards || []; var best = null;
    arr.forEach(function (x) { if ((points || 0) >= x.minPoints && (!best || x.minPoints > best.minPoints)) best = x; });
    return best || { label: '未参与', title: '', rewards: [] };
  }
  function streakMul(days) {
    var arr = (cfg().coupon.streakMultipliers || []).slice().sort(function (a, b) { return a.days - b.days; });
    var m = 1; arr.forEach(function (x) { if ((days || 1) >= x.days) m = x.mul; });
    return m;
  }
  function ensureSeasonFor(s, t) {
    var c = cfg(); var sid = s.anchors.current_season_id || c.season.firstId || 'S1';
    if (!s.seasons[sid]) {
      var start = s.anchors.season_start_ts || t;
      s.seasons[sid] = {
        id: sid, idx: parseInt(String(sid).replace(/\D/g, ''), 10) || 1, name: (c.season.namePattern || 'S{idx} · 校园赛季').replace('{idx}', parseInt(String(sid).replace(/\D/g, ''), 10) || 1),
        startAt: start, endAt: start + (c.season.periodDays || 30) * DAY, state: 'active', settled: false,
        points: 0, peakPoints: 0, tierIdx: 0, bestTierIdx: 0, tierReached: { 0: true }, wins: 0, battles: 0,
        weekly: { key: weekKey(t), points: 0, wins: 0, battles: 0, best: 0 }, history: []
      };
      s.anchors.season_start_ts = start; s.anchors.current_season_id = sid;
    }
    return s.seasons[sid];
  }

  /* ---------- 邮件 / 奖励 / 抵价券 ---------- */
  function queueMail(s, m) {
    m = Object.assign({ attachments: [], readAt: null, claimedAt: null, expiresAt: 0, deletedAt: null, ts: now() }, m);
    var L = L3();
    if (L && L.load) {
      try {
        var lob = L.load();
        if (lob.mails.some(function (x) { return x.id === m.id; })) return false;
        if (L.addMail) L.addMail(m);
        else { lob.mails.push(m); L.save(lob); }
        return true;
      } catch (e) { return false; }
    }
    s.pendingMails = s.pendingMails || []; s.pendingMails.push(m); return true;
  }
  function flushMails(s) {
    if (!s.pendingMails || !s.pendingMails.length) return;
    var L = L3(); if (!L || !L.addMail) return;
    var left = [];
    s.pendingMails.forEach(function (m) {
      try {
        var lob = L.load();
        if (!lob.mails.some(function (x) { return x.id === m.id; })) L.addMail(m);
      } catch (e) { left.push(m); }
    });
    s.pendingMails = left;
  }
  function _issue(s, o) {
    var t = now();
    var exp = o.exp || (t + (o.days || 14) * DAY);
    var season = o.season !== undefined ? o.season : ((cfg().coupon.carryOver) ? null : (s.anchors.current_season_id || 'S1'));
    s.couponSeq = (s.couponSeq || 0) + 1;
    var cp = { id: 'cp' + s.couponSeq + '_' + String(t % 100000), face: o.face || 0, min: o.min || 0, exp: exp, season: season, src: o.src || '系统发放', note: o.note || '', at: t, warned: false };
    s.coupons.push(cp);
    s.couponLog.push({ t: t, kind: 'issue', id: cp.id, face: cp.face, min: cp.min, src: cp.src, note: cp.note });
    if (s.couponLog.length > 200) s.couponLog = s.couponLog.slice(-200);
    return cp;
  }
  function issueCoupon(o) { var s = loadState(); if (s.rollback.locked) return null; var cp = _issue(s, o); saveState(s); return cp; }
  function grantList(s, rewards, src, t) {
    var out = [];
    (rewards || []).forEach(function (r) {
      if (!r) return;
      if (r.type === 'coupon') { _issue(s, { face: r.face, min: r.min, days: r.days || 14, src: src, note: r.note || '', exp: r.exp }); out.push('抵价券(满' + r.min + '减' + r.face + ')'); }
      else { try { if (L3() && L3().grant) L3().grant(r.type, r.amount, { source: src }); } catch (e) {} out.push(rname(r.type) + '×' + r.amount); }
    });
    return out;
  }
  function buildAtt(rewards, srcPrefix, extra) {
    return (rewards || []).map(function (r) {
      if (r.type === 'coupon') {
        var a = { type: 'coupon', amount: 1, face: r.face, min: r.min || 0, note: [r.note || '', srcPrefix || ''].filter(Boolean).join(' · ') };
        if (r.exp) a.exp = r.exp; else a.days = r.days || 14;
        return a;
      }
      return { type: r.type, amount: r.amount };
    });
  }
  function bumpMetric(s, k, n, t) {
    if (!n) return;
    var dk = dateKey(t || now());
    var m = s.metrics[dk] || (s.metrics[dk] = { battles: 0, rankWins: 0, spendCredit: 0, pve: 0 });
    m[k] = (m[k] || 0) + n;
  }
  function sumMetric(s, k, startAt, endAt) {
    var total = 0; var keys = Object.keys(s.metrics || {});
    keys.forEach(function (dk) {
      var ds = new Date(dk + 'T00:00:00').getTime();
      if (ds >= startOfDay(startAt) && ds <= startOfDay(endAt)) total += (s.metrics[dk][k] || 0);
    });
    return total;
  }

  /* ---------- 活动窗口 ---------- */
  function windowOf(def, t, seasonStart) {
    var w = def.window || {};
    if (w.type === 'season_day') {
      var st0 = seasonStart + (w.from || 0) * DAY;
      var en0 = seasonStart + ((w.to != null ? w.to : 29) + 1) * DAY - 1;
      return { start: st0, end: en0 };
    }
    if (w.type === 'weekly') {
      var wd = w.weekday || 1, dur = (w.durationDays || 7) * DAY;
      var base = weekStartMs(t);
      var off = ((wd - 1) + 7) % 7;
      var st1 = base + off * DAY;
      if (t >= st1 + dur) st1 += 7 * DAY;
      return { start: st1, end: st1 + dur - 1 };
    }
    if (w.type === 'cycle') {
      var period = (w.cycleDays || 14) * DAY, dur2 = (w.durationDays || 7) * DAY;
      var base2 = seasonStart + (w.phase || 0) * DAY;
      var k = Math.floor((t - base2) / period);
      var st2 = base2 + k * period;
      if (st2 > t) st2 -= period;
      if (t >= st2 + dur2) st2 += period;
      return { start: st2, end: st2 + dur2 - 1 };
    }
    if (w.type === 'absolute') {
      var abs = Date.parse(w.from), abe = Date.parse(w.to);
      return { start: abs, end: abe };
    }
    return { start: t, end: t + DAY };
  }
  function dynName(nm, sid) { sid = sid || (loadState().anchors.current_season_id || 'S1'); return String(nm || '').replace(/^S1(?=[\s·])/, sid); }
  function instancesAt(s, t) {
    var c = cfg(); var rec = recAt(s, t); var seasonStart = (rec && rec.startAt) || s.anchors.season_start_ts || t;
    var out = [];
    (c.activity_schedule || []).forEach(function (def) {
      var win = windowOf(def, t, seasonStart);
      var state = t < win.start ? 'upcoming' : (t <= win.end ? 'active' : 'ended');
      out.push({ def: def, id: def.id, name: dynName(def.name, rec && rec.id), startAt: win.start, endAt: win.end, key: def.id + '@' + win.start, state: state, type: def.type });
    });
    return out;
  }
  function activeInstances(t) { var s = loadState(); return instancesAt(s, (t == null ? now() : t)).filter(function (x) { return x.state === 'active'; }); }
  function findDef(id) { var r = null; (cfg().activity_schedule || []).forEach(function (d) { if (d.id === id) r = d; }); return r; }
  function ensureAct(s, inst) {
    if (!s.acts[inst.key]) s.acts[inst.key] = { id: inst.id, key: inst.key, startAt: inst.startAt, endAt: inst.endAt, signDays: [], lastSignDate: '', claimed: {}, finalized: false };
    return s.acts[inst.key];
  }

  /* ---------- 统一结算入口 settle ---------- */
  var _settling = false;
  function settle(reason) {
    if (_settling) return null;
    _settling = true;
    try { return doSettle(reason || 'manual'); }
    catch (e) { try { console.warn('[cycle] settle error', e); } catch (x) {} return null; }
    finally { _settling = false; }
  }
  function doSettle(reason) {
    var s = loadState(); var t = now(); var c = cfg();
    var rep = { reason: reason, at: t, steps: [], rollback: false, unlocked: false, seasonChanged: false, weekSettled: [], actsStarted: [], actsEnded: [], couponsExpired: 0 };
    var last = s.anchors.last_settle_ts || 0;
    /* P0 离线上限截断：last_settle_ts 距今超过 maxOfflineCatchupDays 时，
       只按上限窗口补算，超出窗口的历史 metrics 一律截断，防止调表把累计拉爆 */
    var capDays = c.time.maxOfflineCatchupDays || 45;
    if (last) {
      var offlineDays = Math.floor((t - last) / DAY);
      if (offlineDays > capDays) {
        var cutTs = t - capDays * DAY; var cutKey = dateKey(cutTs); var trimmed = 0;
        Object.keys(s.metrics || {}).forEach(function (dk) { if (dk < cutKey) { delete s.metrics[dk]; trimmed++; } });
        s.daily = freshDaily(dateKey(t));
        s.streak = { days: 1, lastDate: dateKey(t), best: s.streak && s.streak.best || 1 };
        s.anchors.last_settle_ts = t - capDays * DAY;
        rep.offlineDays = offlineDays; rep.truncated = true;
        rep.steps.push('离线 ' + offlineDays + ' 天，超过 ' + capDays + ' 天上限：历史累计已截断（streak 重置，仅按上限窗口补算）');
        pushLog(s, '离线截断：' + offlineDays + ' 天 → 按上限 ' + capDays + ' 天补算，裁剪 ' + trimmed + ' 天 metrics');
      }
    }
    if (last && t < last - (c.time.rollbackToleranceMs || 300000)) {
      if (!s.rollback.locked) { s.rollback = { locked: true, at: t, clock: t }; pushLog(s, '时间回退保护：检测到系统时间早于上次结算，暂停全部周期结算'); }
      saveState(s); renderRollbackBanner(); return repLocked(rep);
    }
    if (s.rollback.locked) { s.rollback = { locked: false, at: 0, clock: 0 }; rep.unlocked = true; pushLog(s, '系统时间恢复，解除时间回退锁定并恢复结算'); try { renderRollbackBanner(false); } catch (e) {} }
    try { if (!s.rollback.locked && document.getElementById('cyRollback')) renderRollbackBanner(false); } catch (e) {}
    if (!s.daily.date) { s.daily = freshDaily(dateKey(t)); if (!s.streak.lastDate) s.streak = { days: 1, lastDate: dateKey(t), best: 1 }; }
    if (s.daily.date !== dateKey(t)) settleDay(s, t, rep);
    settleWeeks(s, t, rep);
    settleSeasons(s, t, rep);
    settleActivities(s, t, rep);
    settleCoupons(s, t, rep);
    // 指标裁剪：保留最近 60 天
    var mk = Object.keys(s.metrics).sort(); if (mk.length > 60) mk.slice(0, mk.length - 60).forEach(function (k) { delete s.metrics[k]; });
    // 活动实例裁剪：保留最近 24 个
    var ak = Object.keys(s.acts); if (ak.length > 24) { ak.sort(function (a, b) { return s.acts[a].endAt - s.acts[b].endAt; }); ak.slice(0, ak.length - 24).forEach(function (k) { delete s.acts[k]; }); }
    flushMails(s);
    s.anchors.last_settle_ts = t;
    rep.season = s.anchors.current_season_id;
    pushLog(s, (reason || 'settle') + '：' + (rep.steps.join('；') || '无跨周期事件'));
    saveState(s);
    if (rep.steps.length) { try { window.dispatchEvent(new CustomEvent('cc:cycle-settled', { detail: rep })); } catch (e) {} }
    return rep;
  }
  function repLocked(rep) { rep.rollback = true; return rep; }

  /* 截至 dayKey 当天（含）连续每日消耗达门槛的天数；中断即清零，从最近一次参与重新起算 */
  function participationStreak(s, dayKey, threshold) {
    var n = 0; var d = parseDateKey(dayKey);
    for (var i = 0; i < 90; i++) {
      var dk = dateKey(d - i * DAY);
      var m = s.metrics[dk];
      if (m && (m.spendCredit || 0) >= threshold) n++; else break;
    }
    return n;
  }
  function settleDay(s, t, rep) {
    var today = dateKey(t); var old = s.daily.date || today;
    if (old === today) return;
    var prev = s.metrics[old] || {};
    var rb = cfg().coupon.dailyRebate || {};
    /* P1 连续参与语义：连续天数 = 截至昨日（含）连续每日消耗达门槛的天数，中断即从 1 重新起算 */
    var participated = (prev.spendCredit || 0) >= (rb.threshold || 0);
    var ps = participationStreak(s, old, rb.threshold || 0);
    var streakNow = participated ? Math.max(1, ps) : 1;
    if ((prev.spendCredit || 0) >= (rb.threshold || 0) && !prev.rebateSent) {
      prev.rebateSent = true; s.metrics[old] = prev;
      var mul = streakMul(streakNow);
      var face = Math.round((rb.baseFace || 200) * mul / 10) * 10;
      queueMail(s, {
        id: 'cy_rebate_' + old, sender: '校务处', title: '每日消耗返券 · ' + old,
        body: '昨日在学灵商店 / 工坊 / 合成共消耗学分 ' + prev.spendCredit + '，达到 ' + (rb.threshold || 0) + ' 门槛，记为连续参与第 ' + streakNow + ' 天，返利倍数 ×' + mul + '（中断参与将重置为 ×1）。附上抵价券一张，请及时领取使用。',
        attachments: [{ type: 'coupon', amount: 1, face: face, min: rb.min || 500, days: rb.days || 7, note: '每日消耗返券 · 连续参与 ×' + mul }], ts: t
      });
      rep.steps.push('跨天 ' + old + ' → ' + today + '：消耗返券邮件（满' + (rb.min || 500) + '减' + face + '，连续参与 ' + streakNow + ' 天 ×' + mul + '）');
    } else {
      rep.steps.push('跨天 ' + old + ' → ' + today);
    }
    s.streak.days = streakNow;
    s.streak.lastDate = today; s.streak.best = Math.max(s.streak.best || 0, s.streak.days);
    s.daily = freshDaily(today);
    s.anchors.last_claim_reset_day = today;
  }

  function settleWeeks(s, t, rep) {
    var wkNow = weekKey(t);
    if (!s.lastWeekKey) { s.lastWeekKey = wkNow; var r0 = recAt(s, t); if (r0 && r0.weekly) r0.weekly.key = wkNow; return; }
    var guard = 0;
    while (s.lastWeekKey !== wkNow && guard++ < 16) {
      var oldKey = s.lastWeekKey;
      var nextStart = startOfDay(parseDateKey(oldKey)) + 7 * DAY;
      var rec = recAtTime(s, nextStart - 1) || recAt(s, t);
      var wk = rec && rec.weekly;
      if (wk && wk.key === oldKey && ((wk.battles || 0) > 0 || (wk.points || 0) > 0)) {
        var rw = weeklyRewardsFor(wk.points || 0);
        var att = buildAtt(rw.rewards, '排位周结算');
        queueMail(s, {
          id: 'cy_week_' + oldKey, sender: '教务处', title: '排位周结算 · ' + oldKey,
          body: '本周排位：对局 ' + (wk.battles || 0) + ' 场 / 胜 ' + (wk.wins || 0) + ' / 周积分 ' + (wk.points || 0) + '。奖励等级「' + rw.label + '」' + (rw.title ? '，获得称号「' + rw.title + '」' : '') + '。',
          attachments: att, ts: t
        });
        rec.history = rec.history || [];
        rec.history.unshift({ type: 'week', key: oldKey, points: wk.points || 0, wins: wk.wins || 0, battles: wk.battles || 0, label: rw.label, title: rw.title || '', at: t, rewards: rw.rewards });
        rec.history = rec.history.slice(0, 30);
        if (rw.title) { s.titles = s.titles || []; if (s.titles.indexOf(rw.title) < 0) s.titles.push(rw.title); }
        rep.weekSettled.push(oldKey);
        rep.steps.push('周结算 ' + oldKey + '：' + (wk.points || 0) + ' 分 · ' + rw.label + ' → 邮件账单');
      } else {
        rep.steps.push('周切换 ' + oldKey + ' → ' + weekKey(nextStart) + '（上周未参与，无账单）');
      }
      s.lastWeekKey = weekKey(nextStart);
      var cur = recAt(s, t);
      if (cur && cur.weekly) cur.weekly = { key: s.lastWeekKey, points: 0, wins: 0, battles: 0, best: 0 };
      if (s.lastWeekKey === wkNow) break;
    }
    // 同步当前周 key（防止首次写入时周 key 缺失）
    var r2 = recAt(s, t); if (r2 && (!r2.weekly || r2.weekly.key !== wkNow)) {
      var keep = r2.weekly && r2.weekly.key === wkNow ? r2.weekly : { key: wkNow, points: 0, wins: 0, battles: 0, best: 0 };
      r2.weekly = keep;
    }
  }
  function parseDateKey(dk) { return new Date(dk + 'T00:00:00').getTime(); }
  function nextSeasonId(idx) { return 'S' + idx; }

  function settleSeasons(s, t, rep) {
    var c = cfg(); var guard = 0;
    while (guard++ < 16) {
      var rec = recAt(s, t); if (!rec) break;
      if (!rec.endAt) break;
      if (t < rec.endAt) break;
      if (rec.state === 'archived' || rec.settled) {
        // 理论上不会发生：已归档记录仍指向当前锚点，直接创建下一赛季
      }
      var bestIdx = rec.bestTierIdx || 0; var tier = tiers()[bestIdx] || tiers()[0];
      var rw = seasonRewardsFor(bestIdx);
      var played = (rec.battles || 0) > 0 || (rec.wins || 0) > 0;
      if (played && rw.length) {
        queueMail(s, {
          id: 'cy_season_' + rec.id, sender: '校务处', title: rec.name + ' 赛季结算',
          body: '最高段位「' + tier.name + '」· 峰值积分 ' + (rec.peakPoints || 0) + ' · 对局 ' + (rec.battles || 0) + '（胜 ' + (rec.wins || 0) + '）。上赛季数据已归档，可随时在「赛季排位」查看。',
          attachments: buildAtt(rw, '赛季结算'), ts: t
        });
      }
      var arch = { id: rec.id, idx: rec.idx, name: rec.name, startAt: rec.startAt, endAt: rec.endAt, state: 'archived', bestTier: tier.name, bestTierIdx: bestIdx, peakPoints: rec.peakPoints || 0, points: rec.points || 0, wins: rec.wins || 0, battles: rec.battles || 0, bestWeek: (rec.weekly && rec.weekly.best) || 0, settledAt: t, rewards: rw, history: (rec.history || []).slice(0, 30) };
      s.archive.unshift(arch); if (s.archive.length > 12) s.archive = s.archive.slice(0, 12);
      rec.state = 'archived'; rec.settled = true; rec.settledAt = t;
      rep.steps.push('赛季归档 ' + rec.id + '：最高「' + tier.name + '」' + (played && rw.length ? ' → 结算邮件' : ''));
      // 跨赛季抵价券作废
      var nidx = rec.idx + 1;
      if (!c.coupon.carryOver) {
        var kept = [];
        s.coupons.forEach(function (cp) {
          if (cp.season && cp.season !== nextSeasonId(nidx) && cp.season !== '__new__') {
            s.couponLog.push({ t: t, kind: 'expire', id: cp.id, face: cp.face, min: cp.min, src: '跨赛季作废', note: '上赛季抵价券不跨赛季保留' });
            rep.couponsExpired++;
          } else kept.push(cp);
        });
        if (kept.length !== s.coupons.length) rep.steps.push('跨赛季作废抵价券 ' + (s.coupons.length - kept.length) + ' 张');
        s.coupons = kept;
      }
      // 新赛季
      var nid = nextSeasonId(nidx);
      var ns = { id: nid, idx: nidx, name: (c.season.namePattern || 'S{idx} · 校园赛季').replace('{idx}', nidx), startAt: rec.endAt, endAt: rec.endAt + (c.season.periodDays || 30) * DAY, state: 'active', settled: false, points: 0, peakPoints: 0, tierIdx: 0, bestTierIdx: 0, tierReached: { 0: true }, wins: 0, battles: 0, weekly: { key: weekKey(t), points: 0, wins: 0, battles: 0, best: 0 }, history: [] };
      var inh = c.season.inherit || {};
      if (inh.mode !== 'none') {
        var p = Math.floor((rec.points || 0) * (inh.keepRatio != null ? inh.keepRatio : 0.3));
        var ti = tierIdxOf(p);
        if (inh.maxKeepTier != null && ti > inh.maxKeepTier) ti = inh.maxKeepTier;
        if (ti < tierIdxOf(p) && tiers()[ti + 1]) p = Math.max(tiers()[ti].need, tiers()[ti + 1].need - 1);
        ns.points = p; ns.peakPoints = p; ns.tierIdx = ti; ns.bestTierIdx = ti; ns.tierReached = {}; ns.tierReached[ti] = true;
        ns.history.push({ type: 'inherit', from: rec.id, points: p, at: t });
        rep.steps.push('开启新赛季 ' + nid + '：继承积分 ' + p + '，起始段位「' + (tiers()[ti] || tiers()[0]).name + '」');
      } else {
        rep.steps.push('开启新赛季 ' + nid + '：完全重置');
      }
      s.seasons[nid] = ns;
      s.anchors.current_season_id = nid;
      s.anchors.season_start_ts = ns.startAt;
      s.lastWeekKey = weekKey(t);
      rep.seasonChanged = true;
    }
  }

  function settleActivities(s, t, rep) {
    // 1) 已结束的活动实例 → 过期 / 邮件补发
    Object.keys(s.acts).forEach(function (k) {
      var a = s.acts[k]; if (a.finalized) return;
      if (a.endAt <= t) {
        a.finalized = true; a.finalizedAt = t;
        var def = findDef(a.id); if (!def) return;
        var anm = dynName(def.name, (recAt(s, t) || {}).id || s.anchors.current_season_id);
        var unclaimed = [];
        if (def.type === 'sign') { var total = (def.days || []).length; var got = (a.signDays || []).length; if (got < total) unclaimed.push('签到 ' + got + '/' + total + ' 天'); }
        if (def.type === 'task') { (def.tasks || []).forEach(function (tk) { if (!a.claimed['t:' + tk.id]) unclaimed.push(tk.name); }); }
        if (def.type === 'pve') { if (!a.claimed['r']) unclaimed.push('挑战奖励'); }
        var endRw = def.endRewards || [];
        if (def.onEnd === 'mail' && endRw.length) {
          queueMail(s, { id: 'cy_act_' + k, sender: '活动中心', title: '活动结束补发 · ' + anm, body: '活动「' + anm + '」已结束。' + (unclaimed.length ? '未领取：' + unclaimed.join('、') + '；' : '') + '按规则补发以下奖励。', attachments: buildAtt(endRw, '活动补发'), ts: t });
          rep.steps.push('活动结束 ' + anm + '：未领取 ' + (unclaimed.length ? unclaimed.length + ' 项' : '无') + '，按规则邮件补发');
        } else if (unclaimed.length) {
          queueMail(s, { id: 'cy_act_' + k, sender: '活动中心', title: '活动已结束 · ' + anm, body: '活动「' + anm + '」已结束，未领取内容按规则过期：' + unclaimed.join('、') + '。', attachments: [], ts: t });
          rep.steps.push('活动结束 ' + anm + '：未领取 ' + unclaimed.length + ' 项，过期处理');
        } else rep.steps.push('活动结束 ' + anm + '：已全部领取');
        rep.actsEnded.push(anm);
      }
    });
    // 2) 当前活跃活动 → 登记实例
    instancesAt(s, t).forEach(function (inst) {
      if (inst.state !== 'active') return;
      if (!s.acts[inst.key]) {
        s.acts[inst.key] = { id: inst.id, key: inst.key, startAt: inst.startAt, endAt: inst.endAt, signDays: [], lastSignDate: '', claimed: {}, finalized: false };
        rep.actsStarted.push(inst.name);
        rep.steps.push('活动开始 ' + inst.name + '（至 ' + fmt(inst.endAt) + '）');
      }
    });
  }

  function settleCoupons(s, t, rep) {
    var c = cfg(); var warnMs = (c.coupon.expireWarnDays || 2) * DAY;
    var keep = []; var expired = 0;
    s.coupons.forEach(function (cp) {
      if (cp.exp <= t) { s.couponLog.push({ t: t, kind: 'expire', id: cp.id, face: cp.face, min: cp.min, src: '自然过期', note: cp.note || '' }); expired++; return; }
      if (!cp.warned && cp.exp - t <= warnMs) {
        cp.warned = true;
        s.couponLog.push({ t: t, kind: 'warn', id: cp.id, face: cp.face, min: cp.min, src: '过期提醒', note: '' });
        queueMail(s, { id: 'cy_cwarn_' + cp.id, sender: '校务处', title: '抵价券即将过期', body: '你有一张「满 ' + cp.min + ' 减 ' + cp.face + '」抵价券将于 ' + fmt(cp.exp) + ' 过期，请在有效期内前往学分商店或学生招募使用，逾期自动失效。', attachments: [], ts: t });
        rep.steps.push('抵价券即将过期提醒（满' + cp.min + '减' + cp.face + '）');
      }
      keep.push(cp);
    });
    s.coupons = keep;
    rep.couponsExpired += expired;
    if (expired) rep.steps.push('过期抵价券 ' + expired + ' 张已移出券包');
    if (s.couponLog.length > 200) s.couponLog = s.couponLog.slice(-200);
  }

  /* ---------- 启动 / 前台监听 ---------- */
  function boot() {
    var s = loadState(); var t = now(); var c = cfg();
    if (!s.anchors.season_start_ts || !s.anchors.current_season_id) {
      s.firstLaunchAt = s.firstLaunchAt || t;
      s.anchors.season_start_ts = t;
      s.anchors.last_settle_ts = t;
      s.anchors.current_season_id = c.season.firstId || 'S1';
      s.anchors.last_claim_reset_day = dateKey(t);
      s.lastWeekKey = weekKey(t);
      s.daily = freshDaily(dateKey(t));
      if (!s.streak.lastDate) s.streak = { days: 1, lastDate: dateKey(t), best: 1 };
      var rec = ensureSeasonFor(s, t); rec.name = (c.season.namePattern || 'S{idx} · 校园赛季').replace('{idx}', rec.idx);
      saveState(s);
      pushLog(s, '首次启动：写入 ' + rec.id + ' 赛季锚点');
      saveState(s);
    }
    bindForeground();
    startTicker();
    var rep = settle('launch');
    try { console.log('[cycle] boot', JSON.stringify({ season: seasonInfo().id, rollback: s.rollback.locked, rep: rep && rep.steps })); } catch (e) {}
    return rep;
  }
  function bindForeground() {
    if (bindForeground._b) return; bindForeground._b = true;
    document.addEventListener('visibilitychange', function () { if (!document.hidden) settle('foreground'); });
    window.addEventListener('focus', function () { settle('focus'); });
    window.addEventListener('pageshow', function (e) { if (e && e.persisted) settle('pageshow'); });
    window.addEventListener('online', function () { settle('online'); });
  }
  function startTicker() {
    if (startTicker._t) return;
    startTicker._t = setInterval(function () { updateCountdowns(); }, 15000);
    setTimeout(function () { updateCountdowns(); }, 1200);
  }
  function updateCountdowns() {
    try {
      var t = now();
      var els = document.querySelectorAll('[data-cy-cd]');
      for (var i = 0; i < els.length; i++) { var e = els[i]; var end = +e.getAttribute('data-cy-cd'); if (end) { var txt = fmtLeft(end - t); if (e.textContent !== txt) e.textContent = txt; } }
      var e2 = document.querySelectorAll('[data-cy-until]');
      for (var j = 0; j < e2.length; j++) { var x = e2[j]; var st = +x.getAttribute('data-cy-until'); if (st) { var s2 = st - t; var tx = s2 <= 0 ? '即将开始' : '还有 ' + fmtLeft(s2); if (x.textContent !== tx) x.textContent = tx; } }
      var e3 = document.querySelectorAll('[data-cy-exp]');
      for (var k = 0; k < e3.length; k++) { var y = e3[k]; var ex = +y.getAttribute('data-cy-exp'); if (ex) { var near = ex - t; var t3 = near <= 0 ? '已过期' : (near < DAY ? '剩 ' + fmtLeft(near) : '剩 ' + Math.ceil(near / DAY) + ' 天'); if (y.textContent !== t3) y.textContent = t3; } }
    } catch (e) {}
  }
  function renderRollbackBanner(force) {
    try {
      var old = document.getElementById('cyRollback'); var locked = force === false ? false : loadState().rollback.locked;
      if (!locked) { if (old) old.remove(); return; }
      if (old) return;
      var d = document.createElement('div'); d.id = 'cyRollback'; d.className = 'cy-rb';
      d.innerHTML = '<b>时间回退保护已触发</b><span>检测到设备时间早于上次结算时间，赛季 / 排位 / 活动结算已暂停。请把系统时间调回正确时间，或前往「时间控制台」恢复。</span><button class="btn p sm" data-act="nav" data-to="cytime">时间控制台</button>';
      document.body.appendChild(d);
    } catch (e) {}
  }

  /* ---------- 业务钩子 ---------- */
  function noteSpend(k, n) {
    if (!(n > 0)) return;
    if (k !== 'credit') return;
    var s = loadState(); if (s.rollback.locked) return;
    var t = now();
    bumpMetric(s, 'spendCredit', n, t);
    s.daily.spendCredit = (s.daily.spendCredit || 0) + n;
    saveState(s);
  }
  function onBattle(info) {
    info = info || {};
    var s = loadState(); if (s.rollback.locked) return null;
    var t = now(); var c = cfg();
    bumpMetric(s, 'battles', 1, t); s.daily.battles = (s.daily.battles || 0) + 1;
    var res = null;
    var mode = info.mode || '';
    if (mode === 'rank' || mode === 'ranked') {
      var rec = recAt(s, t) || ensureSeasonFor(s, s.anchors.season_start_ts || t);
      var win = !!info.win;
      var base = win ? (c.rank.points.win || 12) : -(c.rank.points.lose || 3);
      var delta = base;
      if (win && !s.daily.rankFirstWin) { delta += (c.rank.points.firstWin || 5); s.daily.rankFirstWin = true; }
      var before = rec.points || 0;
      var p = Math.max(0, before + delta);
      rec.points = p; rec.peakPoints = Math.max(rec.peakPoints || 0, p);
      rec.battles = (rec.battles || 0) + 1; if (win) rec.wins = (rec.wins || 0) + 1;
      var wk = weekKey(t);
      if (!rec.weekly || rec.weekly.key !== wk) rec.weekly = { key: wk, points: 0, wins: 0, battles: 0, best: 0 };
      rec.weekly.battles = (rec.weekly.battles || 0) + 1; if (win) rec.weekly.wins = (rec.weekly.wins || 0) + 1;
      rec.weekly.points = Math.max(0, (rec.weekly.points || 0) + delta);
      rec.weekly.best = Math.max((rec.weekly && rec.weekly.best) || 0, rec.weekly.points);
      if (win) bumpMetric(s, 'rankWins', 1, t);
      var ti = tierIdxOf(p); var prevBest = rec.bestTierIdx || 0;
      rec.tierIdx = ti;
      var reached = [];
      for (var i = prevBest; i <= ti; i++) { if (i > prevBest && !(rec.tierReached && rec.tierReached[i])) reached.push(i); }
      if (!rec.tierReached) rec.tierReached = { 0: true };
      reached.forEach(function (i) {
        rec.tierReached[i] = true;
        var tr = tiers()[i] || {};
        var got = grantList(s, tr.rewards || [], '段位首达 · ' + tr.name, t);
        if (got.length) { pushLog(s, '段位首达「' + tr.name + '」：' + got.join('、')); toast('段位首达「' + tr.name + '」：' + got.join('、')); }
      });
      if (ti > prevBest) rec.bestTierIdx = ti;
      res = { points: p, delta: delta, tierIdx: ti, reached: reached, tier: (tiers()[ti] || {}).name };
    }
    saveState(s);
    return res;
  }
  function onPveFirst(info) {
    var s = loadState(); if (s.rollback.locked) return null;
    var key = 's1pve:' + (s.anchors.current_season_id || 'S1');
    if (s.granted[key]) return null;
    var def = cfg().rank.s1FirstPve || {}; var rws = def.rewards || [];
    if (!rws.length) return null;
    s.granted[key] = 1;
    var t = now(); var rec = recAt(s, t);
    var att = buildAtt(rws, def.label || 'S1 首通限定');
    queueMail(s, { id: 'cy_' + key.replace(':', '_'), sender: '教务处', title: 'S1 首赛季 · PVE 首通限定', body: '首次通关 PVE 战役达成，S1 限定抵价券已随信附上（赛季结束前有效，逾期作废）。', attachments: att, ts: t });
    pushLog(s, 'S1 首通限定抵价券 → 邮件');
    saveState(s);
    try { if (L3() && L3().toast) L3().toast('S1 首通限定：抵价券已发到邮箱'); } catch (e) {}
    return true;
  }
  function onSpiritPull(total) {
    if (!(total > 0)) return;
    var s = loadState(); if (s.rollback.locked) return;
    var ms = cfg().coupon.pullMilestones || []; var hit = [];
    ms.forEach(function (m) {
      var key = 'pull:' + m.count;
      if (total >= m.count && !s.granted[key]) {
        s.granted[key] = 1;
        _issue(s, { face: m.face, min: m.min, days: m.days || 14, src: '招新累计 ' + m.count + ' 次', note: '夺宝 / 招新累计产券' });
        hit.push('满' + m.min + '减' + m.face);
      }
    });
    if (hit.length) {
      saveState(s);
      try { if (L3() && L3().toast) L3().toast('招新累计奖励：抵价券（' + hit.join('、') + '）已到账'); } catch (e) {}
    }
  }
  function onPveClear() {
    var s = loadState(); if (s.rollback.locked) return;
    bumpMetric(s, 'pve', 1, now()); s.daily.pve = (s.daily.pve || 0) + 1; saveState(s);
  }

  /* ---------- 抵价券读写 ---------- */
  function scopeAllowed(scope) {
    var c = cfg().coupon;
    if ((c.blocklist || []).indexOf(scope) >= 0) return false;
    return (c.whitelist || []).indexOf(scope) >= 0;
  }
  function seasonOk(cp, s) { if (cfg().coupon.carryOver) return true; return !cp.season || cp.season === (s.anchors.current_season_id || 'S1'); }
  function coupons() {
    var s = loadState(); var t = now();
    return s.coupons.filter(function (c) { return c.exp > t; }).sort(function (a, b) { return b.face - a.face || a.exp - b.exp; });
  }
  function usableCoupons(scope, price) {
    var s = loadState(); var t = now();
    if (!scopeAllowed(scope)) return [];
    var daily = s.daily || {};
    if ((daily.couponUsed || 0) >= (cfg().coupon.dailyUseLimit || 2)) return [];
    return s.coupons.filter(function (c) { return c.exp > t && (price || 0) >= c.min && c.face <= (price || 0) && seasonOk(c, s); })
      .sort(function (a, b) { return b.face - a.face || a.exp - b.exp; });
  }
  function bestCoupon(scope, price) { var l = usableCoupons(scope, price); return l[0] || null; }
  function useCoupon(scope, price, id) {
    var s = loadState(); if (s.rollback.locked) return null;
    var t = now(); if (!scopeAllowed(scope)) return null;
    if ((s.daily.couponUsed || 0) >= (cfg().coupon.dailyUseLimit || 2)) return null;
    var cp = null;
    if (id) s.coupons.forEach(function (c) { if (c.id === id && c.exp > t) cp = c; });
    if (!cp) { var l = usableCoupons(scope, price); cp = l[0] || null; }
    if (!cp || price < cp.min || cp.face > price) return null;
    s.coupons = s.coupons.filter(function (c) { return c.id !== cp.id; });
    s.daily.couponUsed = (s.daily.couponUsed || 0) + 1;
    s.couponLog.push({ t: t, kind: 'use', id: cp.id, face: cp.face, min: cp.min, src: scope, note: '抵扣 ' + cp.face + '（门槛 ' + cp.min + '）' });
    saveState(s);
    return cp;
  }
  function claimAttachment(a, m) {
    var s = loadState(); if (s.rollback.locked) return null;
    var t = now();
    var cp = _issue(s, { face: a.face, min: a.min || 0, exp: a.exp || (t + (a.days || 14) * DAY), season: cfg().coupon.carryOver ? null : (s.anchors.current_season_id || 'S1'), src: '邮箱 · ' + ((m && m.title) || '系统'), note: a.note || '' });
    saveState(s); return cp;
  }
  function couponLog() { var s = loadState(); return (s.couponLog || []).slice().reverse(); }

  /* ---------- 活动领取 ---------- */
  function actSign(key) {
    var s = loadState(); if (s.rollback.locked) { toast('时间回退保护中，暂停领取'); return false; }
    var t = now(); var a = s.acts[key]; if (!a || a.finalized) { toast('活动不存在或已结束'); return false; }
    if (t > a.endAt) { toast('活动已结束'); return false; }
    var def = findDef(a.id); if (!def || def.type !== 'sign') return false;
    var days = def.days || []; var idx = Math.floor((t - a.startAt) / DAY);
    if (idx < 0) idx = 0; if (idx >= days.length) idx = days.length - 1;
    if (a.signDays.indexOf(idx) >= 0) { toast('今天已经签过了，明天再来（第 ' + (idx + 1) + ' 天）'); return false; }
    a.signDays.push(idx); a.lastSignDate = dateKey(t);
    var anm = dynName(def.name, (recAt(s, t) || {}).id || s.anchors.current_season_id);
    var got = grantList(s, days[idx].rewards || [], '活动 · ' + anm + ' 第' + (idx + 1) + '日', t);
    pushLog(s, '活动签到 ' + anm + ' 第' + (idx + 1) + '日：' + got.join('、'));
    saveState(s);
    toast('签到成功：' + got.join('、'));
    refreshUI(); return true;
  }
  function actClaim(key, taskId) {
    var s = loadState(); if (s.rollback.locked) { toast('时间回退保护中，暂停领取'); return false; }
    var t = now(); var a = s.acts[key]; if (!a || a.finalized) { toast('活动不存在或已结束'); return false; }
    if (t > a.endAt) { toast('活动已结束'); return false; }
    var def = findDef(a.id); if (!def) return false;
    var ck = taskId ? ('t:' + taskId) : 'r';
    if (a.claimed[ck]) { toast('该奖励已领取，不会重复到账'); return false; }
    var metricKey, need, rewards, cname;
    if (def.type === 'task') {
      var tk = null; (def.tasks || []).forEach(function (x) { if (x.id === taskId) tk = x; });
      if (!tk) return false;
      metricKey = tk.metric; need = tk.need; rewards = tk.rewards || []; cname = tk.name;
    } else if (def.type === 'pve') {
      metricKey = def.metric || 'pve'; need = def.need || 1; rewards = def.rewards || []; cname = def.name;
    } else return false;
    var cur = sumMetric(s, metricKey, a.startAt, Math.min(t, a.endAt));
    if (cur < need) { toast('尚未完成：当前 ' + cur + ' / ' + need); return false; }
    a.claimed[ck] = t;
    var anm = dynName(def.name, (recAt(s, t) || {}).id || s.anchors.current_season_id);
    var got = grantList(s, rewards, '活动 · ' + anm, t);
    pushLog(s, '活动奖励 ' + anm + ' · ' + cname + '：' + got.join('、'));
    saveState(s);
    toast('已领取：' + got.join('、'));
    refreshUI(); return true;
  }
  function refreshUI() {
    try { var L = L3(); if (L && document.querySelector('#lv3') && document.querySelector('#lv3').dataset.ready === '1') { L.render(); L.rerenderTop(); } } catch (e) {}
  }
  function toast(msg) { try { if (L3() && L3().toast) L3().toast(msg); } catch (e) {} }

  /* ---------- 调试时间控制台 ---------- */
  function setOffset(ms) {
    var s = loadState(); s.debug = { offsetMs: Math.round(ms) }; saveState(s);
  }
  function debugJump(kind) {
    var s = loadState(); var t = now(); var real = realNow(); var c = cfg(); var rep = null;
    if (kind === 'reset') {
      /* 调试专用：清偏移并把锚点对齐回真实设备时间，避免模拟到未来后无法恢复 */
      var st0 = loadState(); st0.debug = { offsetMs: 0 };
      var rn = realNow();
      if ((st0.anchors.last_settle_ts || 0) > rn || (st0.anchors.season_start_ts || 0) > rn) {
        var shift = (st0.anchors.last_settle_ts || rn) - rn;
        if (shift > 0) {
          st0.anchors.last_settle_ts = rn; st0.anchors.season_start_ts = Math.min(st0.anchors.season_start_ts || rn, rn);
          st0.anchors.last_claim_reset_day = dateKey(rn);
          var cur = st0.seasons[st0.anchors.current_season_id];
          if (cur) {
            cur.startAt = st0.anchors.season_start_ts;
            cur.endAt = cur.startAt + (cfg().season.periodDays || 30) * DAY;
            if (cur.weekly) cur.weekly.key = weekKey(rn);
          }
          st0.lastWeekKey = weekKey(rn);
          st0.daily = freshDaily(dateKey(rn));
        }
      }
      st0.rollback = { locked: false, at: 0, clock: 0 };
      saveState(st0);
      rep = settle('debug-reset'); toast('已重置时间偏移，恢复当前设备时间'); refreshUI(); return rep;
    }
    if (kind === 'settle') { s = loadState(); s.anchors.last_settle_ts = 0; saveState(s); rep = settle('debug-force'); toast('已强制触发一次统一结算'); refreshUI(); return rep; }
    var target = t;
    if (kind === 'd1') target = t + DAY;
    else if (kind === 'd7') target = t + 7 * DAY;
    else if (kind === 'd31') target = t + 31 * DAY;
    else if (kind === 'back1') target = t - DAY;
    else if (kind === 'actStart') { var up = instancesAt(s, t).filter(function (x) { return x.state === 'upcoming'; }).sort(function (a, b) { return a.startAt - b.startAt; })[0]; if (!up) { toast('当前没有待开启活动'); return null; } target = up.startAt + 5000; }
    else if (kind === 'actEnd') { var ac = instancesAt(s, t).filter(function (x) { return x.state === 'active'; }).sort(function (a, b) { return a.endAt - b.endAt; })[0]; if (!ac) { toast('当前没有进行中的活动'); return null; } target = ac.endAt + 5000; }
    else if (kind === 'seasonEnd') { var rec = recAt(s, t) || ensureSeasonFor(s, t); target = rec.endAt + 5000; }
    setOffset(target - real);
    rep = settle('debug-' + kind);
    var steps = rep && rep.steps ? rep.steps : [];
    toast('时间已跳转：' + (steps.length ? steps[steps.length - 1].slice(0, 26) : '已完成结算'));
    refreshUI();
    return rep;
  }
  function debugInfo() {
    var s = loadState(); var t = now(); var seq = items(s, t);
    return { now: t, real: realNow(), offsetMs: (s.debug && s.debug.offsetMs) || 0, anchors: s.anchors, rollback: s.rollback, season: seasonInfo(t), weekly: weeklyInfo(t), acts: seq, log: (s.log || []).slice(-8).reverse() };
  }
  function items(s, t) { return instancesAt(s, t); }

  /* ---------- UI：大厅数据条 ---------- */
  function lobbyChips() {
    var u = L3(); var s = loadState(); var t = now(); var si = seasonInfo(t); var wi = weeklyInfo(t);
    var act = activeInstances(t)[0] || instancesAt(s, t).filter(function (x) { return x.state === 'upcoming'; })[0] || null;
    var chips = [];
    chips.push('<button class="lchip" data-act="nav" data-to="season" title="赛季剩余时间">' + icon('clock') + '<em>赛季 ' + esc(si.id) + '</em><b data-cy-cd="' + si.endAt + '">' + fmtLeft(si.endAt - t) + '</b></button>');
    chips.push('<button class="lchip" data-act="nav" data-to="season" title="本周排位状态">' + icon('trophy') + '<em>本周排位</em><b>' + esc(si.tier ? si.tier.name : '课间') + ' · ' + (u && u.fmt ? u.fmt(wi.points) : wi.points) + '分</b></button>');
    if (act) {
      var isAct = act.state === 'active';
      var shortName = String(act.name || '').split(' · ')[0];
      chips.push('<button class="lchip" data-act="nav" data-to="events" title="' + esc((act.type === 'sign' ? '签到' : act.type === 'pve' ? '挑战' : '任务') + ' · ' + act.name) + '"><b>' + esc(shortName) + ' ' + (isAct ? '<i data-cy-cd="' + act.endAt + '">' + fmtLeft(act.endAt - t) + '</i>' : '<i data-cy-until="' + act.startAt + '">还有 ' + fmtLeft(act.startAt - t) + '</i>') + '</b></button>');
    } else chips.push('<button class="lchip" data-act="nav" data-to="events">' + icon('activity') + '<em>活动</em><b>暂无</b></button>');
    var pts = 0; try { var lob = u.load(); pts = (lob.spirit && lob.spirit.pity) || 0; } catch (e) {}
    chips.push('<button class="lchip" data-act="nav" data-to="spiritAltar" title="招新进度"><em>招新进度</em><b>' + pts + ' / 100</b></button>');
    return chips.join('');
  }

  /* ---------- UI：赛季页 ---------- */
  function pageSeason() {
    var u = L3(); var ui = u.ui; var s = loadState(); var t = now(); var si = seasonInfo(t); var wi = weeklyInfo(t); var c = cfg();
    var stCls = s.rollback.locked ? 'bad' : '';
    var tierList = tiers();
    var chip = '<div class="c cy-card' + (s.rollback.locked ? ' bad' : '') + '"><div class="cy-row"><b class="cy-id">' + esc(si.name) + '</b><span class="pill ' + (s.rollback.locked ? 'no' : 'ok') + '">' + (s.rollback.locked ? '时间回退锁定' : '进行中') + '</span><span class="cy-rem">剩余 <em data-cy-cd="' + si.endAt + '">' + fmtLeft(si.endAt - t) + '</em></span></div>'
      + '<div class="cy-sub">' + fmt(si.startAt) + ' 开启 · ' + fmt(si.endAt) + ' 结束（' + (c.season.periodDays || 30) + ' 天一赛季，按首次启动锚点动态计算）</div>'
      + '<div class="cy-prog"><span>当前段位</span><b>' + esc(si.tier.name) + '</b><div class="prog"><i style="width:' + Math.round(si.progress * 100) + '%"></i></div><span>' + u.fmt(si.points) + (si.next ? ' / ' + u.fmt(si.next.need) : ' · 已满') + '</span></div>'
      + (si.next ? '<div class="cy-sub">距下一段位「' + esc(si.next.name) + '」还需 ' + Math.max(0, si.next.need - si.points) + ' 积分 · 首次达到发放一次性奖励</div>' : '<div class="cy-sub">已达最高段位「' + esc(si.tier.name) + '」，继续累积积分保持巅峰</div>')
      + '</div>';
    var wkChips = '<div class="cy-row cy-gap"><div class="c cy-card cy-w1"><b>本周排位 · ' + wi.key + '</b><span class="cy-sub">' + fmt(wi.startAt).slice(5, 10) + ' ~ ' + fmt(wi.endAt).slice(5, 10) + ' · 周一 0 点自动结算</span>'
      + '<div class="cy-stats"><span>周积分 <b>' + u.fmt(wi.points) + '</b></span><span>对局 <b>' + wi.battles + '</b></span><span>胜场 <b>' + wi.wins + '</b></span><span>结算倒计时 <b data-cy-cd="' + wi.endAt + '">' + fmtLeft(wi.endAt - t) + '</b></span></div></div>'
      + '<div class="c cy-card cy-w2"><b>周结算奖励档位</b><table class="cy-tb"><tr><th>周积分</th><th>奖励等级</th><th>奖励</th></tr>' + (wi.rewards || []).map(function (r) { return '<tr><td>' + r.minPoints + '+</td><td>' + esc(r.label) + (r.title ? ' · ' + esc(r.title) : '') + '</td><td>' + (r.rewards || []).map(rwText).join('、') + '</td></tr>'; }).join('') + '</table></div></div>';
    var ladder = '<div class="sect-t">段位阶梯（首次达到一次性奖励 · 赛季结束按最高段位结算）</div><div class="cy-ladder">' + tierList.map(function (x, i) {
      var reached = !!(s.seasons[si.id] && s.seasons[si.id].tierReached && s.seasons[si.id].tierReached[i]);
      var isCur = i === si.tierIdx;
      var rws = (x.rewards || []).map(rwText).join('、') || '起始段位';
      return '<div class="c tierrow' + (isCur ? ' now' : '') + '"><span class="tm">' + icon(i === tierList.length - 1 ? 'star' : 'medal') + '</span><div class="tmid"><b>' + esc(x.name) + ' <span class="pill ' + (reached ? 'ok' : (isCur ? '' : 'no')) + '">' + (reached ? '已达成' : (isCur ? '当前' : '未达成')) + '</span></b><span>' + x.need + ' 积分 · 首达奖励：' + esc(rws) + '</span></div><span class="tval">' + x.need + '</span></div>';
    }).join('') + '</div>';
    var srw = c.season.seasonRewards || [];
    var seasonRw = '<div class="c desc-card"><b>赛季结算奖励（按最高段位）</b>：' + srw.filter(function (x) { return (x.rewards || []).length; }).map(function (x) { return esc((tierList[x.tier] || {}).name || '') + ' → ' + (x.rewards || []).map(rwText).join('、'); }).join(' ｜ ') + '。<br>赛季结束后结算账单进邮箱；新赛季按继承规则软重置（保留 ' + Math.round(((c.season.inherit || {}).keepRatio || 0) * 100) + '% 积分，最高保留至「' + esc((tierList[(c.season.inherit || {}).maxKeepTier || 0] || {}).name || '课间') + '」）。</div>';
    var hist = (s.seasons[si.id] && s.seasons[si.id].history || []).filter(function (x) { return x.type === 'week'; });
    var bestWeekAll = Math.max.apply(null, [wi.best || 0].concat(hist.map(function (x) { return x.points || 0; })).concat([0]));
    var histHtml = '<div class="sect-t">个人最佳周榜 · 历史记录（历史最高周积分 ' + u.fmt(bestWeekAll) + '）</div>'
      + (bestWeekAll > 0 ? '<div class="c desc-card">个人最佳：单周最高 <b>' + u.fmt(bestWeekAll) + ' 分</b>' + (hist.length ? ' · 出自 ' + hist.reduce(function (a, b) { return (a.points || 0) >= (b.points || 0) ? a : b; }).key : '') + '。单机无全服排行，以个人最佳与历史最高段位为榜单。</div>' : ''); + (hist.length ? hist.slice(0, 8).map(function (h) { return '<div class="c cy-logrow"><b>' + h.key + '</b><span>' + h.points + ' 分 / ' + h.wins + ' 胜 ' + h.battles + ' 场</span><span class="pill ok">' + esc(h.label) + (h.title ? ' · ' + esc(h.title) : '') + '</span></div>'; }).join('') : '<div class="c desc-card">还没有周结算记录。完成排位对局后，下周一 0 点自动结算并写入邮件与历史。</div>');
    var arch = s.archive || [];
    var archHtml = '<div class="sect-t">历史赛季归档</div>' + (arch.length ? arch.map(function (a) { return '<div class="c cy-logrow"><b>' + esc(a.id) + '</b><span>' + esc(a.name) + ' · 最高段位 ' + esc(a.bestTier) + ' · 峰值 ' + a.peakPoints + ' · ' + a.battles + ' 场</span><span class="pill">' + fmtDate(a.settledAt) + ' 归档</span></div>'; }).join('') : '<div class="c desc-card">S1 赛季进行中，结束后将在此归档（最高段位、峰值积分、周结算记录）。</div>');
    var titles = (s.titles || []).length ? '<div class="c desc-card"><b>已获称号</b>：' + s.titles.map(function (x) { return '<span class="pill ok">' + esc(x) + '</span>'; }).join(' ') + '</div>' : '';
    return ui.head({ t: '赛季排位', s: si.id + ' · ' + si.tier.name + ' · 剩余 ' + si.remainDays + ' 天', r: '<span class="bal">' + ui.money('star') + '<b>' + u.fmt((u.load().wallet || {}).star || 0) + '</b></span>' })
      + '<div class="pg-body">' + chip + wkChips + titles + ladder + seasonRw + histHtml + archHtml + '</div>'
      + '<div class="pg-foot"><button class="btn p" data-act="nav" data-to="cytime">时间控制台</button><button class="btn pri" data-act="play" data-mode="rank">去排位赛</button></div>';
  }

  /* ---------- UI：抵价券页 ---------- */
  function pageCoupon() {
    var u = L3(); var ui = u.ui; var s = loadState(); var t = now(); var c = cfg().coupon; var list = coupons();
    var dailyUsed = (s.daily && s.daily.couponUsed) || 0;
    var top = '<div class="c cy-card"><div class="cy-row"><b class="cy-id">' + ui.money('coupon') + ' 抵价券</b><span class="cy-rem">可用 <b>' + list.length + '</b> 张</span><span class="pill ' + (dailyUsed >= (c.dailyUseLimit || 2) ? 'no' : 'ok') + '">今日已用 ' + dailyUsed + ' / ' + (c.dailyUseLimit || 2) + '</span></div>'
      + '<div class="cy-sub">可在「学分商店」与「学生招募（十连）」结算时抵扣；单笔限用 1 张、不叠加，不可用于限时礼包 / 学期月卡 / 特权卡 / 模拟充值，不可跨赛季保留。</div></div>';
    var rows = list.length ? list.map(function (cp) {
      var left = cp.exp - t; var near = left <= (c.expireWarnDays || 2) * DAY;
      return '<div class="c cy-cp' + (near ? ' near' : '') + '"><div class="cy-face"><b>减' + cp.face + '</b><span>满 ' + cp.min + ' 学分可用</span></div><div class="cy-cpinfo"><b>' + esc(cp.note || cp.src) + '</b><span>来源：' + esc(cp.src) + ' · ' + esc(cp.season || '通用') + ' 赛季</span><span>有效期至 ' + fmt(cp.exp) + '（<em data-cy-exp="' + cp.exp + '">' + (left < DAY ? '剩 ' + fmtLeft(left) : '剩 ' + Math.ceil(left / DAY) + ' 天') + '</em>）</span></div></div>';
    }).join('') : '<div class="c desc-card">暂无可用抵价券。可通过排位周结算、段位首达、S1 首通、招新累计与限时活动获得。</div>';
    var rules = '<div class="c desc-card"><b>使用规则</b>：① 可用商品白名单：' + (c.whitelist || []).map(function (x) { return x === 'shop' ? '学分商店' : x === 'recruit' ? '学生招募' : x; }).join('、') + '；② 禁用：' + (c.blocklist || []).map(function (x) { return x === 'pack' ? '限时礼包' : x === 'month' ? '学期月卡' : x === 'privilege' ? '特权卡' : x === 'flash' ? '特惠秒杀' : x; }).join('、') + '；③ 单笔限 ' + (c.maxPerOrder || 1) + ' 张，不叠加；④ 每日上限 ' + (c.dailyUseLimit || 2) + ' 张；⑤ 不可跨赛季保留，到期自动失效；⑥ 过期前 ' + (c.expireWarnDays || 2) + ' 天邮件提醒。</div>';
    var srcHtml = '<div class="c desc-card"><b>获取入口</b>：模拟充值档位赠券（选档即赠，纯虚拟演示）、每日消耗返券（学灵商店 / 工坊 / 合成消耗学分达 ' + (c.dailyRebate.threshold || 200) + '，次日邮件发放，连续参与返利 ×1.2 / ×1.5 / ×2.0）、排位周结算、段位首达、S1 首通限定、招新累计 ' + (c.pullMilestones || []).map(function (m) { return m.count + ' 次'; }).join(' / ') + '、活动签到与任务。</div>';
    var logs = couponLog().slice(0, 24).map(function (l) {
      var kind = l.kind === 'issue' ? '发放' : l.kind === 'use' ? '使用' : l.kind === 'expire' ? '过期' : '提醒';
      var cls = l.kind === 'issue' ? 'ok' : l.kind === 'use' ? '' : 'no';
      return '<div class="c cy-logrow"><b>' + fmt(l.t).slice(5) + '</b><span>' + kind + ' · 满' + l.min + '减' + l.face + ' · ' + esc(l.src || '') + (l.note ? ' · ' + esc(l.note) : '') + '</span><span class="pill ' + cls + '">' + kind + '</span></div>';
    }).join('') || '<div class="c desc-card">暂无流水记录。</div>';
    return ui.head({ t: '抵价券', s: '发放 · 使用 · 过期 · 本地流水', r: '<span class="bal">' + ui.money('coupon') + '<b>' + list.length + '</b></span>' })
      + '<div class="pg-body">' + top + rows + '<div class="sect-t">券包</div>' + rules + srcHtml + '<div class="sect-t">本地流水（最近 24 条）</div>' + logs + '</div>'
      + '<div class="pg-foot"><button class="btn p" data-act="nav" data-to="admissions" data-t="recruit">去招募</button><button class="btn pri" data-act="nav" data-to="admissions" data-t="shop">去学分商店用券</button></div>';
  }

  /* ---------- UI：时间控制台 ---------- */
  function pageTime() {
    var u = L3(); var ui = u.ui; var s = loadState(); var t = now(); var si = seasonInfo(t); var wi = weeklyInfo(t); var d = debugInfo();
    var an = d.anchors;
    var info = '<div class="c cy-card' + (s.rollback.locked ? ' bad' : '') + '"><div class="cy-row"><b class="cy-id">本地时间调度</b><span class="pill ' + (s.rollback.locked ? 'no' : 'ok') + '">' + (s.rollback.locked ? '时间回退锁定' : '调度正常') + '</span><span class="cy-rem">偏移 ' + (d.offsetMs >= 0 ? '+' : '') + Math.round(d.offsetMs / 3600000) + ' 小时</span></div>'
      + '<div class="cy-sub">调度时间：<b>' + fmt(d.now) + '</b> · 设备时间：' + fmt(d.real) + '</div>'
      + '<div class="cy-kv"><span>current_season_id</span><b>' + esc(an.current_season_id) + '</b><span>season_start_ts</span><b>' + fmt(an.season_start_ts) + '</b><span>last_settle_ts</span><b>' + fmt(an.last_settle_ts) + '</b><span>last_claim_reset_day</span><b>' + esc(an.last_claim_reset_day) + '</b></div>'
      + '<div class="cy-sub">赛季：' + esc(si.id) + ' · 剩余 ' + fmtLeft(si.endAt - t) + ' ｜ 本周排位：' + wi.points + ' 分 · 周结算 ' + fmtLeft(wi.endAt - t) + ' ｜ 连续参与 ' + (s.streak.days || 0) + ' 天 ×' + streakMul(s.streak.days || 1) + '</div></div>';
    var btns = '<div class="sect-t">时间跳转（统一入口 settle，自动补算跨天 / 跨周 / 跨赛季 / 活动）</div><div class="cy-btns">'
      + '<button class="btn p sm" data-act="cyDebugJump" data-k="d1">+1 天</button>'
      + '<button class="btn p sm" data-act="cyDebugJump" data-k="d7">+7 天（跨周）</button>'
      + '<button class="btn p sm" data-act="cyDebugJump" data-k="d31">+31 天（跨月/赛季）</button>'
      + '<button class="btn p sm" data-act="cyDebugJump" data-k="actStart">到下一活动开始</button>'
      + '<button class="btn p sm" data-act="cyDebugJump" data-k="actEnd">到当前活动结束</button>'
      + '<button class="btn p sm" data-act="cyDebugJump" data-k="seasonEnd">到赛季结束</button>'
      + '<button class="btn okb sm" data-act="cyDebugJump" data-k="settle">立即结算</button>'
      + '<button class="btn dgr sm" data-act="cyDebugJump" data-k="back1">模拟调表 -1 天</button>'
      + '<button class="btn pri sm" data-act="cyDebugJump" data-k="reset">重置时间偏移</button></div>';
    var acts = '<div class="sect-t">活动排期（来自 assets/cycle-config.json，可热更轮换）</div>' + d.acts.map(function (a) {
      var st = a.state === 'active' ? '<span class="pill cy-st-on">进行中</span>' : a.state === 'upcoming' ? '<span class="pill cy-st-standby">未开启</span>' : '<span class="pill cy-st-off">已结束</span>';
      return '<div class="c cy-logrow"><b>' + esc(a.name) + '</b><span>' + fmt(a.startAt).slice(5) + ' ~ ' + fmt(a.endAt).slice(5) + ' · ' + (a.type === 'sign' ? '签到' : a.type === 'pve' ? '挑战' : '任务') + '</span>' + st + '</div>';
    }).join('');
    var logs = '<div class="sect-t">最近结算日志</div>' + (d.log.length ? d.log.map(function (l) { return '<div class="c cy-logrow"><b>' + fmt(l.at).slice(5) + '</b><span>' + esc(l.text) + '</span></div>'; }).join('') : '<div class="c desc-card">暂无结算日志</div>');
    return ui.head({ t: '时间控制台', s: '单机本地调度 · 时间校准与验收', r: '' })
      + '<div class="pg-body">' + info + btns + acts + logs
      + '<div class="c desc-card">说明：不常驻后台定时器，仅在启动、切回前台、时间跳转时调用同一入口 <code>CC.cycle.settle()</code> 补算；离线超过 ' + ((cfg().time.maxOfflineCatchupDays) || 45) + ' 天时按上限窗口补算并截断历史累计（streak 重置），防止调表刷取；系统时间回退超过 ' + Math.round(((cfg().time.rollbackToleranceMs) || 300000) / 60000) + ' 分钟将触发锁定并暂停结算。</div></div>';
  }

  /* ---------- 动作分发 ---------- */
  function act(action, el) {
    var ds = (el && el.dataset) || {};
    if (action === 'cyActSign') { actSign(ds.key); return; }
    if (action === 'cyActClaim') { actClaim(ds.key, ds.task || ''); return; }
    if (action === 'cyActGo') { try { L3().nav('pveMap', {}); } catch (e) {} return; }
    if (action === 'cyActDetail') {
      var insts = instancesAt(loadState(), now());
      var f = null; for (var i = 0; i < insts.length; i++) { if (insts[i].key === ds.key) { f = insts[i]; break; } }
      if (f) {
        var df = f.def; var rw = '';
        if (df.type === 'sign') rw = (df.days || []).map(function (x, ix) { return '第' + (ix + 1) + '天：' + (x.rewards || []).map(rwText).join('+'); }).join('；');
        else if (df.type === 'task') rw = (df.tasks || []).map(function (x) { return x.name + ' → ' + (x.rewards || []).map(rwText).join('+'); }).join('；');
        else rw = (df.rewards || []).map(rwText).join('、');
        try { L3().rulesModal(f.name, '<p>' + esc(df.desc || '') + '</p><p><b>活动奖励</b>：' + esc(rw) + '</p><p>时间：' + fmt(f.startAt).slice(5) + ' ~ ' + fmt(f.endAt).slice(5) + '（' + (f.state === 'active' ? '进行中' : '未开启') + '）</p>'); } catch (e) {}
      }
      return;
    }
    if (action === 'cyDebugJump') { debugJump(ds.k); return; }
  }

  /* ---------- 标签 / 活动 UI ---------- */
  function limitedTag(kind, id) {
    var lim = cfg().season.limited || {};
    var arr = kind === 'hero' ? (lim.heroes || []) : (lim.spirits || []);
    if (arr.indexOf(id) < 0) return '';
    var sid = (loadState().anchors.current_season_id || 'S1');
    return '<span class="cy-limtag" title="' + esc(lim.label || '赛季限定获取') + '">' + esc(sid) + ' ' + esc(lim.label || '赛季限定获取') + '</span>';
  }
  function eventsHtml() {
    var s = loadState(); var t = now();
    var insts = instancesAt(s, t);
    var list = insts.filter(function (x) { return x.state === 'active'; }).concat(insts.filter(function (x) { return x.state === 'upcoming'; }));
    if (!list.length) return '';
    return list.map(function (inst) {
      var def = inst.def; var act = inst.state === 'active' ? s.acts[inst.key] : null;
      var head = '<div class="cy-ev-h"><b>' + esc(inst.name) + '</b><span class="pill ' + (inst.state === 'active' ? 'cy-st-on' : 'cy-st-standby') + '">' + (inst.state === 'active' ? '进行中' : '未开启') + '</span><span class="cy-ev-cd">' + (inst.state === 'active' ? '剩余 <em data-cy-cd="' + inst.endAt + '">' + fmtLeft(inst.endAt - t) + '</em>' : '<em data-cy-until="' + inst.startAt + '">还有 ' + fmtLeft(inst.startAt - t) + '</em>') + '</span><button class="cy-det" data-act="cyActDetail" data-key="' + inst.key + '">详情</button></div>'
        + '<p class="cy-ev-d">' + esc(def.desc || '') + '</p>';
      var detBtn = '<button class="cy-det" data-act="cyActDetail" data-key="' + inst.key + '">活动详情</button>';
      var body = '';
      if (inst.state !== 'active') return '<div class="c cy-ev upcoming">' + head + '<div class="cy-ev-rw">奖励：' + (def.type === 'sign' ? (def.days || []).map(function (d) { return (d.rewards || []).map(rwText).join('+'); }).slice(0, 3).join(' ｜ ') : def.type === 'task' ? (def.tasks || []).map(function (x) { return x.name + ' → ' + (x.rewards || []).map(rwText).join('+'); }).join(' ｜ ') : (def.rewards || []).map(rwText).join('、')) + '</div></div>';
      if (def.type === 'sign') {
        var dayIdx = Math.floor((t - inst.startAt) / DAY); var total = (def.days || []).length;
        var todayDone = (act.lastSignDate === dateKey(t));
        var cols = (def.days || []).map(function (d, i) {
          var done = (act.signDays || []).indexOf(i) >= 0; var cur = i === dayIdx;
          var big = total >= 5 && (i === total - 1 || i === total - 3);
          return '<div class="cy-day' + (done ? ' done' : '') + (cur ? ' cur' : '') + (big ? ' cy-big' : '') + '"><b>第' + (i + 1) + '天' + (big ? '<i>大奖</i>' : '') + '</b><span class="cy-rws">' + (d.rewards || []).map(rwThumb).join('') + '</span><em>' + (done ? '已领' : cur ? '今日' : '') + '</em></div>';
        }).join('');
        body = '<div class="cy-days">' + cols + '</div><div class="cy-ev-act"><span class="cy-sub">已签到 ' + (act.signDays || []).length + ' / ' + total + ' 天</span><button class="btn ' + (todayDone ? 'p is-off' : 'pri') + ' sm" data-act="cyActSign" data-key="' + inst.key + '">' + (todayDone ? '今日已签到' : '签到领取第' + (Math.min(total, dayIdx + 1)) + '天') + '</button></div>';
      } else if (def.type === 'task') {
        body = '<div class="cy-tasks">' + (def.tasks || []).map(function (tk) {
          var cur = Math.min(tk.need, sumMetric(s, tk.metric, inst.startAt, Math.min(t, inst.endAt)));
          var done = cur >= tk.need; var claimed = act.claimed['t:' + tk.id];
          var tico = icon(tk.id === 'rankwin2' ? 'trophy' : (tk.id === 'spend200' ? 'shop' : 'task'));
          var tname = String(tk.name || '').replace(/（[^）]*）/g, '');
          return '<div class="cy-trow' + (done ? ' done' : '') + '"><span class="cy-tico">' + tico + '</span><div class="cy-tmid"><b title="' + esc(tk.name) + '">' + esc(tname) + '</b><div class="prog"><i style="width:' + Math.round(cur / tk.need * 100) + '%"></i></div><span>' + cur + ' / ' + tk.need + '</span></div><span class="cy-trw">' + (tk.rewards || []).map(rwThumb).join('') + '</span><button class="btn ' + (claimed ? 'p is-off' : (done ? 'pri' : 'p is-off')) + ' sm" data-act="cyActClaim" data-key="' + inst.key + '" data-task="' + tk.id + '">' + (claimed ? '已领取' : done ? '领取' : '未完成') + '</button></div>';
        }).join('') + '</div>';
      } else if (def.type === 'pve') {
        var cur2 = Math.min(def.need || 1, sumMetric(s, def.metric || 'pve', inst.startAt, Math.min(t, inst.endAt)));
        var done2 = cur2 >= (def.need || 1); var claimed2 = act.claimed['r'];
        body = '<div class="cy-ev-act"><span>挑战目标：' + esc(def.stage || 'PVE') + ' · 进度 ' + cur2 + ' / ' + (def.need || 1) + '</span><span class="cy-trw">' + (def.rewards || []).map(rwText).join('、') + '</span><button class="btn p sm" data-act="cyActGo">去挑战</button><button class="btn ' + (claimed2 ? 'p is-off' : (done2 ? 'pri' : 'p is-off')) + '" data-act="cyActClaim" data-key="' + inst.key + '">' + (claimed2 ? '已领取' : done2 ? '领取奖励' : '未完成') + '</button></div>';
      }
      return '<div class="c cy-ev">' + head + body + '</div>';
    }).join('');
  }

  /* ---------- 配置热更：加载 assets/cycle-config.json ---------- */
  try {
    fetch('assets/cycle-config.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (!j) return;
      merge(window.CYCLE_CONFIG, j);
      try { console.log('[cycle] config loaded v' + (j.version || 1)); } catch (e) {}
    }).catch(function () {});
  } catch (e) {}

  /* ---------- 导出 ---------- */
  window.CC.cycle = {
    boot: boot, settle: settle, now: now, dateKey: dateKey,
    seasonInfo: seasonInfo, weeklyInfo: weeklyInfo, tiers: tiers, tierIdxOf: tierIdxOf,
    state: loadState, config: cfg, debugInfo: debugInfo,
    activities: function (ts) { return instancesAt(loadState(), ts == null ? now() : ts); },
    actSign: actSign, actClaim: actClaim,
    coupons: coupons, usableCoupons: usableCoupons, bestCoupon: bestCoupon, useCoupon: useCoupon, issueCoupon: issueCoupon, claimAttachment: claimAttachment, couponLog: couponLog,
    scopeAllowed: scopeAllowed, streakMul: streakMul,
    noteSpend: noteSpend, onBattle: onBattle, onPveFirst: onPveFirst, onSpiritPull: onSpiritPull, onPveClear: onPveClear,
    debugJump: debugJump,
    page: function (name, p) {
      if (name === 'season') return pageSeason(p);
      if (name === 'coupon') return pageCoupon(p);
      if (name === 'cytime') return pageTime(p);
      return '';
    },
    act: act, lobbyChips: lobbyChips, eventsHtml: eventsHtml, limitedTag: limitedTag,
    _cfg: cfg
  };
})();
