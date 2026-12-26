// 校园杀·课间对决 — 校园化本体模块（启动即生效，非可选扩展）
// 双编码：后台机制 key 不动，仅覆盖 lib.translate 显示文本 + 角色 img
// 本文件是产品固有部分，所有玩家默认生效；扩展导入入口供二创作者另行使用。
import { lib, game, get, ui, _status } from "noname";
import { installTutorial } from "./tutorial.js";
import { installCampusPve } from "./extension/校园杀/mode/campus_pve.js";
import { installCampusCore } from "./extension/校园杀/index.js";
import { installCampusChoose } from "./choose.js";
import { autoInstallTableInteract, installTableInteract } from "./theme/sgs/table-interact.js";

const TERMS = {
 // v8 术语词库：杀=点 / 闪=到 / 桃=补 / 酒=加练（禁止 攻击/补篮/闪避/补给/无名粮/强化剂）
 "sha": "点",
 "huosha": "火点",
 "leisha": "雷点",
 "icesha": "冰点",
 "kamisha": "神点",
 "cisha": "刺点",
 "shan": "到",
 "tao": "补",
 "jiu": "加练",
 "wine": "加练",
 "basic": "基础",
 "equip": "教具",
 "trick": "妙计",
 "delay": "延时妙计",
 "character": "同学",
 "qinglong": "云纹长刀",
 "fangtian": "三叉教杆",
 "qilin": "飞羽弹弓",
 "bagua": "八方护阵",
 "zhuge": "连发教具",
 "qinggang": "破甲粉笔",
 "zhangba": "长柄教鞭",
 "guanshi": "重击板擦",
 "cixiong": "双节教鞭",
 "chitu": "疾风跑鞋",
 "dilu": "的卢跑鞋",
 "jueying": "绝影跑鞋",
 "zhuahuang": "飞黄跑鞋",
 "zhu": "班长",
 "zhong": "班委",
 "fan": "逃课党",
 "nei": "插班生",
 "common": "普通",
 "rare": "精品",
 "epic": "史诗",
 "legend": "传说",
 // 整牌名补充（内核牌名渲染有两处不走映射：sha 硬编码"杀" + 牌包键晚载入，见下方 Card.$init 接管）
 "wanjianqifa": "全场突击",
 "taoyuanjieyi": "同窗互助",
 "jiedaosharen": "借力解题",
 // v8 词库牌名
 "wugu": "加餐",
 "guohe": "借橡皮",
 "wuxie": "有理有据",
 "lebu": "挂科预警",
 "shunshou": "抽走笔记",
 "juedou": "学业对决",
 "nanman": "课间喧哗",
 "wanjian": "全场突击",
 "taoyuan": "同窗互助",
 "jiedao": "借力解题"
};
const CHARS = {
 "shen_caocao": {
  "name": "校长·苏正仁",
  "img": "assets/char_lizhi/cc_xiaozhang.jpg"
 },
 "shen_simayi": {
  "name": "教导主任·陈铁面",
  "img": "assets/char_lizhi/cc_jiaodao.jpg"
 },
 "shen_zhugeliang": {
  "name": "教务教授·周敬之",
  "img": "assets/char_lizhi/cc_jiaoshou.jpg"
 },
 "shen_liubei": {
  "name": "系主任·刘宽和",
  "img": "assets/char_lizhi/cc_xizhuren.jpg"
 },
 "shen_guanyu": {
  "name": "学神·武道学长",
  "img": "assets/char_lizhi/cc_shen_guanyu.jpg"
 },
 "shen_zhaoyun": {
  "name": "学神·常胜体委",
  "img": "assets/char_lizhi/cc_shen_zhaoyun.jpg"
 },
 "shen_lvbu": {
  "name": "神·无双校霸",
  "img": "assets/char_lizhi/cc_shen_lvbu.jpg"
 },
 "shen_lvmeng": {
  "name": "神·博览书虫",
  "img": "assets/char_lizhi/cc_shen_lvmeng.jpg"
 },
 "shen_zhouyu": {
  "name": "神·音乐才子",
  "img": "assets/char_lizhi/cc_shen_zhouyu.jpg"
 },
 "shen_luxun": {
  "name": "神·儒雅辩手",
  "img": "assets/char_lizhi/cc_shen_luxun.jpg"
 },
 "shen_zhangliao": {
  "name": "神·疾风队长",
  "img": "assets/char_lizhi/cc_shen_zhangliao.jpg"
 },
 "shen_ganning": {
  "name": "神·游侠校草",
  "img": "assets/char_lizhi/cc_shen_ganning.jpg"
 },
 "dongzhuo": {
  "name": "传说·董主任",
  "img": "assets/char_lizhi/cc_leg_dongzhuo.jpg"
 },
 "jiaxu": {
  "name": "传说·贾副校长",
  "img": "assets/char_lizhi/cc_leg_jiaxu.jpg"
 },
 "jiangwei": {
  "name": "姜知远",
  "img": "assets/char_lizhi/cc_leg_jiangwei.jpg"
 },
 "pangtong": {
  "name": "传说·庞学姐",
  "img": "assets/char_lizhi/cc_leg_pangtong.jpg"
 },
 "xunyu": {
  "name": "传说·荀老师",
  "img": "assets/char_lizhi/cc_leg_xunyu.jpg"
 },
 "taishici": {
  "name": "传说·泰教练",
  "img": "assets/char_lizhi/cc_leg_taishici.jpg"
 },
 "sunjian": {
  "name": "孙望舒",
  "img": "assets/char_lizhi/cc_leg_sunjian.jpg"
 },
 "caopi": {
  "name": "传说·曹会长",
  "img": "assets/char_lizhi/cc_leg_caopi.jpg"
 },
 "menghuo": {
  "name": "孟行之",
  "img": "assets/char_lizhi/cc_leg_menghuo.jpg"
 },
 "zhurong": {
  "name": "祝予宁",
  "img": "assets/char_lizhi/cc_leg_zhurong.jpg"
 },
 "xin_fazheng": {
  "name": "史诗·法奇才",
  "img": "assets/char_lizhi/cc_epic_fazheng.jpg"
 },
 "guanzhang": {
  "name": "史诗·双胞胎",
  "img": "assets/char_lizhi/cc_epic_guanzhang.jpg"
 },
 "wangyi": {
  "name": "史诗·王心理师",
  "img": "assets/char_lizhi/cc_epic_wangyi.jpg"
 },
 "caozhang": {
  "name": "史诗·曹猛将",
  "img": "assets/char_lizhi/cc_epic_caozhang.jpg"
 },
 "guohuai": {
  "name": "史诗·郭参谋",
  "img": "assets/char_lizhi/cc_epic_guohuai.jpg"
 },
 "zhangchunhua": {
  "name": "史诗·张冷面",
  "img": "assets/char_lizhi/cc_epic_zhangchunhua.jpg"
 },
 "caozhi": {
  "name": "史诗·曹才子",
  "img": "assets/char_lizhi/cc_epic_caozhi.jpg"
 },
 "caochong": {
  "name": "史诗·曹神童",
  "img": "assets/char_lizhi/cc_epic_caochong.jpg"
 },
 "xunyou": {
  "name": "史诗·荀奇谋",
  "img": "assets/char_lizhi/cc_epic_xunyou.jpg"
 },
 "xin_xushu": {
  "name": "史诗·徐孝子",
  "img": "assets/char_lizhi/cc_epic_xushu.jpg"
 },
 "xin_masu": {
  "name": "史诗·马女侠",
  "img": "assets/char_lizhi/cc_epic_masu.jpg"
 },
 "zhuran": {
  "name": "史诗·朱守将",
  "img": "assets/char_lizhi/cc_epic_zhuran.jpg"
 },
 "xusheng": {
  "name": "史诗·徐破军",
  "img": "assets/char_lizhi/cc_epic_xusheng.jpg"
 },
 "wuguotai": {
  "name": "史诗·吴太后",
  "img": "assets/char_lizhi/cc_epic_wuguotai.jpg"
 },
 "lingtong": {
  "name": "史诗·凌旋风",
  "img": "assets/char_lizhi/cc_epic_lingtong.jpg"
 },
 "caocao": {
  "name": "苏正仁",
  "img": "assets/char_lizhi/cc_fine_caocao.jpg"
 },
 "simayi": {
  "name": "陈铁面",
  "img": "assets/char_lizhi/cc_fine_simayi.jpg"
 },
 "guojia": {
  "name": "郭思远",
  "img": "assets/char_lizhi/cc_fine_guojia.jpg"
 },
 "zhenji": {
  "name": "甄若溪",
  "img": "assets/char_lizhi/cc_fine_zhenji.jpg"
 },
 "xiahoudun": {
  "name": "夏知远",
  "img": "assets/char_lizhi/cc_fine_xiahoudun.jpg"
 },
 "zhangliao": {
  "name": "张予行",
  "img": "assets/char_lizhi/cc_fine_zhangliao.jpg"
 },
 "xuzhu": {
  "name": "许一诺",
  "img": "assets/char_lizhi/cc_fine_xuzhu.jpg"
 },
 "guanyu": {
  "name": "秦越",
  "img": "assets/char_lizhi/cc_fine_guanyu.jpg"
 },
 "zhangfei": {
  "name": "郝子昂",
  "img": "assets/char_lizhi/cc_fine_zhangfei.jpg"
 },
 "zhugeliang": {
  "name": "沈知遥",
  "img": "assets/char_lizhi/cc_fine_zhugeliang.jpg"
 },
 "zhaoyun": {
  "name": "林亦然",
  "img": "assets/char_lizhi/cc_fine_zhaoyun.jpg"
 },
 "machao": {
  "name": "骆时行",
  "img": "assets/char_lizhi/cc_fine_machao.jpg"
 },
 "huangyueying": {
  "name": "黄思齐",
  "img": "assets/char_lizhi/cc_fine_huangyueying.jpg"
 },
 "sunquan": {
  "name": "孙予怀",
  "img": "assets/char_lizhi/cc_fine_sunquan.jpg"
 },
 "ganning": {
  "name": "甘行舟",
  "img": "assets/char_lizhi/cc_fine_ganning.jpg"
 },
 "lvmeng": {
  "name": "吕知书",
  "img": "assets/char_lizhi/cc_fine_lvmeng.jpg"
 },
 "zhouyu": {
  "name": "周予安",
  "img": "assets/char_lizhi/cc_fine_zhouyu.jpg"
 },
 "luxun": {
  "name": "陆知行",
  "img": "assets/char_lizhi/cc_fine_luxun.jpg"
 },
 "huanggai": {
  "name": "黄知味",
  "img": "assets/char_lizhi/cc_com_huanggai.jpg"
 },
 "huangzhong": {
  "name": "程亦舟",
  "img": "assets/char_lizhi/cc_fine_huangzhong.jpg"
 },
 "daqiao": {
  "name": "乔予晴",
  "img": "assets/char_lizhi/cc_com_daqiao.jpg"
 },
 "huatuo": {
  "name": "华清和",
  "img": "assets/char_lizhi/cc_com_huatuo.jpg"
 },
 "lvbu": {
  "name": "吕子谦",
  "img": "assets/char_lizhi/cc_com_lvbu.jpg"
 },
 "diaochan": {
  "name": "任思瑶",
  "img": "assets/char_lizhi/cc_com_diaochan.jpg"
 },
 "huaxiong": {
  "name": "普通·华雄",
  "img": "assets/char_lizhi/cc_com_huaxiong.jpg"
 },
 "std_yuejin": {
  "name": "普通·乐骁果",
  "img": "assets/char_lizhi/cc_com_yuejin.jpg"
 },
 "ganfuren": {
  "name": "普通·甘夫人",
  "img": "assets/char_lizhi/cc_com_ganfuren.jpg"
 },
 "std_panfeng": {
  "name": "普通·潘同学",
  "img": "assets/char_lizhi/cc_com_panfeng.jpg"
 },
 "sunshangxiang": {
  "name": "孙知夏",
  "img": "assets/char_lizhi/cc_com_sunshangxiang.jpg"
 }
};
const SKILLS = {
 "jianxiong": "笃诚",
 "hujia": "自强",
 "chengxiang": "睿智",
 "renxin": "精进",
 "xingshang": "奋进",
 "fangzhu": "审问",
 "songwei": "慎思",
 "new_jiangchi": "博学",
 "luoying": "传承",
 "jiushi": "坚毅",
 "guose": "翘楚",
 "liuli": "传承",
 "lijian": "辩才",
 "biyue": "菁英",
 "jiuchi": "自强",
 "roulin": "栋梁",
 "benghuai": "精进",
 "baonue": "慎思",
 "stdshushen": "诚意",
 "shenzhi": "公正",
 "qixi": "疾行",
 "wusheng": "以武会友",
 "fuhun": "慎思",
 "rejingce": "校训",
 "tiandu": "审问",
 "yiji": "明理",
 "kurou": "后厨出力",
 "jizhi": "栋梁",
 "qicai": "坚韧",
 "qingnang": "协作",
 "jijiu": "笃诚",
 "yaowu": "锦囊",
 "tiaoxin": "笃诚",
 "zhiji": "笃志",
 "luanwu": "先锋",
 "wansha": "勤勉",
 "weimu": "格物",
 "xuanfeng": "统御",
 "qianxun": "辩论定式",
 "lianying": "传承",
 "wushuang": "笃诚",
 "keji": "辩才",
 "mashu": "明理",
 "tieji": "冲刺配速",
 "huoshou": "奋进",
 "zaiqixx": "领航",
 "twqiushou": "义举",
 "lianhuan": "致知",
 "oldniepan": "仁德",
 "new_guixin": "睿智",
 "feiying": "翘楚",
 "drlt_poxi": "领航",
 "drlt_jieying": "疾行",
 "wushen": "笃志",
 "new_wuhun": "守护",
 "nzry_longnu": "勤思笃行",
 "nzry_jieying": "仁德",
 "nzry_junlve": "义举",
 "nzry_cuike": "疾行",
 "nzry_dinghuo": "雅量",
 "baonu": "坚韧",
 "wumou": "铁律",
 "ol_wuqian": "奋进",
 "ol_shenfen": "妙算",
 "shelie": "校训",
 "gongxin": "明辨",
 "renjie": "锦囊",
 "sbaiyin": "晨读发言",
 "lianpo": "担当",
 "drlt_duorui": "明断",
 "drlt_zhiti": "明断",
 "xinjuejing": "卓识",
 "relonghun": "致知",
 "yeyan": "担当",
 "qinyin": "致知",
 "qixing": "正心",
 "kuangfeng": "执掌",
 "dawu": "栋梁",
 "fankui": "慎思",
 "guicai": "威仪",
 "stdkuangfu": "晨读发言",
 "stdxiaoguo": "守护",
 "gzyinghun": "执掌",
 "zhiheng": "义举",
 "jiuyuan": "笃行",
 "xiaoji": "惠心",
 "jieyin": "守护",
 "tianyi": "智谋",
 "zhenlie": "晨读发言",
 "miji": "担当",
 "ganlu": "惠心",
 "buyi": "威仪",
 "ganglie": "奋进",
 "xinxuanhuo": "笃行",
 "xinenyuan": "智谋",
 "olsanyao": "先锋",
 "rezhiman": "勇毅",
 "xinwuyan": "协作",
 "xinjujian": "才情",
 "qice": "勤思笃行",
 "zhiyu": "清誉",
 "quhu": "明断",
 "jieming": "协作",
 "xinpojun": "栋梁",
 "luoyi": "博学",
 "jueqing": "领航",
 "shangshi": "厚德",
 "paoxiao": "快攻上篮",
 "tuxi": "果敢",
 "longdan": "临时动议",
 "luoshen": "力行",
 "qingguo": "卓越",
 "yingzi": "合唱排练",
 "fanjian": "声部校准",
 "guanxing": "晨读发言",
 "kongcheng": "静心自习",
 "danshou": "巧思",
 "juxiang": "格物",
 "retuxi": "抢答",
 "xiechan": "角力",
 "sgqingguo": "风采",
 "huwei": "号召",
 "xiaoxi": "冲刺",
 "cangji": "内秀",
 "sgzhiheng": "权衡",
 "shenju": "稳守",
 "botu": "博览",
 "wanrong": "雅仪",
 "sgxiaoji": "巧手",
 "yinli": "向导",
 "puji": "互助",
 "pianyi": "轻盈",
 "sgliegong": "靶场瞄准",
 "manyi": "活力",
 "zaiqi": "奋起",
 "lieren": "卓识"
};
const BR = {
 "杀": "点",
 "火杀": "火点",
 "雷杀": "雷点",
 "冰杀": "冰点",
 "闪": "到",
 "桃": "补",
 "酒": "加练",
 "五谷丰登": "加餐",
 "过河拆桥": "借橡皮",
 "无懈可击": "有理有据",
 "乐不思蜀": "挂科预警",
 "顺手牵羊": "抽走笔记",
 "决斗": "学业对决",
 "南蛮入侵": "课间喧哗",
 "锦囊": "妙计",
 "延时锦囊": "延时妙计",
 "装备": "教具",
 "武器": "教具",
 "防具": "护具",
 "坐骑": "跑鞋",
 "主公": "班长",
 "忠臣": "班委",
 "反贼": "逃课党",
 "内奸": "插班生",
 "武将": "学伴",
 "将灵": "学灵",
 "角色": "同学",
 "判定": "裁定",
 "判定牌": "裁定牌",
 "判定区": "待裁区"
};

