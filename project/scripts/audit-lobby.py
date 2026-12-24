from playwright.sync_api import sync_playwright
import sys

URL = 'http://127.0.0.1:8765/lobby-v3.html'
RES = [(1920,1080,'16:9'), (2400,1080,'20:9'), (1600,1200,'4:3')]

AUDIT = r'''() => {
  const out = { errors: [], metrics: {} };
  const rect = e => e.getBoundingClientRect();
  const overlap = (a,b) => !(a.right <= b.left+0.5 || b.right <= a.left+0.5 || a.bottom <= b.top+0.5 || b.bottom <= a.top+0.5);

  // 1) 三区横向不交叉
  const L = document.querySelector('.lv3-left'), C = document.querySelector('.lv3-center'),
        R = document.querySelector('.lv3-right'), M = document.querySelector('.lv3-modes');
  if (!L || !C || !R || !M) { out.errors.push('缺少三区容器'); return out; }
  const lr = rect(L), cr = rect(C), rr = rect(R), mr = rect(M);
  out.metrics = { left: [lr.left, lr.right], center: [cr.left, cr.right], right: [rr.left, rr.right], modes: [mr.left, mr.right] };
  if (lr.right >= cr.left - 1) out.errors.push('左列右边界与中央区交叉: ' + lr.right + ' >= ' + cr.left);
  if (rr.left <= cr.right + 1) out.errors.push('右列左边界与中央区交叉: ' + rr.left + ' <= ' + cr.right);
  if (rr.left <= mr.right + 1) out.errors.push('右列左边界与模式条交叉');
  if (Math.abs(lr.width - rr.width) > 1) out.errors.push('左右列宽不相等: ' + lr.width + ' vs ' + rr.width);

  // 2) 子元素两两不相交（entry-cell / infoc 内部）
  const units = [...document.querySelectorAll('.entry-cell, .infoc')];
  let hits = 0;
  for (const u of units) {
    const kids = [...u.children].filter(k => k.offsetParent !== null && getComputedStyle(k).display !== 'none');
    for (let i=0;i<kids.length;i++) for (let j=i+1;j<kids.length;j++) {
      if (overlap(rect(kids[i]), rect(kids[j]))) {
        hits++;
        if (hits <= 8) out.errors.push('子元素相交: ' + u.className + ' > ' + kids[i].className + ' & ' + kids[j].className);
      }
    }
  }
  out.metrics.intersections = hits;

  // 3) 卡片不裁切 + 底部安全距离
  for (const u of units) {
    if (u.scrollHeight > u.clientHeight + 2) out.errors.push('卡片纵向裁切: ' + u.className + ' ' + u.scrollHeight + '>' + u.clientHeight);
    const r = rect(u);
    if (r.bottom > innerHeight - 4) out.errors.push('卡片越过底沿: ' + u.className + ' bottom=' + r.bottom);
  }
  // 4) 文本不横向截断
  const texts = [...document.querySelectorAll('.entry-cell .lbl, .infoc .ih, .infoc .ih b, .infoc .irow span, .infoc .irow b, .infoc .iv, .infoc .footrow, .lv3-season')];
  let clipped = 0;
  for (const t of texts) {
    if (t.scrollWidth > t.clientWidth + 2) {
      clipped++;
      if (clipped <= 8) out.errors.push('文本横向截断: ' + (t.className||t.tagName) + ' "' + t.textContent.trim().slice(0,24) + '" ' + t.scrollWidth + '>' + t.clientWidth);
    }
  }
  out.metrics.textClipped = clipped;
  // 5) 折行检测：赛季/今日进度卡内文本
  let wrapped = 0;
  for (const el of document.querySelectorAll('.infoc .ih>*, .infoc .irow span, .infoc .irow b, .infoc .footrow>*')) {
    const lh = parseFloat(getComputedStyle(el).lineHeight) || parseFloat(getComputedStyle(el).fontSize) * 1.2;
    if (el.getBoundingClientRect().height > lh * 1.6) { wrapped++; if (wrapped <= 6) out.errors.push('文本折行: ' + el.textContent.trim().slice(0,24)); }
  }
  out.metrics.wrapped = wrapped;
  return out;
}'''

fail = False
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    for w,h,name in RES:
        pg = b.new_page(viewport={'width': w, 'height': h})
        errs = []
        pg.on('pageerror', lambda e: errs.append('PAGEERROR: ' + str(e)[:120]))
        pg.on('console', lambda m: errs.append('CONSOLE: ' + m.text[:120]) if m.type == 'error' else None)
        pg.goto(URL, wait_until='domcontentloaded', timeout=30000)
        pg.wait_for_timeout(1800)
        res = pg.evaluate(AUDIT)
        print(f'=== {name} {w}x{h} ===')
        print('  metrics:', res['metrics'])
        for e in res['errors'][:12]: print('  ✗', e)
        for e in errs[:6]: print('  ✗', e)
        if res['errors'] or errs: fail = True
        else: print('  ✓ PASS')
        pg.close()
    b.close()
sys.exit(1 if fail else 0)
