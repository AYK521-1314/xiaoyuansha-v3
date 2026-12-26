// 校园杀 · PVE 五关剧本数据（纯数据，无内核依赖；大厅与内核共用）
export const CAMPUS_PVE_LEVELS = [
  {
    id: 1,
    name: "开学摸底",
    tip: "熟悉【点】/【到】/【补】与出牌流程",
    hero: "zhugeliang", // 沈知遥 · 晨读发言
    enemy: "sunquan", // 新生同学 · 孙予怀
    enemyName: "新生同学",
    enemyHp: 3,
    enemySkills: [],
    first: "me",
    hand: [
      { c: "sha", suit: "spade", num: 8 },
      { c: "sha", suit: "club", num: 9 },
      { c: "shan", suit: "heart", num: 2 },
      { c: "tao", suit: "heart", num: 3 },
    ],
    enemyHand: [{ c: "shan", suit: "diamond", num: 4 }],
  },
  {
    id: 2,
    name: "小组作业",
    tip: "技能联动：用【靶场瞄准】压制会偷牌的对手",
    hero: "huangzhong", // 程亦舟 · 靶场瞄准
    enemy: "ganning", // 搭便车同学 · 甘行舟（奇袭偷牌）
    enemyName: "搭便车同学",
    enemyHp: 4,
    first: "me",
    hand: [
      { c: "sha", suit: "spade", num: 12 },
      { c: "sha", suit: "heart", num: 10 },
      { c: "shan", suit: "diamond", num: 5 },
      { c: "tao", suit: "heart", num: 6 },
    ],
    enemyHand: [
      { c: "sha", suit: "club", num: 7 },
      { c: "shan", suit: "diamond", num: 8 },
      { c: "tao", suit: "heart", num: 4 },
    ],
  },
  {
    id: 3,
    name: "月考周",
    myHp: 5,
    tip: "资源管理：监考在旁，手卡超过 3 张要弃 1 张；用【快攻上篮】抢节奏",
    hero: "zhangfei", // 郝子昂 · 快攻上篮
    enemy: "simayi", // 监考 · 陈铁面（反馈/鬼才）
    enemyName: "监考",
    enemyHp: 4,
    first: "me",
    rule: "invigilate",
    hand: [
      { c: "sha", suit: "spade", num: 10 },
      { c: "sha", suit: "club", num: 6 },
      { c: "sha", suit: "heart", num: 7 },
      { c: "shan", suit: "diamond", num: 9 },
      { c: "tao", suit: "heart", num: 5 },
    ],
    enemyHand: [
      { c: "sha", suit: "spade", num: 8 },
      { c: "shan", suit: "diamond", num: 6 },
      { c: "tao", suit: "heart", num: 2 },
    ],
  },
  {
    id: 4,
    name: "运动会",
    myHp: 5,
    tip: "距离与精力博弈：体育委员每回合多摸一张，速战速决",
    hero: "huangzhong", // 程亦舟 · 靶场瞄准
    enemy: "machao", // 体育委员 · 骆时行（铁骑）
    enemyName: "体育委员",
    enemyHp: 3,
    first: "enemy",
    rule: "mobile",
    hand: [
      { c: "sha", suit: "spade", num: 9 },
      { c: "sha", suit: "diamond", num: 11 },
      { c: "shan", suit: "heart", num: 4 },
      { c: "tao", suit: "heart", num: 7 },
    ],
    enemyHand: [
      { c: "sha", suit: "club", num: 8 },
      { c: "shan", suit: "diamond", num: 3 },
      { c: "tao", suit: "heart", num: 6 },
    ],
  },
  {
    id: 5,
    name: "期末考",
    myHp: 5,
    tip: "两阶段班主任：精力降到 2 及以下时回复 1 点精力、摸 2 张，解锁【快攻上篮】并获得【高机动】光环",
    hero: "zhangfei", // 郝子昂 · 快攻上篮
    enemy: "caocao", // 班主任 · 苏正仁（阶段切换 + 光环，仅用原创规则技）
    enemyName: "班主任",
    enemyHp: 3,
    enemySkills: [],
    first: "me",
    rule: "boss2",
    hand: [
      { c: "sha", suit: "spade", num: 10 },
      { c: "sha", suit: "club", num: 9 },
      { c: "sha", suit: "heart", num: 8 },
      { c: "shan", suit: "diamond", num: 5 },
      { c: "tao", suit: "heart", num: 4 },
    ],
    enemyHand: [
      { c: "sha", suit: "club", num: 7 },
      { c: "shan", suit: "diamond", num: 2 },
      { c: "sha", suit: "spade", num: 11 },
    ],
  },
];
export default CAMPUS_PVE_LEVELS;
