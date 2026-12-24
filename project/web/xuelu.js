// 校园杀 · 课间对决 — 学录（将灵底座）· 自研系统层
// 架构红线：本文件只做「学录档案」的数据模型与接口；
//   1) 不 import 任何牌局/事件内核（noname/**、game/**），不触碰内核时序；
//   2) 将灵入账一律通过 progression.js 的 addSpirit() 外壳接口，不自行改写 s.rank；
//   3) 只通过 save 对象上的 xuelu 字段持久化，不改既有钱包/学阶/学伴字段口径。
// 术语铁律：将灵（子资源池）、学灵（升阶消耗）、总学值（累计荣誉）；零三国原词。

import { addSpirit, rankInfo, SPIRIT_POOL_CAP, defaultRank } from './progression.js';

export const XUELU_VERSION = 1;
export const XUELU_KEY = 'xuelu'; // 存档内字段名（后台 key 固定，不随文案变）

/** 默认学录档案：records = 将灵收支流水；不直接存将灵数值（数值权威在 s.rank.spirit） */
export function defaultXuelu() {
  return { version: XUELU_VERSION, records: [] };
}

/** 迁移/规整学录档案（向后兼容旧存档缺失该字段的情况） */
export function migrateXuelu(save) {
  if (!save) return defaultXuelu();
  let x = save[XUELU_KEY];
  if (!x || typeof x !== 'object' || !Array.isArray(x.records)) {
    x = defaultXuelu();
  } else {
    x.version = XUELU_VERSION;
    // 只保留合规条目，防止脏数据
    x.records = x.records.filter(r => r && typeof r.v === 'number' && typeof r.t === 'string').slice(-200);
  }
  save[XUELU_KEY] = x;
  return x;
}

/** 读取学录视图（只读聚合，供 UI 渲染） */
export function xueluView(save) {
  const x = migrateXuelu(save);
  const ri = rankInfo(save);
  const recs = x.records;
  let income = 0, expense = 0;
  const byReason = {};
  recs.forEach(r => {
    if (r.v >= 0) income += r.v; else expense += -r.v;
    byReason[r.t] = (byReason[r.t] || 0) + r.v;
  });
  return {
    version: x.version,
    count: recs.length,
    records: recs.slice().reverse(),         // 最新在前
    income,                                   // 累计入账（只统计流水）
    expense,                                  // 累计支出（只统计流水）
    byReason,                                 // 按来源聚合
    spirit: ri.spirit,                        // 当前将灵池（来自学阶系统权威值）
    honor: ri.honor,                          // 当前总学值
    cap: SPIRIT_POOL_CAP,                     // 池上限
    level: ri.level,                          // 当前小阶
    tierName: ri.name,                        // 当前大阶名
    spiritPct: ri.spiritPct,                  // 距下一阶将灵进度
  };
}

/**
 * 将灵入账（唯一写入口）：转调 progression.addSpirit，保持学阶/总学值/将灵三者一致，
 * 同时在学录档案记一条流水。返回的 up 语义与 addSpirit 一致。
 * @param {object} save 存档对象（由适配层 load() 提供，写入后由适配层 save() 持久化）
 * @param {number} n 学灵数量（正数）
 * @param {string} reason 来源标签（如「签到」「招生」「荣誉墙」「日常任务」）
 */
export function recordSpirit(save, n, reason) {
  const amt = Math.max(0, n | 0);
  if (!amt) return { up: false, recorded: false };
  const before = (save.rank && save.rank.spirit) || 0;
  const r = addSpirit(save, amt); // 外壳接口：不改内核，不自行写 s.rank
  const x = migrateXuelu(save);
  x.records.push({ t: String(reason || '学录登记'), v: amt, d: new Date().toISOString(), a: before });
  if (x.records.length > 200) x.records = x.records.slice(-200);
  return { up: r.up, from: r.from, to: r.to, recorded: true };
}

/** 清空学录流水（仅档案，不改将灵数值；适配层负责持久化） */
export function clearRecords(save) {
  const x = migrateXuelu(save);
  x.records = [];
  return x;
}

export default {
  XUELU_VERSION, XUELU_KEY,
  defaultXuelu, migrateXuelu, xueluView, recordSpirit, clearRecords,
};