const GLOBAL_REPLACE = {
 // 整牌名优先（CC_GKEYS 按长度降序匹配，先于单字 杀/闪/桃 命中）
 "万箭齐发": "全场突击",
 "诸葛连弩": "连发教具",
 "桃园结义": "同窗互助",
 "借刀杀人": "借力解题",
 "青龙偃月刀": "云纹长刀",
 "丈八蛇矛": "丈八教鞭",
 "爪黄飞电": "飞黄跑鞋",
 "延时锦囊": "延时妙计",
 "锦囊": "妙计",
 "闪电": "落雷妙计",
 "装备区": "教具区",
 "装备": "教具",
 "武器": "教具",
 "防具": "护具",
 "坐骑": "跑鞋",
 "武将牌": "学伴牌",
 "武将": "学伴",
 "角色": "同学",
 "主公": "班长",
 "忠臣": "班委",
 "反贼": "逃课党",
 "内奸": "插班生",
 "判定区": "待裁区",
 "判定牌": "裁定牌",
 "判定": "裁定",
 "势力": "阵营",
 "死亡": "出局",
 "阵亡": "退场",
 // v8 术语词库（唯一标准）
 "五谷丰登": "加餐",
 "过河拆桥": "借橡皮",
 "无懈可击": "有理有据",
 "乐不思蜀": "挂科预警",
 "顺手牵羊": "抽走笔记",
 "决斗": "学业对决",
 "南蛮入侵": "课间喧哗",
 "火杀": "火点",
 "雷杀": "雷点",
 "冰杀": "冰点",
 "杀": "点",
 "闪": "到",
 "桃": "补",
 "酒": "加练",
 "体力": "精力",
 "血量": "精力",
 "回合": "轮次",
 "青龙": "云纹",
 "偃月": "云纹",
 "的卢": "疾风跑鞋",
 "绝影": "绝影跑鞋",
 "赤兔": "赤兔跑鞋",
 "水淹七军": "课间突袭"
};

// 全局词表匹配序（长度降序：整牌名先于单字 杀/闪/桃 命中，避免"借刀杀人"被拆成"借刀点人"）
const CC_GKEYS = Object.keys(GLOBAL_REPLACE).sort((a, b) => b.length - a.length);
// 替换结果里仍包含原词的条目（需防重复叠加）
const CC_KEEP_KEYS = new Set(["绝影", "赤兔"]);

/* 花色保护（v8 提醒）：花色「红桃 / 黑桃」不能被牌名单字「桃→补」误伤成「红补 / 黑补」 */
function ccShieldSuits(s) {
  return s.replace(/红桃/g, "\u0001").replace(/黑桃/g, "\u0002");
}
function ccUnshieldSuits(s) {
  return s.replace(/\u0001/g, "红桃").replace(/\u0002/g, "黑桃");
}

/* 显示层文本替换：只用于卡面牌名等渲染文本，不触碰任何机制键。
   幂等性：替换结果不含原词（除 CC_KEEP_KEYS 特判），重复应用不会叠加污染；
   单字结果（点/到/补）不因"文本里已有该字"而跳过，避免残留旧词。 */
function ccApplyGlobal(t) {
  let out = ccShieldSuits(String(t == null ? '' : t));
  for (const w of CC_GKEYS) {
    const r = GLOBAL_REPLACE[w];
    if (out.indexOf(w) === -1) continue;
    if (CC_KEEP_KEYS.has(w) && out.indexOf(r) !== -1) continue;
    out = out.split(w).join(r);
  }
  return ccUnshieldSuits(out);
}
function campusCardText(t) {
  return ccApplyGlobal(t);
}

/* 已做全局词表替换的翻译键登记表：保证任意次重放都只处理一次（幂等） */
const CC_TCAT_KEYS = new Set();
function translateProcessKey(k) {
  if (CC_TCAT_KEYS.has(k)) return false;
  const v = lib.translate[k];
  if (typeof v !== 'string') { CC_TCAT_KEYS.add(k); return false; }
  CC_TCAT_KEYS.add(k);
  const nv = ccApplyGlobal(v);
  if (nv !== v) { try { lib.translate[k] = nv; } catch (e) { return false; } }
  return nv !== v;
}

/* ============================================================
   卡面牌名校园化（显示层接管）：
   内核 card.js 的牌名渲染有三处不走 lib.translate 校园映射——
   ① $init 对 sha 牌硬编码 name += "杀"（card.js:599）；
   ② setNature / removeNature 拼接 get.translation(nature) + "杀"（card.js:167/199）；
   ③ 牌包翻译键（basic/wanjianqifa/zhuge…）常在皮肤首应用后才载入。
   这里在 Card 原型外层包一层，渲染后按 dataset.cardName 重写牌名。
   ★纯显示重写：不改内核文件、不改事件结算/GameEvent/triggerEnter。
   ★内核 card.js 硬编码 name+='杀' 的位置为 card.js:167/199/599——
     内核升级合并后必须回归验证本接管是否仍生效：
     跑 theme/sgs/name-skin-test.html 单测（应全绿）+ 对局页 ?audit=1 自检。
   ============================================================ */
function installCardNameSkin() {
  const Cls = lib.element && lib.element.Card;
  if (!Cls || !Cls.prototype || Cls.prototype.__ccNameSkin) return !!Cls;
  const proto = Cls.prototype;
  const rewrite = (el) => {
    try {
      if (!el || !el.node || !el.node.name) return;
      const key = el.dataset && el.dataset.cardName;
      if (!key) return;
      const oldName = el.node.name.innerText || el.node.name.textContent || '';
      let name;
      if (key === 'sha') {
        // 与内核一致：nature 前缀 + "杀"整体走词表（内核此处硬编码"杀"），
        // 词表把 杀→点 / 火杀→火点 / 雷杀→雷点 一次到位
        let nature = '';
        try {
          for (const n of get.natureList(el.nature)) nature += (lib.translate['nature_' + n] || lib.translate[n] || '');
        } catch (e) {}
        name = campusCardText(nature + '杀');
      } else {
        if (lib.translate[key] === undefined) return;
        try { translateProcessKey(key); } catch (e) {}
        name = String(lib.translate[key]);
      }
      if (!name || name === oldName) return;
      el.node.name.innerHTML = name;
      el.node.name.classList.toggle('long', name.length >= 5);
      el.node.name.classList.toggle('longlong', name.length >= 7);
      // 角标(name2)：完整文案为 花色点数+牌名，把旧牌名整体替换为新牌名
      if (el.node.name2 && oldName) {
        const n2 = el.node.name2.innerText || el.node.name2.textContent || '';
        if (n2.indexOf(oldName) !== -1) el.node.name2.innerHTML = n2.split(oldName).join(name);
      }
    } catch (e) { /* 显示层兜底：失败不回退原始牌名以外的东西 */ }
  };
  for (const m of ['$init', 'setNature', 'removeNature']) {
    if (typeof proto[m] !== 'function') continue;
    const raw = proto[m];
    proto[m] = function () {
      const r = raw.apply(this, arguments);
      rewrite(this);
      return r;
    };
  }
  proto.__ccNameSkin = true;
  console.log('[校园杀] 卡面牌名校园化：Card.$init/setNature/removeNature 显示层已接管');
  return true;
}

/* lib.element.Card 在内核 library 初始化时才挂载；轮询挂载点，保证先于任何发牌接管 */
function ensureCardNameSkin() {
  if (typeof window === 'undefined' || window.__ccCardSkinTimer) return;
  window.__ccCardSkinTimer = setInterval(() => {
    try {
      if (installCardNameSkin()) {
        clearInterval(window.__ccCardSkinTimer);
        window.__ccCardSkinTimer = null;
      }
    } catch (e) {
      clearInterval(window.__ccCardSkinTimer);
      window.__ccCardSkinTimer = null;
    }
  }, 50);
}

/* 牌局就绪后幂等重放一遍文本映射：牌包/扩展包的翻译键常在皮肤首应用后才载入，
   只覆盖显示文本（TERMS/CHARS/SKILLS/GLOBAL_REPLACE），机制键与映射机制本身不动 */
function reapplyTranslateSkin() {
  try {
    let n = 0;
    for (const k in TERMS) {
      if (lib.translate[k] !== undefined && lib.translate[k] !== TERMS[k]) { lib.translate[k] = TERMS[k]; n++; }
    }
    for (const p in CHARS) {
      if (lib.translate[p] !== undefined && lib.translate[p] !== CHARS[p].name) lib.translate[p] = CHARS[p].name;
      if (lib.translate[p + '_ab'] !== undefined) lib.translate[p + '_ab'] = CHARS[p].name;
    }
    for (const s in SKILLS) {
      if (lib.translate[s] !== undefined && lib.translate[s] !== SKILLS[s]) { lib.translate[s] = SKILLS[s]; n++; }
    }
    // 全局词表：只补处理新增键（已处理键登记在 CC_TCAT_KEYS，二次进入直接跳过）
    for (const k of Object.keys(lib.translate)) {
      if (translateProcessKey(k)) n++;
    }
    if (n) console.log('[校园杀] 牌局文本映射重放：补覆盖 ' + n + ' 处');
  } catch (e) {
    console.error('[校园杀] 文本映射重放异常', e);
  }
}

/* ============================================================
   v5.1 显示层兜底加固（不改内核，仍只作用于显示文本）
   ------------------------------------------------------------
   ★内核 card.js 存在硬编码 name += "杀"（card.js:167/199/599 三处，
     分别为 $init 牌名拼接与 setNature/removeNature nature 前缀拼接），
     内核升级后必须回归验证本接管是否仍生效：
     ① 打开 theme/sgs/name-skin-test.html 单测页（应 8/8 全绿）；
     ② 对局页加 ?audit=1 开 dev 自检（红色面板应无残留原词）。
   ============================================================ */

// 原词检测正则：CC_GKEYS（GLOBAL_REPLACE 键集）即原词表，整词优先于单字
const CC_RAW_RE = new RegExp(
  CC_GKEYS.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")
);

/* 全局文本兜底过滤：任何即将落入 DOM 的文本节点，若命中原词表，
   强制过一遍映射表（campusCardText，自带幂等保护）再落 DOM。
   目的：即使将来出现不走 Card.$init/setNature/removeNature 三个钩子的
   新渲染路径，也不会漏出原词。
   纯显示层：不触碰机制键、不改任何非文本内容；替换后再触发本观察器时
   命中幂等保护直接跳过，天然无死循环。 */
function installTextFallbackFilter() {
  if (typeof MutationObserver === 'undefined' || typeof document === 'undefined') return false;
  if (window.__ccTextFilter) return true;
  const skipTag = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1 };
  const inSkipZone = (node) => {
    try {
      const el = node.parentElement;
      return !!(el && el.closest && el.closest('[data-cc-skin-skip]'));
    } catch (e) { return false; }
  };
  const filterOne = (tn) => {
    try {
      if (!tn || tn.nodeType !== 3) return;
      const v = tn.nodeValue;
      if (!v || !CC_RAW_RE.test(v) || inSkipZone(tn)) return;
      const p = tn.parentElement;
      if (p && skipTag[p.tagName]) return;
      const nv = campusCardText(v);
      if (nv !== v) tn.nodeValue = nv;
    } catch (e) { /* 显示层兜底：单节点失败不影响其它节点 */ }
  };
  const mo = new MutationObserver((muts) => {
    for (const m of muts) {
      if (m.type === 'characterData') { filterOne(m.target); continue; }
      for (const n of m.addedNodes) {
        if (n.nodeType === 3) { filterOne(n); continue; }
        if (n.nodeType !== 1) continue;
        // 新插入子树整体扫一遍（内核大量 innerHTML 注入不走逐文本节点 API）
        if (skipTag[n.tagName] || inSkipZone(n)) continue;
        try {
          const walker = document.createTreeWalker(n, NodeFilter.SHOW_TEXT, null);
          let t;
          while ((t = walker.nextNode())) filterOne(t);
        } catch (e) {}
      }
    }
  });
  mo.observe(document.documentElement || document, { childList: true, subtree: true, characterData: true });
  window.__ccTextFilter = mo;
  console.log('[校园杀] 全局文本兜底过滤已启用（命中原词的 DOM 文本强制过映射表）');
  return true;
}

/* dev 自检开关（?audit=1）：页面顶部红色面板列出所有"映射后仍含原词"的
   DOM 文本节点（多为被 campusCardText 幂等保护跳过的残留），便于以后一眼排查。
   面板自身打 data-cc-skin-skip 不参与兜底过滤；仅 dev 用，正常玩家不可见。 */
