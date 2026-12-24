/* 校园杀 · 全局背景音乐管理器（启动页 / 引导 / 大厅 / 牌局共用）
 * - 每个页面按场景自动选曲：splash→bgm_boot1，guide→bgm_hall_lively，lobby→大厅曲库，index→对战曲库
 * - 安卓端由 MainActivity 允许 WebView 自动播放；普通浏览器若拦截，首次触摸/点击即解锁播放
 * - 开关状态保存在 localStorage(cc_bgm_on)，大厅设置和牌局菜单共用
 */
(function () {
  if (window.CCBgm) return;
  var KEY = 'cc_bgm_on';
  function readOn() {
    try { return localStorage.getItem(KEY) !== '0'; } catch (e) { return true; }
  }
  function saveOn(on) {
    try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {}
  }
  var path = String(location.pathname || '');
  var scene = 'lobby';
  if (/splash\.html/i.test(path)) scene = 'splash';
  else if (/guide\.html/i.test(path)) scene = 'guide';
  else if (/lobby\.html/i.test(path)) scene = 'lobby';
  else if (/(^|\/)index\.html?$/i.test(path) || /\/$/.test(path)) scene = 'battle';

  var LISTS = {
    splash: ['bgm_boot1'],
    guide: ['bgm_hall_lively'],
    lobby: ['bgm_hall_main', 'bgm_hall_calm', 'bgm_hall_fresh', 'bgm_hall_lively', 'bgm_hall_event', 'bgm_hall_night'],
    battle: ['bgm_battle_01', 'bgm_battle_02', 'bgm_battle_03', 'bgm_battle_04', 'bgm_battle_05',
      'bgm_battle_06', 'bgm_battle_07', 'bgm_battle_08', 'bgm_battle_09', 'bgm_battle_10']
  };
  var list = (LISTS[scene] || LISTS.lobby).slice();
  var idx = 0;
  if (scene === 'battle') {
    try {
      var saved = sessionStorage.getItem('cc_bgm_battle_idx');
      if (saved === null) {
        saved = String(Math.floor(Math.random() * list.length));
        sessionStorage.setItem('cc_bgm_battle_idx', saved);
      }
      idx = Math.max(0, Math.min(list.length - 1, parseInt(saved, 10) || 0));
    } catch (e) { idx = 0; }
  }

  var enabled = readOn();
  var VKEY = 'cc_vol_music';
  function readVol() {
    var raw; try { raw = localStorage.getItem(VKEY); } catch (e) { raw = null; }
    var n = raw === null ? 50 : Number(raw);
    if (isNaN(n)) n = 50;
    return Math.max(0, Math.min(100, n));
  }
  var ducked = false;
  var audio = new Audio();
  audio.loop = true;
  audio.preload = 'auto';
  function applyVol() {
    if (typeof targetVol === 'number') { targetVol = targetVolume(); return; }
    audio.volume = targetVolume();
  }
  applyVol();
  var state = { blocked: false };
  try { window.addEventListener('storage', function (e) { if (!e || e.key === VKEY || e.key === 'cc_vol_muted' || e.key === 'cc_bus_muted' || e.key === 'cc_vol_master') applyVol(); }); } catch (e) {}
  try { document.addEventListener('ccvolstate', function () { applyVol(); }); } catch (e) {}

  function emit() {
    try {
      document.dispatchEvent(new CustomEvent('ccbgmstate', {
        detail: { enabled: enabled, playing: !audio.paused, blocked: state.blocked, scene: scene, track: list[idx] }
      }));
    } catch (e) {}
  }
  function attemptPlay() {
    if (!enabled) return;
    var p;
    try { p = audio.play(); } catch (e) { state.blocked = true; emit(); return; }
    if (p && typeof p.then === 'function') {
      p.then(function () { state.blocked = false; emit(); }).catch(function () { state.blocked = true; emit(); });
    } else {
      state.blocked = false; emit();
    }
  }
  var fadeTimer = null, targetVol = null, curName = list[idx];
  function stopFade() { if (fadeTimer) { clearInterval(fadeTimer); fadeTimer = null; } }
  function fadeTo(to, ms, done) {
    stopFade();
    var from = audio.volume, steps = Math.max(1, Math.round(ms / 16)), i = 0;
    targetVol = to;
    fadeTimer = setInterval(function () {
      i++;
      var k = Math.min(1, i / steps);
      try { audio.volume = Math.max(0, Math.min(1, from + (to - from) * k)); } catch (e) {}
      if (k >= 1) { stopFade(); if (done) done(); }
    }, 16);
  }
  function applyTargetVol() { targetVol = null; applyVol(); }
  function setSrc(name, autoplayNow) {
    curName = name;
    audio.src = 'assets/bgm/' + name + '.mp3';
    try { audio.load(); } catch (e) {}
    if (autoplayNow) attemptPlay();
  }
  /* 单曲通道切换：600ms 淡出 → 换曲 → 淡入（保持全局只有 1 个 audio） */
  function switchTo(name, opts) {
    opts = opts || {};
    if (!name) return;
    if (list.indexOf(name) < 0) list = list.concat([name]);
    idx = list.indexOf(name);
    if (curName === name && audio.src) {
      if (opts.reset) { try { audio.currentTime = 0; } catch (e) {} }
      if (enabled && audio.paused) attemptPlay();
      emit(); return;
    }
    var ap = enabled && opts.autoplay !== false;
    fadeTo(0, 300, function () {
      setSrc(name, ap);
      if (ap) {
        applyTargetVol();
        try { audio.volume = 0; } catch (e) {}
        fadeTo(targetVolume(), 300, applyTargetVol);
      }
    });
  }
  /* 总线接入：Master 静音 / Music 总线独立静音 / MusicDuck 均由总线统一裁决 */
  function busBlocked() {
    try {
      if (localStorage.getItem('cc_vol_muted') === '1') return true;
      var m = JSON.parse(localStorage.getItem('cc_bus_muted') || '{}');
      if (m && m.music) return true;
      var mv = localStorage.getItem('cc_vol_master');
      if (mv !== null && Number(mv) === 0) return true;
    } catch (e) {}
    return false;
  }
  function targetVolume() {
    var base = scene === 'battle' ? 0.84 : (scene === 'splash' ? 1.1 : 1.0);
    if (busBlocked()) return 0;
    var master = 1;
    try { var mv = localStorage.getItem('cc_vol_master'); master = mv === null ? 1 : Math.max(0, Math.min(1, Number(mv) / 100)); } catch (e) {}
    return Math.max(0, Math.min(1, (readVol() / 100) * base * (ducked ? 0.3 : 1) * master));
  }
  audio.addEventListener('playing', function () { state.blocked = false; emit(); });
  audio.addEventListener('pause', function () { emit(); });
  audio.addEventListener('error', function () {
    try { console.warn('[CCBgm] 音频加载失败', audio.src); } catch (e) {}
  });

  setSrc(list[idx], enabled);
  if (enabled) attemptPlay();

  function unlock() {
    if (!enabled) return;
    if (audio.paused || state.blocked) attemptPlay();
  }
  ['pointerdown', 'touchstart', 'mousedown', 'keydown'].forEach(function (ev) {
    document.addEventListener(ev, unlock, { capture: true, passive: true });
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      try { if (!audio.paused) audio.pause(); } catch (e) {}
    } else unlock();
  });
  window.addEventListener('pageshow', function () { setTimeout(unlock, 60); });

  function setEnabled(on) {
    enabled = !!on;
    saveOn(enabled);
    if (enabled) attemptPlay();
    else { try { audio.pause(); } catch (e) {} }
    emit();
  }

  window.CCBgm = {
    scene: scene,
    list: list,
    isEnabled: function () { return enabled; },
    setEnabled: setEnabled,
    toggle: function () { setEnabled(!enabled); },
    unlock: unlock,
    currentTrack: function () { return list[idx]; },
    setTrack: function (name, autoplay) {
      var i = list.indexOf(name);
      if (i < 0) { list = list.concat([name]); i = list.length - 1; }
      idx = i;
      setSrc(name, enabled && autoplay !== false);
    },
    switch: function (name, opts) { switchTo(name, opts); },
    nextTrack: function () {
      idx = (idx + 1) % list.length;
      setSrc(list[idx], enabled);
    },
    getAudio: function () { return audio; },
    getVolume: function () { return readVol(); },
    setVolume: function (v) {
      var n = Math.max(0, Math.min(100, Number(v) || 0));
      try { localStorage.setItem(VKEY, String(n)); } catch (e) {}
      applyVol(); emit();
      return n;
    },
    reloadVolume: function () { applyVol(); },
    duck: function (on) { ducked = !!on; applyVol(); },
    getState: function () {
      return {
        enabled: enabled, playing: !audio.paused, blocked: state.blocked,
        scene: scene, track: list[idx], currentTime: audio.currentTime
      };
    }
  };
})();
