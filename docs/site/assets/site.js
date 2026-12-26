/* 校园杀官网 · 全站交互（原生 JS，无外部依赖） */
(function () {
  'use strict';
  const D = window.SITE_DATA || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- 导航吸顶 / 移动抽屉 ---------- */
  const header = $('.site-header');
  const drawer = $('.drawer');
  const menuBtn = $('.menu-btn');
  const onScroll = () => header && header.classList.toggle('stuck', window.scrollY > 24);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (menuBtn && drawer) {
    menuBtn.addEventListener('click', () => {
      const open = drawer.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });
    $$('a', drawer).forEach(a => a.addEventListener('click', () => drawer.classList.remove('open')));
  }

  /* ---------- 滚动显现 & 数字计数 ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      const el = e.target;
      if (el.dataset.count) {
        const target = Number(el.dataset.count), t0 = performance.now();
        const tick = (now) => {
          const p = Math.min(1, (now - t0) / 1100);
          el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }
      io.unobserve(el);
    });
  }, { threshold: .12, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach(el => io.observe(el));

  /* ---------- 首屏水墨视差 + 金箔粒子 ---------- */
  const kvBg = $('.kv-bg');
  if (kvBg && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    window.addEventListener('scroll', () => {
      const y = Math.min(window.scrollY, 900);
      kvBg.style.transform = `translate3d(0,${y * 0.16}px,0) scale(${1.02 + y * 0.00006})`;
    }, { passive: true });
  }
  const dust = $('.kv-dust');
  if (dust && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    for (let i = 0; i < 24; i++) {
      const p = document.createElement('i');
      p.style.left = (Math.random() * 100) + '%';
      p.style.animationDuration = (7 + Math.random() * 11) + 's';
      p.style.animationDelay = (-Math.random() * 14) + 's';
      p.style.opacity = '';
      dust.appendChild(p);
    }
  }

  /* ---------- Toast & Modal ---------- */
  let toastTimer;
  function toast(msg) {
    let t = $('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
  }
  let mask;
  function openModal(html) {
    if (!mask) {
      mask = document.createElement('div');
      mask.className = 'modal-mask';
      mask.innerHTML = '<div class="modal" role="dialog" aria-modal="true"><button class="modal-close" aria-label="关闭">×</button><div class="modal-body"></div></div>';
      document.body.appendChild(mask);
      mask.addEventListener('click', e => { if (e.target === mask || e.target.closest('.modal-close')) closeModal(); });
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && mask.classList.contains('open')) closeModal(); });
    }
    $('.modal-body', mask).innerHTML = html;
    mask.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeModal() {
    if (mask) mask.classList.remove('open');
    document.body.style.overflow = '';
  }
  window.XY = { toast, openModal, closeModal, D };

  /* ---------- 学伴 / 学灵图鉴 ---------- */
  const codex = $('#codex-root');
  if (codex && D.companions) {
    const cats = ['全部学伴', '新生学段', '骨干学段', '荣誉学段', '稀有', '传说', '普通'];
    let cat = '全部学伴', q = '';
    const render = () => {
      const list = D.companions.filter(c => {
        const okCat = cat === '全部学伴' || c.seg === cat || c.quality === cat;
        const okQ = !q || (c.name + c.duty + c.skills.map(s => s.name + s.desc).join('')).toLowerCase().includes(q);
        return okCat && okQ;
      });
      $('#codex-count').textContent = `共 ${list.length} 位学伴`;
      $('#codex-grid').innerHTML = list.length ? list.map(c => `
        <article class="codex-card reveal in" data-id="${esc(c.id)}" tabindex="0">
          <div class="pic"><img src="${esc(c.im)}" alt="${esc(c.name)}" loading="lazy">
            <span class="qual ${c.q === 'legend' ? 'legend' : ''}">${esc(c.quality)}</span></div>
          <div class="meta"><strong>${esc(c.name)}</strong><small>${esc(c.duty)} · ${esc(c.seg)}</small>
            <div class="skills">${c.skills.map(s => `<b>${esc(s.name)}</b>`).join('')}</div></div>
        </article>`).join('') : '<div class="empty-tip">未检索到匹配的学伴，换个关键词或分类试试。</div>';
      $$('.codex-card', codex).forEach(el => {
        const show = () => {
          const c = D.companions.find(x => x.id === el.dataset.id);
          if (!c) return;
          openModal(`<h3>${esc(c.name)}</h3><div class="modal-sub">${esc(c.duty)} · ${esc(c.seg)} · ${esc(c.quality)} · ${esc(c.tag)}</div>
            <div class="modal-detail"><img src="${esc(c.im)}" alt="${esc(c.name)}">
            <div>${c.skills.map(s => `<div class="skill"><b>〖${esc(s.name)}〗</b> <small>${esc(s.type)}</small>
              <p>${esc(s.desc)}</p><small>台词：「${esc(s.voice)}」</small></div>`).join('')}
              <p style="font-size:13px"><b>获取方式：</b>${esc(c.unlock)}</p>
              <p style="font-size:13px"><b>阵亡台词：</b>「${esc(c.die)}」</p>
              <p style="font-size:12px;color:var(--ink-3);margin-top:16px">术语说明：学伴 = 对局出战角色（内容圣经 v6）。立绘与本领数据来自客户端 companion_data.js。</p>
            </div></div>`);
        };
        el.addEventListener('click', show);
        el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(); } });
      });
    };
    $('#codex-filters').innerHTML = cats.map(c => `<button class="chip ${c === cat ? 'on' : ''}" data-cat="${c}">${c}</button>`).join('');
    $('#codex-filters').addEventListener('click', e => {
      const b = e.target.closest('[data-cat]'); if (!b) return;
      cat = b.dataset.cat;
      $$('.chip', $('#codex-filters')).forEach(x => x.classList.toggle('on', x === b));
      render();
    });
    $('#codex-search').addEventListener('input', e => { q = e.target.value.trim().toLowerCase(); render(); });
    render();
  }
  const spiritGrid = $('#spirit-grid');
  if (spiritGrid && D.spirits) {
    spiritGrid.innerHTML = D.spirits.map(s => `
      <article class="codex-card reveal in" data-sp="${esc(s.id)}" tabindex="0">
        <div class="pic"><img src="${esc(s.img)}" alt="${esc(s.name)}" loading="lazy">
          <span class="qual legend">${esc(s.rank)} · ${esc(s.num)}</span></div>
        <div class="meta"><strong>${esc(s.name)}</strong><small>${esc(s.sid)} · ${esc(s.proto)} · ${esc(s.role)}</small>
          <div class="skills">${s.skills.map(k => `<b>${esc(k.name)}</b>`).join('')}</div></div>
      </article>`).join('');
    $$('.codex-card', spiritGrid).forEach(el => el.addEventListener('click', () => {
      const s = D.spirits.find(x => x.id === el.dataset.sp); if (!s) return;
      openModal(`<h3>${esc(s.name)}</h3><div class="modal-sub">学灵 ${esc(s.sid)} · ${esc(s.num)} · ${esc(s.rank)} 级 · ${esc(s.role)} · 原型：${esc(s.proto)}</div>
        <div class="modal-detail"><img src="${esc(s.img)}" alt="${esc(s.name)}" style="aspect-ratio:1">
        <div>${s.skills.map(k => `<div class="skill"><b>〖${esc(k.name)}〗</b> <small>强度 ${esc(k.value)}</small><p>学灵天赋 / 助战能力，作用于家园产出与 PVE 辅助。</p></div>`).join('')}
        <p style="font-size:13px;color:var(--ink-2)">按《内容圣经 v6》：每只学灵都有名字与分类，展示 id 以 sp_ 为前缀；天赋仅 PVE / 家园产出生效，不进入 PVP，不影响竞技平衡。</p>
        </div></div>`);
    }));
  }

  /* ---------- 新闻公告 ---------- */
  const newsList = $('#news-list');
  if (newsList && D.news) {
    const cats = ['全部', '公告', '活动', '更新', '赛事'];
    let cat = '全部';
    const showNews = (n) => openModal(`<h3>${esc(n.title)}</h3>
      <div class="modal-sub">${esc(n.cat)} · ${esc(n.date)} · 校园杀 ${esc(D.version)}</div>
      ${n.body.map(p => `<p>${esc(p)}</p>`).join('')}
      <p style="margin-top:18px"><button class="btn btn-primary btn-sm" data-close="1">关闭</button></p>`);
    const render = () => {
      const list = D.news.filter(n => cat === '全部' || n.cat === cat);
      newsList.innerHTML = list.map(n => `<article class="news-item" data-nid="${esc(n.id)}">
        <span class="news-date">${esc(n.date)}</span>
        <div><h4><span class="news-badge ${n.top ? 'top' : esc(n.cat)}">${n.top ? '置顶' : esc(n.cat)}</span>${esc(n.title)}</h4>
          <p>${esc(n.summary)}</p></div>
        <span class="sec-link" style="font-size:12px">详情 →</span></article>`).join('');
      $$('.news-item', newsList).forEach(el => el.addEventListener('click', () => {
        const n = D.news.find(x => x.id === el.dataset.nid); if (n) showNews(n);
      }));
    };
    if ($('#news-filters')) {
      $('#news-filters').innerHTML = cats.map(c => `<button class="chip ${c === cat ? 'on' : ''}" data-cat="${c}">${c}</button>`).join('');
      $('#news-filters').addEventListener('click', e => {
        const b = e.target.closest('[data-cat]'); if (!b) return;
        cat = b.dataset.cat;
        $$('.chip', $('#news-filters')).forEach(x => x.classList.toggle('on', x === b));
        render();
      });
    }
    if ($('#news-side')) {
      $('#news-side').innerHTML = D.news.slice(0, 5).map(n => `<div class="mini-news" data-nid="${esc(n.id)}"><b>${esc(n.title)}</b><span>${esc(n.date)} · ${esc(n.cat)}</span></div>`).join('');
      $$('.mini-news', $('#news-side')).forEach(el => el.addEventListener('click', () => {
        const n = D.news.find(x => x.id === el.dataset.nid); if (n) showNews(n);
      }));
    }
    render();
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeModal(); });

  /* ---------- 媒体中心 ---------- */
  const mediaRoot = $('#media-grid');
  if (mediaRoot && D.media) {
    let cat = '全部';
    const cats = ['全部', '原画', 'CG', '壁纸', '卡面'];
    const render = () => {
      const list = D.media.filter(m => cat === '全部' || m.cat === cat);
      $('#media-grid').innerHTML = list.map(m => `<figure class="media-item" data-mid="${esc(m.id)}">
        <img src="${esc(m.img)}" alt="${esc(m.title)}" loading="lazy">
        <figcaption class="cap"><span>${esc(m.cat)}</span><strong>${esc(m.title)}</strong></figcaption></figure>`).join('');
      $$('.media-item', $('#media-grid')).forEach(el => el.addEventListener('click', () => {
        const m = D.media.find(x => x.id === el.dataset.mid); if (!m) return;
        openModal(`<h3>${esc(m.title)}</h3><div class="modal-sub">${esc(m.cat)} · ${esc(m.desc)}</div>
          <div class="modal-media"><img src="${esc(m.img)}" alt="${esc(m.title)}"></div>
          <p style="margin-top:16px"><a class="btn btn-primary btn-sm" href="${esc(m.download)}" download>下载原图</a></p>`);
      }));
    };
    $('#media-tabs').innerHTML = cats.map(c => `<button class="chip ${c === cat ? 'on' : ''}" data-cat="${c}">${c}</button>`).join('');
    $('#media-tabs').addEventListener('click', e => {
      const b = e.target.closest('[data-cat]'); if (!b) return;
      cat = b.dataset.cat;
      $$('.chip', $('#media-tabs')).forEach(x => x.classList.toggle('on', x === b));
      render();
    });
    render();
  }
  const musicRoot = $('#music-root');
  if (musicRoot && D.music) {
    musicRoot.innerHTML = D.music.map(m => `<div class="music-row"><button class="play" data-play="${esc(m.file)}" aria-label="播放 ${esc(m.title)}">▶</button>
      <div style="flex:1;min-width:0"><b>${esc(m.title)}</b><small>${esc(m.desc)}</small>
      <audio controls preload="none" src="${esc(m.file)}"></audio></div></div>`).join('');
    $$('[data-play]', musicRoot).forEach(b => b.addEventListener('click', () => {
      const audio = b.closest('.music-row').querySelector('audio');
      $$('audio', musicRoot).forEach(a => { if (a !== audio) a.pause(); });
      if (audio.paused) { audio.play().catch(() => toast('浏览器阻止了自动播放，请点击音频控件播放')); b.textContent = '❚❚'; }
      else { audio.pause(); b.textContent = '▶'; }
    }));
    $$('audio', musicRoot).forEach(a => a.addEventListener('play', () => {
      $$('.music-row', musicRoot).forEach(r => { const btn = r.querySelector('.play'); if (r.querySelector('audio') !== a) btn.textContent = '▶'; });
      a.closest('.music-row').querySelector('.play').textContent = '❚❚';
    }));
  }

  /* ---------- FAQ ---------- */
  const faqRoot = $('#faq-root');
  if (faqRoot && D.faq) {
    const cats = ['全部', ...new Set(D.faq.map(f => f.cat))];
    let cat = '全部';
    const render = () => {
      const list = D.faq.filter(f => cat === '全部' || f.cat === cat);
      $('#faq-list').innerHTML = list.map((f, i) => `<div class="faq-item ${i === 0 ? 'open' : ''}">
        <button class="faq-q"><span><span class="news-badge" style="margin-right:8px">${esc(f.cat)}</span>${esc(f.q)}</span><span class="pm">+</span></button>
        <div class="faq-a"><p>${esc(f.a)}</p></div></div>`).join('');
      $$('.faq-q', $('#faq-list')).forEach(b => b.addEventListener('click', () => b.closest('.faq-item').classList.toggle('open')));
    };
    $('#faq-filters').innerHTML = cats.map(c => `<button class="chip ${c === cat ? 'on' : ''}" data-cat="${c}">${c}</button>`).join('');
    $('#faq-filters').addEventListener('click', e => {
      const b = e.target.closest('[data-cat]'); if (!b) return;
      cat = b.dataset.cat;
      $$('.chip', $('#faq-filters')).forEach(x => x.classList.toggle('on', x === b));
      render();
    });
    render();
  }

  /* ---------- 下载中心 ---------- */
  const dlRoot = $('#download-root');
  if (dlRoot && D.downloads) {
    const primary = D.downloads[0], full = D.downloads[1];
    $('#dl-primary').innerHTML = `<div class="dl-pkg"><div><b>${esc(primary.name)}</b><small>${esc(primary.note)} · ${esc(primary.size)}</small></div>
      <a class="btn btn-gold btn-sm" href="${esc(primary.url)}" download>下载安卓 APP</a></div>
      <div class="dl-pkg"><div><b>${esc(full.name)}</b><small>${esc(full.note)} · ${esc(full.size)}</small></div>
      <a class="btn btn-on-dark btn-sm" href="${esc(full.url)}" download>下载完整包</a></div>
      <div class="hash-box"><label>安卓 APP · 校验码（下载后请核对）</label>
        <code>MD5　${esc(primary.md5)}</code><code>SHA256　${esc(primary.sha256)}</code>
        <button data-copy="${esc(primary.sha256)}">复制 SHA256</button></div>
      <div class="hash-box"><label>完整客户端 ZIP · 校验码</label>
        <code>MD5　${esc(full.md5)}</code><code>SHA256　${esc(full.sha256)}</code>
        <button data-copy="${esc(full.sha256)}">复制 SHA256</button></div>`;
    $$('[data-copy]', dlRoot).forEach(b => b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(b.dataset.copy); toast('校验码已复制到剪贴板'); }
      catch (_) { toast('复制失败，请手动选中校验码'); }
    }));
    $$('[data-dl]').forEach(b => b.addEventListener('click', () => {
      const item = D.downloads.find(x => x.id === b.dataset.dl);
      if (!item) return;
      toast(`正在准备下载：${item.name}（${item.size}）`);
      setTimeout(() => { const a = document.createElement('a'); a.href = item.url; a.download = item.file; a.click(); }, 400);
    }));
  }

  /* ---------- 开源许可表 ---------- */
  const licRoot = $('#license-table');
  if (licRoot && D.licenses) {
    licRoot.innerHTML = `<thead><tr><th>项目 / 素材</th><th>用途与说明</th><th>许可协议</th></tr></thead><tbody>` +
      D.licenses.map(l => `<tr><td>${l.url ? `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.name)}</a>` : esc(l.name)}</td>
        <td>${esc(l.role)}</td><td><code>${esc(l.license)}</code></td></tr>`).join('') + '</tbody>';
  }

  /* ---------- 榜单 ---------- */
  const rankRoot = $('#rank-table');
  if (rankRoot && D.ranks) {
    rankRoot.innerHTML = `<thead><tr><th>名次</th><th>名帖</th><th>院系 / 社团</th><th>学阶</th><th>三优积分</th></tr></thead><tbody>` +
      D.ranks.map(r => `<tr><td><span class="pos ${r.rank <= 3 ? 'top' : ''}">${String(r.rank).padStart(2, '0')}</span></td>
        <td><b>${esc(r.name)}</b></td><td>${esc(r.school)}</td><td>${esc(r.title)}</td><td>${r.score.toLocaleString('zh-CN')}</td></tr>`).join('') + '</tbody>';
  }

  /* ---------- 联系反馈表单（纯本地演示，不伪造提交） ---------- */
  const form = $('#contact-form');
  if (form) form.addEventListener('submit', e => {
    e.preventDefault();
    toast('已记录反馈内容。当前为静态演示站，正式联机服上线后将接入工单通道。');
    form.reset();
  });
})();