function installAuditPanel() {
  if (typeof window === 'undefined' || window.__ccAudit) return;
  if ((typeof location !== 'undefined' ? location.search : '').indexOf('audit=1') === -1) return;
  window.__ccAudit = true;
  const root = document.body || document.documentElement;
  const panel = document.createElement('div');
  panel.id = 'cc-audit-panel';
  panel.setAttribute('data-cc-skin-skip', '');
  panel.style.cssText = 'position:fixed;top:0;left:0;right:0;max-height:38vh;overflow:auto;z-index:100000;' +
    'background:rgba(140,10,10,.94);color:#fff;font:12px/1.6 monospace;padding:6px 10px;pointer-events:auto;';
  root.appendChild(panel);
  const pathOf = (el) => {
    try {
      const seg = [];
      let e = el;
      while (e && seg.length < 4) {
        seg.unshift(e.tagName ? e.tagName.toLowerCase() + (e.id ? '#' + e.id : (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : '')) : '?');
        e = e.parentElement;
      }
      return seg.join('>');
    } catch (err) { return '?'; }
  };
  const scan = () => {
    try {
      const hits = [];
      const walker = document.createTreeWalker(document.body || document.documentElement, NodeFilter.SHOW_TEXT, {
        acceptNode: (tn) => {
          const p = tn.parentElement;
          if (!p || (p.closest && p.closest('[data-cc-skin-skip]'))) return NodeFilter.FILTER_REJECT;
          if (/^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA)$/.test(p.tagName)) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
      });
      let t;
      while ((t = walker.nextNode())) {
        const s = t.nodeValue || '';
        if (!s || !CC_RAW_RE.test(s)) continue;
        const mapped = campusCardText(s);
        hits.push((mapped === s ? '[幂等跳过残留]' : '[过滤未覆盖]') + ' <' + pathOf(t.parentElement) + '> ' +
          s.replace(/\s+/g, ' ').slice(0, 60));
        if (hits.length >= 40) break;
      }
      panel.innerHTML = '<b>audit 自检：残留原词 ' + hits.length + ' 处</b>' +
        (hits.length ? '<br>' + hits.map((h) => '· ' + h).join('<br>') : '<br>✓ 全部文本已校园化，无残留');
    } catch (e) {
      panel.textContent = 'audit 扫描异常: ' + e.message;
    }
  };
  scan();
  setInterval(scan, 3000);
  console.log('[校园杀] dev 自检已开启（?audit=1）：顶部红面板 3s 一扫');
  return true;
}

let applied = false;
export function applySchoolSkin() {
  if (applied) return;
  applied = true;
  let nTerm=0, nChar=0, nSkill=0, nDesc=0;
  // 启动兜底：directstart 直进模式时内核未走主菜单，lib.videos 可能未初始化，
  // game.over() 结算录像分支会访问 lib.videos.slice() 报错，这里按内核预期补空数组。
  try { if (!Array.isArray(lib.videos)) lib.videos = []; } catch (e) {}
  // directstart 直进牌局时未加载主菜单的“录像”页面，ui.create.videoNode 尚未定义；
  // 结算保存录像后会调用它，这里补一个空实现占位（主菜单加载后会被内核覆盖）。
  try { if (ui && ui.create && typeof ui.create.videoNode !== 'function') ui.create.videoNode = function () {}; } catch (e) {}
  try {
    // 1) 核心术语 / 牌名 / 装备 / 身份 / 品质
    for (const k in TERMS) {
      if (lib.translate[k] !== undefined) { lib.translate[k] = TERMS[k]; nTerm++; }
    }
    // 2) 70将角色名 + 立绘（显式 img 防止回退原作立绘）
    for (const p in CHARS) {
      if (lib.translate[p] !== undefined) lib.translate[p] = CHARS[p].name;
      if (lib.character[p]) { lib.character[p].img = CHARS[p].img; nChar++; }
      if (lib.translate[p + '_ab'] !== undefined) lib.translate[p + '_ab'] = CHARS[p].name;
    }
    // 3) 技能名校园化
    for (const s in SKILLS) {
      if (lib.translate[s] !== undefined) { lib.translate[s] = SKILLS[s]; nSkill++; }
    }
    // 4) 全局显示文本校园化：技能描述/文案/牌名里的原作术语（后台 key 不动；幂等登记）
    for (const k of Object.keys(lib.translate)) {
      if (translateProcessKey(k)) nDesc++;
    }
  } catch (e) {
    console.error('[校园杀] 校园化覆盖异常', e);
  }
  // 4.4) 卡面牌名显示层接管（轮询 lib.element.Card 挂载，先于任何发牌生效）
  try { ensureCardNameSkin(); } catch (e) { console.error('[校园杀] 牌名接管启动失败', e); }
  // 4.5) v5.1 兜底加固：全局文本过滤（任何落 DOM 文本命中原词强制过映射表）
  //      + dev 自检开关（?audit=1 顶部红面板列出残留）。纯显示层，不动内核。
  try { installTextFallbackFilter(); } catch (e) { console.error('[校园杀] 文本兜底过滤启动失败', e); }
  try { installAuditPanel(); } catch (e) { console.error('[校园杀] dev 自检启动失败', e); }
  // 4.6) 卡面图案换皮：给内核【全部】牌注入水墨校园卡图（内核原生 fullskin/image 字段，牌局逻辑不动）
  //      6 张类型图放 image/card/ink_*.png；按牌名/type 把每张牌映射到对应类型图。
  //      花色/数字是独立 DOM 层，仍由内核绘制，保持清晰。
  try {
    const ART = 'image/card/';
    // 按牌名关键词判定类型（覆盖各扩展的变体牌名，如 sha_copy、huosha、juedou 等）
    function artFor(key, info) {
      const type = info.type || '';
      const sub = info.subtype || '';
      // 马（坐骑）
      if (sub === 'equip3' || sub === 'equip4' || /dilu|jueying|zhuahuang|chitu|dawan|zixin|huafei|qilin|tengjia|hualiu|baiyin/.test(key)) return 'horse';
      // 武器
      if (sub === 'equip1' || /qinglong|zhangba|zhuge|guanshi|qinggang|fangtian|guding|tiesuo|zhuque|renwang|bagua|muniu/.test(key)) return 'atk';
      // 防具
      if (sub === 'equip2') return 'dod';
      // 闪 / 无懈
      if (/shan|wuxie|dod/.test(key)) return 'dod';
      // 桃 / 酒 / 回复
      if (/tao|jiu|heal|recover/.test(key)) return /jiu|wine/.test(key) ? 'wine' : 'heal';
      // 点 / 攻击类锦囊
      if (/sha|juedou|huogong|nanman|wanjian|attack|damage/.test(key)) return 'atk';
      // 判定/延时锦囊
      if (/lebu|bingliang|shandian|judge|delay/.test(key)) return 'trick';
      // 其余锦囊
      if (type === 'trick') return 'trick';
      return 'trick'; // 兜底：任何牌都有图
    }
    let nCard = 0;
    if (lib.card) {
      for (const key in lib.card) {
        const info = lib.card[key];
        if (!info || typeof info !== 'object') continue;
        // 只处理真实牌（有 type 字段的 basic/equip/trick），跳过纯技能/事件定义
        if (!['basic', 'equip', 'trick'].includes(info.type)) continue;
        const kind = artFor(key, info);
        info.image = ART + 'ink_' + kind + '.png';
        info.fullskin = true; // 走内核卡图渲染分支，显示整张水墨卡图
        nCard++;
      }
    }
    console.log('[校园杀] 卡面水墨换皮：全部 ' + nCard + ' 种牌');
  } catch (e) {
    console.error('[校园杀] 卡面换皮异常', e);
  }
  // 4.6b) v8 牌背纸墨化：覆盖 --cardback-url（牌堆/弃牌/手牌背面，纯资源替换，不改内核与坐标）
  try {
    const setCampusCardBack = () => {
      try {
        document.documentElement.style.setProperty('--cardback-url', 'url("assets/card_art/cardback_campus_sq.png")', 'important');
      } catch (e) {}
    };
    setCampusCardBack();
    if (Array.isArray(lib.arenaReady)) lib.arenaReady.push(setCampusCardBack);
    if (typeof MutationObserver !== 'undefined') {
      const mo = new MutationObserver(() => {
        const cur = document.documentElement.style.getPropertyValue('--cardback-url') || '';
        if (cur.indexOf('cardback_campus') === -1) setCampusCardBack();
      });
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });
    }
  } catch (e) {
    console.error('[校园杀] 牌背换皮异常', e);
  }
  // 4.5) 关闭内核自带的弹窗式新手向导：新手引导已由前端 guide.html 完成，
  //      进内核牌局时直接标记为已引导，杜绝图2那种"是否进入新手向导"弹窗。
  try {
    if (game && game.saveConfig) {
      lib.config.new_tutorial = true;
      game.saveConfig("new_tutorial", true);
    } else {
      lib.config.new_tutorial = true;
    }
  } catch (e) {
    lib.config.new_tutorial = true;
  }
  // 4.7) 数字/花色清晰化：观感规则已直接写入 layout/default/layout.css 末尾，
  //      遵循"照内核现有文件写法换皮"，不再用 JS 动态注入 style。
  // 5) 右上角「菜单」按钮 + 下拉（仿一将成名：右上角为菜单，而不是直接写“大厅”）
  try {
    if (typeof document !== 'undefined' && !document.getElementById('cc-go-lobby')) {
      const btn = document.createElement('div');
      btn.id = 'cc-go-lobby';
      btn.setAttribute('role', 'button');
      btn.innerHTML = '<span class="ico">☰</span><span>菜单</span>';
      const pop = document.createElement('div');
      pop.id = 'cc-menu-pop';
      pop.innerHTML =
        '<button data-cc-act="resume">继续游戏</button>' +
        '<button data-cc-act="restart">重新开始</button>' +
        '<button data-cc-act="bgm" id="cc-menu-bgm">背景音乐：开</button>' +
        '<button data-cc-act="lobby">返回校园大厅</button>';
      const syncBgmBtn = () => {
        const bb = document.getElementById('cc-menu-bgm');
        if (bb) bb.textContent = '背景音乐：' + ((window.CCBgm && window.CCBgm.isEnabled()) ? '开' : '关');
      };
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        pop.classList.toggle('on');
        syncBgmBtn();
      });
      pop.addEventListener('click', (e) => {
        const b = e.target && e.target.closest ? e.target.closest('[data-cc-act]') : null;
        if (!b) return;
        e.stopPropagation();
        const act = b.getAttribute('data-cc-act');
        pop.classList.remove('on');
        if (act === 'resume') return;
        if (act === 'bgm') {
          if (window.CCBgm) window.CCBgm.setEnabled(!window.CCBgm.isEnabled());
          syncBgmBtn();
          return;
        }
        if (act === 'restart') {
          try { game.reload(); } catch (err) { location.reload(); }
          return;
        }
        // 返回大厅
        if (localStorage.getItem('cc_guide_duel') === 'done') {
          location.href = 'guide.html';
          return;
        }
        if (localStorage.getItem('cc_guide_duel') === 'playing') {
          // 引导中途主动退出：放弃本次引导，清掉引导进度（下次从试炼页重新开始）
          ['cc_guide_duel', 'cc_guide_hero', 'cc_guide_level', 'cc_guide_tut'].forEach((k) => {
            try { localStorage.removeItem(k); } catch (err) {}
          });
        }
        location.href = 'lobby-v3.html';
      });
      document.addEventListener('click', () => pop.classList.remove('on'));
      (document.body || document.documentElement).appendChild(btn);
      (document.body || document.documentElement).appendChild(pop);
    }
  } catch (e) {
    console.error('[校园杀] 菜单按钮注入失败', e);
  }
  // 5.5) 顶阶「名誉校长」专属金色阵面（学阶 10 阶联动：金框 + 金色阵面）
  try {
    if (typeof document !== 'undefined' && !document.getElementById('cc-gold-arena')) {
      const raw = localStorage.getItem('cc_save_v2');
      const sv = raw ? JSON.parse(raw) : null;
      if (sv && sv.rank && (sv.rank.level | 0) >= 10) {
        const g = document.createElement('div');
        g.id = 'cc-gold-arena';
        g.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9990;border:6px solid rgba(255,211,77,.85);' +
          'box-shadow:inset 0 0 70px rgba(255,200,80,.42),inset 0 0 14px rgba(255,232,160,.92);';
        (document.body || document.documentElement).appendChild(g);
      }
    }
  } catch (e) {}
  // v7 · 先同步装载玩法内核（原创本领注册 + 学伴替换 + AI + PVE），避免与开局选将竞态
  try { installCampusCore(); } catch (e) { console.error('[校园杀] 玩法内核装载失败', e); }
  // 6) 对局入口 · 统一走内核原生单挑通道（不自造牌局页面）
  //    两种入口：
  //    · 新手引导（cc_guide_duel）: pending → 写入 single/normal + directstart → 重载进 1v1；
  //      playing → 由 tutorial.js 接管（强制指定学伴 / 预设手牌 / 五关步骤引导）。
  //    · 正式对局（大厅「开始对决」写 cc_match_pending）: 同样走 single/normal + directstart，
  //      由 choose.js 接管选将界面（四层过滤 + 随机框 + 详情 + 35 秒倒计时 + 确认出战）。
  try {
    const DUEL_KEY = 'cc_guide_duel';
    const MATCH_KEY = 'cc_match_pending';
    const duel = localStorage.getItem(DUEL_KEY);
    // 单挑自带学伴池/翻译：同步校园化字段（换皮字段，不改技能与流程）
    if (lib.characterSingle) {
      for (const p in lib.characterSingle) {
        if (CHARS[p] && CHARS[p].img) lib.characterSingle[p].img = CHARS[p].img;
      }
    }
    if (lib.singleTranslate) {
      const sgKeys = CC_GKEYS;
      // 单挑专属牌名（如 shuiyanqijunx 水淹七军）统一校园化
    if (lib.singleTranslate) {
      if (lib.singleTranslate["shuiyanqijunx"]) lib.singleTranslate["shuiyanqijunx"] = "课间突袭";
      if (lib.singleTranslate["shuiyanqijunx_info"]) {
        lib.singleTranslate["shuiyanqijunx_info"] = String(lib.singleTranslate["shuiyanqijunx_info"]).replace(/水淹七军/g, "课间突袭");
      }
      if (lib.singleTranslate["huwei_info"]) {
        lib.singleTranslate["huwei_info"] = String(lib.singleTranslate["huwei_info"]).replace(/水淹七军/g, "课间突袭");
      }
    }
    for (const k in lib.singleTranslate) {
        let v = lib.singleTranslate[k];
        if (CHARS[k] && CHARS[k].name) v = CHARS[k].name;
        else if (SKILLS[k]) v = SKILLS[k];
        if (typeof v === 'string') {
          for (const w of sgKeys) if (v.indexOf(w) !== -1) v = v.split(w).join(GLOBAL_REPLACE[w]);
        }
        lib.singleTranslate[k] = v;
      }
    }
    // 单挑学伴池只保留“已校园化且有立绘”的学伴（避免露出原版名），正式对局与引导共用
    if (lib.characterSingle) {
      for (const k of Object.keys(lib.characterSingle)) {
        if (!CHARS[k]) delete lib.characterSingle[k];
      }
    }
    // v7 · PVE 五关入口（extension/校园杀/mode/campus_pve.js）：pending → 写配置重载；playing → 挂引擎
    const PVE_KEY = 'cc_pve5';
    const pve5 = localStorage.getItem(PVE_KEY);
    if (pve5 === 'pending') {
      try {
        if (lib.init) lib.init.start = function () {};
        if (document.documentElement) document.documentElement.style.visibility = 'hidden';
        localStorage.removeItem(DUEL_KEY);
        localStorage.removeItem(MATCH_KEY);
      } catch (e) {}
      game.saveConfig('mode', 'single', false, function () {
        game.saveConfig('single_mode', 'normal', true, function () {
          localStorage.setItem(lib.configprefix + 'directstart', 'true');
          localStorage.setItem(PVE_KEY, 'playing');
          game.reload();
        });
      });
    } else if (pve5 === 'playing') {
      if (lib.config.mode !== 'single') {
        game.saveConfig('mode', 'single', false, function () {
          localStorage.setItem(lib.configprefix + 'directstart', 'true');
          game.reload();
        });
      }
      try {
        installCampusPve({ lib, game, get, ui, _status });
      } catch (e) {
        console.error('[校园杀][PVE] 装载失败', e);
      }
    } else if (duel === 'pending') {
      // 引导入口过渡页：本次加载只写单挑配置并重载，不启动任何内核牌局。
      // 否则旧配置已是 single 时，内核会先开局并渲染原生选将界面（闪一下）再重载。
      try {
        if (lib.init) lib.init.start = function () {};
        if (document.documentElement) document.documentElement.style.visibility = 'hidden';
      } catch (e) {}
      game.saveConfig('mode', 'single', false, function () {
        // 单挑子玩法：与内核 configMenu 默认一致＝新1v1（normal）
        game.saveConfig('single_mode', 'normal', true, function () {
          localStorage.setItem(lib.configprefix + 'directstart', 'true');
          localStorage.setItem(DUEL_KEY, 'playing');
          game.reload();
        });
      });
    } else if (duel === 'playing') {
      if (lib.config.mode !== 'single') {
        // 中途离开后再次进入内核：回到单挑 1v1 继续引导实战
        game.saveConfig('mode', 'single', false, function () {
          localStorage.setItem(lib.configprefix + 'directstart', 'true');
          game.reload();
        });
      }
      // 5 关 1V1 实战教学由 tutorial.js 接管（强制指定学伴 / 预设手牌 / 步骤引导 / 过关推进）
      try {
        installTutorial({ lib, game, get, ui, _status });
      } catch (e) {
        console.error('[校园杀] 教程引擎装载失败', e);
      }
    } else if (localStorage.getItem(MATCH_KEY) === '1') {
      // 正式对局请求（大厅入口）：写入内核配置后重载，直达单挑 1v1 选将
      localStorage.removeItem(MATCH_KEY);
      game.saveConfig('mode', 'single', false, function () {
        game.saveConfig('single_mode', 'normal', true, function () {
          localStorage.setItem(lib.configprefix + 'directstart', 'true');
          game.reload();
        });
      });
    } else {
      // 正式对局（重载后）：选将界面由 choose.js 接管
      try {
        installCampusChoose({ lib, game, get, ui, _status });
      } catch (e) {
        console.error('[校园杀] 选将引擎装载失败', e);
      }
    }
  } catch (e) {
    console.error('[校园杀] 对局入口对接失败', e);
  }
  // 6.5) 对局结果写入外壳存档（仅供大厅「新手福利 / 七日任务」统计进度；不参与、不影响内核胜负结算）
  try {
    if (Array.isArray(lib.onover) && !window.__ccOverHook) {
      window.__ccOverHook = true;
      lib.onover.push(function (result) {
        try {
          if (localStorage.getItem('cc_guide_duel') === 'playing') return; // 教学关不计入正式对局
          const raw = localStorage.getItem('cc_save_v2');
          const sv = raw ? JSON.parse(raw) : {};
          const today = new Date().toISOString().slice(0, 10);
          sv.stats = sv.stats || { matches: 0, wins: 0 };
          sv.stats.matches = (sv.stats.matches | 0) + 1;
          if (result) sv.stats.wins = (sv.stats.wins | 0) + 1;
          sv.daily = sv.daily || { date: today, matches: 0 };
          if (sv.daily.date !== today) sv.daily = { date: today, matches: 0 };
          sv.daily.matches = (sv.daily.matches | 0) + 1;
          localStorage.setItem('cc_save_v2', JSON.stringify(sv));
          // v10 · PVE 结算桥：把胜负写回外壳 cc_pve_run，由大厅侧结算（不参与内核胜负判定）
          try {
            const pveRaw = localStorage.getItem('cc_pve_run');
            if (pveRaw) {
              const run = JSON.parse(pveRaw);
              run.result = result ? 'win' : 'lose';
              run.endedAt = Date.now();
              localStorage.setItem('cc_pve_run', JSON.stringify(run));
            }
          } catch (e2) {}
        } catch (e) {}
      });
    }
  } catch (e) {}
  // 7) 牌局内 HUD：左上角牌堆/轮次/计时 + 己方学伴技能栏（仿一将成名牌局界面）
  try {
    startGameHud({ lib, game, get, ui, _status });
  } catch (e) {
    console.error('[校园杀] 牌局 HUD 启动失败', e);
  }
  console.log(`[校园杀] 校园化本体已生效: 术语${nTerm} 角色${nChar} 技能${nSkill} 描述${nDesc}`);
}

