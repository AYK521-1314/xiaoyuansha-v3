/* ============================================================
 * 品质 / 获取标签 词表（全项目唯一口径）
 * ------------------------------------------------------------
 * 品质（四档，中英一一对应）：
 *   normal 普通 / rare 稀有 / epic 史诗 / legend 传说
 *   —— 资源目录按此英文命名；界面、字段、注释一律用中文四档。
 * 品质 ≠ 学阶职务词（progression.js 的 新生/班委/…/名誉校长），
 *   两套词表严禁交叉复用；品质 ≠ 星级（星级由 UI 层叠）。
 * 获取标签（独立字段 tag，不是第五档品质）：
 *   常驻 / 限时 / 绝版 / 活动名（如「入学试炼」）。
 * ============================================================ */
(function (root) {
  var QUALITY = {
    normal: { name: "普通" },
    rare: { name: "稀有" },
    epic: { name: "史诗" },
    legend: { name: "传说" }
  };
  var QUALITY_ORDER = ["normal", "rare", "epic", "legend"];
  var ACQUIRE_TAGS = ["常驻", "限时", "绝版"]; // 其余合法值=活动名

  /* 由资源 id 推导品质（与 assets 文件名前缀一一对应） */
  function qualityOfId(id) {
    id = String(id || "");
    if (/^cc_com_/.test(id) || /^cc_monitor$/.test(id)) return "normal";
    if (/^cc_fine_/.test(id)) return "rare";
    if (/^cc_epic_/.test(id)) return "epic";
    if (/^cc_leg_|^cc_shen_|^cc_xiaozhang$|^cc_jiaodao$|^cc_jiaoshou$|^cc_xizhuren$|^cc_yuanwei/.test(id)) return "legend";
    return "normal";
  }

  root.CC_QUALITY = {
    QUALITY: QUALITY,
    QUALITY_ORDER: QUALITY_ORDER,
    ACQUIRE_TAGS: ACQUIRE_TAGS,
    qualityOfId: qualityOfId
  };
})(typeof window !== "undefined" ? window : globalThis);
