/* ============================================================
 * v20 · 全局流畅度治理 perf-v20.js
 * 职责：空闲暂停装饰动画 / 列表虚拟化 / 懒加载兜底 / rAF 节流工具
 * 只做性能，不改业务数据与路由。
 * ============================================================ */
(function () {
  'use strict';
  if (window.PF) return;
  var BUSY_T = null;
  function busy(ms) {
    try {
      var d = document.documentElement;
      d.classList.add('pf-busy');
      if (BUSY_T) clearTimeout(BUSY_T);
      BUSY_T = setTimeout(function () { d.classList.remove('pf-busy'); }, ms || 260);
    } catch (e) {}
  }
  function raf(fn) { return requestAnimationFrame.bind(window)(fn); }
  function rafThrottle(fn) {
    var q = false, a = null;
    return function () {
      a = arguments;
      if (q) return; q = true;
      raf(function () { q = false; fn.apply(null, a); });
    };
  }
  /* 滚动 / 触摸 / 弹窗期间暂停装饰性 infinite 动画 */
  ['scroll', 'touchmove', 'wheel'].forEach(function (ev) {
    document.addEventListener(ev, function () { busy(300); }, { passive: true, capture: true });
  });
  try {
    var mr = new MutationObserver(function () { busy(400); });
    var mo = document.getElementById('modalRoot');
    if (mo) mr.observe(mo, { childList: true, subtree: false });
  } catch (e) {}
  document.addEventListener('pointerdown', function () { busy(220); }, { passive: true, capture: true });

  /* ---------- 长任务记录（验收用） ---------- */
  try {
    window.__LT = [];
    new PerformanceObserver(function (l) {
      l.getEntries().forEach(function (e) { window.__LT.push(Math.round(e.duration)); });
    }).observe({ entryTypes: ['longtask'] });
  } catch (e) {}

  /* ---------- 长列表虚拟化 ----------
   * vgridify(el)：把超过阈值的 grid 变成“可视区窗口 + translate3d 定位 + 总高占位”。
   * 无滚动容器（内容本就全可见）时保持原样。
   */
  var THRESH = 30, BUF = 6;
  function scrollParent(el) {
    var ov0 = getComputedStyle(el).overflowY;
    if ((ov0 === 'auto' || ov0 === 'scroll') && el.scrollHeight > el.clientHeight + 2) return el;
    var p = el.parentElement;
    while (p && p !== document.body) {
      var ov = getComputedStyle(p).overflowY;
      if (ov === 'auto' || ov === 'scroll') return p;
      p = p.parentElement;
    }
    var pg = el.closest('.page');
    if (pg && pg.scrollHeight > pg.clientHeight + 2) return pg;
    return null;
  }
  function vgridify(el) {
    if (!el || el.dataset.vg) return;
    var kids = Array.prototype.slice.call(el.children);
    if (kids.length <= THRESH) {
      if (el.dataset.vg === '1') { el.style.display = ''; el.style.position = ''; el.style.height = ''; }
      el.dataset.vg = 'n'; return;
    }
    var sp = scrollParent(el);
    if (!sp) { el.dataset.vg = 'n'; return; }
    var cs = getComputedStyle(el);
    var cols = cs.gridTemplateColumns.split(' ').filter(function (x) { return x && x !== '0px'; }).length || 3;
    var gapX = parseFloat(cs.columnGap) || 8, gapY = parseFloat(cs.rowGap) || 8;
    var r0 = kids[0].getBoundingClientRect();
    if (!r0.height) { el.dataset.vg = 'n'; return; }
    var cw = r0.width, ch = r0.height, rowH = ch + gapY;
    var htmls = kids.map(function (k) { return k.outerHTML; });
    var rows = Math.ceil(htmls.length / cols);
    el.dataset.vg = '1';
    el.style.display = 'block';
    el.style.position = 'relative';
    el.style.height = (rows * ch + (rows - 1) * gapY) + 'px';
    el.innerHTML = '';
    var total = rows * ch + (rows - 1) * gapY;
    var win = document.createElement('div');
    win.style.cssText = 'position:relative;left:0;top:0;height:' + total + 'px;will-change:transform;';
    el.appendChild(win);
    var start = -1;
    function render() {
      var st = sp.scrollTop, vh = sp.clientHeight;
      var first = Math.max(0, Math.floor(st / rowH) - 1);
      var last = Math.min(rows - 1, Math.ceil((st + vh) / rowH));
      if (first === start) return;
      start = first;
      var frag = '';
      for (var r = first; r <= last; r++) {
        for (var cI = 0; cI < cols; cI++) {
          var i = r * cols + cI;
          if (i >= htmls.length) break;
          frag += '<div class="vg-it" style="position:absolute;left:0;top:0;width:' + cw + 'px;height:' + ch + 'px;transform:translate3d(' + (cI * (cw + gapX)) + 'px,' + (r * rowH) + 'px,0)">' + htmls[i] + '</div>';
        }
      }
      win.innerHTML = frag;
      el.__vgDom = win.children.length;
    }
    render();
    sp.addEventListener('scroll', rafThrottle(render), { passive: true });
    window.addEventListener('resize', rafThrottle(function () { start = -1; render(); }), { passive: true });
  }
  function mountVgrids(root) {
    (root || document).querySelectorAll('.xl-grid,.xl-codex,.xl-prodlist,.xl-owngrid').forEach(vgridify);
  }
  /* 页面挂载后自动接管新长列表 */
  try {
    new MutationObserver(rafThrottle(function () { mountVgrids(document); })).observe(document.body, { childList: true, subtree: true });
  } catch (e) {}

  /* ---------- 懒加载兜底：非首屏列表图补 loading/decoding ---------- */
  function lazyScan() {
    var imgs = document.querySelectorAll('.page img:not([loading])');
    var n = 0;
    imgs.forEach(function (im) {
      var r = im.getBoundingClientRect();
      if (r.top > innerHeight * 1.2 || r.top < -innerHeight) {
        im.setAttribute('loading', 'lazy'); im.setAttribute('decoding', 'async'); n++;
      }
    });
    return n;
  }
  setTimeout(lazyScan, 600);
  setTimeout(lazyScan, 1600);

  window.PF = { busy: busy, rafThrottle: rafThrottle, vgridify: vgridify, mountVgrids: mountVgrids, lazyScan: lazyScan };
})();