/* ===================== 牌局内 HUD（牌堆 / 轮次 / 计时 / 学伴技能） ===================== */
let __ccHudTimer = null;
/* ============================================================
   官方对齐规范 v2（像素实测版）· 牌桌 UI 注入样式
   基准画布 1428×660（2.16:1，上线按 2856×1320 等比翻倍）。
   内部一律 % / cqw / aspect-ratio 定位，不吃设备分辨率。
   ★仅表现层：不触及内核 DOM、事件/结算/GameEvent 时序、
   triggerEnter 冻结项、lib.translate 文本映射、tokens.css 配色值。
   ============================================================ */
export const TABLE_V2_CSS = String.raw`/*__V2_CSS_BEGIN__*/
/* ===== v12（卡面比例回归官方实拍，其余锁定 v11/v10）：
   ★官方实拍(2856×1320)逐像素量测：四张武将卡同尺寸 314×405px = 11.03%W × 30.68%H，宽:高 0.775；
     我方卡/左敌卡/右敌卡 top=23.1%H(与官方位一致)，顶卡 top=1.4%H、与其余三卡同宽同高；
     手牌 169×305px = 5.92%W × 23.1%H，宽:高 0.554（官方是"矮胖条"不是细长条），卡距 8px≈4.7%卡宽；
     座位号卡外正下方净空 17px(1.3%H)。v11 的 0.64 / v10 的 0.40 属误测，本轮按官方实拍改回。
   ===== v11：我方卡与其余三卡同尺寸、四条座位号统一净空、打出牌 0.88 去"+2"歧义、菜单回归右上角 =====
   ===== v10 比例 + 手牌归位 + 互动入口（v8/v7/v6 已达标项保留）：
   A 比例(v12 以官方实拍 2856×1320 为基准)：四卡同尺寸 高=min(14.2cqw,30.7dvh) 宽=高×0.775（11.0%W×30.7%H）；
     顶卡 top 1.4%、左/右敌卡 top 23.1%、我方卡 bottom 3.4%；手牌 宽:高 0.55、手牌区高 23dvh 贴底；
     中央打出牌 ratio 0.88(22/25)、高 12.5dvh、top 42%。
   B 手牌整行水平居中、贴死底边(留白 0~1%)；敌方区上移与手牌净空 ≥6% 舞台高；
     动作面板成组(按钮行→提示→进度条)，面板底→手牌顶 4%~7%。
   C 手牌左侧外侧"打气/送花"圆形钮(直径=手牌卡高 35%)，点击弹"选择目标"面板(空实现，不接内核)。
   D 武将卡三栏 20/60/20；立绘 object-position:top center 抬头露脸；势力字=卡高11%、名=8%；
     手牌四带 12/20/52/16；长牌名 clamp 缩字号占满卡宽 80% 内不换行。
   分区：A 0~32% / B 32~70% / C 70~100%；z-index 背景0<云纹1<敌友卡10<我方12<打出牌20<手牌30<互动36<动作面板40<弹窗100。 */
/* 舞台自适应（v6 保留）：铺满真实视口 100%×100dvh；safe-area 避让刘海/挖孔；内部 %/cqw/dvh */
/* v18 对局背景：换成 v5 校园化 bg_table（卷草+书卷+星轨同心纹，assets/v5/bg_table.jpg；--table-bg18 可覆盖）
   旧 v15 团龙纹章图 --table-bg15 保留作回退；中央纹样已生图压暗，叠层 α 由 --table-bg18-dim 控（默认 .44，≤30%）；
   保留高光暗角层与细纹叠层 */
.sgs-stage{position:relative;width:100%;height:100vh;height:100dvh;margin:0;box-sizing:border-box;
  padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);
  container-type:inline-size;background-color:#21120b;
  background-image:
    radial-gradient(120% 118% at 50% 46%,rgba(255,206,140,.10) 0%,rgba(20,12,7,.18) 48%,rgba(8,5,3,.66) 100%),
    linear-gradient(rgba(12,7,4,var(--table-bg18-dim,.44)),rgba(12,7,4,var(--table-bg18-dim,.44))),
    var(--table-bg18,var(--table-bg15,url("assets/v5/bg_table.jpg"))),
    radial-gradient(78% 78% at 50% 46%,#7a4d36 0%,#5f3a28 34%,#472a1c 60%,#311c12 82%,#21120b 100%);
  background-position:50% 46%,center,center,center;
  background-size:auto,auto,cover,auto;
  background-repeat:no-repeat;
  overflow:hidden;isolation:isolate;z-index:0}
/* 细木纹 + 做旧颗粒（纯 CSS 叠层，z0 在卡牌之下；v14 叠在生图背景上降对比到 .28） */
.sgs-stage::after{content:"";position:absolute;inset:0;z-index:0;pointer-events:none;opacity:.28;
  background:
    repeating-linear-gradient(92deg,rgba(255,224,180,.035) 0 1px,rgba(0,0,0,0) 1px 7px),
    repeating-linear-gradient(88deg,rgba(0,0,0,.10) 0 2px,rgba(0,0,0,0) 2px 13px),
    radial-gradient(60% 40% at 22% 18%,rgba(0,0,0,.22),transparent 70%),
    radial-gradient(56% 38% at 80% 84%,rgba(0,0,0,.22),transparent 72%)}

/* ===== 武将卡（v12 官方实拍比例）：高 = min(14.2cqw,30.7dvh)（基准 30.7% 屏高）；宽 = 高×0.775（11.0% 屏宽） ===== */
.sgs-card{position:absolute;width:var(--table-hero-w12,calc(min(14.2cqw,30.7dvh)*.775));
  height:var(--table-hero-h12,min(14.2cqw,30.7dvh));
  --ch:var(--table-hero-h12,min(14.2cqw,30.7dvh));
  transform:translateX(-50%);top:auto;
  border:2px solid #d9b25a;border-radius:9px;box-shadow:0 6px 14px rgba(0,0,0,.45);
  background:#241b14;overflow:visible;box-sizing:border-box;z-index:10}
/* 座位锚点（v12 官方实测）：顶卡 top 1.4%；左/右敌卡 top 23.1%（与官方位一致）；我方卡 bottom 锚定 */
.seat-top{left:50%;top:var(--table-seat-top12,1.4%);height:var(--table-hero-h12,min(14.2cqw,30.7dvh));
  --ch:var(--table-hero-h12,min(14.2cqw,30.7dvh))}
.seat-top-l{left:40%;top:var(--table-seat-top12,1.4%);height:var(--table-hero-h12,min(14.2cqw,30.7dvh))}
.seat-top-r{left:60%;top:var(--table-seat-top12,1.4%);height:var(--table-hero-h12,min(14.2cqw,30.7dvh))}
.seat-left{left:8.8%;top:var(--table-seat-side-top12,23.1%)}
/* 右列：右敌卡 top 23.1%（与左敌卡同基线）→ 净空 → 我方卡 bottom 3.4%（同为 30.7%H 满高卡） */
.seat-right{left:91.2%;top:var(--table-seat-side-top12,23.1%)}
.seat-self{left:91.2%;top:auto;bottom:var(--table-seat-self-b11,3.4%);
  height:var(--table-hero-h12,min(14.2cqw,30.7dvh));
  --ch:var(--table-hero-h12,min(14.2cqw,30.7dvh));transform:translateX(-50%)}
/* 左栏 20% 深色竖条（势力字/名/[牌数]） */
.sgs-card::before{content:"";position:absolute;left:0;top:0;bottom:0;width:var(--table-hero-rail-l10,20%);z-index:1;pointer-events:none;
  border-radius:7px 0 0 7px;border-right:1px solid rgba(247,215,116,.3);
  background:linear-gradient(180deg,rgba(26,16,8,.94) 0%,rgba(22,13,7,.84) 55%,rgba(28,18,9,.95) 100%)}
/* 中栏 60% 立绘：object-fit:cover 裁切不变形；object-position:top center 抬头露脸不裁头顶 */
.sgs-card .art{position:absolute;left:var(--table-hero-rail-l10,20%);top:0;width:calc(100% - var(--table-hero-rail-l10,20%) - var(--table-hero-rail-r10,20%));height:100%;
  object-fit:cover;object-position:50% 0%;border-radius:0;z-index:0}
/* 右栏 20% 深色竖条 + 顶底窄暗渐变压边 + 左栏/中栏分界线 */
.sgs-card::after{content:"";position:absolute;left:var(--table-hero-rail-l10,20%);right:0;top:0;bottom:0;z-index:1;pointer-events:none;
  border-radius:0 7px 7px 0;
  background:
    linear-gradient(180deg,rgba(0,0,0,.5) 0%,rgba(0,0,0,0) 12%,rgba(0,0,0,0) 85%,rgba(0,0,0,.58) 100%),
    linear-gradient(90deg,rgba(0,0,0,0) 0 calc(74.6% - .5px),rgba(247,215,116,.32) calc(74.6% - .5px) 75%,rgba(20,13,7,.88) 75% 100%)}
.sgs-card.dim .art{filter:saturate(.8) brightness(.92)}
/* 我方卡：同宽，红色高亮外框 2px + 极淡外发光（唯一发光卡） */
.sgs-card.self{border:2px solid #ff5a4d;z-index:12;
  box-shadow:0 0 0 1px rgba(255,80,60,.38),0 0 9px 1px rgba(255,70,50,.42)}

/* 左栏上部：势力字单字竖排，字高≈卡高 11%，半透明水印感 */
.sgs-card .faction{position:absolute;left:10%;top:4%;transform:translateX(-50%);writing-mode:vertical-rl;
  font-family:"STKaiti","KaiTi",serif;font-weight:900;font-size:calc(var(--ch)*.11);line-height:1;letter-spacing:1px;
  color:#f4e7c8;opacity:.82;text-shadow:1px 1px 2px rgba(0,0,0,.85),0 0 5px rgba(0,0,0,.5);z-index:3}
/* 左栏中部：武将名竖排小字，字高≈卡高 8%，与势力字上下错开不重叠 */
.sgs-card .name{position:absolute;left:10%;top:30%;transform:translateX(-50%);writing-mode:vertical-rl;text-orientation:upright;
  font-family:"STKaiti","KaiTi",serif;font-weight:800;font-size:calc(var(--ch)*.08);line-height:1.05;letter-spacing:1px;
  color:#f3e6c8;text-shadow:1px 1px 3px #000,0 0 4px #000;white-space:nowrap;z-index:3}
.sgs-card .name small{font-size:.72em;opacity:.9;letter-spacing:0}
/* 左栏底部：深色数字块白字（敌方=牌数；我方卡内不显示，手牌数只在卡外"整理手牌 5/4"） */
.sgs-card .hp{position:absolute;left:10%;bottom:3.5%;transform:translateX(-50%);width:15%;aspect-ratio:1;
  display:grid;place-items:center;box-sizing:border-box;background:rgba(18,12,8,.92);color:#fff;
  border:1px solid rgba(201,162,75,.8);border-radius:3px;font:800 calc(var(--ch)*.065)/1 "DIN Alternate",Arial,sans-serif;
  padding:0;z-index:3}
.sgs-card.self .hp{display:none}
/* 敌/友圆章：右栏顶部外沿半压卡缘（敌红/友绿） */
.sgs-card .role{position:absolute;right:-9%;top:-8%;width:22%;aspect-ratio:1;border-radius:50%;
  display:grid;place-items:center;font-family:"STKaiti","KaiTi",serif;font-weight:900;color:#fff;
  font-size:calc(var(--ch)*.075);border:2px solid #fff;box-shadow:0 2px 5px rgba(0,0,0,.45);z-index:4}
.sgs-card .role.enemy{background:#c23b2e}
.sgs-card .role.ally{background:#3f9d4f}
/* 上方卡贴顶：圆章略收避免被视口上缘切掉 */
.seat-top .role,.seat-top-l .role,.seat-top-r .role{top:1.5%}
/* 右栏：体力珠竖排一列，亮=满/暗=损，居中偏上 */
.sgs-card .orbs{position:absolute;right:0;width:var(--table-hero-rail-r10,20%);top:52%;transform:translateY(-50%);
  display:flex;flex-direction:column;align-items:center;gap:.28cqw;z-index:3}
.sgs-card .orb{width:.95cqw;height:1.2cqw;border-radius:50% 50% 50% 50% / 62% 62% 38% 38%;border:1px solid #0a5}
.sgs-card .orb.on{background:#37e06a;box-shadow:0 0 4px #37e06a}
.sgs-card .orb.off{background:#234;opacity:.55}
/* 座位号（一/二/三/四）：移出卡外，卡片正下方居中 */
.sgs-card .foot{position:absolute;left:50%;top:calc(100% + var(--table-foot-gap11,.34cqw));bottom:auto;transform:translateX(-50%);
  display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;
  padding:var(--seat-pad-v16,calc(var(--ch)*.001)) var(--seat-pad-h16,calc(var(--ch)*.0775));
  background:var(--seat-bg16,rgba(24,17,10,.92));border:1px solid var(--seat-line16,rgba(214,178,110,.9));
  border-radius:999px;text-align:center;font-family:"STKaiti","KaiTi",serif;font-weight:900;
  font-size:var(--seat-fs16,calc(var(--ch)*.08));line-height:1;letter-spacing:1px;
  color:var(--seat-fg16,#F5E7C4);text-shadow:none;white-space:nowrap;z-index:3}
/* 装备条（v10）：内嵌中栏底部，左右各留 20% 避开左右栏，完整不越卡缘、无多余 × */
.sgs-card .equip{position:absolute;left:20%;right:20%;bottom:3%;width:auto;max-width:none;box-sizing:border-box;
  text-align:center;font-size:calc(var(--ch)*.05);line-height:1.25;color:#ffe9b0;
  background:rgba(30,20,10,.86);border:1px solid rgba(217,178,90,.65);
  border-radius:3px;padding:1px 2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;z-index:2}

/* 我方技能标签（v7 固定槽位）：贴卡左侧外沿竖排 */
.sgs-card.self .sgs-skills{position:absolute;right:calc(100% + var(--table-self-label-gap11,1.2cqw));top:var(--table-self-skills-top14,42.2%);display:flex;flex-direction:column;gap:var(--table-self-skills-gap14,calc(var(--ch)*.065));align-items:flex-end;z-index:4;width:max-content}
.sgs-skills{position:absolute;display:flex;flex-direction:column;gap:.5cqw;align-items:flex-end;z-index:4;width:max-content}
.sgs-skill{padding:.32cqw .9cqw;border-radius:999px;font-weight:800;font-size:1.5cqw;white-space:nowrap}
.sgs-skill.main{background:#2fa64a;color:#fff}
.sgs-skill.trig{background:rgba(47,166,74,.15);color:#39c85f;border:1.5px solid #39c85f;font-size:var(--table-skill-trig-fs14,.98cqw);padding:var(--table-skill-trig-pad14,.12cqw .62cqw);line-height:1.1}
.sgs-skill.disabled{background:#666;color:#ddd;border:1.5px solid #888}
/* 整理手牌 + 手牌数：贴卡底外沿左侧 */
.sgs-card.self .sgs-handinfo{position:absolute;right:calc(100% + var(--table-self-label-gap11,1.2cqw));bottom:0;display:flex;gap:.4cqw;align-items:center;z-index:4;width:max-content}
.sgs-handinfo{position:absolute;display:flex;gap:6px;align-items:center;z-index:4}
.sgs-handinfo .sort{font-size:1.4cqw;color:#ffe9a8;background:rgba(60,42,20,.85);
  border:1px solid rgba(247,215,116,.4);border-radius:6px;padding:3px 9px}
.sgs-handinfo .cnt{font-size:1.4cqw;color:#fff;background:rgba(30,20,10,.85);
  border:1px solid rgba(247,215,116,.35);border-radius:6px;padding:3px 7px;font-weight:800}
.sgs-handinfo .cnt em{font-style:normal;color:#ff9a6a}

/* ===== 中央打出牌（v17）：与手牌同套卡面，ratio 0.88、按高度等比放大版；位于上方武将卡 foot 与动作面板之间 ===== */
.sgs-played{position:absolute;left:50%;top:var(--table-played-top17,39%);transform:translateX(-50%);
  height:var(--table-played-h17,18dvh);aspect-ratio:var(--table-played-ratio11,22 / 25);
  --cw:calc(var(--table-played-h17,18dvh)*.88);
  box-sizing:border-box;border:2px solid #d9b25a;border-radius:8px;overflow:visible;
  background:linear-gradient(180deg,#f6efdc 0%,var(--card-face,#efe4c8) 55%,#e8dbbc 100%);
  box-shadow:0 5px 14px rgba(0,0,0,.5),inset 0 0 0 1px rgba(255,246,214,.55);z-index:20}

/* ---- 卡面四带（v10：手牌 12/20/52/16；打出牌共用同一套字级系数 --cw） ---- */
.sgs-hand .card .rk,.sgs-played .rk{position:absolute;left:5%;top:1%;height:11.5%;display:flex;align-items:center;
  gap:calc(var(--cw)*.025);font-family:"DIN Alternate",Arial,sans-serif;font-weight:900;
  font-size:calc(var(--cw)*.235);line-height:1;color:#a5231c;z-index:2}
.sgs-hand .card .rk .suit,.sgs-played .rk .suit{font-style:normal;font-size:calc(var(--cw)*.19)}
.sgs-hand .card .rk.b,.sgs-played .rk.b,
.sgs-hand .card .rk .suit.b,.sgs-played .rk .suit.b{color:#1c1c1c}
/* 牌名条：卡宽 80% 内、不换行、超 4 字缩字号；底边 1px 细金线 */
.sgs-hand .card .face,.sgs-played .face{position:absolute;left:8%;right:8%;top:12.8%;height:19.8%;display:flex;
  align-items:center;justify-content:center;box-sizing:border-box;padding-bottom:1px;
  font-family:"STKaiti","KaiTi",serif;font-weight:900;font-size:calc(var(--cw)*.235);line-height:.95;
  color:#17110a;white-space:nowrap;overflow:hidden;border-bottom:1px solid var(--table-card-line,rgba(201,162,75,.78));z-index:2}
.sgs-hand .card .face.sm,.sgs-played .face.sm{font-size:calc(var(--cw)*.21)}
.sgs-hand .card .face.xs,.sgs-played .face.xs{font-size:calc(var(--cw)*.195)}
.sgs-hand .card .face.xs,.sgs-played .face.xs{font-size:calc(var(--cw)*.195)}
/* 增幅角标（v11 统一规则）：牌名左上角小角标只允许"×2"样式，禁止裸"+2" */
.sgs-hand .card .amp,.sgs-played .amp{position:absolute;left:5%;top:11.6%;z-index:3;box-sizing:border-box;
  padding:0 calc(var(--cw)*.05);border-radius:3px;background:#a5231c;color:#fff;
  font:800 calc(var(--cw)*.12)/1.35 "PingFang SC",sans-serif;white-space:nowrap;line-height:1.35}
/* 插画区（v13）：改用水墨插画真图（assets/card_art/ink_*.png，按 .pic[data-art] 取图），
   multiply 与米色卡面融合；未标 data-art 时回退旧「浅米晕染 + 属性符号」样式（兼容旧 DOM） */
.sgs-hand .card .pic,.sgs-played .pic{position:absolute;left:5%;right:5%;top:32.8%;height:51.5%;display:grid;
  place-items:center;overflow:hidden;border:0;border-radius:3px;z-index:1;
  background-color:#eadfbe;background-size:cover;background-position:50% 40%;background-repeat:no-repeat;
  background-blend-mode:multiply;box-shadow:inset 0 0 0 1px rgba(90,69,38,.30);
  background-image:radial-gradient(60% 55% at 32% 36%,rgba(92,70,38,.13),transparent 70%),
    radial-gradient(58% 50% at 70% 66%,rgba(92,70,38,.10),transparent 72%),
    linear-gradient(160deg,var(--card-art-a,#f3ecd8),var(--card-art-b,#e4d7b6))}
/* 六类牌插画映射（点/到/锦囊/装备/补/加练） */
.sgs-hand .card .pic[data-art],.sgs-played .pic[data-art]{background-image:var(--card-art-default,url("assets/card_art/ink_trick.png"))}
.sgs-hand .card .pic[data-art="atk"],.sgs-played .pic[data-art="atk"],
.sgs-hand .card .pic[data-art="attack"],.sgs-played .pic[data-art="attack"]{background-image:var(--card-art-atk,url("assets/card_art/ink_atk.png"))}
.sgs-hand .card .pic[data-art="dod"],.sgs-played .pic[data-art="dod"],
.sgs-hand .card .pic[data-art="dodge"],.sgs-played .pic[data-art="dodge"]{background-image:var(--card-art-dod,url("assets/card_art/ink_dod.png"))}
.sgs-hand .card .pic[data-art="trick"],.sgs-played .pic[data-art="trick"]{background-image:var(--card-art-trick,url("assets/card_art/ink_trick.png"))}
.sgs-hand .card .pic[data-art="tool"],.sgs-played .pic[data-art="tool"],
.sgs-hand .card .pic[data-art="horse"],.sgs-played .pic[data-art="horse"]{background-image:var(--card-art-horse,url("assets/card_art/ink_horse.png"))}
.sgs-hand .card .pic[data-art="heal"],.sgs-played .pic[data-art="heal"],
.sgs-hand .card .pic[data-art="supply"],.sgs-played .pic[data-art="supply"]{background-image:var(--card-art-heal,url("assets/card_art/ink_heal.png"))}
.sgs-hand .card .pic[data-art="wine"],.sgs-played .pic[data-art="wine"],
.sgs-hand .card .pic[data-art="boost"],.sgs-played .pic[data-art="boost"]{background-image:var(--card-art-wine,url("assets/card_art/ink_wine.png"))}
.sgs-played .pic[data-art]{background-position:50% 32%}
.sgs-hand .card .pic[data-art] .sym,.sgs-played .pic[data-art] .sym,
.sgs-hand .card .pic[data-art] i,.sgs-played .pic[data-art] i{display:none}
.sgs-hand .card .pic[data-art]::before,.sgs-played .pic[data-art]::before{content:"";position:absolute;inset:0;pointer-events:none;
  background:linear-gradient(180deg,rgba(46,30,14,.22) 0%,rgba(46,30,14,0) 22%,rgba(46,30,14,0) 74%,rgba(46,30,14,.20) 100%);
  -webkit-mask-image:none;mask-image:none}
.sgs-hand .card .pic::before,.sgs-played .pic::before{content:"";position:absolute;inset:0;pointer-events:none;
  background:
    radial-gradient(ellipse 42% 32% at 32% 40%,rgba(58,42,20,.11),transparent 70%),
    radial-gradient(ellipse 46% 36% at 72% 62%,rgba(58,42,20,.085),transparent 74%),
    repeating-radial-gradient(circle at 30% 40%,rgba(58,42,20,.055) 0 2px,transparent 2px 9px);
  -webkit-mask-image:radial-gradient(ellipse at 50% 50%,#000 40%,transparent 94%);
  mask-image:radial-gradient(ellipse at 50% 50%,#000 40%,transparent 94%)}
.sgs-hand .card .pic .sym,.sgs-played .pic .sym{position:relative;width:56%;height:56%;display:block;z-index:1;
  color:#3a2a12;opacity:var(--table-card-ink-opacity,.22);fill:none;stroke:currentColor;
  stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.sgs-hand .card .pic i,.sgs-played .pic i{position:relative;font-style:normal;font-size:calc(var(--cw)*.42);
  line-height:1;color:#3a2a12;opacity:var(--table-card-ink-opacity,.22);z-index:1}
/* 左下类型角标条（16% 带内）：窄胶囊，内边距≈0.3cqw，文字与边框留足字距 */
.sgs-hand .card .typ,.sgs-played .typ{position:absolute;left:6%;bottom:1.5%;height:14%;display:inline-flex;
  align-items:center;box-sizing:border-box;padding:0 calc(var(--cw)*.055);white-space:nowrap;z-index:2;
  font-family:"PingFang SC",sans-serif;font-weight:800;font-size:calc(var(--cw)*.15);line-height:1;
  color:#3a2a12;background:rgba(190,160,100,.55);border:1px solid rgba(90,69,38,.45);border-radius:999px}
/* 底部细金描边收口 */
.sgs-hand .card::after,.sgs-played::after{content:"";position:absolute;left:0;right:0;bottom:0;height:2px;z-index:3;
  background:linear-gradient(90deg,rgba(201,162,75,.15),rgba(201,162,75,.95),rgba(201,162,75,.15))}
.sgs-played::after{left:4%;right:4%}
/* v10 打出牌为 7:8 矮卡：四带按 15/22/43/15 重新分配，避免 12% 点数带装不下字导致点数压牌名 */
.sgs-played{--ph:var(--table-played-h17,18dvh)}
.sgs-played .rk{top:1.2%;height:17%;font-size:calc(var(--ph)*.17);gap:calc(var(--ph)*.03);letter-spacing:0}
.sgs-played .rk .suit{font-size:calc(var(--ph)*.135);font-family:"DejaVu Sans","Segoe UI Symbol",Arial,sans-serif}
.sgs-played .face{top:18.6%;height:21%;font-size:calc(var(--ph)*.2)}
.sgs-played .face.sm{font-size:calc(var(--ph)*.18)}
.sgs-played .face.xs{font-size:calc(var(--ph)*.165)}
.sgs-played .pic{top:41%;height:42%}
.sgs-played .pic .sym{width:48%;height:48%}
.sgs-played .typ{bottom:1.4%;height:14.5%;font-size:calc(var(--ph)*.13);padding:0 calc(var(--ph)*.035)}
/* 来源小字：附在打出牌卡下，不另占行、不与阶段提示并列 */
.sgs-played .src{position:absolute;left:50%;top:calc(100% + var(--played-src-gap17,.5cqw));transform:translateX(-50%);
  font-family:"PingFang SC",sans-serif;font-weight:700;font-size:clamp(9px,1.0cqw,16px);line-height:1.1;
  color:#ffe9b0;text-shadow:1px 1px 3px #000;white-space:nowrap;z-index:21}

/* ===== 动作面板（v7，v17 下移让位）：[按钮行]→[阶段提示]→[进度条] 同组 flex 纵向居中；底→手牌顶 2.9%（v17 为更大的打出牌腾高度） ===== */
.sgs-action-panel{position:absolute;left:50%;
  bottom:calc(var(--table-hand-h10,23dvh) + var(--table-hand-bottom10,.5%) + var(--table-panel-gap17,2.9%));
  transform:translateX(-50%);display:flex;flex-direction:column;align-items:stretch;width:max-content;max-width:92%;z-index:40}
/* 按钮行：牌匾式六边形（无椭圆外框） */
.sgs-btns{position:static;display:flex;align-items:center;justify-content:center;gap:1.8cqw;width:100%}
.sgs-btn{min-width:11.5cqw;padding:.5cqw 2.4cqw;box-sizing:content-box;text-align:center;font-weight:800;
  font-size:clamp(11px,1.75cqw,30px);line-height:1.1;
  color:#fff3d6;text-shadow:0 1px 2px rgba(0,0,0,.55);white-space:nowrap;cursor:pointer;
  background:linear-gradient(180deg,var(--table-btn-top,#7a5226) 0%,var(--table-btn-bot,#4a2d12) 100%);
  border:0;border-radius:0;box-shadow:inset 0 0 0 1px var(--table-btn-line,#f7d774),inset 0 1px 0 rgba(255,235,170,.3);
  clip-path:polygon(5% 0,95% 0,100% 50%,95% 100%,5% 100%,0 50%)}
.sgs-btn.cancel{background:linear-gradient(180deg,#6b5535 0%,#42331d 100%);color:#f1e4c4}
.sgs-btn:hover,.sgs-btn.on{filter:brightness(1.16);box-shadow:inset 0 0 0 1.5px #ffe9a8,inset 0 1px 0 rgba(255,235,170,.45)}
/* 阶段提示（唯一一条）+ 进度条：紧贴按钮行下沿；进度条与按钮行左右严格对齐、全圆角、高 .45cqw */
.sgs-hint{position:static;display:flex;flex-direction:column;align-items:center;margin-top:.16cqw;
  color:#ffe9b0;font-weight:800;font-size:clamp(11px,min(1.4cqw,3.2vh),26px);line-height:1.1;
  text-shadow:1px 1px 3px #000;white-space:nowrap}
.sgs-hint .txt{display:block;text-align:center}
.sgs-hint .bar{margin:.16cqw 0 0;width:100%;height:max(4px,var(--table-bar-h,.45cqw));box-sizing:border-box;
  border-radius:999px;background:rgba(20,12,6,.75);border:1px solid rgba(201,162,75,.55);overflow:hidden}
.sgs-hint .bar i{display:block;height:100%;width:70%;background:linear-gradient(90deg,#b07a32,#e0b55a)}

/* ===== C区：手牌行（v13 官方实测锚点）：左缘 10.1%W 起排（官方首卡 x=289/2856），不再居中；其余沿用 v12 ===== */
.sgs-hand{position:absolute;left:var(--table-hand-left13,10.1%);bottom:var(--table-hand-bottom10,max(.5%,env(safe-area-inset-bottom,0px)));
  transform:none;display:flex;align-items:flex-end;justify-content:flex-start;
  height:var(--table-hand-h10,23dvh);width:max-content;max-width:var(--table-hand-maxw13,72%);z-index:30}
.sgs-hand .card{height:100%;width:auto;aspect-ratio:var(--table-hand-ratio12,11 / 20);position:relative;flex:0 0 auto;
  margin-left:var(--table-hand-gap12,.3cqw);--cw:calc(var(--table-hand-h10,23dvh)*.5);box-sizing:border-box;
  border:1.5px solid #5a4526;border-radius:6px;overflow:hidden;
  background:linear-gradient(180deg,#f6efdc 0%,var(--card-face,#efe4c8) 55%,#e8dbbc 100%);
  box-shadow:0 2px 6px rgba(0,0,0,.45),inset 0 0 0 1px rgba(255,246,214,.55)}
.sgs-hand .card:first-child{margin-left:0}
.sgs-hand .card.sel{transform:translateY(-11%);border-color:#ffcf4d;box-shadow:0 0 12px #ffcf4d,inset 0 0 0 1px rgba(255,240,190,.8)}

/* ===== 互动/送花入口（v10 新增）：手牌行左侧外侧 · 垂直居中于手牌行 · 直径=手牌卡高35% ===== */
.sgs-interact{position:absolute;right:calc(100% + 1.2cqw);top:50%;transform:translateY(-50%);
  width:calc(var(--table-hand-h10,23dvh)*.35);height:calc(var(--table-hand-h10,23dvh)*.35);aspect-ratio:1;border-radius:50%;
  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;box-sizing:border-box;padding:0;
  background:radial-gradient(circle at 38% 28%,rgba(88,64,36,.94),rgba(34,22,11,.94));
  border:1.5px solid rgba(247,215,116,.68);box-shadow:0 3px 8px rgba(0,0,0,.42),inset 0 0 0 1px rgba(0,0,0,.28);
  color:#ffe9a8;cursor:pointer;z-index:36;-webkit-tap-highlight-color:transparent;
  font:800 calc(var(--table-hand-h10,23dvh)*.075)/1 "PingFang SC",sans-serif;letter-spacing:1px}
.sgs-interact svg{width:44%;height:44%;display:block;fill:none;stroke:currentColor;stroke-width:1.7;
  stroke-linecap:round;stroke-linejoin:round}
.sgs-interact:hover,.sgs-interact.on{filter:brightness(1.16);box-shadow:0 0 0 1.5px rgba(255,233,168,.82),0 3px 10px rgba(0,0,0,.45)}
/* 选择目标面板（空实现：仅显示层，不接内核事件） */
.sgs-interact-mask{position:fixed;inset:0;z-index:101;display:none;background:rgba(10,7,4,.35)}
.sgs-interact-mask.on{display:block}
.sgs-interact-pop{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:102;display:none;
  min-width:min(320px,56vw);box-sizing:border-box;padding:14px 16px 12px;border-radius:14px;
  background:linear-gradient(180deg,rgba(46,31,15,.98),rgba(24,15,7,.98));
  border:1.5px solid rgba(247,215,116,.65);box-shadow:0 10px 30px rgba(0,0,0,.55);color:#ffe9a8}
.sgs-interact-pop.on{display:block}
.sgs-interact-pop h5{margin:0 0 10px;font:800 1.5cqw/1.2 "PingFang SC",sans-serif;letter-spacing:2px;text-align:center;color:#fff3cf}
.sgs-interact-pop .targets{display:flex;flex-direction:column;gap:8px}
.sgs-interact-pop .tgt{display:flex;align-items:center;justify-content:center;gap:8px;padding:8px 12px;border-radius:9px;
  background:rgba(247,215,116,.08);border:1px solid rgba(247,215,116,.35);color:#ffe9b0;cursor:pointer;
  font:700 1.25cqw/1.2 "PingFang SC",sans-serif}
.sgs-interact-pop .tgt:hover{background:rgba(247,215,116,.2)}
.sgs-interact-pop .tgt small{opacity:.75;font-size:.85em}
.sgs-interact-pop .tip{margin-top:9px;text-align:center;font:600 1cqw/1.2 "PingFang SC",sans-serif;color:#c9b27e}
/* 空实现飘字/轻提示 */
.sgs-interact-float{position:fixed;z-index:103;pointer-events:none;font:800 1.25cqw/1 "PingFang SC",sans-serif;
  color:#ffe9a8;text-shadow:1px 1px 3px #000;white-space:nowrap;opacity:0;transform:translate(-50%,0);
  transition:opacity .25s,transform 1.1s ease-out}
.sgs-interact-float.on{opacity:1;transform:translate(-50%,-70%)}
.sgs-interact-toast{position:fixed;left:50%;bottom:16%;transform:translateX(-50%);z-index:104;display:none;
  padding:7px 18px;border-radius:999px;background:rgba(22,14,7,.92);border:1px solid rgba(247,215,116,.5);
  color:#ffe9a8;font:700 1.15cqw/1.2 "PingFang SC",sans-serif;letter-spacing:1px;white-space:nowrap}
.sgs-interact-toast.on{display:block}

/* ===== A区 HUD（v10 略紧凑，为左上卡腾出纵向空间；内容/位置不变） ===== */
.hud-tl{position:absolute;left:1.5%;top:2%;z-index:40}
.hud-tl .box{background:rgba(28,20,12,.8);border:1px solid rgba(247,215,116,.22);
  border-radius:11px;padding:5px 9px 6px;color:#fff3cf;line-height:1.35;min-width:88px;
  box-shadow:0 2px 8px rgba(0,0,0,.35)}
.hud-tl .box .r{font-family:"PingFang SC",sans-serif;font-weight:800;font-size:clamp(12px,1.85cqw,30px);line-height:1.22}
.hud-tl .box .t{font-family:"DIN Alternate",sans-serif;font-weight:700;font-size:clamp(12px,1.55cqw,26px);line-height:1.18;color:#ffe9a8}
.hud-tl .box .d{display:flex;align-items:center;gap:.35cqw;margin-top:1px;
  font-family:"PingFang SC",sans-serif;font-weight:700;font-size:clamp(11px,1.25cqw,21px);line-height:1.25;color:#e8d49a}
.hud-tl .box .d::before{content:"";display:inline-block;width:.85cqw;height:1.05cqw;flex:0 0 auto;
  border:1px solid #e8d49a;border-radius:1px;
  background:linear-gradient(135deg,#e8d49a 0 46%,transparent 46% 54%,rgba(232,212,154,.35) 54% 100%)}
.hud-tl .box .o{font:700 1.2cqw/1.25 "PingFang SC",sans-serif;color:#cfc19c}
.hud-tr{position:absolute;right:var(--table-menu-right12,1.5%);top:1.6%;display:flex;align-items:center;z-index:40}
.hud-tr .menu{width:7cqw;height:5cqw;border-radius:8px;background:rgba(24,16,8,.74);
  border:1px solid rgba(247,215,116,.3);display:flex;flex-direction:column;align-items:center;
  justify-content:center;gap:3px}
.hud-tr .menu i{display:block;width:2.6cqw;height:2px;border-radius:2px;background:#e8d49a}
.hud-tr .menu span{font:800 1.2cqw/1 "PingFang SC",sans-serif;color:#ffe9a8}
/* 弹层预留层级：100（常驻元素不得高于此；互动按钮 36 低于弹窗） */
.sgs-modal{position:absolute;inset:0;z-index:100;display:none}
/*__V2_CSS_END__*/`;

