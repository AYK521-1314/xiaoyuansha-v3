/* ============================================================
 * 校园杀 · PVE 体系（v10 §4）· 模块文件 pve.js
 * 学期闯关(12关)/自习室试炼/学伴列传/社团乱斗/校园活动场。
 * 牌局复用内核：仅经 cc_match_* + cc_pve_run 外壳协议进出，
 * 不改内核/事件/triggerEnter；掉落走 settleBattle（battleId 幂等）。
 * ============================================================ */
(function () {
  'use strict';
  window.CC = window.CC || {};
  const L3 = () => window.__LV3;

  /* ---------- 关卡配置表（第一章 · 12 关，可继续扩） ---------- */
  const CH1 = [
    { id: 1, name: '开学摸底', type: 'normal', ai: '随机出牌', rec: 300 },
    { id: 2, name: '新生报到', type: 'normal', ai: '随机出牌', rec: 320 },
    { id: 3, name: '班级值日', type: 'normal', ai: '随机出牌', rec: 340 },
    { id: 4, name: '社团招新', type: 'event', ev: 'quiz' },
    { id: 5, name: '随堂小测', type: 'elite', ai: '优先攻击/闪避', rec: 380 },
    { id: 6, name: '期中复习', type: 'normal', ai: '会集火', rec: 400 },
    { id: 7, name: '期中统考', type: 'boss', ai: '按血量决策', rec: 430 },
    { id: 8, name: '运动会', type: 'normal', ai: '会集火', rec: 450 },
    { id: 9, name: '文艺汇演', type: 'event', ev: 'buff' },
    { id: 10, name: '期末复习', type: 'elite', ai: '优先攻击/闪避', rec: 480 },
    { id: 11, name: '补考风波', type: 'event', ev: 'card' },
    { id: 12, name: '期末统考', type: 'boss', ai: '保留妙计 · 按血量决策', rec: 520 },
  ];
  const DIFFS = [
    { k: 'easy', n: '随堂', mul: 1, star: 1, ai: '随机出牌' },
    { k: 'norm', n: '月考', mul: 1.5, star: 2, ai: '优先攻击/闪避 · 会集火' },
    { k: 'hard', n: '统考', mul: 2, star: 3, ai: '保留妙计 · 按血量决策' },
  ];
  const TYPE_NAME = { normal: '普通', elite: '精英', boss: '首领', event: '事件' };
  const SCENE = {
    term: 'assets/v10/scene_term.webp', study: 'assets/v10/scene_study.webp',
    bio: 'assets/v10/scene_bio.webp', club: 'assets/v10/scene_club.webp', event: 'assets/v10/scene_event.webp',
  };

  /* ---------- 状态 ---------- */
  function S() { return L3().load(); }
  function P() {
    const s = S();
    if (!s.pve || typeof s.pve !== 'object') s.pve = {};
    const p = s.pve;
    if (!p.lv || typeof p.lv !== 'object') p.lv = {};
    if (!p.claimed || typeof p.claimed !== 'object') p.claimed = {};
    if (!p.club || typeof p.club !== 'object') p.club = { best: 0 };
    if (!p.event || typeof p.event !== 'object') p.event = { pts: 0, claimed: {} };
    return p;
  }
  function saveP(p) { const s = S(); s.pve = p; L3().save(s); }
  function lvKey(id, diff) { return 'ch1-' + id + ':' + (diff || ''); }
  function lvRec(id) { return P().lv['ch1-' + id] || { stars: 0, first: false, wins: 0 }; }
  function chapterCleared() { return CH1.filter(l => lvRec(l.id).first).length; }
  function chapterStars() { return CH1.reduce((a, l) => a + (lvRec(l.id).stars || 0), 0); }
  function unlocked(id) {
    if (id === 1) return true;
    const l = CH1.find(x => x.id === id);
    if (!l) return false;
    if (l.type === 'boss' && id === 12) return chapterCleared() >= 8 && lvRec(id - 1).first;
    return lvRec(id - 1).first === true;
  }

  function spendChalk(n) {
    const u = L3(); const s = S();
    const cr = u.chalkRegen(s);
    if (cr.cur < n) return false;
    s.items.chalk = cr.cur - n;
    u.save(s);
    return true;
  }
  function chalkInfo() { return L3().chalkRegen(S()); }

  /* ---------- 牌局桥 ---------- */
  function startBattle(cfg) {
    const u = L3();
    if (!spendChalk(cfg.chalkCost || 2)) {
      u.confirmModal({
        title: '粉笔不足', rows: [['本次消耗', (cfg.chalkCost || 2) + ' 粉笔'], ['当前粉笔', chalkInfo().cur], ['恢复速度', '每小时 +1（上限随学阶提升）']],
        off: true, offMsg: '可用奖学金兑换 2 粉笔（消耗池），或等待自然恢复',
        okText: '去兑换',
        onOk: () => { if (u.spend('voucher', 20, '购买粉笔')) { const s = S(); s.items.chalk = (s.items.chalk || 0) + 2; u.save(s); u.toast('粉笔 +2'); u.rerenderTop(); } else u.toast('奖学金不足'); },
      });
      return;
    }
    const run = {
      id: cfg.id, kind: cfg.kind, diff: cfg.diff || 'easy', name: cfg.name,
      battleId: cfg.battleId || ('pve:' + cfg.id + ':' + Date.now()),
      at: u.TimeBase.now(),
    };
    try {
      localStorage.setItem('cc_pve_run', JSON.stringify(run));
      localStorage.setItem('cc_match_pending', '1');
      localStorage.setItem('cc_match_mode', 'kewen');
      localStorage.setItem('cc_match_name', cfg.name || '学期闯关');
    } catch (e) {}
    window.location.href = 'index.html';
  }

  function onSettle() {
    const u = L3();
    let run = null;
    try { run = JSON.parse(localStorage.getItem('cc_pve_run') || 'null'); } catch (e) {}
    if (!run || !run.result) return;
    try { localStorage.removeItem('cc_pve_run'); } catch (e) {}
    const win = run.result === 'win';
    const p = P();
    if (win) {
      const rec = lvRec(run.kind === 'ch1' ? run.id : run.id);
      const diff = DIFFS.find(d => d.k === run.diff) || DIFFS[0];
      const key = run.kind === 'ch1' ? 'ch1-' + run.id : run.id;
      const first = !p.lv[key] || !p.lv[key].first;
      p.lv[key] = {
        stars: Math.max(rec.stars || 0, diff.star),
        first: true,
        wins: (rec.wins || 0) + 1,
      };
      saveP(p);
      const out = u.settleBattle(run.battleId, 'pve-clear', { mode: 'pve', pveId: key });
      if (window.CC.rank) {
        CC.rank.onPveClear();
        if (first) CC.rank.onPveFirst();
      }
      const nx = CH1.find(l => l.id === +run.id + 1 && run.kind === 'ch1');
      u.modal(`<div class="c mc${first ? ' pve-first' : ''}">
        <div class="mh"><h3>${first ? '首次通关！' : '通关'}</h3></div>
        ${first ? '<p class="pve-fh">首通奖励已发放</p>' : ''}
        <div class="pve-stars">${[1, 2, 3].map(i => `<i class="${i <= diff.star ? 'on' : ''}">★</i>`).join('')}</div>
        <p class="msub">${run.name} · ${diff.n}难度 · 星级按难度计（统考 3 星）</p>
        <div class="rgrid">${(out.voucher ? [{ k: 'voucher', amount: out.voucher }] : []).concat(out.ticket ? [{ k: 'ticket', amount: out.ticket }] : [], out.credit ? [{ k: 'credit', amount: out.credit }] : []).map(r => `<div class="rbadge">${u.ui.money(r.k)}<b>${curNameOf(r.k)}</b><span>×${u.fmt(r.amount)}</span></div>`).join('')}</div>
        <div class="mact">
          <button class="btn p" data-act="pveRetry" data-id="${run.id}" data-kind="${run.kind}" data-diff="${run.diff}">重打</button>
          ${nx ? `<button class="btn pri" data-act="pveNext" data-id="${nx.id}">下一关</button>` : '<button class="btn pri" data-act="pveMap">返回地图</button>'}
        </div></div>`);
    } else {
      u.modal(`<div class="c mc"><div class="mh"><h3>挑战失败</h3></div>
        <p class="msub">${run.name} · 本次粉笔已消耗，掉落仅在通关时结算</p>
        <div class="mact">
          <button class="btn p" data-act="pveMap">返回地图</button>
          <button class="btn pri" data-act="pveRetry" data-id="${run.id}" data-kind="${run.kind}" data-diff="${run.diff}">再试一次</button>
        </div></div>`);
    }
  }


  function pIco(name) {
    const I = {
      book: '<path d="M4 5.5C6.5 4 9 4 12 5.5 15 4 17.5 4 20 5.5V19c-2.5-1.5-5-1.5-8 0-3-1.5-5.5-1.5-8 0z" fill="rgba(227,181,74,.28)" stroke="#E3B54A" stroke-width="1.4"/><path d="M12 5.5V19" stroke="#E3B54A" stroke-width="1.2"/>',
      candle: '<rect x="10" y="8" width="4" height="11" rx="1" fill="rgba(227,181,74,.3)" stroke="#E3B54A" stroke-width="1.3"/><path d="M12 3c1.5 2 2.5 3 2.5 4.2A2.5 2.5 0 0112 9.5 2.5 2.5 0 019.5 7.2C9.5 6 10.5 5 12 3z" fill="#E3B54A"/>',
      mask: '<path d="M4 9c2.5-1.5 5-2 8-2s5.5.5 8 2c-.5 5-3.5 8-8 8s-7.5-3-8-8z" fill="rgba(227,181,74,.25)" stroke="#E3B54A" stroke-width="1.4"/><circle cx="9" cy="11" r="1.2" fill="#E3B54A"/><circle cx="15" cy="11" r="1.2" fill="#E3B54A"/>',
      flag: '<path d="M6 4v16" stroke="#E3B54A" stroke-width="1.6"/><path d="M6 5h11l-2.5 3.5L17 12H6z" fill="rgba(227,181,74,.3)" stroke="#E3B54A" stroke-width="1.3"/>',
      lantern: '<ellipse cx="12" cy="12" rx="5" ry="6" fill="rgba(227,181,74,.3)" stroke="#E3B54A" stroke-width="1.4"/><path d="M12 3v3M12 18v3M9 6h6M9 18h6" stroke="#E3B54A" stroke-width="1.3"/>',
      chalk: '<rect x="4" y="10" width="14" height="5" rx="2.5" transform="rotate(-25 11 12)" fill="rgba(227,181,74,.3)" stroke="#E3B54A" stroke-width="1.3"/>',
    };
    return '<svg class="pvi" viewBox="0 0 24 24" aria-hidden="true">' + (I[name] || I.book) + '</svg>';
  }

  /* ---------- 页面：闯关首页（v11：差异化横幅 + 进度环 + 规则卡 + 推荐大卡） ---------- */
  function pageHub() {
    const u = L3();
    const mods = [
      { k: 'pveMap', t: '学期闯关', d: '主线推图 · 12 关', img: 'assets/v11/banner_term.webp', fallback: SCENE.term, tint: '#B8622A', prog: chapterCleared() + '/12', ring: chapterCleared() / 12, ico: pIco('book') },
      { k: 'pveRogue', t: '自习室试炼', d: 'Roguelike · 8 层', img: 'assets/v11/banner_study.webp', fallback: SCENE.study, tint: '#8A5A2B', prog: '随机事件', ring: null, ico: pIco('candle') },
      { k: 'pveBio', t: '学伴列传', d: '角色关卡 · 首通掉学灵材料', img: 'assets/v11/banner_bio.webp', fallback: SCENE.bio, tint: '#7A4FBF', prog: '5 关/学伴', ring: null, ico: pIco('mask') },
      { k: 'pveClub', t: '社团乱斗', d: '4 关连战 · 增益羁绊', img: 'assets/v11/banner_club.webp', fallback: SCENE.club, tint: '#2E8B74', prog: '周挑战', ring: null, ico: pIco('flag') },
      { k: 'pveEvent', t: '校园活动场', d: '轮替限时 · 每日 2 次奖励', img: 'assets/v11/banner_event.webp', fallback: SCENE.event, tint: '#B03A2E', prog: '积分轴', ring: null, ico: pIco('lantern') },
    ];
    const c = chalkInfo();
    const contId = Math.min(12, chapterCleared() + 1);
    const contL = CH1.find(l => l.id === contId) || CH1[0];
    return u.ui.head({ t: '闯关', s: 'PVE 五大玩法 · 消耗粉笔 · 首通奖励丰厚', r: '' }) +
      `<div class="pg-body pv-hub">
        <div class="pv-chalkbar">
          <span class="pcb-ico">${pIco('chalk')}</span>
          <div class="pcb-mid"><b>粉笔 ${c.cur} / ${c.max}</b>
            <div class="pcb-bar"><i style="width:${Math.round(c.cur / c.max * 100)}%"></i></div>
            <em>${c.nextMs ? '恢复中 · 下一支 ' + Math.ceil(c.nextMs / 60000) + ' 分钟' : '粉笔已满'}</em></div>
        </div>
        ${mods.map(m => `<button class="pv-mod v11" data-act="${m.k}" style="--tint:${m.tint}" data-img="${m.img}">
          <span class="pv-mod-bg"><img src="${m.img}" alt="" onerror="this.src='${m.fallback}'"></span>
          <span class="pv-mod-t"><b>${m.ico}${m.t}</b><em>${m.d}</em></span>
          ${m.ring != null ? `<span class="pv-ring sm"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="18" fill="none" stroke="rgba(251,245,233,.25)" stroke-width="5"/><circle cx="22" cy="22" r="18" fill="none" stroke="#E3B54A" stroke-width="5" stroke-dasharray="${(m.ring * 113).toFixed(1)} 113" stroke-linecap="round" transform="rotate(-90 22 22)"/></svg><b>${m.prog}</b></span>`
            : `<span class="pv-mod-p">${m.prog}</span>`}</button>`).join('')}
        <div class="pv-rule">
          <span class="pvr-ico">${pIco('book')}</span>
          <div class="pvr-mid"><b>本章规则 · 第一章「早读」</b><span>每回合开始时，若手牌 ≤3 则摸 1 张（对局内自动生效）。规则每章轮换，点右上标签可查看。</span></div>
          <span class="pvr-tag">适用 1-12 关</span>
        </div>
        <button class="pv-continue" data-act="pveStart" data-id="${contL.id}" data-diff="easy">
          <img src="assets/v11/card_continue.webp" alt="" onerror="this.style.display='none'">
          <span class="pvc-t"><em>本周推荐 · 继续闯关</em><b>${contL.name}</b><i>第 ${contL.id} 关 · 推荐学力 ${contL.rec} · 首通 奖学金 +30</i></span>
          <span class="pvc-go">继续 →</span>
        </button>
      </div>`;
  }
  function chalkChip() {
    const c = chalkInfo();
    return `<span class="bal pv-chalk">粉笔 <b>${c.cur}/${c.max}</b>${c.nextMs ? '<i>恢复中</i>' : ''}</span>`;
  }

  /* ---------- 页面：学期闯关地图（v11：节点类型外形 + 发光路径 + 关卡详情卡） ---------- */
  function pageMap() {
    const u = L3();
    const sel = (window.CC.pve._sel != null) ? window.CC.pve._sel : Math.min(12, chapterCleared() + 1);
    const nodes = CH1.map((l, i) => {
      const t = i / (CH1.length - 1);
      const x = 8 + t * 84;
      const y = 52 - Math.sin(t * Math.PI * 2.2) * 30;
      return { l, x, y };
    });
    const pathD = nodes.map((n, i) => (i ? 'L' : 'M') + n.x.toFixed(1) + ' ' + n.y.toFixed(1)).join(' ');
    const selL = CH1.find(l => l.id === sel) || CH1[0];
    const selRec = lvRec(selL.id);
    const diff = (window.CC.pve._diff) || 'easy';
    const stars = chapterStars();
    const nodeShape = (t) => t === 'boss' ? 'hex' : t === 'elite' ? 'dia' : t === 'event' ? 'qst' : 'rnd';
    return u.ui.head({ t: '学期闯关', s: '第一章 · 学期风云', r: chalkChip() }) +
      `<div class="pg-body pv-map" style="background-image:url('${SCENE.term}')">
        <button class="pv-rtag" data-act="pveRule">${pIco('book')} 场景规则「早读」</button>
        <div class="pv-ring"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="18" fill="none" stroke="rgba(251,245,233,.25)" stroke-width="5"/><circle cx="22" cy="22" r="18" fill="none" stroke="#E3B54A" stroke-width="5" stroke-dasharray="${(chapterCleared() / 12 * 113).toFixed(1)} 113" stroke-linecap="round" transform="rotate(-90 22 22)"/></svg><b>${chapterCleared()}/12</b></div>
        <svg class="pv-path" viewBox="0 0 100 88" preserveAspectRatio="none">
          <defs><filter id="pvGlow"><feGaussianBlur stdDeviation="1.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
          <path d="${pathD}" fill="none" stroke="rgba(227,181,74,.28)" stroke-width="2.6" filter="url(#pvGlow)"/>
          <path d="${pathD}" fill="none" stroke="rgba(251,245,233,.75)" stroke-width="1" stroke-dasharray="2.4 1.8"/>
        </svg>
        ${nodes.map(n => {
          const rec = lvRec(n.l.id);
          const un = unlocked(n.l.id);
          const cur = n.l.id === sel;
          const sh = nodeShape(n.l.type);
          const cls = 'pv-node ' + sh + ' ' + n.l.type + (rec.first ? ' done' : '') + (un ? '' : ' lock') + (cur ? ' cur' : '');
          return `<button class="${cls}" data-act="pveNode" data-id="${n.l.id}" style="left:${n.x}%;top:${n.y}%">
            ${rec.first ? '<i class="pv-check">✓</i>' : (un ? (n.l.type === 'event' ? '<i class="pv-qm">?</i>' : '') : '<i class="pv-lock">🔒</i>')}
            <span class="pv-star">${rec.first ? '★'.repeat(rec.stars || 1) : ''}</span>
            <em>${n.l.name}</em></button>`;
        }).join('')}
        <div class="pv-track">${[[6, '奖学金 ×30', 'voucher'], [12, '学灵碎片 ×10', 'spiritShard'], [18, '升学推荐信 ×2', 'evoStone']].map(([n, r, ik]) => `
          <span class="pv-tk${stars >= n ? ' on' : ''}"><b>${n}★</b><span class="pv-tk-i">${u.ui.money(ik)}</span><em>${r}</em>${stars >= n && !P().claimed['tk' + n] ? `<button class="btn pri sm" data-act="pveTk" data-n="${n}">领取</button>` : ''}</span>`).join('')}</div>
        <div class="pv-card">
          <h3>${selL.name} <span class="qb q-${selL.type === 'boss' ? 'legend' : selL.type === 'elite' ? 'elite' : selL.type === 'event' ? 'rare' : 'common'}">${TYPE_NAME[selL.type]}</span></h3>
          ${selL.type === 'event' ? `<p class="pv-ev">事件关 · 不战斗，做出选择即可获得奖励</p>` : `
          <div class="pv-meta"><span>推荐学力 <b>${selL.rec}</b></span><span>敌方 AI <b>${selL.ai}</b></span><span class="pv-first">${u.ui.money('voucher')}首通 <b>奖学金 +30</b></span></div>
          <div class="pv-foes">${['cs', 'lv', 'cs', 'lv'].slice(0, selL.type === 'boss' ? 4 : 3).map((h, i) => `<img src="assets/v6/char_${i % 2 ? 'linsheng' : 'changsheng'}.jpg" alt="">`).join('')}</div>
          <div class="pv-diffs">${DIFFS.map(d => `<button class="chip${diff === d.k ? ' on' : ''}" data-act="pveDiff" data-k="${d.k}">${d.n}（×${d.mul}）</button>`).join('')}</div>`}
          ${!unlocked(selL.id) ? `<button class="btn p is-off" data-act="pveLock">未解锁 · 通关第 ${selL.id - 1} 关解锁</button>`
            : (selL.type === 'event'
              ? `<button class="btn pri" data-act="pveEventDo" data-id="${selL.id}">进入事件（2 粉笔）</button>`
              : `<button class="btn pri" data-act="pveStart" data-id="${selL.id}" data-diff="${diff}">开始（2 粉笔）</button>`)}
          ${selRec.first ? `<span class="pv-done">已通关 · ${'★'.repeat(selRec.stars || 1)}</span>` : ''}
        </div>
      </div>`;
  }

  /* ---------- 事件关（答题 / 抽增益 / 换卡） ---------- */
  const EVENTS = {
    quiz: {
      title: '社团招新 · 答题', q: '「校园杀」里，出牌阶段选中手牌后应该？',
      opts: [
        { t: '点目标使用', ok: true, r: '回答正确！获得 奖学金 ×20', grant: [{ k: 'voucher', a: 20 }] },
        { t: '直接弃掉', ok: false, r: '答错了，获得 学券 ×30 作为安慰', grant: [{ k: 'ticket', a: 30 }] },
        { t: '跳过回合', ok: false, r: '答错了，获得 学分 ×20', grant: [{ k: 'credit', a: 20 }] },
      ],
    },
    buff: {
      title: '文艺汇演 · 抽增益', q: '选一张增益卡带走（随机生效）',
      opts: [
        { t: '抽增益卡', ok: true, r: '获得 学能 ×40', grant: [{ k: 'lingyun', a: 40 }] },
        { t: '抽增益卡（换一张）', ok: true, r: '获得 学灵碎片 ×8', grant: [{ k: 'spiritShard', a: 8 }] },
        { t: '放弃', ok: true, r: '获得 奖学金 ×10', grant: [{ k: 'voucher', a: 10 }] },
      ],
    },
    card: {
      title: '补考风波 · 换卡', q: '用一张旧卡换一件材料',
      opts: [
        { t: '换 升学推荐信 ×1', ok: true, r: '获得 升学推荐信 ×1', grant: [{ k: 'evoStone', a: 1 }] },
        { t: '换 跳级申请表 ×1', ok: true, r: '获得 跳级申请表 ×1', grant: [{ k: 'transmute', a: 1 }] },
        { t: '换 招新报名表 ×1', ok: true, r: '获得 招新报名表 ×1', grant: [{ k: 'invokeTicket', a: 1 }] },
      ],
    },
  };

  function doEvent(id) {
    const u = L3(); const l = CH1.find(x => x.id === id); if (!l) return;
    if (!spendChalk(2)) { u.toast('粉笔不足，可等待恢复或用奖学金兑换'); return; }
    const ev = EVENTS[l.ev];
    const p = P();
    const rec = lvRec(id);
    p.lv['ch1-' + id] = { stars: Math.max(rec.stars || 0, 3), first: true, wins: (rec.wins || 0) + 1 };
    saveP(p);
    if (window.CC.rank) { CC.rank.onPveClear(); if (!rec.first) CC.rank.onPveFirst(); }
    u.modal(`<div class="c mc"><div class="mh"><h3>${ev.title}</h3></div>
      <p class="msub">${ev.q}</p>
      <div class="mact pv-evopts">${ev.opts.map((o, i) => `<button class="btn p" data-act="pveEventPick" data-id="${id}" data-i="${i}">${o.t}</button>`).join('')}</div></div>`);
  }
  function pickEvent(id, i) {
    const u = L3(); const l = CH1.find(x => x.id === id); const ev = EVENTS[l.ev]; const o = ev.opts[i];
    o.grant.forEach(g => u.grant(g.k, g.a, { source: '事件关 · ' + l.name }));
    u.resultModal({ title: '事件完成', sub: o.r, rewards: o.grant.map(g => ({ k: g.k, amount: g.a })) });
  }

  /* ---------- 自习室试炼（Roguelike 简版） ---------- */
  function pageRogue() {
    const u = L3(); const P0 = P();
    const run = P0.rogue || { floor: 0, hp: 10, coins: 0, buffs: [], alive: true };
    if (!P0.rogue) { P0.rogue = run; saveP(P0); }
    const floor = Math.min(8, run.floor + 1);
    const isBoss = floor === 4 || floor === 8;
    const nodes = [
      { k: 'fight', t: '战斗', d: '战胜推进一层' },
      { k: 'event', t: '事件', d: '三选一校园妙计' },
      { k: 'shop', t: '商店', d: '积分币买增益' },
    ];
    return u.ui.head({ t: '自习室试炼', s: 'Roguelike · 8 层随机 · 死亡结束本局', r: `<span class="bal">学力 <b>${run.hp}</b></span><span class="bal">积分币 <b>${run.coins}</b></span>` }) +
      `<div class="pg-body pv-rogue" style="background-image:url('${SCENE.study}')">
        <div class="pv-rstat"><b>第 ${floor} 层 ${isBoss ? '· 首领' : ''}</b><span>已获妙计：${run.buffs.length ? run.buffs.join(' · ') : '无'}</span></div>
        <div class="pv-rnodes">${nodes.map(n => `<button class="pv-rn" data-act="pveRogueNode" data-k="${n.k}"><b>${n.t}</b><em>${n.d}</em></button>`).join('')}</div>
        <div class="pv-card">
          <h3>本局规则</h3>
          <p class="pv-ev">死亡即本局结束，保留已获得的学灵材料与学券。层 4 与层 8 为首领。</p>
          <div class="mact"><button class="btn p" data-act="pveHub">返回闯关首页</button>
          <button class="btn pri" data-act="pveRogueFight" data-boss="${isBoss ? 1 : 0}">${isBoss ? '挑战层首领' : '开始本层战斗'}（2 粉笔）</button></div>
        </div>
      </div>`;
  }
  function rogueNode(k) {
    const u = L3(); const P0 = P(); const run = P0.rogue;
    if (k === 'fight') { startBattle({ id: 'rogue' + (run.floor + 1), kind: 'rogue', diff: run.floor >= 3 ? 'norm' : 'easy', name: '自习室试炼 · 第' + (run.floor + 1) + '层', chalkCost: 2 }); return; }
    if (k === 'event') {
      const pool = ['专注', '笔记', '互助', '速记', '深呼吸'];
      const b = pool[Math.floor(Math.random() * pool.length)];
      run.buffs.push(b); run.hp = Math.min(10, run.hp + 1); saveP(P0);
      u.resultModal({ title: '自习室事件', sub: '获得校园妙计「' + b + '」，学力 +1', rewards: [] });
      return;
    }
    if (k === 'shop') {
      u.confirmModal({
        title: '自习室小卖部', rows: [['学力回复 +3', '10 积分币'], ['获得 学灵碎片 ×5', '15 积分币'], ['当前积分币', run.coins]],
        okText: '买学力 +3', onOk: () => {
          if (run.coins < 10) { u.toast('积分币不足'); return; }
          run.coins -= 10; run.hp = Math.min(10, run.hp + 3); saveP(P0); u.toast('学力 +3'); L3().rerenderTop();
        },
      });
    }
  }

  /* ---------- 学伴列传 ---------- */
  function pageBio() {
    const u = L3(); const P0 = P();
    const heroes = (u.HEROES || []).slice(0, 6);
    return u.ui.head({ t: '学伴列传', s: '每名学伴一条 5 关小传 · 首通掉学灵材料', r: chalkChip() }) +
      `<div class="pg-body pv-bio" style="background-image:url('${SCENE.bio}')">
        ${heroes.map(h => {
          const cleared = [1, 2, 3, 4, 5].filter(n => (P0.lv['bio:' + h.k + ':' + n] || {}).first).length;
          return `<div class="pv-bcard">
            <img src="assets/v6/char_${h.k === 'lv' ? 'linsheng' : 'changsheng'}.jpg" alt="">
            <div class="mid"><b>${h.name || h.k}</b><span>${cleared} / 5 关</span>
              <div class="pv-bstages">${[1, 2, 3, 4, 5].map(n => {
                const rec = P0.lv['bio:' + h.k + ':' + n] || {};
                const un = n === 1 || (P0.lv['bio:' + h.k + ':' + (n - 1)] || {}).first;
                return `<button class="pv-bstage${rec.first ? ' done' : ''}${un ? '' : ' lock'}" data-act="pveBioStart" data-h="${h.k}" data-n="${n}"${un ? '' : ' disabled'}>${n}</button>`;
              }).join('')}</div>
            </div>
            <button class="btn pri sm" data-act="pveBioStart" data-h="${h.k}" data-n="${[1, 2, 3, 4, 5].find(n => !(P0.lv['bio:' + h.k + ':' + n] || {}).first) || 5}">挑战</button>
          </div>`;
        }).join('')}
      </div>`;
  }

  /* ---------- 社团乱斗 ---------- */
  function pageClub() {
    const u = L3(); const P0 = P();
    const run = P0.club;
    const stage = Math.min(4, (run.stage || 0) + 1);
    return u.ui.head({ t: '社团乱斗', s: '4 关连战 · 每层三选一增益 · 独立周榜（本地）', r: `<span class="bal">本周最佳 <b>${run.best || 0} 胜</b></span>` }) +
      `<div class="pg-body pv-club" style="background-image:url('${SCENE.club}')">
        <div class="pv-card">
          <h3>第 ${stage} / 4 关</h3>
          <p class="pv-ev">当前增益：${(run.buffs || []).join(' · ') || '无'}。连续战斗可触发羁绊：同系增益 ×2 时全队学力 +1。</p>
          <div class="mact"><button class="btn p" data-act="pveHub">返回</button>
          <button class="btn pri" data-act="pveClubStart">开始第 ${stage} 关（2 粉笔）</button></div>
        </div>
      </div>`;
  }
  function clubBuffPick(i) {
    const u = L3(); const P0 = P(); const run = P0.club;
    const pool = ['热血啦啦队', '纪律督导', '后勤补给', '战术板', '观众加油'];
    const b = pool[i % pool.length];
    run.buffs = (run.buffs || []).concat([b]);
    run.stage = (run.stage || 0) + 1;
    run.best = Math.max(run.best || 0, run.stage);
    saveP(P0);
    u.resultModal({ title: '增益已选择', sub: '「' + b + '」已加入本局羁绊', rewards: [] });
  }

  /* ---------- 校园活动场 ---------- */
  const EVENT_SHOP = [
    { id: 'es1', n: '学灵碎片 ×10', cost: 20, grant: { k: 'spiritShard', a: 10 } },
    { id: 'es2', n: '升学推荐信 ×1', cost: 35, grant: { k: 'evoStone', a: 1 } },
    { id: 'es3', n: '跳级申请表 ×1', cost: 50, grant: { k: 'transmute', a: 1 } },
    { id: 'es4', n: '招新报名表 ×1', cost: 40, grant: { k: 'invokeTicket', a: 1 } },
    { id: 'es5', n: '卡背 · 活动限定', cost: 60, grant: { k: 'cardback', a: 1 } },
    { id: 'es6', n: '头像框 · 活动限定', cost: 60, grant: { k: 'avatarframe', a: 1 } },
  ];
  function pageEvent() {
    const u = L3(); const P0 = P(); const ev = P0.event;
    const d = S().daily || {};
    const used = d.eventCount || 0;
    const month = new Date(u.TimeBase.now()).getMonth() + 1;
    return u.ui.head({ t: '校园活动场', s: month + ' 月主题「中庭灯会」· 每日 2 次奖励次数', r: `<span class="bal">活动积分 <b>${ev.pts}</b></span>` }) +
      `<div class="pg-body pv-event" style="background-image:url('${SCENE.event}')">
        <div class="pv-card">
          <h3>今日奖励次数 ${Math.min(2, used)} / 2</h3>
          <p class="pv-ev">第 3 次起只掉学券。通关得积分：随堂 10 / 月考 15 / 统考 20。</p>
          <div class="pv-diffs">${DIFFS.map(x => `<button class="chip" data-act="pveEventStart" data-k="${x.k}">${x.n}（+${x.star * 10} 积分）</button>`).join('')}</div>
        </div>
        <div class="pv-track">${[[20, '奖学金 ×30'], [50, '学灵碎片 ×15'], [100, '升学推荐信 ×3']].map(([n, r]) => `
          <span class="pv-tk${ev.pts >= n ? ' on' : ''}"><b>${n}分</b><em>${r}</em>${ev.pts >= n && !ev.claimed['pt' + n] ? `<button class="btn pri sm" data-act="pveEventClaim" data-n="${n}">领取</button>` : ''}</span>`).join('')}</div>
        <div class="pv-card">
          <h3>兑换商店</h3>
          <div class="pv-shop">${EVENT_SHOP.map(it => `<div class="pv-si">${u.ui.money(it.grant.k)}<b>${it.n}</b><span>${it.cost} 积分</span>
            <button class="btn p sm" data-act="pveEventBuy" data-id="${it.id}">兑换</button></div>`).join('')}</div>
        </div>
      </div>`;
  }

  /* ---------- 动作分发 ---------- */
  function act(a, el, e) {
    const u = L3(); const P0 = P();
    switch (a) {
      case 'pveOpen': u.nav('pve', {}); break;
      case 'pveHub': u.nav('pve', {}); break;
      case 'pveMap': u.nav('pveMap', {}); break;
      case 'pveRogue': u.nav('pveRogue', {}); break;
      case 'pveBio': u.nav('pveBio', {}); break;
      case 'pveClub': u.nav('pveClub', {}); break;
      case 'pveEvent': u.nav('pveEvent', {}); break;
      case 'pveNode': CC.pve._sel = +el.dataset.id; u.rerenderTop(); break;
      case 'pveDiff': CC.pve._diff = el.dataset.k; u.rerenderTop(); break;
      case 'pveRule': {
        u.rulesModal('场景规则 · 第一章「早读」',
          '<p><b>适用范围</b>：第 1 ~ 12 关（学期闯关 · 第一章）</p>' +
          '<p><b>规则效果</b>：每回合开始时，若手牌 ≤3 则摸 1 张牌（对局内自动生效）。</p>' +
          '<p><b>规则轮换</b>：每章场景规则不同，进入新章节时自动替换。</p>' +
          '<p><b>提示</b>：善用规则补牌，前期尽量把手牌压到 3 张以下再结束回合。</p>');
        break;
      }
      case 'pveLock': {
        const id = CC.pve._sel || 1;
        u.toast('未解锁：通关第 ' + (id - 1) + ' 关后解锁本关');
        break;
      }
      case 'pveStart': {
        const id = +el.dataset.id;
        const l = CH1.find(x => x.id === id);
        const diff = DIFFS.find(d => d.k === (el.dataset.diff || 'easy')) || DIFFS[0];
        startBattle({ id, kind: 'ch1', diff: diff.k, name: '学期闯关 · ' + l.name, chalkCost: 2 });
        break;
      }
      case 'pveRetry': {
        const l = CH1.find(x => x.id === +el.dataset.id);
        startBattle({ id: +el.dataset.id, kind: el.dataset.kind || 'ch1', diff: el.dataset.diff || 'easy', name: '学期闯关 · ' + (l ? l.name : '挑战'), chalkCost: 2 });
        break;
      }
      case 'pveNext': {
        u.closeModal();
        CC.pve._sel = +el.dataset.id;
        u.nav('pveMap', {});
        break;
      }
      case 'pveEventDo': doEvent(+el.dataset.id); break;
      case 'pveEventPick': pickEvent(+el.dataset.id, +el.dataset.i || 0); break;
      case 'pveTk': {
        const n = +el.dataset.n;
        const stars = chapterStars();
        if (stars < n) { u.toast('星数不足'); break; }
        const map = { 6: { k: 'voucher', a: 30 }, 12: { k: 'spiritShard', a: 10 }, 18: { k: 'evoStone', a: 2 } };
        const g = map[n];
        if (u.grant(g.k, g.a, { source: '章节星数奖励 ' + n + '★', key: 'pveTk:' + n })) {
          P0.claimed['tk' + n] = u.TimeBase.now(); saveP(P0);
          u.resultModal({ title: '章节奖励到账', sub: n + '★ 节点', rewards: [{ k: g.k, amount: g.a }] });
        } else u.toast('已领取过该节点奖励');
        u.rerenderTop();
        break;
      }
      case 'pveRogueNode': rogueNode(el.dataset.k); break;
      case 'pveRogueFight': {
        const run = P0.rogue;
        startBattle({ id: 'rogue' + (run.floor + 1), kind: 'rogue', diff: el.dataset.boss === '1' ? 'hard' : 'easy', name: '自习室试炼 · 第' + (run.floor + 1) + '层', chalkCost: 2 });
        break;
      }
      case 'pveBioStart': {
        const h = el.dataset.h, n = +el.dataset.n;
        startBattle({ id: 'bio:' + h + ':' + n, kind: 'bio', diff: 'norm', name: '学伴列传 · ' + h + ' 第' + n + '关', chalkCost: 2 });
        break;
      }
      case 'pveClubStart': {
        const stage = Math.min(4, (P0.club.stage || 0) + 1);
        startBattle({ id: 'club' + stage, kind: 'club', diff: 'norm', name: '社团乱斗 · 第' + stage + '关', chalkCost: 2 });
        break;
      }
      case 'pveEventStart': {
        const k = el.dataset.k || 'easy';
        const diff = DIFFS.find(d => d.k === k) || DIFFS[0];
        const d = S().daily || {};
        const used = d.eventCount || 0;
        startBattle({ id: 'evt' + (used + 1), kind: 'event', diff: k, name: '校园活动场 · 中庭灯会', chalkCost: 2 });
        break;
      }
      case 'pveEventClaim': {
        const n = +el.dataset.n; const ev = P0.event;
        if (ev.pts < n) { u.toast('积分不足'); break; }
        const map = { 20: { k: 'voucher', a: 30 }, 50: { k: 'spiritShard', a: 15 }, 100: { k: 'evoStone', a: 3 } };
        const g = map[n];
        if (u.grant(g.k, g.a, { source: '活动积分轴 ' + n, key: 'evPt:' + n })) {
          ev.claimed['pt' + n] = u.TimeBase.now(); saveP(P0);
          u.resultModal({ title: '积分轴奖励', sub: n + ' 分节点', rewards: [{ k: g.k, amount: g.a }] });
        } else u.toast('已领取');
        u.rerenderTop();
        break;
      }
      case 'pveEventBuy': {
        const it = EVENT_SHOP.find(x => x.id === el.dataset.id); if (!it) break;
        const ev = P0.event;
        if (ev.pts < it.cost) { u.toast('积分不足：多打活动场可获得积分'); break; }
        ev.pts -= it.cost; saveP(P0);
        u.grant(it.grant.k, it.grant.a, { source: '活动兑换 · ' + it.n });
        u.resultModal({ title: '兑换成功', sub: it.n, rewards: [{ k: it.grant.k, amount: it.grant.a }] });
        u.rerenderTop();
        break;
      }
    }
  }

  window.CC.pve = {
    page(name) {
      switch (name) {
        case 'pveMap': return pageMap();
        case 'pveRogue': return pageRogue();
        case 'pveBio': return pageBio();
        case 'pveClub': return pageClub();
        case 'pveEvent': return pageEvent();
        default: return pageHub();
      }
    },
    act, onSettle, _sel: null, _diff: 'easy',
    onBattleEnd(win, runKind) {
      if (!win) return;
      const P0 = P();
      if (runKind === 'rogue') {
        const run = P0.rogue || { floor: 0, hp: 10, coins: 0, buffs: [] };
        run.floor = (run.floor || 0) + 1;
        run.coins = (run.coins || 0) + 8;
        if (run.floor >= 8) {
          L3().grant('evoStone', 2, { source: '自习室试炼通关' });
          P0.rogue = null; saveP(P0);
          L3().resultModal({ title: '自习室试炼通关！', sub: '8 层全部通过', rewards: [{ k: 'evoStone', amount: 2 }] });
          return;
        }
        saveP(P0);
      }
      if (runKind === 'club') {
        const run = P0.club;
        run.buffs = run.buffs || [];
      }
      if (runKind === 'event') {
        const d = S().daily || {};
        const diff = 'norm';
        d.eventCount = (d.eventCount || 0) + 1;
        const s = S(); s.daily = d; L3().save(s);
        P0.event.pts += 15; saveP(P0);
      }
      if (runKind === 'bio') {
        L3().grant('spiritShard', 6, { source: '学伴列传掉落' });
      }
    },
  };

  const css = `
.pv-hub{display:flex;flex-direction:column;gap:.8cqh}
.pv-mod{position:relative;height:9.6cqh;border-radius:14px;border:1px solid var(--dl);background-size:cover;background-position:center;cursor:pointer;overflow:hidden;display:flex;align-items:flex-end;justify-content:space-between;padding:.8cqh 1cqw;color:var(--warm);font-family:inherit;text-align:left}
.pv-mod::before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(12,8,4,.15),rgba(12,8,4,.78))}
.pv-mod-t{position:relative;display:flex;flex-direction:column}
.pv-mod-t b{font-size:calc(1.9 * var(--u));text-shadow:0 1px 3px #000}
.pv-mod-t em{font-style:normal;font-size:calc(1.15 * var(--u));opacity:.85}
.pv-mod-p{position:relative;font-size:calc(1.2 * var(--u));background:rgba(24,17,10,.72);border:1px solid var(--dl);padding:.12em .7em;border-radius:999px;white-space:nowrap}
.pv-note{font-size:calc(1.15 * var(--u));color:var(--warm2);padding:.4cqh .2cqw}
.pv-chalk{background:rgba(24,17,10,.55);border:1px solid var(--dl);border-radius:999px;padding:.15em .8em}
.pv-map,.pv-rogue,.pv-bio,.pv-club,.pv-event{position:relative;border-radius:14px;background-size:cover;background-position:center;overflow:auto;padding:1.2cqh 1cqw;display:flex;flex-direction:column;gap:.8cqh}
.pv-map::before,.pv-rogue::before,.pv-bio::before,.pv-club::before,.pv-event::before{content:"";position:absolute;inset:0;background:rgba(16,10,5,.42);pointer-events:none}
.pv-map > *,.pv-rogue > *,.pv-bio > *,.pv-club > *,.pv-event > *{position:relative}
.pv-ring{position:absolute;right:1cqw;top:1cqh;width:7cqh;height:7cqh;display:grid;place-items:center}
.pv-ring svg{position:absolute;inset:0;width:100%;height:100%}
.pv-ring b{font-size:calc(1.4 * var(--u));color:var(--warm)}
.pv-path{position:absolute;left:0;right:0;top:6cqh;height:42cqh;width:100%}
.pv-node{position:absolute;transform:translate(-50%,-50%);width:6.2cqh;height:6.2cqh;border-radius:50%;border:2px solid rgba(251,245,233,.55);background:rgba(58,44,26,.88);color:var(--warm);cursor:pointer;display:grid;place-items:center;font-family:inherit;padding:0}
.pv-node em{position:absolute;top:6.6cqh;left:50%;transform:translateX(-50%);font-style:normal;font-size:max(9px,calc(1.0 * var(--u)));white-space:nowrap;text-shadow:0 1px 3px #000}
.pv-node.elite{border-color:#C9C9D6;background:rgba(70,70,92,.9)}
.pv-node.boss{width:8cqh;height:8cqh;border-color:var(--red-d);background:linear-gradient(180deg,#B9362A,#8C2018)}
.pv-node.event{border-color:#D9B774;background:rgba(92,70,32,.92);border-radius:22% 22% 50% 50%}
.pv-node.done{opacity:.92}
.pv-node.cur{box-shadow:0 0 0 .45cqh rgba(227,181,74,.4),0 0 2cqh rgba(227,181,74,.8);animation:pvbreathe 1.8s ease-in-out infinite}
@keyframes pvbreathe{0%,100%{box-shadow:0 0 0 .3cqh rgba(227,181,74,.3),0 0 1.2cqh rgba(227,181,74,.55)}50%{box-shadow:0 0 0 .6cqh rgba(227,181,74,.5),0 0 2.4cqh rgba(227,181,74,.95)}}
.pv-node.lock{filter:grayscale(1);opacity:.55;cursor:pointer}
.pv-node .pv-check{position:absolute;right:-.2cqh;top:-.2cqh;width:2.2cqh;height:2.2cqh;border-radius:50%;background:var(--green);color:#fff;font-style:normal;font-size:1.2cqh;display:grid;place-items:center}
.pv-node .pv-lock{font-style:normal;font-size:1.6cqh}
.pv-node .pv-star{position:absolute;bottom:-.2cqh;font-size:max(8px,calc(.9 * var(--u)));color:#FFE9BC;text-shadow:0 1px 2px #000}
.pv-track{display:flex;gap:.6cqw;flex-wrap:wrap}
.pv-tk{display:flex;align-items:center;gap:.4cqw;padding:.5cqh .6cqw;border-radius:10px;background:rgba(24,17,10,.72);border:1px solid var(--dl);color:var(--warm2);font-size:calc(1.1 * var(--u))}
.pv-tk.on{border-color:var(--gold-l);color:var(--warm)}
.pv-tk b{color:#FFE9BC}
.pv-card{padding:1cqh 1cqw;border-radius:12px;background:rgba(251,245,233,.94);color:var(--ink);display:flex;flex-direction:column;gap:.55cqh}
.pv-card h3{font-size:calc(1.8 * var(--u))}
.pv-meta{display:flex;gap:1cqw;flex-wrap:wrap;font-size:calc(1.2 * var(--u));color:#6f6656}
.pv-meta b{color:var(--ink)}
.pv-foes{display:flex;gap:.4cqw}
.pv-foes img{width:5cqh;height:5cqh;border-radius:8px;object-fit:cover;border:1px solid var(--paper-line)}
.pv-diffs{display:flex;gap:.4cqw;flex-wrap:wrap}
.pv-ev{font-size:calc(1.25 * var(--u));color:#6f6656;line-height:1.5}
.pv-done{font-size:calc(1.15 * var(--u));color:var(--green);font-weight:800}
.pv-rstat{display:flex;flex-direction:column;gap:.2cqh;color:var(--warm)}
.pv-rstat b{font-size:calc(1.9 * var(--u))}
.pv-rnodes{display:flex;gap:.7cqw}
.pv-rn{flex:1;display:flex;flex-direction:column;gap:.2cqh;padding:1cqh;border-radius:12px;background:rgba(24,17,10,.72);border:1px solid var(--dl);color:var(--warm);cursor:pointer;font-family:inherit}
.pv-rn b{font-size:calc(1.6 * var(--u))}
.pv-rn em{font-style:normal;font-size:calc(1.1 * var(--u));color:var(--warm2)}
.pv-bcard{display:flex;align-items:center;gap:.8cqw;padding:.8cqh;border-radius:12px;background:rgba(251,245,233,.92);color:var(--ink)}
.pv-bcard img{width:7cqh;height:7cqh;border-radius:10px;object-fit:cover}
.pv-bcard .mid{flex:1;display:flex;flex-direction:column;gap:.3cqh;min-width:0}
.pv-bcard .mid b{font-size:calc(1.5 * var(--u))}
.pv-bcard .mid span{font-size:calc(1.15 * var(--u));color:#6f6656}
.pv-bstages{display:flex;gap:.35cqw}
.pv-bstage{width:3.6cqh;height:3.6cqh;border-radius:8px;border:1px solid var(--paper-line);background:#fff;cursor:pointer;font-weight:800;color:var(--ink);font-family:inherit}
.pv-bstage.done{background:var(--green);color:#fff;border-color:transparent}
.pv-bstage.lock{opacity:.45}
.pv-shop{display:grid;grid-template-columns:repeat(3,1fr);gap:.5cqw}
.pv-si{display:flex;flex-direction:column;align-items:flex-start;gap:.3cqh}
.pv-si .curi{width:2.8cqh;height:2.8cqh}
.pv-si{display:flex;flex-direction:column;gap:.25cqh;padding:.6cqh;border-radius:10px;border:1px solid var(--paper-line);background:#fff}
.pv-si b{font-size:calc(1.2 * var(--u))}
.pv-si span{font-size:calc(1.05 * var(--u));color:#6f6656}
.pv-evopts{flex-wrap:wrap}
.pve-first .mh h3{color:#FFE9BC}
.pve-fh{text-align:center;color:#E3B54A;font-weight:900;font-size:calc(1.5 * var(--u));margin:.4cqh 0}
.pve-stars{text-align:center;font-size:calc(2.6 * var(--u));letter-spacing:.2em;color:rgba(251,245,233,.28);margin:.6cqh 0}
.pve-stars i.on{color:#E3B54A;font-style:normal}
/* ===== v11 治文字感：闯关首页 ===== */
.pv-chalkbar{display:flex;align-items:center;gap:.7cqw;padding:.8cqh 1cqw;border-radius:14px;background:var(--paper);color:var(--ink)}
.pcb-ico{font-size:calc(2.2 * var(--u))}
.pcb-mid{flex:1;display:flex;flex-direction:column;gap:.3cqh}
.pcb-mid b{font-size:calc(1.35 * var(--u));font-variant-numeric:tabular-nums}
.pcb-mid em{font-style:normal;font-size:max(10px,calc(1.02 * var(--u)));color:#6f6656}
.pcb-bar{height:1.1cqh;border-radius:999px;background:rgba(24,17,10,.12);overflow:hidden}
.pcb-bar i{display:block;height:100%;background:linear-gradient(90deg,#B8622A,#E3B54A);border-radius:999px}
.pv-mod.v11{height:11.5cqh;justify-content:flex-start;gap:.8cqw;isolation:isolate;border-color:color-mix(in srgb,var(--tint) 55%,transparent)}
.pv-mod.v11 .pv-mod-bg{position:absolute;inset:0;z-index:-1;overflow:hidden;border-radius:13px}
.pv-mod.v11 .pv-mod-bg img{width:100%;height:100%;object-fit:cover;object-position:center 38%}
.pv-mod.v11 .pv-mod-bg:after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,color-mix(in srgb,var(--tint) 82%,rgba(20,14,8,.86)),color-mix(in srgb,var(--tint) 30%,rgba(20,14,8,.38)) 72%,rgba(20,14,8,.55))}
.pv-mod.v11 .pv-mod-t{display:flex;flex-direction:column;gap:.25cqh;flex:1;min-width:0}
.pvi{width:1.35em;height:1.35em;vertical-align:-.28em;margin-right:.3em}
.pcb-ico .pvi{width:2.4cqh;height:2.4cqh;margin:0}
.pvr-ico .pvi{width:2.2cqh;height:2.2cqh;margin:0}
.pv-rtag .pvi{width:1.5cqh;height:1.5cqh;margin-right:.3em;vertical-align:-.22em}
.pv-mod.v11 .pv-mod-t b{font-size:calc(1.65 * var(--u))}
.pv-mod.v11 .pv-mod-t em{font-style:normal;font-size:max(10px,calc(1.05 * var(--u)));opacity:.85}
.pv-ring.sm{position:relative;width:5cqh;height:5cqh;flex:0 0 auto}
.pv-ring.sm svg{width:100%;height:100%}
.pv-ring.sm b{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:max(9px,calc(.95 * var(--u)));color:var(--warm)}
.pv-mod-p{font-size:max(10px,calc(1.02 * var(--u)));font-weight:800;background:rgba(24,17,10,.55);padding:.18em .65em;border-radius:999px}
.pv-rule{display:flex;align-items:center;gap:.7cqw;padding:.9cqh 1cqw;border-radius:14px;background:var(--paper);color:var(--ink);border-left:.5cqw solid #B8622A}
.pvr-ico{font-size:calc(2 * var(--u))}
.pvr-mid{flex:1;display:flex;flex-direction:column;gap:.2cqh;min-width:0}
.pvr-mid b{font-size:calc(1.3 * var(--u))}
.pvr-mid span{font-size:max(10px,calc(1.05 * var(--u)));color:#6f6656;line-height:1.45}
.pvr-tag{flex:0 0 auto;font-size:max(9px,calc(.95 * var(--u)));font-weight:800;color:#B8622A;background:rgba(184,98,42,.12);padding:.2em .7em;border-radius:999px}
.pv-continue{position:relative;display:flex;align-items:center;gap:1cqw;min-height:14cqh;border-radius:16px;border:1px solid var(--dl);overflow:hidden;cursor:pointer;font-family:inherit;text-align:left;color:var(--warm);background:var(--dp)}
.pv-continue img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.62}
.pv-continue:after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,rgba(20,14,8,.88),rgba(20,14,8,.35) 75%)}
.pvc-t{position:relative;z-index:1;display:flex;flex-direction:column;gap:.3cqh;padding:1cqh 1.2cqw;flex:1}
.pvc-t em{font-style:normal;font-size:max(10px,calc(1 * var(--u)));color:#E3B54A;font-weight:800;letter-spacing:.12em}
.pvc-t b{font-size:calc(1.9 * var(--u))}
.pvc-t i{font-style:normal;font-size:max(10px,calc(1.05 * var(--u)));opacity:.85}
.pvc-go{position:relative;z-index:1;margin-right:1.2cqw;font-size:calc(1.4 * var(--u));font-weight:900;color:#FFE9BC;background:var(--red);padding:.35em 1em;border-radius:999px;flex:0 0 auto}
/* ===== v11 节点外形（普通圆/精英菱形/首领六边形/事件问号牌） ===== */
.pv-node.rnd{border-radius:50%}
.pv-node.dia{border-radius:.6cqh;transform:rotate(45deg)}
.pv-node.dia em,.pv-node.dia .pv-check,.pv-node.dia .pv-lock,.pv-node.dia .pv-star{transform:rotate(-45deg)}
.pv-node.hex{clip-path:polygon(25% 4%,75% 4%,100% 50%,75% 96%,25% 96%,0 50%);border-radius:0}
.pv-node.qst{border-radius:.7cqh;background:rgba(24,17,10,.82) !important;border-color:#E3B54A !important}
.pv-node .pv-qm{font-style:normal;font-size:calc(1.7 * var(--u));font-weight:900;color:#E3B54A}
.pv-node.done{background:rgba(227,181,74,.85) !important;border-color:#E3B54A !important;color:#231C12}
.pv-node.boss{width:6.2cqh;height:6.2cqh}
.pv-node.elite{width:5cqh;height:5cqh}
.pv-rtag{position:absolute;right:1cqw;top:1cqh;z-index:5;font-size:max(10px,calc(1.02 * var(--u)));font-weight:800;color:var(--warm);background:rgba(24,17,10,.72);border:1px solid var(--dl);padding:.3em .9em;border-radius:999px;cursor:pointer;font-family:inherit}
.pv-tk-i{display:inline-flex;align-items:center}
.pv-tk-i .curi{width:2.4cqh;height:2.4cqh}
.pv-first{display:inline-flex;align-items:center;gap:.25cqw}
.pv-first .curi{width:2.2cqh;height:2.2cqh}`;
  const st = document.createElement('style');
  st.id = 'cc-pve-css';
  st.textContent = css;
  document.head.appendChild(st);
})();
