/* ============================================================
 * 校园杀 · 学阶体系（v10 §5）· 模块文件 rank.js
 * 学术点驱动、10 大阶 × 4 小级；与学籍并列、双向可达。
 * 只读写大厅存档（cc_lobby_v3），经济走 grant/spend；不碰牌局内核。
 * ============================================================ */
(function () {
  'use strict';
  window.CC = window.CC || {};
  const L3 = () => window.__LV3;
  const TIERS = ['见习生', '课代表', '班干部', '年级生', '学霸', '校状元', '荣誉校友', '学生会', '校长室', '荣誉校长'];
  const SUB = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ'];
  const TIER_COLOR = ['#8C8577', '#2E8B74', '#3A6FB0', '#5F7FB0', '#B0722B', '#B0442B', '#7A4FBF', '#2F6BA8', '#8A5A2B', '#B01F1F'];

  // 40 小阶门槛（累计学术点，逐级递增）
  const RUNGS = [];
  (function () {
    let total = 0;
    for (let t = 0; t < 10; t++) {
      for (let s = 0; s < 4; s++) {
        const idx = t * 4 + s;
        const need = Math.round(100 * Math.pow(1.135, idx) / 10) * 10;
        RUNGS.push({ idx, t, s, name: TIERS[t], sub: SUB[s], need, total });
        total += need;
      }
    }
  })();

  // 学术途径（§5.1，全部免费；禁止奖学金购买）
  const AP_SRC = [
    { n: '对局完成', v: 10, cap: '每日 10 场计入', src: 'battle' },
    { n: '对局获胜', v: 20, cap: '每日 10 场计入', src: 'win' },
    { n: '收集学伴（首次）', v: 60, cap: '每名一次', src: 'hero' },
    { n: '学伴升阶', v: '50 / 150 / 450 / 1350', cap: '按阶一次性', src: 'heroUp' },
    { n: '收集卡背 / 头像框 / 称号', v: 30, cap: '每件一次', src: 'decor' },
    { n: '学灵升学 / 跳级', v: 40, cap: '每日 5 次计入', src: 'spirit' },
    { n: '学灵升级', v: 5, cap: '每日 10 次计入', src: 'spiritLv' },
    { n: '成就与任务', v: '10 ~ 50', cap: '按条目', src: 'task' },
    { n: 'PVE 章节首通', v: 50, cap: '每关一次', src: 'pveFirst' },
  ];

  // 学阶任务（§5.3 第三页签）
  const TASKS = [
    { id: 'rkBattle', n: '完成 1 场对局', ap: 15, need: 1, period: 'daily' },
    { id: 'rkWin', n: '获胜 1 场对局', ap: 20, need: 1, period: 'daily' },
    { id: 'rkPve', n: 'PVE 通关 1 关', ap: 15, need: 1, period: 'daily' },
    { id: 'rkHeroUp', n: '升阶 1 名学伴', ap: 50, need: 1, period: 'weekly' },
    { id: 'rkSpiritEvo', n: '学灵升学 1 次', ap: 50, need: 1, period: 'weekly' },
  ];

  /* ---------- 状态 ---------- */
  function S() { return L3().load(); }
  function r() {
    const s = S();
    if (!s.rank || typeof s.rank !== 'object') s.rank = {};
    const R = s.rank;
    if (!R.tasks || typeof R.tasks !== 'object') R.tasks = {};
    if (!R.wtasks || typeof R.wtasks !== 'object') R.wtasks = {};
    if (R.tasksDate !== L3().dateKey()) { R.tasks = {}; R.tasksDate = L3().dateKey(); }
    if (!R.apLog) R.apLog = [];
    return R;
  }
  function ap() { return (S().items || {}).ap || 0; }
  function weekKey() {
    const d = new Date(L3().TimeBase.now());
    const onejan = new Date(d.getFullYear(), 0, 1);
    const w = Math.ceil((((d - onejan) / 86400000) + onejan.getDay() + 1) / 7);
    return d.getFullYear() + '-W' + w;
  }
  function monthKey() { const d = new Date(L3().TimeBase.now()); return d.getFullYear() + '-' + (d.getMonth() + 1); }

  function curRung() {
    const a = ap(); let cur = RUNGS[0];
    for (const R of RUNGS) { if (a >= R.total) cur = R; else break; }
    return cur;
  }
  function nextRung() { return RUNGS[curRung().idx + 1] || null; }
  function title() { const c = curRung(); return c.name + ' · ' + c.sub; }
  function tierIdx() { return curRung().t; }

  function addAp(n, src, key) {
    if (!n) return false;
    const ok = L3().grant('ap', n, { source: '学阶 · ' + (src || '行为'), key: key ? 'ap:' + key : undefined });
    if (ok) {
      const R = r();
      R.apLog.push({ t: L3().TimeBase.now(), src: src || '', n });
      if (R.apLog.length > 60) R.apLog = R.apLog.slice(-60);
      const s = S(); s.rank = R; L3().save(s);
      syncBattleRank();
    }
    return ok;
  }

  // 特权（§5.2：只做外观与便利，不做数值碾压）
  function chalkBonus() { return tierIdx(); }            // 粉笔上限 +N/小时池
  function voucherBonus() { return tierIdx() * 5; }      // 每日奖学金上限 +
  function matBonus() { return tierIdx() * 5; }          // 学灵材料产出 +%（取整）
  function expBonus() { return tierIdx() * 5; }          // 学能获取 +%（取整）
  function pickBonus() { return Math.floor(tierIdx() / 3); } // 选将位（映射到底层加框）

  // 学阶 → 牌局侧选将规模（cc_save_v2.rank.level，只写等级映射，不动内核）
  function syncBattleRank() {
    try {
      const raw = localStorage.getItem('cc_save_v2');
      const sv = raw ? JSON.parse(raw) : {};
      sv.rank = sv.rank || { level: 1, spirit: 0, honor: 0 };
      const c = curRung();
      sv.rank.level = Math.max(1, Math.min(38, 1 + Math.round(c.idx * 37 / 39)));
      sv.rank.honor = Math.max(sv.rank.honor || 0, ap());
      localStorage.setItem('cc_save_v2', JSON.stringify(sv));
    } catch (e) {}
  }

  const PERKS = [
    '每日粉笔上限 +1', '每日奖学金上限 +5', '学灵材料产出 +5%', '结算学能 +5%', '学阶徽章 · 见习形制',
    '可禁用学伴', '每日粉笔上限累计 +5', '进阶学伴池', '选将位 +1', '专属头像框',
    '每日奖学金上限累计 +35', '学灵材料产出 +25%', '月度学业包升级', '牌面特效 · 墨竹', '选将位累计 +2',
    '学阶徽章 · 金边形制', '结算学能 +40%', '专属牌背 · 荣誉', '每周俸禄翻倍', '顶阶金色阵面',
  ];
  function tierPerk(t) { return PERKS[Math.min(PERKS.length - 1, t)] || '外观与便利特权'; }

  /* ---------- 周俸禄 / 月度学业包 ---------- */
  function salaryPreview() {
    const t = tierIdx();
    return [{ k: 'voucher', amount: 20 + t * 10 }, { k: 'spiritShard', amount: 1 + t }];
  }
  function monthPreview() {
    const t = tierIdx();
    return [{ k: 'voucher', amount: 60 + t * 20 }, { k: 'invokeTicket', amount: 1 }, { k: 'evoStone', amount: 1 + Math.floor(t / 2) }];
  }
  function claimSalary() {
    const R = r(); const wk = weekKey();
    if (R.salaryWeek === wk) { L3().toast('本周俸禄已领取'); return; }
    const s = S(); s.rank = R; L3().save(s);
    salaryPreview().forEach(p => L3().grant(p.k, p.amount, { source: '学阶周俸禄', key: 'salary:' + wk + ':' + p.k }));
    const s2 = S(); const R2 = r(); R2.salaryWeek = wk; s2.rank = R2; L3().save(s2);
    L3().resultModal({ title: '本周俸禄到账', sub: '按当前学阶发放，每周一可再领', rewards: salaryPreview().map(p => ({ k: p.k, amount: p.amount })) });
    if (window.CC && CC.rank) CC.rank.render && CC.rank.render();
  }
  function claimMonth() {
    const R = r(); const mk = monthKey();
    if (R.monthPack === mk) { L3().toast('本月学业包已领取'); return; }
    monthPreview().forEach(p => L3().grant(p.k, p.amount, { source: '月度学业包', key: 'month:' + mk + ':' + p.k }));
    const s = S(); const R2 = r(); R2.monthPack = mk; s.rank = R2; L3().save(s);
    L3().resultModal({ title: '月度学业包到账', sub: '每月 1 日刷新，内容随学阶提升', rewards: monthPreview().map(p => ({ k: p.k, amount: p.amount })) });
  }

  /* ---------- 任务钩子 ---------- */
  function mark(id, n = 1) {
    const R = r(); const t = TASKS.find(x => x.id === id);
    if (!t) return;
    const bag = t.period === 'weekly' ? R.wtasks : R.tasks;
    bag[id] = Math.min(t.need, (bag[id] || 0) + n);
    const s = S(); s.rank = R; L3().save(s);
  }
  function onBattle(win, mode) {
    mark('rkBattle');
    if (win) mark('rkWin');
    addAp(win ? 20 : 10, win ? '对局获胜' : '对局完成', 'day' + L3().dateKey() + ':' + (win ? 'w' : 'b') + ':' + (L3().load().stats.battles || 0));
  }
  function onPveFirst() { addAp(50, 'PVE 章节首通', 'pveF:' + (L3().load().pveCleared || []).length); }
  function onPveClear() { mark('rkPve'); }
  function onSpiritEvo() { mark('rkSpiritEvo'); addAp(40, '学灵升学/跳级', 'sp' + L3().dateKey() + ':' + (L3().load().stats.battles || 0)); }
  function onSpiritLv() { addAp(5, '学灵升级', 'splv' + L3().dateKey() + ':' + Date.now()); }
  function onHeroUp() { mark('rkHeroUp'); }

  function claimTask(id) {
    const t = TASKS.find(x => x.id === id); if (!t) return;
    const R = r(); const bag = t.period === 'weekly' ? R.wtasks : R.tasks;
    const done = (bag[id] || 0) >= t.need;
    const ck = 'rkTask:' + t.period + ':' + (t.period === 'weekly' ? weekKey() : L3().dateKey()) + ':' + id;
    if (!done) {
      L3().confirmModal({ title: '任务未完成', rows: [['任务', t.n], ['当前进度', (bag[id] || 0) + ' / ' + t.need]], off: true, offMsg: '还差 ' + (t.need - (bag[id] || 0)) + ' 次，去打一局对局就能推进', okText: '知道了' });
      return;
    }
    if (!L3().grant('ap', t.ap, { source: '学阶任务 · ' + t.n, key: ck })) { L3().toast('该任务奖励已领取'); return; }
    syncBattleRank();
    L3().toast('学术点 +' + t.ap);
    rerender();
  }

  /* ---------- 渲染 ---------- */
  function crestSVG(t, size) {
    const c = TIER_COLOR[t] || TIER_COLOR[0];
    return `<svg class="xj-crest" viewBox="0 0 72 80" style="width:${size || '7.2cqh'};height:auto" aria-hidden="true">
      <path d="M36 2 L68 14 V42 C68 60 52 72 36 78 C20 72 4 60 4 42 V14 Z" fill="${c}" stroke="#2A1B0E" stroke-width="3"/>
      <path d="M36 10 L60 19 V41 C60 55 48 64 36 69 C24 64 12 55 12 41 V19 Z" fill="rgba(255,246,224,.16)" stroke="rgba(255,246,224,.5)" stroke-width="1.5"/>
      <text x="36" y="46" text-anchor="middle" font-size="26" font-weight="900" fill="#FBF5E9" font-family="Songti SC,serif">${SUB[t === 9 ? 3 : (t % 4)]}</text>
      <circle cx="36" cy="76" r="4" fill="#E3B54A"/>
    </svg>`;
  }

  function rerender() {
    if (L3().route() === 'xuejie') L3().rerenderTop();
    L3().render();
  }

  function page() {
    const u = L3(); const R = r(); const c = curRung(); const nx = nextRung();
    const a = ap();
    const prog = nx ? a - c.total : c.need;
    const need = nx ? nx.total - c.total : 1;
    const tab = (window.CC && CC.rank && CC.rank._tab) || 'priv';
    let body = '';
    if (tab === 'priv') {
      body = `<div class="xj-ladder">${RUNGS.map(rg => {
        const got = a >= rg.total;
        const cur = rg.idx === c.idx;
        const canUp = nx && rg.idx === c.idx + 1 && a >= rg.total;
        const gap = rg.total - a;
        return `<button class="xj-step${cur ? ' now' : ''}${got ? ' done' : ' is-off'}" data-act="rkStep" data-i="${rg.idx}">
          <span class="xj-no" style="background:${TIER_COLOR[rg.t]}">${rg.sub}</span>
          <b>${rg.name} <i class="xj-sub">${rg.sub}</i></b><span class="xj-need">学术点 ${u.fmt(rg.total)}</span>
          ${cur ? '<em class="ok">当前</em>' : (canUp ? '<em class="ok">可升</em>' : (got ? '<em class="got">✓ 已达成</em>' : '<em class="lk">还差 ' + u.fmt(gap) + '</em>'))}
        </button>`;
      }).join('')}</div>
      <div class="xj-detail">
        <h3>${c.name} · ${c.sub}</h3>
        <div class="xj-perks">${['本阶特权', tierPerk(c.t), '下一阶特权', nx ? tierPerk(nx.t) : '已登顶'].join(' · ')}</div>
        ${nx ? `<div class="xj-gap">升至「${nx.name} · ${nx.sub}」还需 <b>${u.fmt(Math.max(0, nx.total - a))}</b> 学术点</div>` : '<div class="xj-gap">已达顶阶「荣誉校长」</div>'}
        <button class="btn p sm xj-privbtn" data-act="rkPriv">特权一览</button>
      </div>`;
    } else if (tab === 'src') {
      body = `<div class="xj-src">${AP_SRC.map(x => `<div class="xj-srcrow"><span class="i sq">${svgMini()}</span>
        <div class="mid"><b>${x.n}</b><span>${x.cap}</span></div><em>+${x.v}</em></div>`).join('')}</div>
        <p class="note">学术点只能通过游戏行为获得；本游戏不提供任何「购买学术点 / 购买学阶」入口。</p>`;
    } else {
      body = `<div class="xj-tasks">${TASKS.map(t => {
        const bag = t.period === 'weekly' ? R.wtasks : R.tasks;
        const p = Math.min(t.need, bag[t.id] || 0);
        const ck = 'rkTask:' + t.period + ':' + (t.period === 'weekly' ? weekKey() : u.dateKey()) + ':' + t.id;
        const claimed = !!(S().granted || {})[ck];
        return `<div class="growrow${p >= t.need ? ' done' : ''}">${icSq()}
          <div class="mid"><b>${t.n}</b><span class="meta">${t.period === 'weekly' ? '每周' : '每日'} · 完成领 ${t.ap} 学术点</span>${u.prog(p, t.need)}</div>
          ${claimed ? '<em class="got">✓ 已领</em>' : `<button class="btn ${p >= t.need ? 'pri' : 'p'} sm" data-act="rkTaskClaim" data-id="${t.id}">${p >= t.need ? '领取' : p + '/' + t.need}</button>`}
        </div>`;
      }).join('')}</div>`;
    }
    const wk = weekKey(); const salaryGot = R.salaryWeek === wk; const monthGot = R.monthPack === monthKey();
    return u.ui.head({ t: '学阶', s: '收集与养成的标尺 · 由学术点推动 · 与学籍并列', r: `<span class="bal">${iconAp()}<b>${u.fmt(a)}</b></span>` }) +
      `<div class="pg-body xj-wrap">
        <div class="xj-top">
          ${crestSVG(c.t, '8.8cqh')}
          <div class="xj-mid">
            <h2><i class="xj-tierline">第${SUB[c.t]}大阶</i>${c.name} <em>${c.sub}</em></h2>
            <div class="lvg-bar"><i style="width:${Math.min(100, Math.round(prog / need * 100))}%"></i></div>
            <div class="lvg-txt">${nx ? '距「' + nx.name + ' · ' + nx.sub + '」还差 <b>' + u.fmt(Math.max(0, nx.total - a)) + '</b> 学术点' : '已达顶阶'}</div>
          </div>
          <button class="btn p sm xj-link" data-act="member">学籍档案 ›</button>
        </div>
        ${u.ui.pgTabs([{ k: 'priv', n: '学阶特权' }, { k: 'src', n: '学术途径' }, { k: 'task', n: '学阶任务' }], tab, 'rkTab')}
        ${body}
        <div class="xj-foot">
          <div class="xj-sal"><b>本周俸禄</b><span>${salaryPreview().map(p => u.ui.money(p.k) + curNameOf(p.k) + '×' + p.amount).join(' · ')}</span>
            <button class="btn ${salaryGot ? 'p' : 'pri'} sm" data-act="rkSalary"${salaryGot ? ' disabled' : ''}>${salaryGot ? '本周已领' : '领取'}</button></div>
          <div class="xj-sal"><b>月度学业包</b><span>${monthPreview().map(p => u.ui.money(p.k) + curNameOf(p.k) + '×' + p.amount).join(' · ')}</span>
            <button class="btn ${monthGot ? 'p' : 'pri'} sm" data-act="rkMonth"${monthGot ? ' disabled' : ''}>${monthGot ? '本月已领' : '领取'}</button></div>
        </div>
      </div>`;
  }

  function curNameOf(k) { return { voucher: '奖学金', ticket: '学券', credit: '学分', star: '学星', chalk: '粉笔', ap: '学术点', lingyun: '学能', evoStone: '升学推荐信', transmute: '跳级申请表', invokeTicket: '招新报名表', spiritShard: '学灵碎片' }[k] || k; }
  function svgMini() { return '<svg class="ni" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 8v8M8 12h8"/></svg>'; }
  function icSq() { return '<span class="i sq">' + svgMini() + '</span>'; }
  function iconAp() { return '<svg class="ni" viewBox="0 0 24 24" style="width:2cqh;height:2cqh"><path d="M12 2l2.6 6.6L21 10l-5 4 1.8 6.8L12 17.2 6.2 20.8 8 14 3 10l6.4-1.4z" fill="#E3B54A" stroke="#8A6A22"/></svg>'; }

  function act(a, el, e) {
    const u = L3();
    switch (a) {
      case 'xuejie': u.nav('xuejie', {}); break;
      case 'rkTab': CC.rank._tab = el.dataset.tab; rerender(); break;
      case 'rkSalary': claimSalary(); break;
      case 'rkMonth': claimMonth(); break;
      case 'rkTaskClaim': claimTask(el.dataset.id); break;
      case 'rkPriv': u.rulesModal('学阶特权一览', `<p>特权只做<b>外观与便利</b>，不做数值碾压：选将位 +、每日粉笔上限 +、每日奖学金上限 +、学灵材料产出加成、结算学能加成、专属头像框与牌面特效。</p><p>当前：${tierPerk(curRung().t)}；粉笔上限 +${chalkBonus()}、奖学金上限 +${voucherBonus()}、材料产出 +${matBonus()}%。</p>`); break;
      case 'rkStep': {
        const rg = RUNGS[+el.dataset.i || 0];
        const a2 = ap();
        const gap = rg.total - a2;
        u.confirmModal({
          title: rg.name + ' · ' + rg.sub,
          rows: [['所需学术点', u.fmt(rg.total)], ['当前学术点', u.fmt(a2)], ['本阶特权', tierPerk(rg.t)]],
          off: gap > 0, offMsg: gap > 0 ? '还差 ' + u.fmt(gap) + ' 学术点：完成对局 / 学阶任务 / 学灵养成 / PVE 首通均可获得' : '',
          okText: gap > 0 ? '知道了' : '好的',
        });
        break;
      }
    }
  }

  window.CC.rank = {
    title, ap, tierIdx, addAp, chalkBonus, voucherBonus, matBonus, expBonus, pickBonus,
    onBattle, onPveFirst, onPveClear, onSpiritEvo, onSpiritLv, onHeroUp, mark,
    page, act, render: rerender, salaryPreview, monthPreview, weekKey, _tab: 'priv',
  };

  /* 注入样式 */
  const css = `
.xj-wrap{display:flex;flex-direction:column;gap:1.1cqh}
.xj-top{display:flex;align-items:center;gap:1.1cqw;padding:1.1cqh 1cqw;border-radius:14px;background:var(--dp);border:1px solid var(--dl)}
.xj-mid{flex:1;min-width:0;display:flex;flex-direction:column;gap:.4cqh}
.xj-mid h2{display:flex;align-items:baseline;gap:.4cqw;flex-wrap:wrap}
.xj-tierline{font-style:normal;font-size:max(10px,calc(1.02 * var(--u)));font-weight:800;color:#C9A227;background:rgba(201,162,39,.14);padding:.12em .65em;border-radius:999px;align-self:center}
.xj-mid h2 em{font-style:normal;font-size:calc(1.3 * var(--u));opacity:.85}
.xj-sub{font-style:normal;font-size:.72em;opacity:.8;margin-left:.15em}
.xj-sal .curi{width:2.2cqh;height:2.2cqh;vertical-align:-.35em;margin-right:.15em}
.xj-mid h2{font-size:calc(2.2 * var(--u));color:var(--warm);font-weight:900}
.xj-mid .lvg-bar{height:max(14px,1.9cqh)}
.xj-mid .lvg-txt{color:var(--warm2)}
.xj-mid .lvg-txt b{color:#FFE9BC}
.xj-link{align-self:flex-start}
.xj-ladder{display:flex;flex-direction:column;gap:.5cqh;max-height:44cqh;overflow:auto;padding-right:.4cqw}
.xj-step{display:flex;align-items:center;gap:.6cqw;padding:.8cqh .8cqw;border-radius:10px;border:1px solid var(--dl);background:var(--dp);color:var(--warm);cursor:pointer;font-family:inherit;text-align:left}
.xj-step.now{border-color:var(--gold-l);background:rgba(227,181,74,.12)}
.xj-step.is-off{opacity:.72}
.xj-no{width:3.2cqh;height:3.2cqh;border-radius:50%;display:grid;place-items:center;font-weight:900;color:#fff;font-size:calc(1.3 * var(--u));flex:0 0 auto}
.xj-step b{font-size:calc(1.5 * var(--u));white-space:nowrap}
.xj-need{margin-left:auto;font-size:calc(1.2 * var(--u));color:var(--warm2);font-variant-numeric:tabular-nums;white-space:nowrap}
.xj-step .ok{font-style:normal;font-size:calc(1.15 * var(--u));color:#8FE3B8;font-weight:800}
.xj-step .got{font-style:normal;font-size:calc(1.15 * var(--u));color:var(--warm2)}
.xj-step .lk{font-style:normal;font-size:calc(1.15 * var(--u));color:#E8B4A0}
.xj-detail{padding:1cqh 1cqw;border-radius:12px;border:1px solid var(--paper-line);background:var(--paper);color:var(--ink);display:flex;flex-direction:column;gap:.5cqh}
.xj-detail h3{font-size:calc(1.7 * var(--u))}
.xj-perks{font-size:calc(1.2 * var(--u));color:#6f6656;line-height:1.5}
.xj-gap{font-size:calc(1.3 * var(--u))}
.xj-gap b{color:var(--red);font-variant-numeric:tabular-nums}
.xj-src,.xj-tasks{display:flex;flex-direction:column;gap:.55cqh}
.xj-srcrow{display:flex;align-items:center;gap:.6cqw;padding:.8cqh .8cqw;border-radius:10px;background:var(--paper);color:var(--ink)}
.xj-srcrow .mid{display:flex;flex-direction:column;gap:.15cqh;min-width:0}
.xj-srcrow .mid b{font-size:calc(1.3 * var(--u))}
.xj-srcrow .mid span{font-size:calc(1.1 * var(--u));color:#6f6656}
.xj-srcrow em{margin-left:auto;font-style:normal;font-weight:900;color:var(--red);font-size:calc(1.3 * var(--u));white-space:nowrap}
.xj-foot{display:flex;flex-direction:column;gap:.55cqh}
.xj-sal{display:flex;align-items:center;gap:.6cqw;padding:.8cqh .8cqw;border-radius:10px;background:var(--dp);border:1px solid var(--dl);color:var(--warm)}
.xj-sal b{font-size:calc(1.35 * var(--u));white-space:nowrap}
.xj-sal span{font-size:calc(1.15 * var(--u));color:var(--warm2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.xj-sal .btn{margin-left:auto}
.xj-strip{display:flex;align-items:center;gap:.5cqw;width:100%;margin-top:.5cqh;padding:.55cqh .7cqw;border-radius:10px;border:1px solid var(--dl);background:var(--dp);color:var(--warm);cursor:pointer;font-family:inherit;font-size:calc(1.25 * var(--u))}
.xj-strip em{font-style:normal;margin-left:auto;color:#FFE9BC}`;
  const st = document.createElement('style');
  st.id = 'cc-rank-css';
  st.textContent = css;
  document.head.appendChild(st);
})();