/* 座位锚点（卡中心%，占画布宽/高）—— v3 分区防重叠规范 */
export const V2_SEATS = Object.freeze({
  top:    Object.freeze({ left: 50, top: 15 }),
  'top-l':Object.freeze({ left: 40, top: 15 }),
  'top-r':Object.freeze({ left: 60, top: 15 }),
  left:   Object.freeze({ left:  9, top: 45 }),
  right:  Object.freeze({ left: 91, top: 45 }),
  self:   Object.freeze({ left: 90, top: 86 })
});

/* 座位布局计算：按玩家数给出座位序列；topPair=true 时上方并排双敌（等间距+居中） */
export function computeV2Seats(count, topPair) {
  const n = Math.max(1, Math.min(6, count | 0));
  const seq = topPair
    ? ['self', 'left', 'top-l', 'top-r', 'right', 'top']
    : ['self', 'top', 'left', 'right', 'top-l', 'top-r'];
  return seq.slice(0, n);
}

/* 把座位锚点应用到容器内 .sgs-card（只写内联定位，不动内核元素/事件） */
export function applyV2Seats(root, seats) {
  if (!root || typeof document === 'undefined') return;
  const cards = root.querySelectorAll('.sgs-card');
  cards.forEach((card, i) => {
    const key = seats && seats[i] ? seats[i] : 'top';
    const a = V2_SEATS[key] || V2_SEATS.top;
    card.style.left = a.left + '%';
    card.style.top = a.top + '%';
  });
}

