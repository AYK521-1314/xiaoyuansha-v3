// 校园杀·牌局互动入口（显示层独立模块，不依赖 noname / 不接内核事件）
// 职责：在 .sgs-hand 左侧外侧注入「打气/送花」圆形钮；点击弹出「选择目标」面板（空实现：仅 toast/飘字）。
// 本模块只读写自身创建的 DOM，不改内核元素、事件队列与 lib.translate。

const FLOWER_SVG =
  '<svg viewBox="0 0 24 24" aria-hidden="true">' +
  '<path d="M12 21v-7"/>' +
  '<path d="M12 14c0-3.2-2.4-5.4-5.6-5.4 0 3.2 2.4 5.4 5.6 5.4z"/>' +
  '<path d="M12 14c0-3.2 2.4-5.4 5.6-5.4 0 3.2-2.4 5.4-5.6 5.4z"/>' +
  '<path d="M12 10.4c0-2.6 2-4.6 4.6-4.6 0 2.6-2 4.6-4.6 4.6z"/>' +
  '<path d="M9.2 12.6c-.6-2.2-2.6-3.4-4.6-3 0 2.2 1.8 3.8 4.6 3z"/>' +
  '</svg>';

function ensureLayer() {
  let mask = document.getElementById('sgsInteractMask');
  if (!mask) {
    mask = document.createElement('div');
    mask.id = 'sgsInteractMask';
    mask.className = 'sgs-interact-mask';
    (document.body || document.documentElement).appendChild(mask);
  }
  let pop = document.getElementById('sgsInteractPop');
  if (!pop) {
    pop = document.createElement('div');
    pop.id = 'sgsInteractPop';
    pop.className = 'sgs-interact-pop';
    (document.body || document.documentElement).appendChild(pop);
  }
  let toast = document.getElementById('sgsInteractToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'sgsInteractToast';
    toast.className = 'sgs-interact-toast';
    (document.body || document.documentElement).appendChild(toast);
  }
  if (!mask._bound) {
    mask._bound = true;
    mask.addEventListener('click', closePanel);
  }
  return { mask, pop, toast };
}

function closePanel() {
  const mask = document.getElementById('sgsInteractMask');
  const pop = document.getElementById('sgsInteractPop');
  if (mask) mask.classList.remove('on');
  if (pop) pop.classList.remove('on');
  const btn = document.getElementById('sgsInteract');
  if (btn) btn.classList.remove('on');
}

function showToast(text) {
  const { toast } = ensureLayer();
  toast.textContent = text;
  toast.classList.add('on');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => toast.classList.remove('on'), 1600);
}

function showFloat(anchor, text) {
  const { toast } = ensureLayer();
  const f = document.createElement('div');
  f.className = 'sgs-interact-float';
  f.textContent = text;
  const r = anchor && anchor.getBoundingClientRect ? anchor.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0 };
  f.style.left = (r.left + r.width / 2) + 'px';
  f.style.top = (r.top - 6) + 'px';
  (document.body || document.documentElement).appendChild(f);
  requestAnimationFrame(() => f.classList.add('on'));
  setTimeout(() => { f.remove(); }, 1300);
  return toast;
}

function plainName(card) {
  const el = card.querySelector('.name');
  const raw = el ? el.textContent.replace(/\s+/g, '') : '';
  return raw.replace(/^SP/i, '') || '同学';
}

function openPanel(hand, root) {
  const { mask, pop } = ensureLayer();
  const cards = Array.from((root || document).querySelectorAll('.sgs-card')).filter(c => !c.classList.contains('self'));
  pop.innerHTML = '<h5>选择目标</h5><div class="targets"></div><div class="tip">敬请期待</div>';
  const box = pop.querySelector('.targets');
  if (!cards.length) {
    const empty = document.createElement('div');
    empty.className = 'tgt';
    empty.textContent = '暂无目标';
    box.appendChild(empty);
  }
  cards.forEach((c) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tgt';
    const foot = c.querySelector('.foot');
    const seat = foot ? foot.textContent.trim() : '';
    b.innerHTML = '<span></span>' + (seat ? '<small>' + seat + '</small>' : '');
    b.firstChild.textContent = plainName(c);
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      closePanel();
      showFloat(hand.querySelector('.sgs-interact'), '获得1朵打气花');
      showToast('敬请期待');
    });
    box.appendChild(b);
  });
  mask.classList.add('on');
  pop.classList.add('on');
  const btn = document.getElementById('sgsInteract');
  if (btn) btn.classList.add('on');
}

/** 在给定根节点内注入互动入口（幂等；找不到 .sgs-hand 时返回 false） */
export function installTableInteract(root) {
  if (typeof document === 'undefined') return false;
  const scope = root && root.querySelector ? root : document;
  const hand = scope.querySelector('.sgs-hand');
  if (!hand) return false;
  if (hand.querySelector('.sgs-interact')) return true;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'sgs-interact';
  btn.id = 'sgsInteract';
  btn.title = '打气/送花';
  btn.setAttribute('aria-label', '打气/送花');
  btn.innerHTML = FLOWER_SVG + '<span>打气</span>';
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const pop = document.getElementById('sgsInteractPop');
    if (pop && pop.classList.contains('on')) { closePanel(); return; }
    openPanel(hand, document);
  });
  hand.appendChild(btn);
  return true;
}

/** 监听 DOM 变化自动安装（仅显示层；无 .sgs-hand 时不做任何事） */
export function autoInstallTableInteract() {
  if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
  const tryInstall = () => installTableInteract(document);
  if (document.readyState !== 'loading') tryInstall();
  else document.addEventListener('DOMContentLoaded', tryInstall, { once: true });
  if (!window.__ccInteractMo) {
    const mo = new MutationObserver(() => { tryInstall(); });
    mo.observe(document.body || document.documentElement, { childList: true, subtree: true });
    window.__ccInteractMo = mo;
  }
}

export default { installTableInteract, autoInstallTableInteract };
