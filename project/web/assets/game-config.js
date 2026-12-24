/* 校园杀 · 可调参数配置表（构建 #45）
 * 默认值在此；同目录 assets/campus-config.json 会在启动时异步合并覆盖（热更无需发版），
 * 也可用 localStorage['cc_cfg_override'] 存 JSON 做本地调参验证。
 * 业务代码通过 window.CC_CONFIG 读取，不硬编码数值。
 */
(function () {
  var DEFAULTS = {
    version: 45,
    heroUnlock: { chen: 600, xuke: 800, zhaop: 600, fangb: 900, wus: 900, shuj: 1000, baix: 1200 },
    newbieGuide: { heroCreditThreshold: 540, heroTarget: 'chen', cooldownMs: 86400000 },
    audio: { voiceMaxConcurrent: 1 },
    scene: {
      sExclusive: ['qin', 'whistle', 'torch', 'ladle', 'badge', 'pom', 'solver', 'redpen', 'jersey', 'cap', 'shu', 'cat'],
      generic: ['classroom', 'corridor', 'track', 'library', 'canteen', 'gate'],
      hashMod: 9973
    },
    voice: { maxConcurrent: 1, priority: { spirit: 1, hero: 2, system: 3 }, systemStealable: false, targetLufs: -16, duck: 0.3 },
    balance: { joinTicketPrice: 200, joinTicketWeekly: 5, paidPullSShard: 100, heroShardDup: 50 },
    term: {
      current: '2026 秋季学期 · 第一学期',
      cadence: '每月新增 1~2 只联动学灵，每学期追加 1 张限定场景与 1 位学伴',
      schedule: [
        { t: '第 1 月 · 开学季', d: '联动学灵「钟表匠·时针」与「档案员·卷宗」；学期限定场景「钟楼」', tag: '进行中' },
        { t: '第 2 月 · 期中周', d: '新增学伴「图书馆管理员」；招新台概率公示刷新', tag: '预告' },
        { t: '第 3 月 · 期末季', d: '联动学灵「气象员·风铃」；限时场景「天台 · 黄昏」', tag: '预告' },
        { t: '学期末 · 毕业礼', d: '学期之星专属头像框与校友纪念卡背', tag: '预告' }
      ]
    }
  };
  function merge(dst, src) {
    if (!src || typeof src !== 'object') return dst;
    Object.keys(src).forEach(function (k) {
      var v = src[k];
      if (v && typeof v === 'object' && !Array.isArray(v) && dst[k] && typeof dst[k] === 'object' && !Array.isArray(dst[k])) merge(dst[k], v);
      else dst[k] = v;
    });
    return dst;
  }
  window.CC_CONFIG = merge(JSON.parse(JSON.stringify(DEFAULTS)), {});
  window.CC_CONFIG_DEFAULTS = DEFAULTS;
  window.CCConfig = {
    get: function () { return window.CC_CONFIG; },
    merge: function (obj) { merge(window.CC_CONFIG, obj); return window.CC_CONFIG; },
    load: function () {
      var local = null;
      try { local = JSON.parse(localStorage.getItem('cc_cfg_override') || 'null'); } catch (e) {}
      /* 优先级：内置默认 < 热更配置表 < 本机调参覆盖 */
      return fetch('assets/campus-config.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) { if (j) merge(window.CC_CONFIG, j); return window.CC_CONFIG; })
        .catch(function () { return window.CC_CONFIG; })
        .then(function (cfg) { if (local) merge(cfg, local); return cfg; });
    }
  };
})();
