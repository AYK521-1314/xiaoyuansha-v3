/* 校园杀 · 全局音频总线 / 音效 / 语音播报管理器（CCSfx + CCAudio）
 *
 * 总线架构（构建 #45）：
 *   Master ─┬─ Music ── MusicDuck（播报时 30%）
 *           ├─ SFX（对局 / 系统音效 assets/sfx/sfx_*.mp3）
 *           ├─ UI（界面点击音 ui_*）
 *           └─ Voice（系统播报 assets/voice/sys/*.mp3 与学灵 / 学伴录音 assets/voicepack/*.mp3）
 *
 * - 每条总线独立音量（cc_vol_*）与独立静音（cc_bus_muted），Master 开关兼容旧版 cc_vol_muted
 * - 语音调度：每总线并发上限（默认 1），满额时按「优先级 → 播放年龄」窃取最低优先级语音；
 *   系统播报（prio=3）不可被普通台词（学伴 2 / 学灵 1）打断
 * - 回退链可观测：真实音频缺失 / 失败时记录到 fallback 日志，manifest 标记 fallback_used，
 *   设置页「音频调试」可查看与重新审计
 */
(function () {
  if (window.CCSfx) return;
  var K_SFX = 'cc_vol_sfx', K_UI = 'cc_vol_ui', K_VOICE = 'cc_vol_voice', K_MUSIC = 'cc_vol_music', K_MUTE = 'cc_vol_muted';
  var K_BUS_MUTE = 'cc_bus_muted', K_FB = 'cc_voice_fb_log', K_STATS = 'cc_voice_stats';

  /* ---------- 基础读写 ---------- */
  function lsGet(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function lsSet(key, val) { try { localStorage.setItem(key, val); } catch (e) {} }
  function num(key, dft) {
    var raw = lsGet(key);
    if (raw === null || raw === '') return dft;
    var n = Number(raw); return isNaN(n) ? dft : Math.max(0, Math.min(100, n));
  }
  function muted() { return lsGet(K_MUTE) === '1'; }
  function busMuteMap() {
    var raw = lsGet(K_BUS_MUTE), o = {};
    try { o = raw ? JSON.parse(raw) : {}; } catch (e) { o = {}; }
    return o && typeof o === 'object' ? o : {};
  }
  function isBusMuted(name) { return !!busMuteMap()[name]; }

  /* ---------- 总线增益 ---------- */
  var BUS = {
    master: { key: '', dft: 100, label: '主音量' },
    music: { key: K_MUSIC, dft: 50, label: '音乐' },
    sfx: { key: K_SFX, dft: 70, label: '音效' },
    ui: { key: K_UI, dft: 80, label: '界面' },
    voice: { key: K_VOICE, dft: 80, label: '语音' }
  };
  var ducked = false;
  function busRaw(name) {
    var b = BUS[name]; if (!b) return 1;
    if (!b.key) return num('cc_vol_master', 100) / 100;
    return num(b.key, b.dft) / 100;
  }
  /* 计算总线实际增益（0..1），已叠加 Master 静音 / 独立静音 / 音乐 duck */
  function busGain(name, withDuck) {
    if (muted()) return 0;
    if (name && isBusMuted(name)) return 0;
    var g = busRaw('master');
    if (name === 'master' || !name) return Math.max(0, Math.min(1, g));
    g *= busRaw(name);
    if (name === 'music' && ducked && withDuck !== false) g *= 0.3;
    return Math.max(0, Math.min(1, g));
  }
  function busState() {
    var out = { master: { vol: num('cc_vol_master', 100), muted: muted(), gain: busGain('master') } };
    ['music', 'sfx', 'ui', 'voice'].forEach(function (k) {
      var b = BUS[k];
      out[k] = { vol: num(b.key, b.dft), muted: isBusMuted(k), gain: busGain(k), raw: busRaw(k) };
    });
    out.music.ducked = ducked;
    return out;
  }
  function emitVol() {
    try {
      document.dispatchEvent(new CustomEvent('ccvolstate', { detail: {
        music: num(K_MUSIC, 50), sfx: num(K_SFX, 70), ui: num(K_UI, 80), voice: num(K_VOICE, 80),
        muted: muted(), bus: busState()
      } }));
    } catch (e) {}
  }

  /* ---------- 统计 & 回退日志 ---------- */
  var stats = { plays: 0, voices: 0, stolen: 0, dropped: 0, fallback: 0, missing: 0, blocked: 0 };
  try { var st0 = JSON.parse(lsGet(K_STATS) || '{}'); for (var k in st0) if (k in stats) stats[k] = st0[k]; } catch (e) {}
  function saveStats() { lsSet(K_STATS, JSON.stringify(stats)); }
  function fbList() {
    try { var a = JSON.parse(lsGet(K_FB) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function logFallback(id, reason, text) {
    stats.fallback += 1; saveStats();
    var list = fbList();
    var found = null;
    for (var i = 0; i < list.length; i++) if (list[i].id === id) { found = list[i]; break; }
    if (found) { found.count = (found.count || 1) + 1; found.at = Date.now(); found.reason = reason; }
    else { list.unshift({ id: id || '(text)', reason: reason || 'missing', text: String(text || '').slice(0, 60), at: Date.now(), count: 1 }); }
    if (list.length > 80) list.length = 80;
    lsSet(K_FB, JSON.stringify(list));
    try { console.warn('[CCSfx] 语音回退浏览器合成：', id, reason); } catch (e) {}
  }

  /* ---------- SFX / UI ---------- */
  var cache = {}, activeSfx = [], lastTap = 0;
  function routeOf(name, opt) {
    if (opt && opt.bus) return opt.bus;
    return /^ui_/.test(name || '') ? 'ui' : 'sfx';
  }
  function play(name, opt) {
    opt = opt || {};
    if (!name) return;
    var bus = routeOf(name, opt);
    var v = (typeof opt.vol === 'number' ? opt.vol : 1) * busGain(bus);
    if (v <= 0.001) return;
    try {
      var a = cache[name];
      if (!a) { a = new Audio('assets/sfx/sfx_' + name + '.mp3'); a.preload = 'auto'; cache[name] = a; }
      try { a.currentTime = 0; } catch (e) {}
      a.volume = Math.min(1, Math.max(0, v));
      a.__bus = bus; a.__base = (typeof opt.vol === 'number' ? opt.vol : 1);
      if (activeSfx.indexOf(a) < 0) activeSfx.push(a);
      stats.plays += 1;
      var p = a.play();
      if (p && p.catch) p.catch(function () {});
    } catch (e) {}
  }
  /* 音量 / 静音变化时，同步正在播放的音效 */
  function refreshSfx() {
    for (var i = activeSfx.length - 1; i >= 0; i--) {
      var a = activeSfx[i];
      if (!a) continue;
      try {
        if (a.paused || a.ended) { activeSfx.splice(i, 1); continue; }
        a.volume = Math.min(1, Math.max(0, (a.__base || 1) * busGain(a.__bus || 'sfx')));
      } catch (e) { activeSfx.splice(i, 1); }
    }
  }

  /* ---------- 语音通道（并发预算 + 窃取） ---------- */
  var PRI = { spirit: 1, hero: 2, system: 3 };
  var V = { active: [], seq: 0, max: 1 };
  try { var _vc = (window.CC_CONFIG && window.CC_CONFIG.audio && window.CC_CONFIG.audio.voiceMaxConcurrent) || 1; V.max = Math.max(1, Math.min(4, Number(_vc) || 1)); } catch (e) {}
  try { var _vs = localStorage.getItem('cc_voice_conc'); if (_vs) V.max = Math.max(1, Math.min(4, Number(_vs) || 1)); } catch (e) {}
  var duckTimer = null;
  function duckOn() {
    ducked = true;
    if (duckTimer) { clearTimeout(duckTimer); duckTimer = null; }
    try { if (window.CCBgm && window.CCBgm.duck) window.CCBgm.duck(true); } catch (e) {}
    refreshSfx();
  }
  function duckOff(delay) {
    if (duckTimer) clearTimeout(duckTimer);
    duckTimer = setTimeout(function () {
      duckTimer = null;
      ducked = false;
      try { if (window.CCBgm && window.CCBgm.duck) window.CCBgm.duck(false); } catch (e) {}
      refreshSfx();
    }, delay === undefined ? 300 : delay);
  }
  function stopEntry(e, silent) {
    if (!e || e.dead) return;
    e.dead = true;
    try { if (e.audio) { e.audio.onended = null; e.audio.onerror = null; try { e.audio.pause(); } catch (_) {} } } catch (_) {}
    try { if (e.utter && window.speechSynthesis) window.speechSynthesis.cancel(); } catch (_) {}
    var i = V.active.indexOf(e); if (i >= 0) V.active.splice(i, 1);
    if (!silent && !V.active.length) duckOff(300);
  }
  function stopVoice() {
    V.active.slice().forEach(function (e) { stopEntry(e, true); });
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
    if (ducked) duckOff(120);
  }
  /* 能否用新语音窃取旧语音：系统播报不可被普通台词打断；同优先级抢占更老者 */
  function canSteal(victim, prio) {
    if (victim.prioVal === 3 && prio < 3) return false;
    return prio >= victim.prioVal;
  }
  function makeSynthEntry(job) {
    return { id: job.id, kind: 'synth', prioVal: job.prioVal, startedAt: Date.now(), audio: null, utter: null };
  }
  function speakSynth(job) {
    var synth = window.speechSynthesis;
    if (!synth || !job.text) { return false; }
    var g = busGain('voice');
    if (g <= 0.001) return false;
    var entry = makeSynthEntry(job);
    V.active.push(entry);
    try {
      var u = new SpeechSynthesisUtterance(job.text);
      u.lang = 'zh-CN'; u.rate = 1.05; u.pitch = 1.05; u.volume = Math.min(1, g);
      try {
        var vs = synth.getVoices() || [], pick = null;
        for (var i = 0; i < vs.length; i++) { if (/zh|Chinese/i.test(vs[i].lang)) { pick = vs[i]; break; } }
        if (pick) u.voice = pick;
      } catch (e) {}
      entry.utter = u;
      u.onend = function () { var idx = V.active.indexOf(entry); if (idx >= 0) V.active.splice(idx, 1); entry.dead = true; if (!V.active.length) duckOff(300); };
      u.onerror = function () { var idx = V.active.indexOf(entry); if (idx >= 0) V.active.splice(idx, 1); entry.dead = true; if (!V.active.length) duckOff(300); };
      duckOn();
      try { synth.cancel(); } catch (e) {}
      synth.speak(u);
      return true;
    } catch (e) {
      var idx = V.active.indexOf(entry); if (idx >= 0) V.active.splice(idx, 1);
      return false;
    }
  }
  function startVoice(job) {
    var g = busGain('voice');
    if (g <= 0.001) return false;
    /* 并发预算：满额时按 优先级 → 年龄 窃取 */
    if (V.active.length >= V.max) {
      var victim = V.active.slice().sort(function (a, b) { return (a.prioVal - b.prioVal) || (a.startedAt - b.startedAt); })[0];
      if (!victim || !canSteal(victim, job.prioVal)) {
        stats.dropped += 1; saveStats();
        try { console.log('[CCSfx] 语音预算已满，丢弃：', job.id || job.text, '当前：', victim && victim.id); } catch (e) {}
        return false;
      }
      stopEntry(victim, true);
      stats.stolen += 1; saveStats();
    }
    stats.voices += 1; saveStats();
    if (!job.src) {
      logFallback(job.id, 'no-audio', job.text);
      return speakSynth(job);
    }
    var entry = { id: job.id, kind: 'audio', prioVal: job.prioVal, startedAt: Date.now(), audio: null };
    V.active.push(entry);
    function fallbackToSynth(reason) {
      if (entry.dead) return;
      var i = V.active.indexOf(entry); if (i >= 0) V.active.splice(i, 1);
      entry.dead = true;
      try { if (entry.audio) { entry.audio.onended = null; entry.audio.onerror = null; entry.audio.pause(); } } catch (e) {}
      logFallback(job.id, reason || 'load-failed', job.text);
      if (job.text) speakSynth(job); else if (!V.active.length) duckOff(200);
    }
    try {
      var a = new Audio(job.src);
      entry.audio = a;
      a.volume = Math.min(1, g * (typeof job.vol === 'number' ? job.vol : 1));
      a.onended = function () {
        var idx = V.active.indexOf(entry); if (idx >= 0) V.active.splice(idx, 1);
        entry.dead = true; if (!V.active.length) duckOff(300);
      };
      a.onerror = function () { fallbackToSynth('load-error'); };
      duckOn();
      var p = a.play();
      if (p && p.catch) p.catch(function (err) {
        /* 自动播放策略拦截 ≠ 音频缺失：不计入 fallback，避免污染回退审计 */
        if (err && (err.name === 'NotAllowedError' || /not allowed|user gesture/i.test(String(err.message || '')))) {
          var i2 = V.active.indexOf(entry); if (i2 >= 0) V.active.splice(i2, 1);
          entry.dead = true; stats.blocked += 1; saveStats();
          if (!V.active.length) duckOff(120);
          try { console.log('[CCSfx] 自动播放被拦截，等待用户交互：', job.id); } catch (e) {}
        } else fallbackToSynth('play-rejected');
      });
      return true;
    } catch (e) { fallbackToSynth('exception'); return true; }
  }
  /* opts: { prio:'system'|'hero'|'spirit', audio:'…', text:'…', id:'clip id' } */
  function voice(name, opts) {
    opts = opts || {};
    var prioName = opts.prio || 'system';
    var pri = PRI[prioName] || 3;
    var id = opts.id || name || '';
    var src = opts.audio || (name ? 'assets/voice/sys/' + name + '.mp3' : '');
    var job = {
      id: id, prioVal: pri, src: src, text: opts.text || '',
      vol: opts.vol
    };
    return startVoice(job);
  }

  /* ---------- Manifest 审计 ---------- */
  var manifestCache = null;
  function loadManifest() {
    if (manifestCache) return Promise.resolve(manifestCache);
    return fetch('assets/voicepack/manifest.json', { cache: 'force-cache' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (m) { manifestCache = m; return m; })
      .catch(function (e) { console.warn('[CCSfx] manifest 读取失败：', e && e.message); return null; });
  }
  function auditManifest() {
    return loadManifest().then(function (m) {
      if (!m) return { ok: false, error: 'manifest 不可读', total: 0, fallbackUsed: 0, runtimeFallbacks: fbList() };
      var items = m.items || [];
      var fbUsed = items.filter(function (x) { return x.fallback_used; });
      var runtimeFb = fbList();
      var known = {}; runtimeFb.forEach(function (x) { known[x.id] = 1; });
      var missing = items.filter(function (x) { return !x.file || x.fallback_used; }).map(function (x) { return x.id; });
      var extra = runtimeFb.filter(function (x) { return known[x.id] && !items.some(function (i) { return i.id === x.id; }); });
      var res = {
        ok: missing.length === 0 && runtimeFb.length === 0,
        total: items.length, expected: m.summary && m.summary.expected || items.length,
        sys: items.filter(function (x) { return x.kind === 'sys'; }).length,
        spirit: items.filter(function (x) { return x.kind === 'spirit'; }).length,
        hero: items.filter(function (x) { return x.kind === 'hero'; }).length,
        fallbackUsed: fbUsed.length,
        fallbackItems: fbUsed.map(function (x) { return x.id; }),
        runtimeFallbacks: runtimeFb,
        missing: missing,
        targetLufs: m.target_lufs,
        normalized: m.normalized
      };
      if (!res.ok) console.warn('[CCSfx] 语音 manifest 审计异常：', res);
      else console.log('[CCSfx] 语音 manifest 审计通过：' + res.total + ' 条（系统 ' + res.sys + ' / 学灵 ' + res.spirit + ' / 学伴 ' + res.hero + '），fallback ' + res.fallbackUsed);
      return res;
    });
  }

  /* ---------- 全局点击委托 ---------- */
  var ACT = {
    spiritPull: 'gt_open', spiritCraft: 'fg_done', spiritForge: 'fg_hammer', spiritForgeN: 'ui_tap',
    spiritLevelUp: 'sp_lvup', spiritEvo: 'sp_evolve', spiritReborn: 'sp_reborn',
    spiritShopBuy: 'ui_coin', spiritBuyTicket: 'ui_coin', spiritPickTicket: 'ui_tab', spiritTicketChoose: 'gt_full',
    spiritCraftPick: 'ui_open', spiritCraftChoose: 'gt_shard', spiritProb: 'ui_open', spiritCodex: 'ui_open',
    monthBuy: 'ui_open', monthClaim: 'ui_coin', packBuy: 'ui_open', rechargeTier: 'ui_open',
    giftDay: 'ui_coin', checkinClaim: 'ui_coin', checkin: 'ui_open', cumClaim: 'ui_coin',
    confirmOk: 'ui_tap', close: 'ui_close', back: 'ui_back', lobbyBack: 'ui_back', sideBack: 'ui_back',
    benefitTab: 'ui_tab', eventTab: 'ui_tab', taskTab: 'ui_tab', admTab: 'ui_tab', spTab: 'ui_tab', spiritTab: 'ui_tab',
    spiritPage: 'ui_tab',
  };
  document.addEventListener('pointerdown', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('[data-sfx],[data-act]') : null;
    if (!el) return;
    if (el.disabled || el.getAttribute('disabled') !== null) return;
    var now = Date.now(); if (now - lastTap < 35) return; lastTap = now;
    var s = el.getAttribute('data-sfx');
    if (!s) {
      var act = el.getAttribute('data-act') || '';
      s = ACT[act] || (/tab|Tab|F$/.test(act) ? 'ui_tab' : (/close/.test(act) ? 'ui_close' : (/back/.test(act) ? 'ui_back' : 'ui_tap')));
      if (act === 'spiritCard' || act === 'heroOpen' || act === 'nav' || act === 'modal' || act === 'more') s = 'ui_open';
    }
    play(s);
  }, true);

  /* ---------- 总线 API ---------- */
  window.CCAudio = {
    buses: ['master', 'music', 'sfx', 'ui', 'voice'],
    busGain: busGain,
    busRaw: busRaw,
    state: busState,
    isMuted: muted,
    isBusMuted: isBusMuted,
    setBusMute: function (name, on) {
      if (!name || name === 'master') { window.CCSfx.setMuted(!!on); return; }
      var map = busMuteMap(); if (on) map[name] = 1; else delete map[name];
      lsSet(K_BUS_MUTE, JSON.stringify(map));
      refreshSfx();
      try { if (window.CCBgm && window.CCBgm.reloadVolume) window.CCBgm.reloadVolume(); } catch (e) {}
      emitVol();
      return !isBusMuted(name);
    },
    getGain: function (name, withDuck) { return busGain(name, withDuck); },
    duck: function (on) { if (on) duckOn(); else duckOff(0); }
  };

  window.CCSfx = {
    play: play,
    voice: voice,
    sys: function (name, text) { return voice(name, { prio: 'system', text: text, audio: 'assets/voice/sys/' + name + '.mp3', id: name }); },
    say: function (text, who, clip) {
      var id = clip || ('text:' + String(text || '').slice(0, 12));
      return voice('', { prio: who || 'spirit', text: text, audio: clip ? 'assets/voicepack/' + clip + '.mp3' : '', id: id });
    },
    stopVoice: stopVoice,
    isMuted: muted,
    isBusMuted: isBusMuted,
    setBusMute: function (name, on) { return window.CCAudio.setBusMute(name, on); },
    setMuted: function (on) {
      lsSet(K_MUTE, on ? '1' : '0');
      if (on) stopVoice();
      refreshSfx();
      try { if (window.CCBgm && window.CCBgm.reloadVolume) window.CCBgm.reloadVolume(); } catch (e) {}
      emitVol();
    },
    getVol: function (k) {
      if (k === 'music') return window.CCBgm ? window.CCBgm.getVolume() : num(K_MUSIC, 50);
      if (k === 'voice') return num(K_VOICE, 80);
      if (k === 'ui') return num(K_UI, 80);
      if (k === 'master') return num('cc_vol_master', 100);
      return num(K_SFX, 70);
    },
    setVol: function (k, v) {
      var n = Math.max(0, Math.min(100, Number(v) || 0));
      if (k === 'music') { try { if (window.CCBgm) window.CCBgm.setVolume(n); else lsSet(K_MUSIC, String(n)); } catch (e) {} }
      else if (k === 'voice') lsSet(K_VOICE, String(n));
      else if (k === 'ui') lsSet(K_UI, String(n));
      else if (k === 'master') lsSet('cc_vol_master', String(n));
      else lsSet(K_SFX, String(n));
      refreshSfx();
      if (window.CCBgm && window.CCBgm.reloadVolume) { try { window.CCBgm.reloadVolume(); } catch (e) {} }
      emitVol();
      return n;
    },
    /* 语音调度观测 */
    getConcurrency: function () { return V.max; },
    setConcurrency: function (n) { V.max = Math.max(1, Math.min(4, Number(n) || 1)); return V.max; },
    getVoiceState: function () {
      return { active: V.active.length, max: V.max, playing: V.active.map(function (e) { return { id: e.id, prio: e.prioVal, kind: e.kind, ageMs: Date.now() - e.startedAt }; }), stats: stats };
    },
    getFallbacks: function () { return fbList(); },
    clearFallbacks: function () { lsSet(K_FB, '[]'); stats.fallback = 0; saveStats(); emitVol(); },
    loadManifest: loadManifest,
    auditManifest: auditManifest,
    debugSummary: function () {
      return { buses: busState(), voice: window.CCSfx.getVoiceState(), fallbacks: fbList(), stats: stats, concurrency: V.max };
    }
  };
  window.addEventListener('pageshow', function () { try { loadManifest().then(function () { /* 预取 manifest 供调试面板使用 */ }); } catch (e) {} });
})();
