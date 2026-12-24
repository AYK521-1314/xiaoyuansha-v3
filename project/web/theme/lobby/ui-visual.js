/* v14 视觉装饰层：给各页面注入海报/商品/徽章/场景图，不改业务逻辑 */
(function () {
  if (window.__CC_UI_VISUAL_V14__) return; window.__CC_UI_VISUAL_V14__ = true;
  var A = 'assets/ui_visual/';
  var ITEM_MAP = {
    voucher: 'item_jiangxuejin.webp', ticket: 'item_xuequan.webp', credit: 'item_xuefen.webp',
    star: 'item_xuexing.webp', chalk: 'item_fenbi.webp', giftpack: 'item_gift_box_1.webp',
    chest: 'item_gift_box_2.webp', chest3: 'item_gift_box_3.webp', recruitcard: 'item_draw_ticket.webp',
    dijiaquan: 'item_dijiaquan.webp', renamecard: 'item_rename_card.webp', mark: 'item_exclusive_mark.webp',
    xuequan: 'item_xuequan.webp', xuefen: 'item_xuefen.webp', jiangxuejin: 'item_jiangxuejin.webp',
    xuexing: 'item_xuexing.webp', fenbi: 'item_fenbi.webp', drawticket: 'item_draw_ticket.webp',
    cardback: 'item_draw_ticket.webp', avatarframe: 'item_exclusive_mark.webp', emoji: 'item_gift_box_1.webp',
    monthcard: 'item_gift_box_2.webp', orb: 'item_xueneng_m.webp', hourglass: 'item_spirit_shard_s.webp'
  };
  var EV_POSTERS = ['poster_newbie_gift.webp', 'poster_seven_day.webp', 'poster_limited_pack.webp', 'poster_arena.webp'];
  /* v15：6 档充值大图（学券堆 / 礼盒 / 宝箱 / 礼盒 / 抽卡券 / 奖学金堆） */
  var TIER_ITEMS = ['item_xuequan.webp', 'item_gift_box_1.webp', 'item_gift_box_2.webp', 'item_gift_box_3.webp', 'item_draw_ticket.webp', 'item_jiangxuejin.webp'];
  var MORE_THUMB = {
    member: A + 'badges/badge_grade_1.webp', xuejie: A + 'badges/badge_grade_4.webp', tasks: A + 'posters/poster_seven_day.webp',
    book: A + 'scenes/bg_battle_desk.webp', term: A + 'posters/poster_s1_signin.webp', ai: A + 'scenes/bg_companion_album.webp',
    tier: A + 'badges/badge_rank_xueba.webp', rank: A + 'badges/badge_rank_zhuangyuan.webp', season: A + 'posters/poster_weekly_rank.webp',
    arena: A + 'posters/poster_arena.webp', benefit: A + 'posters/poster_newbie_gift.webp', events: A + 'posters/poster_arena.webp',
    mail: A + 'scenes/bg_mail_lockers.webp', admissions: A + 'posters/poster_limited_pack.webp', pack: A + 'items/item_gift_box_2.webp',
    lucky: A + 'posters/poster_lucky_sign.webp', privilege: A + 'posters/poster_privilege_card.webp', month: A + 'posters/poster_month_card.webp',
    coupon: A + 'items/item_dijiaquan.webp', decor: A + 'items/item_draw_ticket.webp', partner: A + 'scenes/bg_companion_album.webp',
    club: A + 'scenes/bg_companion_album.webp', cytime: A + 'scenes/bg_profile_archive.webp', settings: A + 'scenes/bg_battle_desk.webp'
  };
  function setBg(el, file) {
    if (!el || el.dataset.visBg) return;
    el.dataset.visBg = '1';
    var cssFile = '../../' + file;
    el.style.setProperty('--ban', 'url("' + cssFile + '")');
    el.style.backgroundImage = 'linear-gradient(180deg,rgba(8,6,4,.05),rgba(8,6,4,.28)),url("' + file + '")';
    el.style.backgroundSize = 'cover';
    el.style.backgroundPosition = 'center 42%';
  }
  function imgHtml(src, cls) {
    return '<img' + (cls ? ' class="' + cls + '"' : '') + ' src="' + src + '" alt="" loading="lazy">';
  }
  function decoratePage(pg) {
    if (!pg || pg.dataset.v14 !== '1') { if (pg) pg.dataset.v14 = '1'; }
    var route = pg.dataset.route || '';
    var act = pg.querySelector('.pg-tab.on');
    var sub = act ? act.textContent.trim() : '';
    if (route === 'admissions') {
      if (sub.indexOf('招募') >= 0) pg.dataset.sub = 'recruit';
      else if (sub.indexOf('心愿') >= 0) pg.dataset.sub = 'wish';
      else if (sub.indexOf('商店') >= 0) pg.dataset.sub = 'shop';
    }
    // 活动海报
    if (route === 'events') {
      pg.querySelectorAll('.ac-art').forEach(function (el, i) {
        if (!el.dataset.visBg) setBg(el, A + 'posters/' + EV_POSTERS[i % EV_POSTERS.length]);
      });
      var cyList = ['poster_s1_signin.webp', 'poster_weekly_rank.webp', 'poster_lucky_sign.webp', 'poster_privilege_card.webp'];
      pg.querySelectorAll('.cy-ev').forEach(function (el, i) {
        if (el.querySelector('.vis-poster')) return;
        el.insertAdjacentHTML('afterbegin', imgHtml(A + 'posters/' + cyList[i % cyList.length], 'vis-poster'));
      });
    }
    // 横幅
    pg.querySelectorAll('.banner').forEach(function (el) {
      if (el.dataset.visBg) return;
      var f = route === 'admissions'
        ? (pg.dataset.sub === 'wish' ? 'poster_lucky_sign.webp' : 'banner_recruit_season.webp')
        : (route === 'benefit' ? 'poster_s1_signin.webp' : 'poster_limited_pack.webp');
      setBg(el, A + 'posters/' + f);
    });
    // 商品 / 礼包缩略图
    pg.querySelectorAll('.sitem').forEach(function (el) {
      if (el.dataset.visPic) return;
      var spic = el.querySelector('.spic'); if (!spic) return;
      var t = (el.textContent || '');
      var file = 'item_gift_box_1.webp';
      if (t.indexOf('卡背') >= 0) file = 'item_draw_ticket.webp';
      else if (t.indexOf('头像框') >= 0) file = 'item_exclusive_mark.webp';
      else if (t.indexOf('改名') >= 0) file = 'item_rename_card.webp';
      else if (t.indexOf('表情') >= 0) file = 'item_xuexing.webp';
      else if (t.indexOf('粉笔') >= 0) file = 'item_fenbi.webp';
      else if (t.indexOf('报到') >= 0) file = 'item_gift_box_1.webp';
      else if (t.indexOf('累计') >= 0) file = 'item_gift_box_2.webp';
      else if (t.indexOf('月卡') >= 0) file = 'item_gift_box_3.webp';
      else if (t.indexOf('招募') >= 0) file = 'item_draw_ticket.webp';
      else if (t.indexOf('学券') >= 0) file = 'item_xuequan.webp';
      else if (t.indexOf('抵价') >= 0) file = 'item_dijiaquan.webp';
      spic.innerHTML = imgHtml(A + 'items/' + file);
      el.dataset.visPic = '1';
    });
    // 模拟充值档位角标 + 累计节点图
    if (route === 'recharge') {
      pg.querySelectorAll('.rech-tiers .tier').forEach(function (el, i) {
        if (el.dataset.visPic) return;
        el.insertAdjacentHTML('afterbegin', imgHtml(A + 'items/' + TIER_ITEMS[i % TIER_ITEMS.length], 'vis-timg'));
        el.dataset.visPic = '1';
      });
      pg.querySelectorAll('.cnode img').forEach(function (im) {
        var m = (im.getAttribute('src') || '').match(/items\/([a-z0-9_]+)\.png/);
        if (!m || !ITEM_MAP[m[1]]) return;
        im.src = A + 'items/' + ITEM_MAP[m[1]];
      });
    }
    // 旧道具图标统一换新（仅装饰用）
    pg.querySelectorAll('img[src*="assets/v6/items/"]').forEach(function (im) {
      var m = (im.getAttribute('src') || '').match(/items\/([a-z0-9_]+)\.png/);
      if (!m || !ITEM_MAP[m[1]]) return;
      im.src = A + 'items/' + ITEM_MAP[m[1]];
      im.style.objectFit = 'contain';
    });
    // 学籍徽章
    if (route === 'member' || route === 'xuejie') {
      var info = null; try { info = window.__LV3 && window.__LV3.memberInfo && window.__LV3.memberInfo(); } catch (e) {}
      var lv = (info && info.lv) || 1;
      pg.querySelectorAll('.mtop .minfo').forEach(function (el) {
        if (el.querySelector('.vis-badge')) return;
        var b = document.createElement('img'); b.className = 'vis-badge'; b.alt = '';
        b.src = A + 'badges/badge_grade_' + Math.max(1, Math.min(8, lv)) + '.webp';
        el.insertBefore(b, el.firstChild);
      });
      pg.querySelectorAll('.mstep').forEach(function (el, i) {
        if (el.querySelector('.vis-mini')) return;
        var b = document.createElement('img'); b.className = 'vis-mini'; b.alt = ''; b.src = A + 'badges/badge_grade_' + Math.max(1, Math.min(8, i + 1)) + '.webp';
        el.insertBefore(b, el.firstChild);
      });
    }
    // 更多页缩略图
    if (route === 'more') {
      pg.querySelectorAll('.mcard2').forEach(function (el) {
        if (el.querySelector('.vis-thumb')) return;
        var actEl = el.getAttribute('data-to') || el.getAttribute('data-act') || '';
        var file = MORE_THUMB[actEl] || (A + 'posters/poster_s1_signin.webp');
        el.insertAdjacentHTML('afterbegin', imgHtml(file, 'vis-thumb'));
        if (el.classList.contains('is-off')) {
          // 兑换码保持虚线占位
          var th = el.querySelector('.vis-thumb'); if (th) th.remove();
        }
      });
    }
    // 学伴详情：品质角标（左侧框）
    if (route === 'hero') {
      pg.querySelectorAll('.hdet-l').forEach(function (el) {
        if (el.querySelector('.vis-quality')) return;
        var span = el.querySelector('.hdet-badges span'); if (!span) return;
        var q = span.textContent.trim(); var map = { '精英': 'badge_grade_7.webp', '稀有': 'badge_grade_4.webp', '普通': 'badge_grade_2.webp' };
        var b = document.createElement('img'); b.className = 'vis-quality'; b.alt = '';
        b.src = A + 'badges/' + (map[q] || 'badge_grade_1.webp');
        b.style.cssText = 'position:absolute;right:.7cqw;bottom:1cqh;width:7.4cqh;height:7.4cqh;object-fit:contain;z-index:3;filter:drop-shadow(0 4px 10px rgba(0,0,0,.6))';
        el.appendChild(b);
      });
    }
    // v15 学阶页：等级徽章节点环、荣誉墙徽章、俸禄奖励图标 chips
    if (route === 'xuejie') {
      var steps = Array.prototype.slice.call(pg.querySelectorAll('.xj-step'));
      var curIdx = 0;
      steps.forEach(function (el, i) { if (el.classList.contains('now')) curIdx = i; });
      steps.forEach(function (el, i) {
        if (el.querySelector('.v15-ring')) return;
        var r = document.createElement('span');
        r.className = 'v15-ring';
        var st = el.classList.contains('done') ? 'done' : (el.classList.contains('now') ? 'now' : 'off');
        r.dataset.st = st;
        r.style.setProperty('--p', st === 'done' ? '100%' : (st === 'now' ? '68%' : '16%'));
        r.innerHTML = '<img src="' + A + 'badges/badge_grade_' + Math.max(1, Math.min(8, i + 1)) + '.webp" alt="">';
        el.insertBefore(r, el.firstChild);
        var no = el.querySelector('.xj-no'); if (no) no.style.display = 'none';
      });
      var det = pg.querySelector('.xj-detail');
      if (det && !det.querySelector('.v15-xjcrest')) {
        det.classList.add('v15-honorcard');
        det.insertAdjacentHTML('afterbegin', '<img class="v15-xjcrest" src="' + A + 'badges/badge_grade_' + Math.max(1, Math.min(8, curIdx + 1)) + '.webp" alt="学阶徽章">');
      }
      pg.querySelectorAll('.xj-sal').forEach(function (el) {
        if (el.dataset.v15sal === '1') return;
        var sp = el.querySelector('span'); if (!sp) return;
        el.dataset.v15sal = '1';
        var map = { '奖学金': 'item_jiangxuejin.webp', '学券': 'item_xuequan.webp', '学分': 'item_xuefen.webp', '学星': 'item_xuexing.webp', '粉笔': 'item_fenbi.webp', '学灵碎片': 'item_spirit_shard_s.webp', '学能': 'item_xueneng_m.webp', '升学推荐信': 'item_exclusive_mark.webp', '跳级申请表': 'item_rename_card.webp', '招新报名表': 'item_draw_ticket.webp', '抵价券': 'item_dijiaquan.webp' };
        var parts = sp.textContent.split('·').map(function (x) { return x.trim(); }).filter(Boolean);
        if (!parts.length) return;
        sp.innerHTML = parts.map(function (p) {
          var m = p.match(/^(.+?)×(\d+)/);
          if (!m) return '<span class="v15-salx"><b>' + p + '</b></span>';
          var nm = m[1].trim();
          var file = map[nm] || 'item_gift_box_1.webp';
          return '<span class="v15-salx"><img src="' + A + 'items/' + file + '" alt=""><b>' + nm + '<em>×' + m[2] + '</em></b></span>';
        }).join('');
      });
    }
  }

  /* ---------- v15 大厅公告铃铛（替代顶部两条悬浮提示；新手提醒只展示一次） ---------- */
  var bellTimer = null;
  function bellNotices() {
    var s = {}; try { s = JSON.parse(localStorage.getItem('cc_lobby_v3') || '{}'); } catch (e) {}
    var cfg = (window.CC_CONFIG && window.CC_CONFIG.newbieGuide) || { heroCreditThreshold: 540, heroTarget: 'chen' };
    var credit = (s.wallet && s.wallet.credit) || 0;
    var coll = s.collection || [];
    var gift = (s.gift && s.gift.claimed) || [];
    var out = [];
    if (cfg.heroTarget && coll.indexOf(cfg.heroTarget) < 0 && credit >= (cfg.heroCreditThreshold || 540) && localStorage.getItem('cc_guide_hero600') === '1' && localStorage.getItem('v15_bell_credit_seen') !== '1') {
      out.push({ text: '学分快满解锁线 · 学伴可解锁', go: ['heroes', {}], seen: 'v15_bell_credit_seen' });
    }
    if (!gift.length && localStorage.getItem('v15_bell_gift_seen') !== '1') {
      out.push({ text: '新生报到礼可领取', go: ['benefit', { t: 'gift' }], seen: 'v15_bell_gift_seen' });
    }
    return out;
  }
  function refreshBell() {
    var b = document.getElementById('v15Bell'); if (!b) return;
    var list = bellNotices();
    var tx = b.querySelector('.v15-bell-tx');
    var dot = b.querySelector('.v15-bell-dot');
    if (list.length) {
      b._list = list;
      b._i = Math.min(b._i || 0, list.length - 1) || 0;
      tx.textContent = list[b._i].text;
      b.classList.add('has-msg'); dot.style.display = '';
      if (!b._auto) {
        b._auto = true;
        setTimeout(function () {
          try { var cur = bellNotices()[b._i] || bellNotices()[0]; if (cur) localStorage.setItem(cur.seen, '1'); } catch (e) {}
          refreshBell();
        }, 12000);
      }
    } else {
      tx.textContent = ''; b.classList.remove('has-msg'); dot.style.display = 'none';
    }
  }
  function buildBell() {
    var top = document.getElementById('lv3Top'); if (!top || document.getElementById('v15Bell')) return;
    var b = document.createElement('button');
    b.id = 'v15Bell'; b.type = 'button'; b.className = 'v15-bell'; b.setAttribute('aria-label', '校园公告');
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a5 5 0 00-5 5v3.2L5.4 15h13.2L17 11.2V8a5 5 0 00-5-5zM10 18a2 2 0 004 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="v15-bell-tx"></span><i class="v15-bell-dot"></i>';
    b.addEventListener('click', function () {
      var list = bellNotices();
      var n = list.length ? list[(b._i || 0) % list.length] : null;
      if (n) {
        try { localStorage.setItem(n.seen, '1'); } catch (e) {}
        try { if (window.__LV3 && window.__LV3.nav) window.__LV3.nav(n.go[0], n.go[1] || {}); } catch (e) {}
      } else {
        try { if (window.__LV3 && window.__LV3.nav) window.__LV3.nav('events', { t: 'act' }); } catch (e) {}
      }
      b._i = 0; refreshBell();
    });
    top.appendChild(b);
    refreshBell();
    if (!bellTimer) bellTimer = setInterval(function () { try { refreshBell(); } catch (e) {} }, 4000);
  }
  function scan() {
    document.querySelectorAll('.page').forEach(function (pg) {
      try { decoratePage(pg); } catch (e) {}
    });
  }
  var mo = new MutationObserver(function () { clearTimeout(scan._t); scan._t = setTimeout(scan, 40); });
  function boot() {
    scan();
    buildBell();
    window.addEventListener('lv3:bell', function () { try { buildBell(); refreshBell(); } catch (e) {} });
    mo.observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