/* 注入 v2 牌桌样式（独立 style 元素，不动 cc-hud-style） */
function injectTableV2Style() {
  if (typeof document === 'undefined' || document.getElementById('cc-table-v2-style')) return;
  const el = document.createElement('style');
  el.id = 'cc-table-v2-style';
  el.textContent = TABLE_V2_CSS;
  document.head.appendChild(el);
}

function injectHudStyle() {
  if (typeof document === 'undefined' || document.getElementById('cc-hud-style')) return;
  const css = `
  /* 牌局 HUD：布局变量与 layout/long2/layout.css 保持一致（v1.0.22 字号阶梯：aux≥22 / 正文按钮≥26 / 可点区≥56） */
  #cc-hud{position:fixed;left:12px;top:10px;z-index:99990;display:none;align-items:center;gap:12px;height:56px;
    box-sizing:border-box;padding:0 20px;border-radius:999px;background:rgba(24,15,7,.78);
    border:1px solid rgba(247,215,116,.5);color:#ffe9a8;backdrop-filter:blur(4px);
    font:700 22px/1.1 "PingFang SC","Microsoft YaHei",sans-serif;pointer-events:none;
    box-shadow:0 3px 12px rgba(0,0,0,.38);}
  #cc-hud.on{display:flex;}
  #cc-hud b{font:900 26px/1 "DIN Alternate","PingFang SC",sans-serif;color:#fff3cf;margin-left:5px;}
  #cc-hud .sep{width:1px;height:26px;background:rgba(247,215,116,.32);}
  #cc-hud .tm{font:900 26px/1 "DIN Alternate","PingFang SC",sans-serif;color:#ffe9a8;letter-spacing:1px;}
  #cc-hud .tm.warn{color:#ff9a7a;}
  /* 右上角菜单（一将成名式：右上圆形图标 + 菜单） */
  #cc-go-lobby{position:fixed;right:12px;top:10px;z-index:99999;display:flex;align-items:center;gap:8px;height:56px;
    box-sizing:border-box;padding:0 20px 0 16px;border-radius:999px;background:rgba(24,15,7,.82);
    color:#ffe9a8;font:800 22px/1 "PingFang SC","Microsoft YaHei",sans-serif;border:1px solid rgba(247,215,116,.55);
    box-shadow:0 3px 12px rgba(0,0,0,.4);cursor:pointer;user-select:none;-webkit-tap-highlight-color:transparent;}
  #cc-go-lobby .ico{font-size:24px;line-height:1;color:#f7d774;}
  #cc-go-lobby:active{background:rgba(247,215,116,.22);}
  /* 学伴技能：紧凑药丸形，竖向叠在己方武将卡左下侧，绝不压住武将卡
     --cc-card-w 由 syncHudVars() 每帧实测（innerWidth - 己方卡左缘），无实测值时兜底 190px */
  #cc-skillbar{position:fixed;right:calc(var(--cc-card-w, 190px) + 22px);bottom:48px;z-index:99989;display:none;
    flex-direction:column-reverse;align-items:flex-end;gap:8px;pointer-events:none;}
  #cc-skillbar.on{display:flex;}
  .cc-skillchip{position:relative;display:block;pointer-events:auto;min-width:88px;box-sizing:border-box;height:56px;
    text-align:center;padding:0 18px;border-radius:12px;border:1px solid rgba(247,215,116,.6);
    background:linear-gradient(180deg,rgba(58,39,16,.95),rgba(24,15,7,.95));color:#ffe9a8;
    font:800 22px/54px "PingFang SC","Microsoft YaHei",sans-serif;cursor:pointer;white-space:nowrap;
    box-shadow:0 3px 9px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,235,180,.12);}
  .cc-skillchip:active{background:rgba(247,215,116,.25);}
  .cc-skillchip small{display:none;}
  /* 整理手牌 + 手牌数/上限：与武将卡底部齐平，贴在卡片左下侧 */
  #cc-handbar{position:fixed;right:calc(var(--cc-card-w, 190px) + 22px);bottom:10px;z-index:99989;display:none;
    align-items:center;gap:8px;height:56px;pointer-events:none;}
  #cc-handbar.on{display:flex;}
  #cc-handbar .cc-sortbtn{position:relative;pointer-events:auto;cursor:pointer;user-select:none;height:56px;
    box-sizing:border-box;padding:0 18px;border-radius:12px;border:1px solid rgba(247,215,116,.6);
    background:linear-gradient(180deg,rgba(58,39,16,.95),rgba(24,15,7,.95));color:#ffe9a8;
    font:800 22px/54px "PingFang SC","Microsoft YaHei",sans-serif;white-space:nowrap;
    box-shadow:0 3px 9px rgba(0,0,0,.45);}
  #cc-handbar .cc-sortbtn:active{background:rgba(247,215,116,.25);}
  #cc-handbar .cc-handnum{height:56px;box-sizing:border-box;min-width:56px;text-align:center;padding:0 12px;border-radius:12px;
    background:rgba(24,15,7,.86);border:1px solid rgba(247,215,116,.45);color:#ffe9a8;
    font:900 24px/54px "DIN Alternate","PingFang SC",sans-serif;letter-spacing:.5px;}
  #cc-handbar .cc-handnum.over{color:#ff8f70;border-color:rgba(255,120,90,.8);}
  #cc-skilltip{position:fixed;right:calc(var(--cc-card-w, 190px) + 22px);bottom:130px;max-width:min(360px,52vw);z-index:99991;display:none;
    box-sizing:border-box;padding:14px 18px;border-radius:12px;background:rgba(18,12,6,.97);border:1.5px solid rgba(247,215,116,.78);
    color:#f6ecd2;font:500 22px/1.6 "PingFang SC","Microsoft YaHei",sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.5);}
  #cc-skilltip.on{display:block;}
  #cc-skilltip b{display:block;color:#ffe9a8;font-size:26px;margin-bottom:5px;letter-spacing:1px;}
  #cc-menu-pop{position:fixed;right:12px;top:78px;z-index:100000;display:none;flex-direction:column;gap:8px;
    padding:12px;border-radius:12px;background:rgba(20,13,6,.97);border:1px solid rgba(247,215,116,.6);
    box-shadow:0 8px 24px rgba(0,0,0,.55);}
  #cc-menu-pop.on{display:flex;}
  #cc-menu-pop button{background:rgba(247,215,116,.10);border:1px solid rgba(247,215,116,.35);color:#ffe9a8;
    font:700 22px/1.2 "PingFang SC","Microsoft YaHei",sans-serif;padding:16px 22px;border-radius:10px;min-width:180px;min-height:56px;cursor:pointer;}
  #cc-menu-pop button:active{background:rgba(247,215,116,.25);}
  /* 出牌阶段倒计时条（对照一将成名：按钮下方细进度条 + 文案，15 秒，每次出牌/操作刷新） */
  #cc-turnbar{position:fixed;left:50%;bottom:calc(var(--cc-hand-h, 196px) + 12px);transform:translateX(-50%);
    width:min(56vw,560px);height:34px;z-index:99988;display:none;pointer-events:none;}
  #cc-turnbar.on{display:block;}
  #cc-turnbar .lbl{position:absolute;left:0;right:0;top:0;height:26px;display:flex;align-items:center;justify-content:center;gap:10px;
    font:800 22px/26px "PingFang SC","Microsoft YaHei",sans-serif;color:#fff3cf;letter-spacing:1px;
    text-shadow:0 1px 3px rgba(0,0,0,.85),0 0 6px rgba(0,0,0,.6);white-space:nowrap;}
  #cc-turnbar .lbl em{font-style:normal;font:900 22px/26px "DIN Alternate","PingFang SC",sans-serif;color:#ffe9a8;min-width:30px;text-align:right;}
  #cc-turnbar .track{position:absolute;left:0;right:0;bottom:0;height:8px;box-sizing:border-box;border-radius:4px;background:rgba(24,15,7,.62);
    border:1px solid rgba(247,215,116,.38);overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,.4);}
  #cc-turnbar .fill{position:absolute;left:0;top:0;bottom:0;width:100%;border-radius:4px;
    background:linear-gradient(90deg,#c8931f 0%,#f7d774 55%,#fff0b8 100%);transition:width .16s linear;}
  #cc-turnbar .fill.low{background:linear-gradient(90deg,#a8321f 0%,#e85a35 60%,#ffb199 100%);}
  `;
  const el = document.createElement('style');
  el.id = 'cc-hud-style';
  el.textContent = css;
  document.head.appendChild(el);
  // 官方对齐规范 v2 牌桌样式：同一注入链，独立 style 元素，不覆盖既有 HUD 样式
  try { injectTableV2Style(); } catch (e) { console.error('[校园杀] v2 牌桌样式注入失败', e); }
  try { autoInstallTableInteract(); } catch (e) { console.error('[校园杀] 互动入口安装失败', e); }
}