/* 首页精选卡片点击查看详情 */
document.addEventListener('click', function (e) {
  var el = e.target.closest('[data-preview]');
  if (!el || !window.XY || !window.XY.D) return;
  var c = window.XY.D.companions.find(function (x) { return x.id === el.dataset.preview; });
  if (!c) return;
  window.XY.openModal('<h3>' + c.name + '</h3><div class="modal-sub">' + c.duty + ' · ' + c.seg + ' · ' + c.quality + '</div>' +
    '<div class="modal-detail"><img src="' + c.im + '" alt="' + c.name + '"><div>' +
    c.skills.map(function (s) { return '<div class="skill"><b>〖' + s.name + '〗</b> <small>' + s.type + '</small><p>' + s.desc + '</p><small>台词：「' + s.voice + '」</small></div>'; }).join('') +
    '<p style="font-size:13px"><b>获取方式：</b>' + c.unlock + '</p></div></div>');
});

/* 首页精选卡片点击查看详情 */
document.addEventListener('click', function (e) {
  var el = e.target.closest('[data-preview]');
  if (!el || !window.XY || !window.XY.D) return;
  var c = window.XY.D.companions.find(function (x) { return x.id === el.dataset.preview; });
  if (!c) return;
  window.XY.openModal('<h3>' + c.name + '</h3><div class="modal-sub">' + c.duty + ' · ' + c.seg + ' · ' + c.quality + '</div>' +
    '<div class="modal-detail"><img src="' + c.im + '" alt="' + c.name + '"><div>' +
    c.skills.map(function (s) { return '<div class="skill"><b>〖' + s.name + '〗</b> <small>' + s.type + '</small><p>' + s.desc + '</p><small>台词：「' + s.voice + '」</small></div>'; }).join('') +
    '<p style="font-size:13px"><b>获取方式：</b>' + c.unlock + '</p></div></div>');
});
