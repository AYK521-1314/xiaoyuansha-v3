/* 校园杀 v3.0 · 启动页候选 v5 本地状态机
   与 v2/v3/v4 等价：同一 localStorage key、同一跳转、同一线路/验证码/协议逻辑
   v5 仅理顺 Tab 与主 CTA 对应关系：默认游客/单机，账号模式主按钮为「登录」 */
(function () {
  'use strict';
  var KEY = 'cc_login_state_v2';
  var $ = function (id) { return document.getElementById(id); };
  var state = { mode: 'guest', agreement: false, server: '校园服-单机/测试线路', loginMode: 'guest-local', phone: '' };
  try {
    var saved = JSON.parse(localStorage.getItem(KEY) || '{}');
    if (saved.server) state.server = saved.server;
    if (saved.loginMode) state.loginMode = saved.loginMode;
    if (saved.phone) state.phone = saved.phone;
  } catch (e) {}
  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify({ server: state.server, loginMode: state.loginMode, phone: state.phone, updatedAt: Date.now() })); } catch (e) {}
  }
  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }
  function modal(title, html) {
    $('modalTitle').textContent = title; $('modalBody').innerHTML = html; $('modalOv').hidden = false;
  }
  function closeModal() { $('modalOv').hidden = true; }
  $('btnModalClose').addEventListener('click', closeModal);
  $('btnModalOk').addEventListener('click', closeModal);
  $('modalOv').addEventListener('click', function (e) { if (e.target === $('modalOv')) closeModal(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });

  /* 协议默认不勾选（合规） */
  $('agree').checked = false;

  /* 模式切换：Tab、表单、主 CTA 与次级入口一一对应 */
  function setMode(m) {
    state.mode = m;
    $('tabSms').classList.toggle('on', m === 'sms');
    $('tabGuest').classList.toggle('on', m === 'guest');
    $('tabSms').setAttribute('aria-selected', m === 'sms');
    $('tabGuest').setAttribute('aria-selected', m === 'guest');
    $('formSms').hidden = m !== 'sms';
    $('guestInfo').hidden = m !== 'guest';
    $('altEntry').hidden = m !== 'sms';
    if (m !== 'sms') { $('altBox').hidden = true; $('btnMore').setAttribute('aria-expanded', 'false'); $('moreChevron').classList.remove('open'); }
    $('btnEnter').firstElementChild.textContent = m === 'guest' ? '纯单机直接进入' : '登录';
    $('btnSwitch').textContent = m === 'guest' ? '账号登录 →' : '纯单机直接进入 →';
  }
  $('tabSms').addEventListener('click', function () { setMode('sms'); });
  $('tabGuest').addEventListener('click', function () { setMode('guest'); });
  $('btnSwitch').addEventListener('click', function () { setMode(state.mode === 'guest' ? 'sms' : 'guest'); });

  /* 更多方式折叠（位于登录主按钮下方） */
  $('btnMore').addEventListener('click', function () {
    var open = $('altBox').hidden;
    $('altBox').hidden = !open;
    $('btnMore').setAttribute('aria-expanded', open);
    $('moreChevron').classList.toggle('open', open);
  });
  document.querySelectorAll('[data-alt]').forEach(function (b) {
    b.addEventListener('click', function () {
      var k = b.getAttribute('data-alt');
      modal('更多登录方式',
        k === 'pwd'
          ? '<p>密码登录将在后续账号同步版本中开放。当前版本无需账号，使用「纯单机直接进入」即可开始，本机进度与抵价券循环完整保留。</p>'
          : '<p>扫码登录将在后续账号同步版本中开放。当前版本无需账号，使用「纯单机直接进入」即可开始。</p>');
    });
  });

  /* 验证码：本地模拟 + 60s 倒计时（逻辑不变） */
  var left = 0, timer = null;
  $('btnCode').addEventListener('click', function () {
    var p = ($('phone').value || '').trim();
    if (!/^1\d{10}$/.test(p)) { toast('请输入 11 位手机号'); $('phone').focus(); return; }
    left = 60; var btn = $('btnCode'); btn.disabled = true; btn.textContent = left + 's 后重发';
    clearInterval(timer);
    timer = setInterval(function () {
      left--; if (left <= 0) { clearInterval(timer); btn.disabled = false; btn.textContent = '获取验证码'; }
      else btn.textContent = left + 's 后重发';
    }, 1000);
    toast('当前为离线单机候选，验证码仅作本地演示');
  });

  /* 公告 */
  $('btnNotice').addEventListener('click', function () {
    modal('公告',
      '<p>欢迎来到《校园杀 · 课间对决》。当前为 #47 界面焕新候选版本，默认纯单机离线运行，打开即玩。</p>' +
      '<p>游戏免费、非商业同人；游戏内虚拟模拟充值，不涉及真实货币交易；无真实支付通道、无广告、无真实内购。</p>' +
      '<p>存档与设置保存在本机浏览器；后续账号同步上线时会另行公告并更新协议。</p>');
  });

  /* 服务器 / 线路 */
  $('btnServer').addEventListener('click', function (e) {
    e.stopPropagation();
    $('serverList').hidden = !$('serverList').hidden;
    $('btnServer').setAttribute('aria-expanded', !$('serverList').hidden);
  });
  document.querySelectorAll('[data-server]').forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      state.server = b.getAttribute('data-server');
      $('serverName').textContent = state.server === '离线本地存档线路' ? '离线本地存档线' : '校园服·测试线';
      $('serverList').hidden = true; $('btnServer').setAttribute('aria-expanded', 'false'); persist();
      toast('已切换线路：' + state.server);
    });
  });
  document.addEventListener('click', function (e) {
    if (!$('serverList').hidden && !e.target.closest('.server-row')) { $('serverList').hidden = true; $('btnServer').setAttribute('aria-expanded', 'false'); }
  });

  /* 协议文档：合规实质完整保留 */
  document.querySelectorAll('[data-doc]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var k = a.getAttribute('data-doc');
      modal(k === 'tos' ? '用户协议（同人作品说明）' : '隐私政策（本地存档说明）',
        k === 'tos'
          ? '<p>《校园杀 v3.0》为免费非商业同人作品，基于无名杀 Noname 开源内核（https://github.com/libnoname/noname，commit bb1dbdf61）二次创作，遵循 GPL-3.0。</p><p>游戏内虚拟模拟充值，不涉及任何真实货币交易；无真实支付通道、无广告、无真实内购。</p><p>内容仅用于校园推理 / 学园卡牌 / 阵营对抗 / 考试挑战等娱乐玩法。</p>'
          : '<p>当前版本为纯单机离线运行：账号、进度、抵价券与设置仅保存在本机浏览器 localStorage，不上传服务器，不收集手机号与通讯录。</p><p>手机号 + 验证码与服务器选择为预留 UI 与本地状态机，未接入真实接口；后续接入 Supabase 最小闭环时将另行告知并更新本协议。</p>');
    });
  });

  /* 设置弹层 */
  $('btnSetting').addEventListener('click', function () {
    var st = window.CCBgm ? window.CCBgm.getState() : { enabled: true };
    modal('设置',
      '<p><b>背景音乐</b>：' + (st.enabled ? '已开启' : '已关闭') + '　<button type="button" id="setBgm" style="padding:4px 10px;border:1px solid rgba(232,194,122,.4);border-radius:4px;color:#fff3d1;font-size:11px">' + (st.enabled ? '关闭' : '开启') + '</button></p>' +
      '<p><b>启动页呼吸动效</b>：背景 30s 缓慢缩放，遵循系统「减少动态效果」设置。</p>' +
      '<p><b>本地登录状态</b>：当前线路「' + state.server + '」　<button type="button" id="setClear" style="padding:4px 10px;border:1px solid rgba(232,194,122,.4);border-radius:4px;color:#fff3d1;font-size:11px">清除</button></p>' +
      '<p><b>合规提示</b>：免费非商业同人；游戏内虚拟模拟充值，不涉及真实货币交易；无广告、无真实内购。</p>');
    var bb = $('setBgm'); if (bb) bb.addEventListener('click', function () { if (window.CCBgm) window.CCBgm.toggle(); closeModal(); toast('背景音乐设置已更新'); });
    var bc = $('setClear'); if (bc) bc.addEventListener('click', function () { try { localStorage.removeItem(KEY); } catch (e) {} state.phone = ''; state.server = '校园服-单机/测试线路'; $('serverName').textContent = '校园服·测试线'; closeModal(); toast('本地登录状态已清除'); });
  });

  /* 进入游戏：协议勾选校验 + 原跳转逻辑 */
  function requireAgree() {
    if ($('agree').checked) return true;
    $('agreeWrap').classList.remove('warn'); void $('agreeWrap').offsetWidth; $('agreeWrap').classList.add('warn');
    toast('请先勾选《用户协议》《隐私政策》');
    return false;
  }
  function enter(mode) {
    if (!requireAgree()) return;
    state.loginMode = mode; persist();
    var done = false;
    try { done = JSON.parse(localStorage.getItem('cc_save_v2') || '{}').flags?.guideDone === true; } catch (e) {}
    setTimeout(function () { location.href = done ? 'lobby-v3.html' : 'guide.html'; }, 380);
  }
  function smsLogin() {
    var p = ($('phone').value || '').trim(), c = ($('code').value || '').trim();
    if (!/^1\d{10}$/.test(p)) { toast('请输入 11 位手机号，或直接使用「纯单机直接进入」'); $('phone').focus(); return; }
    if (!/^\d{4,6}$/.test(c)) { toast('请输入 4–6 位验证码'); $('code').focus(); return; }
    state.phone = p.slice(0, 3) + '****' + p.slice(7); persist();
    toast('已记录登录状态（' + state.phone + '）');
    enter('sms-local');
  }
  $('btnEnter').addEventListener('click', function () {
    if (state.mode === 'sms') smsLogin(); else enter('guest-local');
  });

  /* 轻量粉笔灰粒子 */
  (function () {
    var box = $('particles'), h = '';
    for (var i = 0; i < 24; i++) {
      h += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;animation-duration:' + (7 + Math.random() * 9).toFixed(1) + 's;animation-delay:' + (Math.random() * 8).toFixed(1) + 's"></i>';
    }
    box.innerHTML = h;
  })();

  /* 顶部线路入口转发 + 音频图标同步（不改状态机） */
  var topServer = $('btnServerTop'), serverBtn = $('btnServer');
  if (topServer && serverBtn) topServer.addEventListener('click', function (e) {
    e.stopPropagation();
    serverBtn.click();
  });
  var audioBtn = $('btnAudio');
  function syncAudioBtn() {
    if (!audioBtn || !window.CCBgm) return;
    var st = window.CCBgm.getState();
    audioBtn.classList.toggle('off', !st.enabled);
    audioBtn.setAttribute('aria-label', st.enabled ? '关闭音频' : '开启音频');
  }
  if (audioBtn) audioBtn.addEventListener('click', function () { if (window.CCBgm) window.CCBgm.toggle(); });
  document.addEventListener('ccbgmstate', syncAudioBtn);
  setTimeout(syncAudioBtn, 300);

  /* 禁止双指缩放 / 手势回弹 */
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); }, { passive: false });
  document.addEventListener('touchmove', function (e) { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });

  /* 预览钩子：模拟真机安全区（不影响真机 env） */
  window.__setSafeArea = function (o) {
    var map = { top: '--safe-top', right: '--safe-right', bottom: '--safe-bottom', left: '--safe-left' };
    Object.keys(map).forEach(function (k) { document.documentElement.style.setProperty(map[k], (o[k] || 0) + 'px'); });
  };
  window.__splashState = function () { return state; };
  setMode('guest');
  $('serverName').textContent = state.server === '离线本地存档线路' ? '离线本地存档线' : '校园服·测试线';
})();