/* 牌局内角色卡统一改用「原画层」（带完整场景背景），立绘层继续用于选将/大厅/卡面 */
function applySceneArt() {
  if (typeof document === 'undefined') return;
  let nodes;
  try { nodes = document.querySelectorAll('#arena > .player > .avatar'); } catch (e) { return; }
  for (const av of nodes) {
    const raw = av.style.backgroundImage || '';
    if (!raw || raw.indexOf('char_scene') !== -1) continue;
    const m = raw.match(/char_lizhi\/(cc_[^"'()]+\.(?:jpg|jpeg|png))/i);
    if (!m) continue;
    av.style.backgroundImage = 'url("assets/char_scene/' + m[1] + '")';
    av.style.backgroundSize = 'cover';
    av.style.backgroundPosition = '50% 20%';
    av.style.backgroundRepeat = 'no-repeat';
  }
}

/* 手牌紧挨排布（对照一将成名）：内核 updatehl 用 112px 间距 translateX 排牌，牌宽 97px 会露出 15px 空隙；
   此处只重排视觉 transform（与内核 _transform 同步），不改任何牌序/牌数/选牌逻辑 */
function applyHandLayout() {
  if (typeof document === 'undefined') return;
  let wrap;
  try { wrap = document.querySelector('#handcards1 .handcards'); } catch (e) { return; }
  if (!wrap) return;
  const cards = [];
  for (const el of wrap.children) {
    if (el && el.classList && el.classList.contains('card') && !el.classList.contains('removing')) cards.push(el);
  }
  if (!cards.length) return;
  const cw = cards[0].offsetWidth || 97;
  const pitch = Math.max(40, Math.round(cw * 0.82));
  for (let i = 0; i < cards.length; i++) {
    const c = cards[i];
    const base = 'translateX(' + (i * pitch) + 'px)';
    const want = base + (c.classList.contains('selected') ? ' translateY(-22px)' : '');
    if (c.style.transform !== want) c.style.transform = want;
    if (c._transform !== base) c._transform = base;
  }
  const w = (pitch * (cards.length - 1) + cw) + 'px';
  if (wrap.style.width !== w) wrap.style.width = w;
}

function ccEsc(v) {
  return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/* 把技能长描述提炼成「效果小格子」：按句号/分号拆句，去掉“当你/你可以/进行/之后”等赘词，每格 <= 20 字，最多 3 格 */
function summarizeSkillText(raw) {
  let t = String(raw || '').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  if (!t) return [];
  t = t.replace(/^(锁定技|限定技|觉醒技|主公技)[，,。；;]?/, '').trim();
  const parts = t.split(/[。；;！!？?\n]+/).map((x) => x.replace(/^[，,、\s]+/, '').trim()).filter(Boolean);
  const out = [];
  for (let p of parts) {
    p = p.replace(/^(当你|当|若你|若|你可以|你|然后|则|此外|你可以将)/, '');
    p = p.replace(/你可以/g, '可').replace(/进行/g, '').replace(/那么/g, '则').replace(/如果/g, '若')
      .replace(/之后/g, '后').replace(/的情况下/g, '').replace(/的时候/g, '时');
    p = p.replace(/^[，,、\s]+/, '').replace(/[，,]+$/, '');
    if (!p) continue;
    if (p.length > 22) {
      const sub = p.split(/[，,]/).map((x) => x.trim()).filter(Boolean);
      if (sub.length > 1) {
        for (const x of sub) {
          out.push(x.length > 20 ? x.slice(0, 19) + '…' : x);
          if (out.length >= 3) break;
        }
      } else {
        out.push(p.slice(0, 20) + '…');
      }
    } else {
      out.push(p);
    }
    if (out.length >= 3) break;
  }
  return out.filter((x, i) => out.indexOf(x) === i).slice(0, 3);
}

/* 技能询问/选项弹窗：把内核 prompt2 长描述换成紧凑的效果格子（不改内核文案数据，只改弹窗里的呈现） */
function enhanceGameDialog(dlg) {
  try {
    const content = dlg.querySelector('.content-container > .content') || dlg.querySelector('.content');
    if (!content) return;
    const caps = [...content.children].filter((el) => el && el.classList && el.classList.contains('caption'));
    const firstCap = caps[0] || null;
    const textEl = content.querySelector('.text');
    const capText = firstCap ? (firstCap.textContent || '').replace(/\s+/g, ' ').trim() : '';
    const textText = textEl ? (textEl.textContent || '').replace(/\s+/g, ' ').trim() : '';
    const mSkill = capText.match(/发动【(.+?)】/);
    const isSkill = !!mSkill && textText.length > 12;
    const isChoice = !isSkill && /请选择|选择一项|选择一张|选择一名/.test(capText) && textText.length > 14;
    if (!isSkill && !isChoice) return;
    const key = capText + '||' + textText;
    if (dlg.dataset.ccKey === key) return;
    dlg.dataset.ccKey = key;
    content.querySelectorAll('.cc-skill-head,.cc-skill-chips').forEach((n) => n.remove());
    content.querySelectorAll('.cc-hide-cap,.cc-hide-text').forEach((n) => n.classList.remove('cc-hide-cap', 'cc-hide-text'));
    dlg.classList.add('cc-compact-dialog');
    if (isSkill) dlg.classList.add('cc-skill-dialog');
    if (textEl) {
      textEl.classList.add('cc-hide-text');
      if (textEl.parentElement && textEl.parentElement !== content && textEl.parentElement.classList.contains('caption')) {
        textEl.parentElement.classList.add('cc-hide-cap');
      }
    }
    const chips = summarizeSkillText(textText);
    let head = null;
    if (isSkill) {
      if (firstCap) firstCap.classList.add('cc-hide-cap');
      const tgtRaw = (capText.match(/是否对(.+?)发动/) || [])[1] || '';
      const tgt = tgtRaw.length > 12 ? tgtRaw.slice(0, 12) + '…' : tgtRaw;
      head = document.createElement('div');
      head.className = 'cc-skill-head';
      head.innerHTML = '<span class="sk">发动【<b>' + ccEsc(mSkill[1]) + '</b>】</span>' +
        '<span class="sub">' + (tgt ? ('目标：' + ccEsc(tgt)) : '是否发动') + '</span>';
      content.insertBefore(head, content.firstChild);
    }
    if (chips.length) {
      const wrap = document.createElement('div');
      wrap.className = 'cc-skill-chips';
      wrap.innerHTML = chips.map((c, i) => '<span class="cc-skill-chip">' +
        (chips.length > 1 ? '<i>' + (i + 1) + '</i>' : '') + ccEsc(c) + '</span>').join('');
      if (head && head.parentNode === content) content.insertBefore(wrap, head.nextSibling);
      else content.appendChild(wrap);
    }
  } catch (e) {}
}

/* 弹窗出现时：把紧凑弹窗放到手牌上方（不挡顶部对手卡），并把 #control 控件组排到弹窗正下方 */
function positionGameControls() {
  if (typeof document === 'undefined') return;
  const arena = document.getElementById('arena');
  const control = document.getElementById('control');
  if (!arena || !control) return;
  let dlg = null;
  try {
    dlg = [...arena.children].find((el) => el && el.classList && el.classList.contains('dialog') &&
      !el.classList.contains('fullheight') && !el.classList.contains('fullwidth') &&
      !el.classList.contains('menu-buttons') && getComputedStyle(el).display !== 'none');
  } catch (e) { dlg = null; }
  const ctrls = [...control.querySelectorAll('.control')];
  if (dlg) {
    // 无卡牌/按钮的纯文字弹窗（技能询问、请选择一项发动…）→ 紧凑贴手牌样式
    let hasBtns = false;
    try { hasBtns = !!dlg.querySelector('.buttons .button, .buttons .card, .buttons .player') || !!(dlg.buttons && dlg.buttons.length); } catch (e3) {}
    if (!hasBtns) {
      dlg.classList.add('cc-compact-dialog');
      enhanceGameDialog(dlg);
    }
    const r = dlg.getBoundingClientRect();
    const ar = arena.getBoundingClientRect();
    // 小视口下内核会给 #window 做整体缩放（zoom/transform），屏幕像素与 #control 的 CSS 像素不同：
    // 用 arena 的显示宽度 / 布局宽度换回本地坐标，保证弹窗按钮在任何分辨率都正好贴在弹窗下沿
    const scale = (ar.width && arena.offsetWidth) ? (ar.width / arena.offsetWidth) : 1;
    const toLocalY = (y) => (y - ar.top) / (scale || 1);
    const hand = document.getElementById('handcards1');
    const handTop = hand ? toLocalY(hand.getBoundingClientRect().top) : arena.offsetHeight - 120;
    const ch = control.offsetHeight || 38;
    const maxTop = Math.max(48, Math.round(handTop - ch - 8));
    const dlgBottom = toLocalY(r.bottom);
    const top = Math.min(maxTop, Math.round(dlgBottom + 8));
    const val = top + 'px';
    if (!arena.classList.contains('cc-dialog-open')) arena.classList.add('cc-dialog-open');
    if (arena.style.getPropertyValue('--cc-ctl-top') !== val) arena.style.setProperty('--cc-ctl-top', val);
    // 控件分组：确定/取消 = 确认组；技能效果选项 = 选项组；有确认组时其它控件让位（与之前一致）
    const groups = ctrls.map((c) => {
      const kids = [...c.children];
      const texts = (kids.length ? kids : [c]).map((k) => (k.textContent || '').replace(/\s+/g, ''));
      const isConfirm = texts.length > 0 && texts.every((t) => /^(确定|取消|确认)$/.test(t)) && /确定|确认/.test(texts[0]);
      return { el: c, kind: isConfirm ? 'confirm' : 'option', multi: kids.length > 1, kids };
    });
    const hasConfirm = groups.some((g) => g.kind === 'confirm');
    const multiOpt = groups.some((g) => g.kind === 'option' && g.multi);
    groups.forEach((g) => {
      g.el.classList.toggle('cc-confirm-ctl', g.kind === 'confirm');
      g.el.classList.toggle('cc-option-ctl', g.kind !== 'confirm');
      g.el.classList.toggle('cc-multi-ctl', g.multi);
      if (g.multi) {
        g.kids.forEach((k) => {
          const t = (k.textContent || '').replace(/\s+/g, '');
          k.classList.toggle('cc-opt-cancel', g.kind === 'option' && /^(取消|cancel|cancel2)$/i.test(t));
        });
      }
      const active = g.el.style.opacity !== '0';
      const show = hasConfirm ? (g.kind === 'confirm') : (multiOpt ? (g.kind === 'option' && g.multi) : active);
      g.el.classList.toggle('cc-ctl-off', !show);
    });
  } else {
    if (arena.classList.contains('cc-dialog-open')) arena.classList.remove('cc-dialog-open');
    if (arena.style.getPropertyValue('--cc-ctl-top')) arena.style.removeProperty('--cc-ctl-top');
    ctrls.forEach((c) => c.classList.remove('cc-confirm-ctl', 'cc-option-ctl', 'cc-multi-ctl', 'cc-ctl-off'));
  }
}

/* 实测 HUD 关键几何（v19 防遮挡）：
   1) --cc-card-w = 视口右缘到己方立绘卡左缘的距离 → 右下技能/整理手牌托盘永不压卡；
   2) --cc-hand-h = 手牌区高度 → 倒计时条兜底定位；
   每 400ms 校对一次，找不到己方卡时保持上次值（CSS 默认 190px 兜底） */
function syncHudVars() {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  try {
    const arena = document.getElementById('arena');
    if (!arena) return;
    // ① 首选 v2 牌桌己方卡（.sgs-card.self）；② 否则测 fullskin 横条内头像（横条会横跨半屏，
    //    整条左缘会导致托盘飞到屏幕中央——必须只测右端头像）；
    let base = null;
    const selfCard = document.querySelector('.sgs-card.self');
    if (selfCard) {
      base = selfCard.getBoundingClientRect();
    } else {
      let me = null;
      arena.querySelectorAll('.player').forEach((p) => {
        const r = p.getBoundingClientRect();
        if (!r.width || !r.height) return;
        if (r.top < innerHeight * 0.45) return;
        if (!me || r.top > me.getBoundingClientRect().top) me = p; // 取最靠下的一条 = 己方
      });
      if (me) {
        const av = me.querySelector('.avatar') || me;
        base = av.getBoundingClientRect();
        // 头像被内核横向缩放时 rect 可能失真：只用其右端 200px 作为卡宽基准
        if (base.width > 320) {
          base = { left: base.right - 200, right: base.right };
        }
      }
    }
    if (base && base.width) {
      const w = Math.min(620, Math.max(120, Math.round(innerWidth - base.left + 12)));
      if (root.style.getPropertyValue('--cc-card-w') !== w + 'px') root.style.setProperty('--cc-card-w', w + 'px');
    }
    const hand = document.getElementById('handcards1');
    if (hand) {
      const h = Math.max(130, Math.round(hand.getBoundingClientRect().height + 10));
      if (root.style.getPropertyValue('--cc-hand-h') !== h + 'px') root.style.setProperty('--cc-hand-h', h + 'px');
    }
  } catch (e) {}
}

/* 出牌阶段倒计时条（仅表现层）：进入出牌阶段 / 每打出一张牌或发动一次技能即重新计时；15 秒（同三国杀一将成名）；
   归零后只把进度条走空，不替玩家自动结束回合（不触碰内核流程） */
function tickTurnBar(ctx, state) {
  if (typeof document === 'undefined') return;
  const { game } = ctx;
  const me = game && game.me;
  const arena = document.getElementById('arena');
  let bar = document.getElementById('cc-turnbar');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'cc-turnbar';
    bar.innerHTML = '<div class="lbl"><span>出牌阶段，请选择一张卡牌</span><em id="cc-turnbar-sec">15s</em></div>' +
      '<div class="track"><i class="fill" id="cc-turnbar-fill"></i></div>';
    (document.body || document.documentElement).appendChild(bar);
  }
  // v19 防遮挡：把倒计时条放到当前可见按钮行（.control）的正上方，任何分辨率都不压按钮
  try {
    const vis = [...document.querySelectorAll('#control .control')]
      .filter((c) => c.offsetWidth > 0 && c.offsetHeight > 0);
    if (vis.length) {
      const top = Math.min(...vis.map((c) => c.getBoundingClientRect().top));
      if (top > 40) {
        const bot = Math.max(120, Math.round(innerHeight - top + 10));
        if (bar.style.bottom !== bot + 'px') bar.style.bottom = bot + 'px';
      }
    } else if (bar.style.bottom) {
      bar.style.bottom = '';
    }
  } catch (e) {}
  const hidden = !!document.getElementById('cc-choose') || (arena && arena.classList.contains('choose-character'));
  const dlgOpen = !!(arena && arena.classList.contains('cc-dialog-open'));
  let using = false;
  try { using = !!(me && typeof me.isPhaseUsing === 'function' && me.isPhaseUsing()); } catch (e) { using = false; }
  const show = using && !!me && !hidden && !dlgOpen;
  if (bar.classList.contains('on') !== show) bar.classList.toggle('on', show);
  if (!show) { state.turn = null; return; }
  let sig = '';
  try {
    const st = me.getStat ? me.getStat() : null;
    let n = 0;
    if (st) {
      for (const k in (st.card || {})) n += st.card[k] || 0;
      for (const k in (st.skill || {})) n += st.skill[k] || 0;
    }
    const hc = me.getCards ? me.getCards('h').length : 0;
    sig = [game.roundNumber, me.phaseNumber, n, hc, me.hp].join('|');
  } catch (e) { sig = ''; }
  const now = Date.now();
  const DURATION = 15000;
  if (!state.turn || state.turn.sig !== sig) state.turn = { sig: sig, t0: now };
  const left = Math.max(0, DURATION - (now - state.turn.t0));
  const sec = Math.ceil(left / 1000);
  const fill = document.getElementById('cc-turnbar-fill');
  if (fill) {
    fill.style.width = ((left / DURATION) * 100).toFixed(1) + '%';
    fill.classList.toggle('low', left <= 4000);
  }
  const secEl = document.getElementById('cc-turnbar-sec');
  if (secEl) {
    const t = sec + 's';
    if (secEl.textContent !== t) secEl.textContent = t;
  }
}

function startGameHud(ctx) {
  if (typeof document === 'undefined') return;
  injectHudStyle();
  if (__ccHudTimer) clearInterval(__ccHudTimer);
  const state = { t0: Date.now(), total: 0, skillsKey: '', skillTimer: 0, lastHud: 0, lastTurn: 0, turn: null };
  const tick = () => {
    const now = Date.now();
    // 文本/HUD 约 400ms 刷一次；原画层/手牌紧挨排布/弹窗按钮每 50ms 校对，弹窗一出现立即归位，不等下一拍
    if (!state.lastHud || now - state.lastHud >= 400) {
      state.lastHud = now;
      tickGameHud(ctx, state);
      try { syncHudVars(); } catch (e) {}
    }
    if (!state.lastTurn || now - state.lastTurn >= 100) {
      state.lastTurn = now;
      try { tickTurnBar(ctx, state); } catch (e) {}
    }
    try { applySceneArt(); applyHandLayout(); positionGameControls(); } catch (e) {}
  };
  __ccHudTimer = setInterval(tick, 50);
  tick();
  setTimeout(tick, 30);
}

function tickGameHud(ctx, state) {
  const { lib, game, ui } = ctx;
  const arena = document.getElementById('arena');
  const me = game && game.me;
  const inGame = !!(arena && me && me.name && arena.querySelector('.player[data-position="0"]'));
  const hidden = !!document.getElementById('cc-choose') || (arena && arena.classList.contains('choose-character'));
  const show = inGame && !hidden;
  // 牌局就绪后一次性重放文本映射（牌包键晚载入兜底，见 reapplyTranslateSkin）
  if (show && !state.textSkinDone) {
    state.textSkinDone = true;
    reapplyTranslateSkin();
    try { installCardNameSkin(); } catch (e) {}
    try { installTextFallbackFilter(); } catch (e) {} // v5.1 兜底：幂等，确保牌局期始终在线
  }

  let hud = document.getElementById('cc-hud');
  if (!hud) {
    hud = document.createElement('div');
    hud.id = 'cc-hud';
    hud.innerHTML = '<span>牌堆<b id="cc-hud-deck">—</b></span><span class="sep"></span>' +
      '<span>第<b id="cc-hud-round">1</b>轮</span><span class="sep"></span>' +
      '<span class="tm" id="cc-hud-time">00:00</span>';
    (document.body || document.documentElement).appendChild(hud);
  }
  hud.classList.toggle('on', show);

  let bar = document.getElementById('cc-skillbar');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'cc-skillbar';
    (document.body || document.documentElement).appendChild(bar);
  }
  bar.classList.toggle('on', show);
  let handbar = document.getElementById('cc-handbar');
  if (!handbar) {
    handbar = document.createElement('div');
    handbar.id = 'cc-handbar';
    handbar.innerHTML = '<div class="cc-sortbtn" id="cc-sort-btn">整理手牌</div><span class="cc-handnum" id="cc-hand-num">0/0</span>';
    (document.body || document.documentElement).appendChild(handbar);
    const sortBtn = handbar.querySelector('.cc-sortbtn');
    if (sortBtn) {
      sortBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        // 调用内核原生整理手牌：与 ui.sortCard 的处理完全一致（sortHandcardOL），
        // 不依赖原生按钮的触摸事件形态（touchscreen 下 listen 绑的是 touchend）
        try {
          if (game.me && typeof game.me.sortHandcardOL === 'function') {
            game.me.sortHandcardOL(_status.tempHandcardSort);
            return;
          }
        } catch (err) {}
        try { if (ui && ui.sortCard && typeof ui.sortCard.click === 'function') ui.sortCard.click(); } catch (err) {}
      });
    }
  }
  handbar.classList.toggle('on', show);
  if (!show) {
    const tip = document.getElementById('cc-skilltip');
    if (tip) tip.classList.remove('on');
    return;
  }
  // 手牌数 / 手牌上限（沿用内核 getHandcardLimit 口径，仅做显示）
  try {
    const numEl = document.getElementById('cc-hand-num');
    if (numEl && me) {
      const cnt = me.getCards ? me.getCards('h').length : 0;
      const lim = typeof me.getHandcardLimit === 'function' ? me.getHandcardLimit() : (me.hp | 0);
      const txt = cnt + '/' + lim;
      if (numEl.textContent !== txt) numEl.textContent = txt;
      numEl.classList.toggle('over', cnt > lim);
    }
  } catch (e) {}

  // 牌堆剩余 / 总牌数（记录本局见到的最大牌堆数作为总数）
  let deck = 0;
  try { deck = ui && ui.cardPile ? ui.cardPile.childElementCount : 0; } catch (e) {}
  if (deck > state.total) state.total = deck;
  const deckEl = document.getElementById('cc-hud-deck');
  if (deckEl) deckEl.textContent = deck ? String(deck) : '—';
  const roundEl = document.getElementById('cc-hud-round');
  if (roundEl) roundEl.textContent = String((game && game.roundNumber) || 1);
  const tmEl = document.getElementById('cc-hud-time');
  if (tmEl) {
    const sec = Math.max(0, Math.floor((Date.now() - state.t0) / 1000));
    tmEl.textContent = String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
  }

  // 己方学伴技能栏（点击查看技能效果）
  let skills = [];
  try {
    skills = (me.getSkills ? me.getSkills() : me.skills || []).filter(
      (s) => s && s !== 'cc_tut_watch' && s.indexOf('cc_') !== 0 && lib.translate && lib.translate[s] && !/^_/.test(s)
    );
  } catch (e) { skills = []; }
  const key = skills.join('|');
  if (key !== state.skillsKey) {
    state.skillsKey = key;
    bar.innerHTML = skills.map((s) => {
      const nm = lib.translate[s] || s;
      return '<div class="cc-skillchip" data-cc-skill="' + s + '">' + nm + '<small>点击查看</small></div>';
    }).join('');
    bar.querySelectorAll('.cc-skillchip').forEach((chip) => {
      chip.addEventListener('click', (e) => {
        e.stopPropagation();
        showSkillTip(ctx, chip.getAttribute('data-cc-skill'));
      });
    });
  }
}

function showSkillTip(ctx, skill) {
  const { lib } = ctx;
  let tip = document.getElementById('cc-skilltip');
  if (!tip) {
    tip = document.createElement('div');
    tip.id = 'cc-skilltip';
    (document.body || document.documentElement).appendChild(tip);
  }
  const nm = (lib.translate && lib.translate[skill]) || skill;
  let desc = (lib.translate && (lib.translate[skill + '_info'] || lib.translate[skill + '_append'])) || '暂无技能说明';
  desc = String(desc).replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '');
  tip.innerHTML = '<b>' + nm + '</b>' + desc;
  tip.classList.add('on');
  clearTimeout(tip._t);
  tip._t = setTimeout(() => tip.classList.remove('on'), 6000);
}

export default { applySchoolSkin, TERMS, CHARS, SKILLS, BR, GLOBAL_REPLACE,
  TABLE_V2_CSS, V2_SEATS, computeV2Seats, applyV2Seats };
export { campusCardText, translateProcessKey, installTextFallbackFilter, installAuditPanel, installTableInteract, autoInstallTableInteract };
