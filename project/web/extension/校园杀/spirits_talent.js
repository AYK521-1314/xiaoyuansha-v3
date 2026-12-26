// 校园杀 · 学灵天赋 / 助战数据（S4 拆分）
// 来源：theme/lobby/spirit.js 的学灵表 C（48 只，id 与 sp_ 展示 id 一致）。
// 结构： { id: { id, num, name, proto, rank, role, skills:[{n,k,v}], talent:{name,kind,value,tag,text} } }
// 红线：talent 只在 PVE（mode/campus_pve.js）生效，不进 PVP；kind 取值 draw1 | heal1 | maxhp1 | shield。
export const SPIRIT_TALENTS = {
 "qin": {
  "id": "qin",
  "num": "S01",
  "name": "音乐教室·钢琴",
  "proto": "钢琴",
  "rank": "S",
  "role": "输出 / 爆发",
  "skills": [
   {
    "n": "琴音清场",
    "k": "aoe",
    "v": 4
   },
   {
    "n": "燃烧节拍",
    "k": "atk",
    "v": 4
   }
  ],
  "talent": {
   "name": "助战·琴音清场",
   "kind": "draw1",
   "value": 4,
   "tag": "助战",
   "text": "入场多摸 1 张牌"
  }
 },
 "whistle": {
  "id": "whistle",
  "num": "S02",
  "name": "军训教官·哨子",
  "proto": "哨子",
  "rank": "S",
  "role": "控制 / 输出",
  "skills": [
   {
    "n": "集合哨",
    "k": "ctl",
    "v": 4
   },
   {
    "n": "军姿武魂",
    "k": "atk",
    "v": 4
   }
  ],
  "talent": {
   "name": "助战·集合哨",
   "kind": "draw1",
   "value": 4,
   "tag": "助战",
   "text": "入场多摸 1 张牌"
  }
 },
 "torch": {
  "id": "torch",
  "num": "S03",
  "name": "宿管·手电",
  "proto": "手电",
  "rank": "S",
  "role": "控制 / 过牌",
  "skills": [
   {
    "n": "熄灯巡查",
    "k": "ctl",
    "v": 4
   },
   {
    "n": "查寝归心",
    "k": "ctl",
    "v": 4
   }
  ],
  "talent": {
   "name": "助战·熄灯巡查",
   "kind": "draw1",
   "value": 4,
   "tag": "助战",
   "text": "入场多摸 1 张牌"
  }
 },
 "ladle": {
  "id": "ladle",
  "num": "S04",
  "name": "食堂·大勺",
  "proto": "大勺",
  "rank": "S",
  "role": "恢复 / 反击",
  "skills": [
   {
    "n": "多打一勺",
    "k": "heal",
    "v": 4
   },
   {
    "n": "颠勺反戈",
    "k": "counter",
    "v": 4
   }
  ],
  "talent": {
   "name": "助战·多打一勺",
   "kind": "heal1",
   "value": 4,
   "tag": "回复",
   "text": "入场回复 1 点精力"
  }
 },
 "badge": {
  "id": "badge",
  "num": "S05",
  "name": "学生会长·徽章",
  "proto": "校徽",
  "rank": "S",
  "role": "控制 / 输出",
  "skills": [
   {
    "n": "会长训话",
    "k": "ctl",
    "v": 4
   },
   {
    "n": "伏见名单",
    "k": "draw",
    "v": 4
   }
  ],
  "talent": {
   "name": "助战·会长训话",
   "kind": "draw1",
   "value": 4,
   "tag": "过牌",
   "text": "入场多摸 1 张牌"
  }
 },
 "pom": {
  "id": "pom",
  "num": "S06",
  "name": "啦啦队·花球",
  "proto": "花球",
  "rank": "S",
  "role": "鼓舞 / 群攻",
  "skills": [
   {
    "n": "花球加油",
    "k": "buff",
    "v": 4
   },
   {
    "n": "啦啦队形",
    "k": "aoe",
    "v": 4
   }
  ],
  "talent": {
   "name": "助战·花球加油",
   "kind": "maxhp1",
   "value": 4,
   "tag": "鼓舞",
   "text": "入场精力上限 +1 并回复 1 点精力"
  }
 },
 "solver": {
  "id": "solver",
  "num": "S07",
  "name": "奥赛班·解题王",
  "proto": "竞赛班",
  "rank": "S",
  "role": "检索 / 过牌",
  "skills": [
   {
    "n": "解题如神",
    "k": "draw",
    "v": 4
   },
   {
    "n": "草稿成山",
    "k": "draw",
    "v": 4
   }
  ],
  "talent": {
   "name": "助战·解题如神",
   "kind": "draw1",
   "value": 4,
   "tag": "过牌",
   "text": "入场多摸 1 张牌"
  }
 },
 "redpen": {
  "id": "redpen",
  "num": "S08",
  "name": "教务主任·红笔",
  "proto": "红笔",
  "rank": "S",
  "role": "控制 / 干扰",
  "skills": [
   {
    "n": "红笔批改",
    "k": "ctl",
    "v": 4
   },
   {
    "n": "点化错题",
    "k": "ctl",
    "v": 4
   }
  ],
  "talent": {
   "name": "助战·红笔批改",
   "kind": "draw1",
   "value": 4,
   "tag": "助战",
   "text": "入场多摸 1 张牌"
  }
 },
 "jersey": {
  "id": "jersey",
  "num": "S09",
  "name": "校队·10号",
  "proto": "球衣",
  "rank": "S",
  "role": "连击 / 输出",
  "skills": [
   {
    "n": "十号突破",
    "k": "combo",
    "v": 4
   },
   {
    "n": "快攻征南",
    "k": "atk",
    "v": 4
   }
  ],
  "talent": {
   "name": "助战·十号突破",
   "kind": "draw1",
   "value": 4,
   "tag": "助战",
   "text": "入场多摸 1 张牌"
  }
 },
 "scissors": {
  "id": "scissors",
  "num": "S10",
  "name": "理发社·飞剪",
  "proto": "剪刀",
  "rank": "S",
  "role": "强攻 / 连击",
  "skills": [
   {
    "n": "飞剪削发",
    "k": "atk",
    "v": 4
   },
   {
    "n": "隐身剪",
    "k": "combo",
    "v": 4
   }
  ],
  "talent": {
   "name": "助战·飞剪削发",
   "kind": "draw1",
   "value": 4,
   "tag": "助战",
   "text": "入场多摸 1 张牌"
  }
 },
 "cap": {
  "id": "cap",
  "num": "S11",
  "name": "学士之灵·拨穗",
  "proto": "学士帽",
  "rank": "S",
  "role": "鼓舞 / 检索",
  "skills": [
   {
    "n": "拨穗授业",
    "k": "buff",
    "v": 4
   },
   {
    "n": "学富五车",
    "k": "draw",
    "v": 4
   }
  ],
  "talent": {
   "name": "助战·拨穗授业",
   "kind": "maxhp1",
   "value": 4,
   "tag": "鼓舞",
   "text": "入场精力上限 +1 并回复 1 点精力"
  }
 },
 "shu": {
  "id": "shu",
  "num": "S12",
  "name": "书法社·墨白",
  "proto": "书法社",
  "rank": "S",
  "role": "干扰 / 护身",
  "skills": [
   {
    "n": "墨白开卷",
    "k": "ctl",
    "v": 4
   },
   {
    "n": "书香护卷",
    "k": "def",
    "v": 4
   }
  ],
  "talent": {
   "name": "助战·墨白开卷",
   "kind": "shield",
   "value": 4,
   "tag": "护身",
   "text": "入场获得 1 层护身（首次受到的伤害 -1）"
  }
 },
 "gu": {
  "id": "gu",
  "num": "S13",
  "name": "鼓号队·雷音",
  "proto": "鼓号队",
  "rank": "S",
  "role": "群攻 / 鼓舞",
  "skills": [
   {
    "n": "雷音震卷",
    "k": "aoe",
    "v": 4
   },
   {
    "n": "鼓点催阵",
    "k": "buff",
    "v": 4
   }
  ],
  "talent": {
   "name": "助战·雷音震卷",
   "kind": "maxhp1",
   "value": 4,
   "tag": "鼓舞",
   "text": "入场精力上限 +1 并回复 1 点精力"
  }
 },
 "yin": {
  "id": "yin",
  "num": "S14",
  "name": "校印·朱砂",
  "proto": "校印",
  "rank": "S",
  "role": "控制 / 强攻",
  "skills": [
   {
    "n": "朱砂镇卷",
    "k": "ctl",
    "v": 4
   },
   {
    "n": "朱砂落章",
    "k": "atk",
    "v": 4
   }
  ],
  "talent": {
   "name": "助战·朱砂镇卷",
   "kind": "draw1",
   "value": 4,
   "tag": "助战",
   "text": "入场多摸 1 张牌"
  }
 },
 "cat": {
  "id": "cat",
  "num": "S15",
  "name": "校猫·橘座",
  "proto": "校园猫",
  "rank": "S",
  "role": "干扰 / 连击",
  "skills": [
   {
    "n": "巡视领地",
    "k": "ctl",
    "v": 4
   },
   {
    "n": "猫爪拍桌",
    "k": "combo",
    "v": 4
   }
  ],
  "talent": {
   "name": "助战·巡视领地",
   "kind": "draw1",
   "value": 4,
   "tag": "助战",
   "text": "入场多摸 1 张牌"
  }
 },
 "qi": {
  "id": "qi",
  "num": "A01",
  "name": "棋社·星罗",
  "proto": "象棋社",
  "rank": "A",
  "role": "控制 / 检索",
  "skills": [
   {
    "n": "星罗棋布",
    "k": "ctl",
    "v": 3
   },
   {
    "n": "一子定局",
    "k": "draw",
    "v": 3
   }
  ],
  "talent": {
   "name": "助战·星罗棋布",
   "kind": "draw1",
   "value": 3,
   "tag": "过牌",
   "text": "入场多摸 1 张牌"
  }
 },
 "sha": {
  "id": "sha",
  "num": "A02",
  "name": "校钟·寸阴",
  "proto": "校钟",
  "rank": "A",
  "role": "干扰 / 连击",
  "skills": [
   {
    "n": "钟声回响",
    "k": "ctl",
    "v": 3
   },
   {
    "n": "寸阴必争",
    "k": "combo",
    "v": 3
   }
  ],
  "talent": {
   "name": "助战·钟声回响",
   "kind": "draw1",
   "value": 3,
   "tag": "助战",
   "text": "入场多摸 1 张牌"
  }
 },
 "deng": {
  "id": "deng",
  "num": "A03",
  "name": "自习室·长明",
  "proto": "晚自习室",
  "rank": "A",
  "role": "检索 / 恢复",
  "skills": [
   {
    "n": "长明灯暖",
    "k": "draw",
    "v": 3
   },
   {
    "n": "留灯等人",
    "k": "heal",
    "v": 3
   }
  ],
  "talent": {
   "name": "助战·长明灯暖",
   "kind": "draw1",
   "value": 3,
   "tag": "过牌",
   "text": "入场多摸 1 张牌"
  }
 },
 "star": {
  "id": "star",
  "num": "A04",
  "name": "星灯·夜读",
  "proto": "台灯",
  "rank": "A",
  "role": "强攻 / 护身",
  "skills": [
   {
    "n": "星火燎原",
    "k": "atk",
    "v": 3
   },
   {
    "n": "灯下护航",
    "k": "def",
    "v": 3
   }
  ],
  "talent": {
   "name": "助战·星火燎原",
   "kind": "shield",
   "value": 3,
   "tag": "护身",
   "text": "入场获得 1 层护身（首次受到的伤害 -1）"
  }
 },
 "jian": {
  "id": "jian",
  "num": "A05",
  "name": "击剑社·青锋",
  "proto": "击剑社",
  "rank": "A",
  "role": "强攻 / 护身",
  "skills": [
   {
    "n": "亮剑一击",
    "k": "atk",
    "v": 3
   },
   {
    "n": "亮剑护身",
    "k": "def",
    "v": 3
   }
  ],
  "talent": {
   "name": "助战·亮剑一击",
   "kind": "shield",
   "value": 3,
   "tag": "护身",
   "text": "入场获得 1 层护身（首次受到的伤害 -1）"
  }
 },
 "choir": {
  "id": "choir",
  "num": "A06",
  "name": "合唱团·和声",
  "proto": "合唱团",
  "rank": "A",
  "role": "干扰 / 恢复",
  "skills": [
   {
    "n": "高音破防",
    "k": "ctl",
    "v": 3
   },
   {
    "n": "和声柱",
    "k": "heal",
    "v": 3
   }
  ],
  "talent": {
   "name": "助战·高音破防",
   "kind": "heal1",
   "value": 3,
   "tag": "回复",
   "text": "入场回复 1 点精力"
  }
 },
 "astro": {
  "id": "astro",
  "num": "A07",
  "name": "天文社·望星",
  "proto": "天文社",
  "rank": "A",
  "role": "检索 / 控制",
  "skills": [
   {
    "n": "流星许愿",
    "k": "draw",
    "v": 3
   },
   {
    "n": "星图推演",
    "k": "ctl",
    "v": 3
   }
  ],
  "talent": {
   "name": "助战·流星许愿",
   "kind": "draw1",
   "value": 3,
   "tag": "过牌",
   "text": "入场多摸 1 张牌"
  }
 },
 "paper": {
  "id": "paper",
  "num": "A08",
  "name": "校报主编·铅字",
  "proto": "校报",
  "rank": "A",
  "role": "检索 / 强攻",
  "skills": [
   {
    "n": "铅字印刷",
    "k": "draw",
    "v": 3
   },
   {
    "n": "头版头条",
    "k": "atk",
    "v": 3
   }
  ],
  "talent": {
   "name": "助战·铅字印刷",
   "kind": "draw1",
   "value": 3,
   "tag": "过牌",
   "text": "入场多摸 1 张牌"
  }
 },
 "debate": {
  "id": "debate",
  "num": "A09",
  "name": "辩论社·舌剑",
  "proto": "辩论社",
  "rank": "A",
  "role": "干扰 / 控制",
  "skills": [
   {
    "n": "舌战连珠",
    "k": "ctl",
    "v": 3
   },
   {
    "n": "离间反问",
    "k": "ctl",
    "v": 3
   }
  ],
  "talent": {
   "name": "助战·舌战连珠",
   "kind": "draw1",
   "value": 3,
   "tag": "助战",
   "text": "入场多摸 1 张牌"
  }
 },
 "tube": {
  "id": "tube",
  "num": "A10",
  "name": "实验社·试管",
  "proto": "实验社",
  "rank": "A",
  "role": "强攻 / 群攻",
  "skills": [
   {
    "n": "试管沸腾",
    "k": "atk",
    "v": 3
   },
   {
    "n": "爆燃实验",
    "k": "aoe",
    "v": 3
   }
  ],
  "talent": {
   "name": "助战·试管沸腾",
   "kind": "draw1",
   "value": 3,
   "tag": "助战",
   "text": "入场多摸 1 张牌"
  }
 },
 "hoop": {
  "id": "hoop",
  "num": "A11",
  "name": "篮球社·篮板",
  "proto": "篮球社",
  "rank": "A",
  "role": "强攻 / 觉醒",
  "skills": [
   {
    "n": "篮板暴扣",
    "k": "atk",
    "v": 3
   },
   {
    "n": "压哨觉醒",
    "k": "awake",
    "v": 3
   }
  ],
  "talent": {
   "name": "助战·篮板暴扣",
   "kind": "maxhp1",
   "value": 3,
   "tag": "觉醒",
   "text": "入场精力上限 +1 并回复 1 点精力"
  }
 },
 "sprint": {
  "id": "sprint",
  "num": "A12",
  "name": "田径社·疾风",
  "proto": "田径社",
  "rank": "A",
  "role": "连击 / 强攻",
  "skills": [
   {
    "n": "百米冲刺",
    "k": "combo",
    "v": 3
   },
   {
    "n": "抢跑压制",
    "k": "atk",
    "v": 3
   }
  ],
  "talent": {
   "name": "助战·百米冲刺",
   "kind": "draw1",
   "value": 3,
   "tag": "助战",
   "text": "入场多摸 1 张牌"
  }
 },
 "shutter": {
  "id": "shutter",
  "num": "A13",
  "name": "摄影社·快门",
  "proto": "摄影社",
  "rank": "A",
  "role": "干扰 / 护身",
  "skills": [
   {
    "n": "快门定格",
    "k": "ctl",
    "v": 3
   },
   {
    "n": "镜头转移",
    "k": "def",
    "v": 3
   }
  ],
  "talent": {
   "name": "助战·快门定格",
   "kind": "shield",
   "value": 3,
   "tag": "护身",
   "text": "入场获得 1 层护身（首次受到的伤害 -1）"
  }
 },
 "medic": {
  "id": "medic",
  "num": "A14",
  "name": "医务室·白鸽",
  "proto": "校医室",
  "rank": "A",
  "role": "恢复 / 鼓舞",
  "skills": [
   {
    "n": "校医包扎",
    "k": "heal",
    "v": 3
   },
   {
    "n": "病假条",
    "k": "buff",
    "v": 3
   }
  ],
  "talent": {
   "name": "助战·校医包扎",
   "kind": "heal1",
   "value": 3,
   "tag": "回复",
   "text": "入场回复 1 点精力"
  }
 },
 "index": {
  "id": "index",
  "num": "A15",
  "name": "图书管理员·索引",
  "proto": "图书馆",
  "rank": "A",
  "role": "检索 / 过牌",
  "skills": [
   {
    "n": "索引检索",
    "k": "draw",
    "v": 3
   },
   {
    "n": "借阅登记",
    "k": "draw",
    "v": 3
   }
  ],
  "talent": {
   "name": "助战·索引检索",
   "kind": "draw1",
   "value": 3,
   "tag": "过牌",
   "text": "入场多摸 1 张牌"
  }
 },
 "sleeve": {
  "id": "sleeve",
  "num": "A16",
  "name": "志愿者社·红袖",
  "proto": "志愿者社",
  "rank": "A",
  "role": "护身 / 恢复",
  "skills": [
   {
    "n": "值周站岗",
    "k": "def",
    "v": 3
   },
   {
    "n": "再起一岗",
    "k": "heal",
    "v": 3
   }
  ],
  "talent": {
   "name": "助战·值周站岗",
   "kind": "shield",
   "value": 3,
   "tag": "护身",
   "text": "入场获得 1 层护身（首次受到的伤害 -1）"
  }
 },
 "workbook": {
  "id": "workbook",
  "num": "B01",
  "name": "作业本·叠叠",
  "proto": "作业本",
  "rank": "B",
  "role": "护身 / 恢复",
  "skills": [
   {
    "n": "本子护盾",
    "k": "def",
    "v": 2
   },
   {
    "n": "加页作业",
    "k": "ctl",
    "v": 2
   }
  ],
  "talent": {
   "name": "助战·本子护盾",
   "kind": "shield",
   "value": 2,
   "tag": "护身",
   "text": "入场获得 1 层护身（首次受到的伤害 -1）"
  }
 },
 "eraser2": {
  "id": "eraser2",
  "num": "B02",
  "name": "黑板擦·灰灰",
  "proto": "黑板擦",
  "rank": "B",
  "role": "群攻 / 干扰",
  "skills": [
   {
    "n": "粉尘迷雾",
    "k": "aoe",
    "v": 2
   },
   {
    "n": "擦掉重点",
    "k": "ctl",
    "v": 2
   }
  ],
  "talent": {
   "name": "助战·粉尘迷雾",
   "kind": "draw1",
   "value": 2,
   "tag": "助战",
   "text": "入场多摸 1 张牌"
  }
 },
 "speaker": {
  "id": "speaker",
  "num": "B03",
  "name": "广播喇叭·小广",
  "proto": "校园广播",
  "rank": "B",
  "role": "鼓舞 / 强攻",
  "skills": [
   {
    "n": "眼保健操",
    "k": "buff",
    "v": 2
   },
   {
    "n": "全校通知",
    "k": "atk",
    "v": 2
   }
  ],
  "talent": {
   "name": "助战·眼保健操",
   "kind": "maxhp1",
   "value": 2,
   "tag": "鼓舞",
   "text": "入场精力上限 +1 并回复 1 点精力"
  }
 },
 "suan": {
  "id": "suan",
  "num": "B04",
  "name": "计算器·金珠",
  "proto": "计算器",
  "rank": "B",
  "role": "检索 / 干扰",
  "skills": [
   {
    "n": "金珠记账",
    "k": "draw",
    "v": 2
   },
   {
    "n": "一键归零",
    "k": "ctl",
    "v": 2
   }
  ],
  "talent": {
   "name": "助战·金珠记账",
   "kind": "draw1",
   "value": 2,
   "tag": "过牌",
   "text": "入场多摸 1 张牌"
  }
 },
 "he": {
  "id": "he",
  "num": "B05",
  "name": "纸鹤·千羽",
  "proto": "纸鹤",
  "rank": "B",
  "role": "连击 / 鼓舞",
  "skills": [
   {
    "n": "千羽疾书",
    "k": "combo",
    "v": 2
   },
   {
    "n": "千纸成翼",
    "k": "buff",
    "v": 2
   }
  ],
  "talent": {
   "name": "助战·千羽疾书",
   "kind": "maxhp1",
   "value": 2,
   "tag": "鼓舞",
   "text": "入场精力上限 +1 并回复 1 点精力"
  }
 },
 "ink": {
  "id": "ink",
  "num": "B06",
  "name": "墨滴·黑黑",
  "proto": "墨水",
  "rank": "B",
  "role": "干扰 / 强攻",
  "skills": [
   {
    "n": "墨染封笔",
    "k": "ctl",
    "v": 2
   },
   {
    "n": "浓墨重彩",
    "k": "atk",
    "v": 2
   }
  ],
  "talent": {
   "name": "助战·墨染封笔",
   "kind": "draw1",
   "value": 2,
   "tag": "助战",
   "text": "入场多摸 1 张牌"
  }
 },
 "hua": {
  "id": "hua",
  "num": "B07",
  "name": "美术社·丹青",
  "proto": "美术社",
  "rank": "B",
  "role": "鼓舞 / 干扰",
  "skills": [
   {
    "n": "妙笔生花",
    "k": "buff",
    "v": 2
   },
   {
    "n": "丹青障目",
    "k": "ctl",
    "v": 2
   }
  ],
  "talent": {
   "name": "助战·妙笔生花",
   "kind": "maxhp1",
   "value": 2,
   "tag": "鼓舞",
   "text": "入场精力上限 +1 并回复 1 点精力"
  }
 },
 "rubber": {
  "id": "rubber",
  "num": "C01",
  "name": "橡皮擦·小擦",
  "proto": "橡皮擦",
  "rank": "C",
  "role": "干扰 / 连击",
  "skills": [
   {
    "n": "擦除笔误",
    "k": "ctl",
    "v": 2
   },
   {
    "n": "越擦越小",
    "k": "combo",
    "v": 2
   }
  ],
  "talent": {
   "name": "助战·擦除笔误",
   "kind": "draw1",
   "value": 2,
   "tag": "助战",
   "text": "入场多摸 1 张牌"
  }
 },
 "duty": {
  "id": "duty",
  "num": "C02",
  "name": "值日牌·小值",
  "proto": "值日牌",
  "rank": "C",
  "role": "干扰 / 鼓舞",
  "skills": [
   {
    "n": "值日督查",
    "k": "ctl",
    "v": 2
   },
   {
    "n": "扣分警告",
    "k": "buff",
    "v": 2
   }
  ],
  "talent": {
   "name": "助战·值日督查",
   "kind": "maxhp1",
   "value": 2,
   "tag": "鼓舞",
   "text": "入场精力上限 +1 并回复 1 点精力"
  }
 },
 "bell": {
  "id": "bell",
  "num": "C03",
  "name": "校铃·叮当",
  "proto": "电铃",
  "rank": "C",
  "role": "群攻 / 连击",
  "skills": [
   {
    "n": "铃响集合",
    "k": "aoe",
    "v": 2
   },
   {
    "n": "下课铃响",
    "k": "combo",
    "v": 2
   }
  ],
  "talent": {
   "name": "助战·铃响集合",
   "kind": "draw1",
   "value": 2,
   "tag": "助战",
   "text": "入场多摸 1 张牌"
  }
 },
 "card": {
  "id": "card",
  "num": "C04",
  "name": "饭卡·小饭",
  "proto": "饭卡",
  "rank": "C",
  "role": "检索 / 干扰",
  "skills": [
   {
    "n": "余额提醒",
    "k": "draw",
    "v": 2
   },
   {
    "n": "余额不足",
    "k": "ctl",
    "v": 2
   }
  ],
  "talent": {
   "name": "助战·余额提醒",
   "kind": "draw1",
   "value": 2,
   "tag": "过牌",
   "text": "入场多摸 1 张牌"
  }
 },
 "cha": {
  "id": "cha",
  "num": "C05",
  "name": "保温杯·暖暖",
  "proto": "保温杯",
  "rank": "C",
  "role": "恢复 / 护身",
  "skills": [
   {
    "n": "一盏热茶",
    "k": "heal",
    "v": 2
   },
   {
    "n": "杯盖护心",
    "k": "def",
    "v": 2
   }
  ],
  "talent": {
   "name": "助战·一盏热茶",
   "kind": "heal1",
   "value": 2,
   "tag": "回复",
   "text": "入场回复 1 点精力"
  }
 },
 "timetable": {
  "id": "timetable",
  "num": "C06",
  "name": "课程表·小课",
  "proto": "课程表",
  "rank": "C",
  "role": "检索 / 干扰",
  "skills": [
   {
    "n": "课表预警",
    "k": "draw",
    "v": 2
   },
   {
    "n": "连堂警告",
    "k": "ctl",
    "v": 2
   }
  ],
  "talent": {
   "name": "助战·课表预警",
   "kind": "draw1",
   "value": 2,
   "tag": "过牌",
   "text": "入场多摸 1 张牌"
  }
 },
 "chalk": {
  "id": "chalk",
  "num": "D01",
  "name": "粉笔头·小粉",
  "proto": "粉笔头",
  "rank": "D",
  "role": "护身 / 干扰",
  "skills": [
   {
    "n": "粉笔护盾",
    "k": "def",
    "v": 1
   },
   {
    "n": "粉灰迷眼",
    "k": "ctl",
    "v": 1
   }
  ],
  "talent": {
   "name": "助战·粉笔护盾",
   "kind": "shield",
   "value": 1,
   "tag": "护身",
   "text": "入场获得 1 层护身（首次受到的伤害 -1）"
  }
 },
 "desk": {
  "id": "desk",
  "num": "D02",
  "name": "课桌·小桌",
  "proto": "课桌",
  "rank": "D",
  "role": "护身 / 检索",
  "skills": [
   {
    "n": "课桌庇护",
    "k": "def",
    "v": 1
   },
   {
    "n": "抽屉藏宝",
    "k": "draw",
    "v": 1
   }
  ],
  "talent": {
   "name": "助战·课桌庇护",
   "kind": "shield",
   "value": 1,
   "tag": "护身",
   "text": "入场获得 1 层护身（首次受到的伤害 -1）"
  }
 },
 "bag": {
  "id": "bag",
  "num": "D03",
  "name": "书包团子",
  "proto": "书包",
  "rank": "D",
  "role": "检索 / 强攻",
  "skills": [
   {
    "n": "收纳妙计",
    "k": "draw",
    "v": 1
   },
   {
    "n": "团子冲撞",
    "k": "atk",
    "v": 1
   }
  ],
  "talent": {
   "name": "助战·收纳妙计",
   "kind": "draw1",
   "value": 1,
   "tag": "过牌",
   "text": "入场多摸 1 张牌"
  }
 },
 "emblem": {
  "id": "emblem",
  "num": "E01",
  "name": "校徽·小徽",
  "proto": "校徽",
  "rank": "E",
  "role": "护身 / 彩蛋",
  "skills": [
   {
    "n": "校徽认证",
    "k": "def",
    "v": 1
   },
   {
    "n": "校规加持",
    "k": "ctl",
    "v": 1
   }
  ],
  "talent": {
   "name": "助战·校徽认证",
   "kind": "shield",
   "value": 1,
   "tag": "护身",
   "text": "入场获得 1 层护身（首次受到的伤害 -1）"
  }
 }
};

export const SPIRIT_TALENT_LIST = Object.values(SPIRIT_TALENTS);

export function spiritTalent(id) { return SPIRIT_TALENTS[id] || null; }

export default { SPIRIT_TALENTS, SPIRIT_TALENT_LIST, spiritTalent };
