/* ============================================================
 * 校园杀 · 学灵系统 v13（对标《三国杀一将成名》将灵 · 优化清单 v2.0 全量落地）
 * 11 页：学灵·详情·聚学斋·学舍·工坊·研学·图鉴·学灵榜·商店·成长之路·招新台
 * 数值轴：评级 E5~S100 / 品质=等级区间 25·50·75·100 / 等级收益 / 品质缩短周期
 * 装备线：词条 1/1/2 条 · 炉子 3 档 · 巧思值保底 · 命名子类型 · 形态穿戴限制
 * 全部尺寸自适应（cqh/cqw），不写死固定像素
 * ============================================================ */
(function () {
  'use strict';
  window.CC = window.CC || {};
  const L3 = () => window.__LV3;
  const now = () => L3().TimeBase.now();
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const RI = { E: 0, D: 1, C: 2, B: 3, A: 4, S: 5 };

  /* ---------- 基础常量 ---------- */
  const RATINGS = ['E', 'D', 'C', 'B', 'A', 'S'];
  const CAP = { E: 5, D: 20, C: 40, B: 60, A: 80, S: 100 };
  const RN = { E: '旁听生', D: '新生', C: '在读生', B: '优等生', A: '学霸', S: '学神' };
  const RC = { E: '#8C8577', D: '#2E8B74', C: '#3A6FB0', B: '#7A4FBF', A: '#D97B2B', S: '#C0392B' };
  const PC = { E: '#8c8577', D: '#5f8f7a', C: '#5c8fc4', B: '#9a7bd0', A: '#e08a3a', S: '#d2432f' };
  const QN = ['普通', '精良', '优秀', '卓越'];
  const QC = ['#9aa0a6', '#3a6fb0', '#7048b8', '#c99a1f'];
  const QMAX = [25, 50, 75, 100];
  const BAND_START = [1, 26, 51, 76];
  const PROBR = [[30, 50], [50, 70], [65, 85], [75, 95]];
  const ADV_ORDER = ['none', 'AA', 'SA', 'SS', 'SSA'];
  const ADV_NAME = { none: '本体', AA: '社团', SA: '校队', SS: '代表队', SSA: '全明星' };
  const EVO_COST_BY_RATING = { E: [], D: [], C: [1], B: [1, 4], A: [1, 4, 9], S: [1, 4, 9] };
  const REBIRTH_COST = { E: 1, D: 1, C: 3, B: 6, A: 10 };
  const REBIRTH_RATE = { E: 1, D: 1, C: 0.9, B: 0.8, A: 0.5 };
  const RATEMAP = { D: 26, C: 36, B: 30, A: 8 };   // E/S 不进招新池（v6.0）
  const STONE = { stoneC: 250, stoneR: 1000, stoneL: 5000 };
  const WALLET = ['voucher', 'ticket', 'credit', 'star', 'chalk'];
  const JU_BASE = { E: 15, D: 20, C: 30, B: 40, A: 45, S: 50 };
  const HOME_BASE = { E: 15, D: 20, C: 30, B: 40, A: 45, S: 50 };
  const STUDY_TIME_SCORE = { 8: 1.0, 10: 1.3, 12: 1.8, 20: 2.4 };
  const STUDY_RATE_SCORE = { E: 0, D: 0.2, C: 0.5, B: 0.8, A: 1.2, S: 1.5 };
  const STUDY_GRADE = ['丙', '乙', '甲', '优'];
  const STUDY_MUL = [1, 1.15, 1.3, 1.5];
  const SK_TYPE = { atk: '强攻', combo: '连击', def: '护身', heal: '恢复', draw: '检索', ctl: '干扰', buff: '鼓舞', prod: '产出', codex: '图鉴', awake: '觉醒', counter: '反击', aoe: '群攻' };
  const SK_SCENE = '校园对决 · 学期闯关 · 活动场';
  const ITEM_META = {
    credit: { n: '学分', c: '#D9A441', g: '分' },
    stoneC: { n: '学能卡·小', c: '#6FA8E8', g: '能' },
    stoneR: { n: '学能卡·中', c: '#7A4FBF', g: '能' },
    stoneL: { n: '学能卡·大', c: '#D97B2B', g: '能' },
    evoStone: { n: '升学推荐信', c: '#3A6FB0', g: '荐' },
    transmute: { n: '跳级申请表', c: '#C0392B', g: '跳' },
    transmuteH: { n: '校长推荐信', c: '#C9A227', g: '校' },
    invokeTicket: { n: '招新报名表', c: '#D97B2B', g: '招' },
    spiritShardB: { n: '学灵碎片·B', c: '#3A6FB0', g: '碎' },
    spiritShardA: { n: '学灵碎片·A', c: '#D97B2B', g: '碎' },
    spiritShardS: { n: '学灵碎片·S', c: '#C0392B', g: '碎' },
    pickD: { n: 'D 级自选券', c: '#5f8f7a', g: '选' },
    pickC: { n: 'C 级自选券', c: '#5c8fc4', g: '选' },
    pickB: { n: 'B 级自选券', c: '#9a7bd0', g: '选' },
    pickA: { n: 'A 级自选券', c: '#e08a3a', g: '选' },
    pickS: { n: 'S 级自选券', c: '#d2432f', g: '选' },
    luckyBag: { n: '校园福袋', c: '#E3B54A', g: '袋' },
    paper: { n: '宣纸', c: '#B8A88A', g: '纸' },
    cloth: { n: '云锦', c: '#9A6B8F', g: '锦' },
    inkstone: { n: '砚石', c: '#5E6B7A', g: '砚' },
    hourglass: { n: '课间十分钟', c: '#E3B54A', g: '课' },
  };
  /* ---------- 学灵图鉴（48 只 · S15/A16/B7/C6/D3/E1 · v6.0） ---------- */
  const C = [
    { id: 'qin', num: 'S01', name: '音乐教室·钢琴', proto: '钢琴', r: 'S', q: 4, role: '输出 / 爆发', img: 'assets/xl/sp_qin.webp', big: 'assets/v13/sp_qin.webp',
      sk: [{ n: '琴音清场', k: 'aoe', v: 4 }, { n: '燃烧节拍', k: 'atk', v: 4 }],
      lines: ['这一首，献给全场。', '节拍起来，别停。'],
      bio: '音乐教室的钢琴，每天最早到琴房，把琴盖擦得发亮，说清晨的琴键最听话。校庆演出前，它会替紧张的社团成员多弹一遍前奏，再催大家回去练。', motto: '第一个到，最后一个走', assist: '2026 学年', out: { k: 'stoneL', n: 3, h: 24 },
      obtain: { main: 'transmute', alt: ['shard','pay','task'] }, shard: 200, batch: 'B1' },
    { id: 'whistle', num: 'S02', name: '军训教官·哨子', proto: '哨子', r: 'S', q: 4, role: '控制 / 输出', img: 'assets/v13/sp_whistle_a.webp', big: 'assets/v13/sp_whistle.webp',
      sk: [{ n: '集合哨', k: 'ctl', v: 4 }, { n: '军姿武魂', k: 'atk', v: 4 }],
      lines: ['全体都有，集合！', '站直了，别动。'],
      bio: '军训教官的哨子，挂在操场边的树杈上，吹一声能让整排人立刻站直。午休时它却把哨子含在嘴里不响，只点头示意大家去树荫下歇会儿。', motto: '哨响人到，绝不含糊', assist: '2026 学年', out: { k: 'hourglass', n: 8, h: 12 },
      obtain: { main: 'transmute', alt: ['shard','pay','task'] }, shard: 200, batch: 'B1' },
    { id: 'torch', num: 'S03', name: '宿管·手电', proto: '手电', r: 'S', q: 4, role: '控制 / 过牌', img: 'assets/v13/sp_torch_a.webp', big: 'assets/v13/sp_torch.webp',
      sk: [{ n: '熄灯巡查', k: 'ctl', v: 4 }, { n: '查寝归心', k: 'ctl', v: 4 }],
      lines: ['熄灯了，都回屋。', '手电一照，谁也别藏。'],
      bio: '宿管阿姨的手电，每晚十点半准时在楼道里扫一圈，照见没关的灯就轻轻敲两下门。它记得每一间的熄灯时间，也记得谁偷偷在走廊背单词。', motto: '灯灭之前，我都在', assist: '2026 学年', out: { k: 'stoneL', n: 2, h: 24 },
      obtain: { main: 'transmute', alt: ['shard','pay','task'] }, shard: 200, batch: 'B1' },
    { id: 'ladle', num: 'S04', name: '食堂·大勺', proto: '大勺', r: 'S', q: 4, role: '恢复 / 反击', img: 'assets/v13/sp_ladle_a.webp', big: 'assets/v13/sp_ladle.webp',
      sk: [{ n: '多打一勺', k: 'heal', v: 4 }, { n: '颠勺反戈', k: 'counter', v: 4 }],
      lines: ['多打一勺，别说话。', '手抖？那叫颠勺。'],
      bio: '食堂窗口的大勺，舀肉时总要抖两下，却总在最后悄悄多添半勺。它认得每个赶时间的学生的饭盒，总把还热的菜推到最上面，冬天还会把汤桶盖好。', motto: '手可以抖，心不能偏', assist: '2026 学年', out: { k: 'luckyBag', n: 1, h: 24 },
      obtain: { main: 'transmute', alt: ['shard','pay','task'] }, shard: 200, batch: 'B1' },
    { id: 'badge', num: 'S05', name: '学生会长·徽章', proto: '校徽', r: 'S', q: 4, role: '控制 / 输出', img: 'assets/v13/sp_badge_a.webp', big: 'assets/v13/sp_badge.webp',
      sk: [{ n: '会长训话', k: 'ctl', v: 4 }, { n: '伏见名单', k: 'draw', v: 4 }],
      lines: ['学生会查人，站好。', '名单上有你，跑不掉。'],
      bio: '学生会的校徽别在胸口，检查时走路带风，本子上记满迟到名单。可运动会那天，它会把整本名单折成纸飞机，给跑最后一名的同学加油。', motto: '规矩在前，人情在心', assist: '2026 学年', out: { k: 'stoneL', n: 2, h: 24 },
      obtain: { main: 'transmute', alt: ['shard','pay','task'] }, shard: 200, batch: 'B1' },
    { id: 'pom', num: 'S06', name: '啦啦队·花球', proto: '花球', r: 'S', q: 4, role: '鼓舞 / 群攻', img: 'assets/v13/sp_pom_a.webp', big: 'assets/v13/sp_pom.webp',
      sk: [{ n: '花球加油', k: 'buff', v: 4 }, { n: '啦啦队形', k: 'aoe', v: 4 }],
      lines: ['加油！加油！我们班第一！', '队形拉开，全场都要看！'],
      bio: '啦啦队的花球总在操场边晃，训练时比谁都认真，喊哑了嗓子也不肯停。它在每场比赛前给队员别好发卡，说全员到齐才叫主场，比赛输了也照样跳到最后一秒。', motto: '手举高一点，声再大一点', assist: '2026 学年', out: { k: 'stoneL', n: 2, h: 24 },
      obtain: { main: 'transmute', alt: ['shard','pay','task'] }, shard: 200, batch: 'B1' },
    { id: 'solver', num: 'S07', name: '奥赛班·解题王', proto: '竞赛班', r: 'S', q: 4, role: '检索 / 过牌', img: 'assets/v13/sp_solver_a.webp', big: 'assets/v13/sp_solver.webp',
      sk: [{ n: '解题如神', k: 'draw', v: 4 }, { n: '草稿成山', k: 'draw', v: 4 }],
      lines: ['这题，有三种解法。', '草稿纸，再来三张。'],
      bio: '奥赛班的解题王，草稿纸永远写满三种颜色，讲题时会把笔帽咬得咔咔响。它喜欢把难题拆成三步，再笑着说其实不难，只是你没想到。', motto: '先想清楚，再落笔', assist: '2026 学年', out: { k: 'paper', n: 6, h: 12 },
      obtain: { main: 'transmute', alt: ['shard','pay','task'] }, shard: 200, batch: 'B1' },
    { id: 'redpen', num: 'S08', name: '教务主任·红笔', proto: '红笔', r: 'S', q: 4, role: '控制 / 干扰', img: 'assets/v13/sp_redpen_a.webp', big: 'assets/v13/sp_redpen.webp',
      sk: [{ n: '红笔批改', k: 'ctl', v: 4 }, { n: '点化错题', k: 'ctl', v: 4 }],
      lines: ['错题，重做。', '红笔一点，全对。'],
      bio: '教务主任的红笔，批卷时快得像风，错一个标点都要圈出来。晚自习后它会留在办公室，把没人问的错题重新抄一遍，放在成绩单旁，一页也不肯落下。', motto: '错一遍可以，两遍不行', assist: '2026 学年', out: { k: 'stoneL', n: 3, h: 24 },
      obtain: { main: 'transmute', alt: ['shard','pay','task'] }, shard: 200, batch: 'B1' },
    { id: 'jersey', num: 'S09', name: '校队·10号', proto: '球衣', r: 'S', q: 4, role: '连击 / 输出', img: 'assets/v13/sp_jersey_a.webp', big: 'assets/v13/sp_jersey.webp',
      sk: [{ n: '十号突破', k: 'combo', v: 4 }, { n: '快攻征南', k: 'atk', v: 4 }],
      lines: ['把球给我。', '十号上篮，两分。'],
      bio: '校队的十号球衣，洗得发白也舍不得换，背后号码是上一届队长亲手缝的。比赛前它会把护腕分给替补，说只要在场上，谁穿都一样，十号不是号码，是有人等你上场。', motto: '把球给我，看我的', assist: '2026 学年', out: { k: 'stoneL', n: 2, h: 24 },
      obtain: { main: 'transmute', alt: ['shard','pay','task'] }, shard: 200, batch: 'B1' },
    { id: 'scissors', num: 'S10', name: '理发社·飞剪', proto: '剪刀', r: 'S', q: 4, role: '强攻 / 连击', img: 'assets/v13/sp_scissors_a.webp', big: 'assets/v13/sp_scissors.webp',
      sk: [{ n: '飞剪削发', k: 'atk', v: 4 }, { n: '隐身剪', k: 'combo', v: 4 }],
      lines: ['剪头吗？十块。', '别怕，我剪过很多次了。'],
      bio: '理发社的飞剪，挂在小镜子旁，课间十分钟也能给同学修个刘海。它剪得又快又稳，只是每次收钱都被劝着抹掉零头，最后只收个糖，说手稳比什么都强。', motto: '剪短一点，精神一点', assist: '2026 学年', out: { k: 'hourglass', n: 10, h: 12 },
      obtain: { main: 'transmute', alt: ['shard','pay','task'] }, shard: 200, batch: 'B1' },
    { id: 'cap', num: 'S11', name: '学士之灵·拨穗', proto: '学士帽', r: 'S', q: 4, role: '鼓舞 / 检索', img: 'assets/v10/spirit_cap.webp', big: 'assets/v13/sp_cap.webp',
      sk: [{ n: '拨穗授业', k: 'buff', v: 4 }, { n: '学富五车', k: 'draw', v: 4 }],
      lines: ['拨穗一次，四年就结束了。', '学富五车，压你一头。'],
      bio: '学士帽上的拨穗，毕业季才被人想起，平时只在柜子顶上打盹。可每到六月，它会慢慢走遍每间教室，替熬夜赶论文的人把帽子扶正，一滴泪也没落下。', motto: '拨过去，就是新的开始', assist: '2026 学年', out: { k: 'stoneL', n: 4, h: 24 },
      obtain: { main: 'transmute', alt: ['shard','pay','task'] }, shard: 200, batch: 'B1' },
    { id: 'shu', num: 'S12', name: '书法社·墨白', proto: '书法社', r: 'S', q: 4, role: '干扰 / 护身', img: 'assets/xl/sp_shu.webp', big: 'assets/v13/sp_shu.webp',
      sk: [{ n: '墨白开卷', k: 'ctl', v: 4 }, { n: '书香护卷', k: 'def', v: 4 }],
      lines: ['字要写正，人要站直。', '字正则心正。'],
      bio: '书法社的墨白，砚台边总摆着一杯清茶，写字前先把袖子挽到手腕。它不爱说话，只在别人写歪时轻轻按住纸角，再递一张新的，纸角压得平平整整。', motto: '字要正，心也要正', assist: '2026 学年', out: { k: 'stoneL', n: 2, h: 24 },
      obtain: { main: 'transmute', alt: ['shard','pay','task'] }, shard: 200, batch: 'B1' },
    { id: 'gu', num: 'S13', name: '鼓号队·雷音', proto: '鼓号队', r: 'S', q: 4, role: '群攻 / 鼓舞', img: 'assets/v13/sp_gu_a.webp', big: 'assets/v13/sp_gu.webp',
      sk: [{ n: '雷音震卷', k: 'aoe', v: 4 }, { n: '鼓点催阵', k: 'buff', v: 4 }],
      lines: ['运动会开场，看我们的。', '鼓点起了，别掉队。'],
      bio: '鼓号队的雷音，挂在礼堂后墙，运动会前一周就开始吵人。它敲起来震得胸口发麻，却总把最重的一槌留给落队的同学，好让他跟上，好让脚步落回拍子上。', motto: '鼓点没停，队伍别散', assist: '2026 学年', out: { k: 'stoneL', n: 2, h: 24 },
      obtain: { main: 'transmute', alt: ['shard','pay','task'] }, shard: 200, batch: 'B1' },
    { id: 'yin', num: 'S14', name: '校印·朱砂', proto: '校印', r: 'S', q: 4, role: '控制 / 强攻', img: 'assets/v13/sp_yin_a.webp', big: 'assets/v13/sp_yin.webp',
      sk: [{ n: '朱砂镇卷', k: 'ctl', v: 4 }, { n: '朱砂落章', k: 'atk', v: 4 }],
      lines: ['盖了章，才算数。', '一印落下，定音。'],
      bio: '校印朱砂，锁在教务处抽屉里，盖章前要先把印泥揉匀。它一年只醒几次，却记得每张奖状和每份检讨书，落下时一样郑重，从不偏谁，也不改字句。', motto: '一印下去，就算数', assist: '2026 学年', out: { k: 'inkstone', n: 6, h: 12 },
      obtain: { main: 'transmute', alt: ['shard','pay','task'] }, shard: 200, batch: 'B1' },
    { id: 'cat', num: 'S15', name: '校猫·橘座', proto: '校园猫', r: 'S', q: 4, role: '干扰 / 连击', img: 'assets/v13/sp_cat_a.webp', big: 'assets/v13/sp_cat.webp',
      sk: [{ n: '巡视领地', k: 'ctl', v: 4 }, { n: '猫爪拍桌', k: 'combo', v: 4 }],
      lines: ['摸可以，别揪尾巴。', '这片操场，归我。'],
      bio: '校猫橘座，常年睡在图书馆门口的石阶上，谁摸都行，就是不让碰尾巴。食堂阿姨会留一条小鱼给它，它吃完便去操场巡一圈，天黑前准回图书馆门口。', motto: '这所学校，我罩的', assist: '2026 学年', out: { k: 'luckyBag', n: 1, h: 24 },
      obtain: { main: 'transmute', alt: ['shard','pay','task'] }, shard: 200, batch: 'B1' },
    { id: 'qi', num: 'A01', name: '棋社·星罗', proto: '象棋社', r: 'A', q: 3, role: '控制 / 检索', img: 'assets/xl/sp_qi.webp', big: 'assets/v13/sp_qi.webp',
      sk: [{ n: '星罗棋布', k: 'ctl', v: 3 }, { n: '一子定局', k: 'draw', v: 3 }],
      lines: ['社团招新，来下一盘？', '这一子，定输赢。'],
      bio: '棋社的星罗，首战总把棋盘摆在走廊最亮处，边下边讲棋谱。它随身带一盒磨损的棋子，遇到想学的人就分出黑子，说先输一局再谈赢。', motto: '落子之前，先想三步', assist: '2026 学年', out: { k: 'stoneL', n: 1, h: 12 },
      obtain: { main: 'gacha', alt: ['task','pay','shard'] }, shard: 150, batch: 'B1' },
    { id: 'sha', num: 'A02', name: '校钟·寸阴', proto: '校钟', r: 'A', q: 3, role: '干扰 / 连击', img: 'assets/v13/sp_sha_a.webp', big: 'assets/v13/sp_sha.webp',
      sk: [{ n: '钟声回响', k: 'ctl', v: 3 }, { n: '寸阴必争', k: 'combo', v: 3 }],
      lines: ['迟到一分钟，也算迟到。', '钟响三下，全部回班。'],
      bio: '校钟寸阴，敲钟前会先把绳子理直，数到第三下才用力。迟到的人最怕它，可它也会在暴雨天提前两分钟响，让大家路上慢点，这份准点谁也赖不掉。', motto: '钟声不等人，别迟到', assist: '2026 学年', out: { k: 'hourglass', n: 5, h: 12 },
      obtain: { main: 'gacha', alt: ['task','pay','shard'] }, shard: 150, batch: 'B1' },
    { id: 'deng', num: 'A03', name: '自习室·长明', proto: '晚自习室', r: 'A', q: 3, role: '检索 / 恢复', img: 'assets/v13/sp_deng_a.webp', big: 'assets/v13/sp_deng.webp',
      sk: [{ n: '长明灯暖', k: 'draw', v: 3 }, { n: '留灯等人', k: 'heal', v: 3 }],
      lines: ['灯还亮着，再刷一套。', '灯不灭，人别走。'],
      bio: '自习室的长明灯，整晚都不肯灭，照亮最后一排的错题本。保安来催关门时，它就慢慢暗一格，等同学收拾好书包再暗下去，把最后一道题照完。', motto: '灯还亮着，就再写一页', assist: '2026 学年', out: { k: 'stoneL', n: 1, h: 12 },
      obtain: { main: 'gacha', alt: ['task','pay','shard'] }, shard: 150, batch: 'B1' },
    { id: 'star', num: 'A04', name: '星灯·夜读', proto: '台灯', r: 'A', q: 3, role: '强攻 / 护身', img: 'assets/v10/spirit_star.webp', big: 'assets/v13/sp_star.webp',
      sk: [{ n: '星火燎原', k: 'atk', v: 3 }, { n: '灯下护航', k: 'def', v: 3 }],
      lines: ['一盏灯，烧穿整张卷子。', '我照着，你接着写。'],
      bio: '星灯夜读，灯罩上贴着上一届留下的倒计时纸条，光很稳也不晃眼。它只认准一个座位，谁坐过去就把光调亮一点，谁也不许偷懒，说陪读到熄灯。', motto: '灯在，卷子就得写完', assist: '2026 学年', out: { k: 'stoneL', n: 1, h: 12 },
      obtain: { main: 'pay', alt: ['gacha','task'] }, shard: 150, batch: 'B1' },
    { id: 'jian', num: 'A05', name: '击剑社·青锋', proto: '击剑社', r: 'A', q: 3, role: '强攻 / 护身', img: 'assets/xl/sp_jian.webp', big: 'assets/v13/sp_jian.webp',
      sk: [{ n: '亮剑一击', k: 'atk', v: 3 }, { n: '亮剑护身', k: 'def', v: 3 }],
      lines: ['社费交了吗？先接我一剑。', '亮了剑，就别收回去。'],
      bio: '击剑社的青锋，收在社团柜最里面，剑尖永远指向墙上的社训。社员交费时它总疑心别人少给，可训练时又第一个把护具递给新人，说护具比输赢要紧。', motto: '亮了剑，就别收回去', assist: '2026 学年', out: { k: 'stoneL', n: 1, h: 12 },
      obtain: { main: 'gacha', alt: ['task','pay','shard'] }, shard: 150, batch: 'B1' },
    { id: 'choir', num: 'A06', name: '合唱团·和声', proto: '合唱团', r: 'A', q: 3, role: '干扰 / 恢复', img: 'assets/v13/sp_choir_a.webp', big: 'assets/v13/sp_choir.webp',
      sk: [{ n: '高音破防', k: 'ctl', v: 3 }, { n: '和声柱', k: 'heal', v: 3 }],
      lines: ['一、二、三，起——', '高音，破了你的防。'],
      bio: '合唱团的和声，站在第一排中间，起音时要先清清嗓子。它最怕有人抢拍，却会在破音时笑着重来一遍，把整个声部都拉回来，还替我补上没唱稳的低音。', motto: '声音齐了，才叫合唱', assist: '2026 学年', out: { k: 'stoneL', n: 1, h: 12 },
      obtain: { main: 'gacha', alt: ['task','pay','shard'] }, shard: 150, batch: 'B1' },
    { id: 'astro', num: 'A07', name: '天文社·望星', proto: '天文社', r: 'A', q: 3, role: '检索 / 控制', img: 'assets/v13/sp_astro_a.webp', big: 'assets/v13/sp_astro.webp',
      sk: [{ n: '流星许愿', k: 'draw', v: 3 }, { n: '星图推演', k: 'ctl', v: 3 }],
      lines: ['今晚云散，能看见木星。', '许个愿，快点。'],
      bio: '天文社的望星，把望远镜架在楼顶，云一出就急得转圈。它记得每颗星的方位，也记得给冻手的同学递上一副旧手套，说星星不会催人。', motto: '云散了，就抬头看看', assist: '2026 学年', out: { k: 'paper', n: 4, h: 12 },
      obtain: { main: 'gacha', alt: ['task','pay','shard'] }, shard: 150, batch: 'B1' },
    { id: 'paper', num: 'A08', name: '校报主编·铅字', proto: '校报', r: 'A', q: 3, role: '检索 / 强攻', img: 'assets/v13/sp_paper_a.webp', big: 'assets/v13/sp_paper.webp',
      sk: [{ n: '铅字印刷', k: 'draw', v: 3 }, { n: '头版头条', k: 'atk', v: 3 }],
      lines: ['明天头版，猜猜是谁。', '头版，留给你。'],
      bio: '校报主编铅字，常趴在印刷室改版样，红笔圈得比正文还密。它爱追问谁的稿子还没交，最后却总熬夜补完整个版面，第二天照常第一个到印刷室。', motto: '头版不等人，稿子快点', assist: '2026 学年', out: { k: 'stoneL', n: 1, h: 12 },
      obtain: { main: 'gacha', alt: ['task','pay','shard'] }, shard: 150, batch: 'B1' },
    { id: 'debate', num: 'A09', name: '辩论社·舌剑', proto: '辩论社', r: 'A', q: 3, role: '干扰 / 控制', img: 'assets/v13/sp_debate_a.webp', big: 'assets/v13/sp_debate.webp',
      sk: [{ n: '舌战连珠', k: 'ctl', v: 3 }, { n: '离间反问', k: 'ctl', v: 3 }],
      lines: ['我方一辩，请对方辩友正面回答。', '你确定要对线？'],
      bio: '辩论社的舌剑，上场前把论点写在手心，说到激动就敲桌子。它享受被反驳，还常说对手越强，赢得越有意思，赛后却把水递给刚赢过自己的人。', motto: '请正面回答我的问题', assist: '2026 学年', out: { k: 'stoneL', n: 1, h: 12 },
      obtain: { main: 'gacha', alt: ['task','pay','shard'] }, shard: 150, batch: 'B1' },
    { id: 'tube', num: 'A10', name: '实验社·试管', proto: '实验社', r: 'A', q: 3, role: '强攻 / 群攻', img: 'assets/v13/sp_tube_a.webp', big: 'assets/v13/sp_tube.webp',
      sk: [{ n: '试管沸腾', k: 'atk', v: 3 }, { n: '爆燃实验', k: 'aoe', v: 3 }],
      lines: ['别晃，会炸。', '数据记录：爆燃成功。'],
      bio: '实验社的试管，总被摆成一排，标签贴得歪歪扭扭。它记不清谁拿了多少量，却每次爆燃都先举高试管让人看清结果，说炸了也要知道为什么炸。', motto: '别晃，让我先记数据', assist: '2026 学年', out: { k: 'inkstone', n: 4, h: 12 },
      obtain: { main: 'gacha', alt: ['task','pay','shard'] }, shard: 150, batch: 'B1' },
    { id: 'hoop', num: 'A11', name: '篮球社·篮板', proto: '篮球社', r: 'A', q: 3, role: '强攻 / 觉醒', img: 'assets/v13/sp_hoop_a.webp', big: 'assets/v13/sp_hoop.webp',
      sk: [{ n: '篮板暴扣', k: 'atk', v: 3 }, { n: '压哨觉醒', k: 'awake', v: 3 }],
      lines: ['篮板是我的，篮筐也是。', '压哨球，进！'],
      bio: '篮球社的篮板，边角被球砸得掉了漆，还是死死钉在架上。它不喜欢别人挂筐，却总把弹进网的球送给场边最矮的观众，说站得高也要记得低头看人。', motto: '球在篮筐下，我说了算', assist: '2026 学年', out: { k: 'stoneL', n: 1, h: 12 },
      obtain: { main: 'gacha', alt: ['task','pay','shard'] }, shard: 150, batch: 'B1' },
    { id: 'sprint', num: 'A12', name: '田径社·疾风', proto: '田径社', r: 'A', q: 3, role: '连击 / 强攻', img: 'assets/v13/sp_sprint_a.webp', big: 'assets/v13/sp_sprint.webp',
      sk: [{ n: '百米冲刺', k: 'combo', v: 3 }, { n: '抢跑压制', k: 'atk', v: 3 }],
      lines: ['各就位——预备——', '抢跑？那叫战术。'],
      bio: '田径社的疾风，跑道上最怕抢跑，起跑前却总要回头看一眼队友。它把旧钉鞋借给新生，说鞋可以旧，脚步不能慢，追上来的人比冲线的人更值得回头。', motto: '枪响了，就别回头', assist: '2026 学年', out: { k: 'hourglass', n: 4, h: 12 },
      obtain: { main: 'gacha', alt: ['task','pay','shard'] }, shard: 150, batch: 'B1' },
    { id: 'shutter', num: 'A13', name: '摄影社·快门', proto: '摄影社', r: 'A', q: 3, role: '干扰 / 护身', img: 'assets/v13/sp_shutter_a.webp', big: 'assets/v13/sp_shutter.webp',
      sk: [{ n: '快门定格', k: 'ctl', v: 3 }, { n: '镜头转移', k: 'def', v: 3 }],
      lines: ['别动，这张能当毕业照。', '镜头一转，主角换人。'],
      bio: '摄影社的快门，总比人动作快半拍，抓拍到的多半是闭眼照。它把这些照片贴满社团墙，说最难看的才最像那年，镜头不会替人撒谎，一张也不删。', motto: '别动，这张真能看', assist: '2026 学年', out: { k: 'stoneL', n: 1, h: 12 },
      obtain: { main: 'gacha', alt: ['task','pay','shard'] }, shard: 150, batch: 'B1' },
    { id: 'medic', num: 'A14', name: '医务室·白鸽', proto: '校医室', r: 'A', q: 3, role: '恢复 / 鼓舞', img: 'assets/v13/sp_medic_a.webp', big: 'assets/v13/sp_medic.webp',
      sk: [{ n: '校医包扎', k: 'heal', v: 3 }, { n: '病假条', k: 'buff', v: 3 }],
      lines: ['哪里不舒服？先量体温。', '病假条开好了，明天别来。'],
      bio: '医务室的白鸽，药柜里什么都备着，连创可贴都分大小号。它最烦装病的人，却会陪着真发烧的同学等到家长来，药箱里永远留着一包退烧贴。', motto: '先量体温，再说别的', assist: '2026 学年', out: { k: 'stoneL', n: 1, h: 12 },
      obtain: { main: 'gacha', alt: ['task','pay','shard'] }, shard: 150, batch: 'B1' },
    { id: 'index', num: 'A15', name: '图书管理员·索引', proto: '图书馆', r: 'A', q: 3, role: '检索 / 过牌', img: 'assets/v13/sp_index_a.webp', big: 'assets/v13/sp_index.webp',
      sk: [{ n: '索引检索', k: 'draw', v: 3 }, { n: '借阅登记', k: 'draw', v: 3 }],
      lines: ['这本书，我替你留了。', '还书日期到了，别装没看见。'],
      bio: '图书管理员的索引，记得每本书在第几排，也记得谁欠了几本没还。它把破损的书一页页补好，再把借阅卡夹回最前面，书脊朝外，像排队点名。', motto: '还书日期，别装没看见', assist: '2026 学年', out: { k: 'paper', n: 4, h: 12 },
      obtain: { main: 'gacha', alt: ['task','pay','shard'] }, shard: 150, batch: 'B1' },
    { id: 'sleeve', num: 'A16', name: '志愿者社·红袖', proto: '志愿者社', r: 'A', q: 3, role: '护身 / 恢复', img: 'assets/v13/sp_sleeve_a.webp', big: 'assets/v13/sp_sleeve.webp',
      sk: [{ n: '值周站岗', k: 'def', v: 3 }, { n: '再起一岗', k: 'heal', v: 3 }],
      lines: ['红袖章一戴，整条走廊归我管。', '倒下？我还能再站一班。'],
      bio: '志愿者社的红袖，活动时第一个站在路口，下雨就举伞送人。它站一整天也少说话，只在别人道谢时摆摆手，说顺路，红袖章不是摆设。', motto: '红袖在，路就有人管', assist: '2026 学年', out: { k: 'stoneL', n: 1, h: 12 },
      obtain: { main: 'gacha', alt: ['task','pay','shard'] }, shard: 150, batch: 'B1' },
    { id: 'workbook', num: 'B01', name: '作业本·叠叠', proto: '作业本', r: 'B', q: 2, role: '护身 / 恢复', img: 'assets/v13/sp_workbook_a.webp', big: 'assets/v13/sp_workbook.webp',
      sk: [{ n: '本子护盾', k: 'def', v: 2 }, { n: '加页作业', k: 'ctl', v: 2 }],
      lines: ['本子这么厚，替你挡着。', '今天也要交齐哦。'],
      bio: '作业本的叠叠，越写越厚，边角卷起也不肯散开。它记得谁没交作业，却总在老师查之前把缺的那本悄悄补上，页脚还画着小小的勾，说少一本都不算齐。', motto: '交齐了，才算放学', assist: '2026 学年', out: { k: 'stoneR', n: 2, h: 8 },
      obtain: { main: 'gacha', alt: ['task','pay','shard'] }, shard: 100, batch: 'B1' },
    { id: 'eraser2', num: 'B02', name: '黑板擦·灰灰', proto: '黑板擦', r: 'B', q: 2, role: '群攻 / 干扰', img: 'assets/v13/sp_eraser2_a.webp', big: 'assets/v13/sp_eraser2.webp',
      sk: [{ n: '粉尘迷雾', k: 'aoe', v: 2 }, { n: '擦掉重点', k: 'ctl', v: 2 }],
      lines: ['一擦，全班都看不见。', '擦不干净的，就当没留。'],
      bio: '黑板擦的灰灰，拍一下就扬起一阵白雾，落在讲台上像下了小雪。它擦掉过无数公式，只在值日生走时把粉笔头排回盒里，下次还能接着擦。', motto: '擦干净了，重新写', assist: '2026 学年', out: { k: 'paper', n: 3, h: 8 },
      obtain: { main: 'gacha', alt: ['task','pay','shard'] }, shard: 100, batch: 'B1' },
    { id: 'speaker', num: 'B03', name: '广播喇叭·小广', proto: '校园广播', r: 'B', q: 2, role: '鼓舞 / 强攻', img: 'assets/v13/sp_speaker_a.webp', big: 'assets/v13/sp_speaker.webp',
      sk: [{ n: '眼保健操', k: 'buff', v: 2 }, { n: '全校通知', k: 'atk', v: 2 }],
      lines: ['眼保健操，现在开始。', '同学们，请回到教室。'],
      bio: '广播喇叭的小广，挂在教学楼拐角，早操前总先咳嗽一声试音。它放过无数遍眼保健操，也偷偷播过给某位老师点的生日歌，全校都听见了。', motto: '同学们，请回到教室', assist: '2026 学年', out: { k: 'stoneR', n: 2, h: 10 },
      obtain: { main: 'gacha', alt: ['task','pay','shard'] }, shard: 100, batch: 'B1' },
    { id: 'suan', num: 'B04', name: '计算器·金珠', proto: '计算器', r: 'B', q: 2, role: '检索 / 干扰', img: 'assets/v13/sp_suan_a.webp', big: 'assets/v13/sp_suan.webp',
      sk: [{ n: '金珠记账', k: 'draw', v: 2 }, { n: '一键归零', k: 'ctl', v: 2 }],
      lines: ['一珠一位，分毫不差。', '归零，重算。'],
      bio: '计算器的金珠，按键磨得看不清数字，算账却从不出错。它替社团管过班费，每次对账都要把零头念三遍才放心，连一分钱都不肯放过。', motto: '归零重算，分毫不差', assist: '2026 学年', out: { k: 'stoneR', n: 2, h: 8 },
      obtain: { main: 'gacha', alt: ['task','pay','shard'] }, shard: 100, batch: 'B1' },
    { id: 'he', num: 'B05', name: '纸鹤·千羽', proto: '纸鹤', r: 'B', q: 2, role: '连击 / 鼓舞', img: 'assets/v13/sp_he_a.webp', big: 'assets/v13/sp_he.webp',
      sk: [{ n: '千羽疾书', k: 'combo', v: 2 }, { n: '千纸成翼', k: 'buff', v: 2 }],
      lines: ['折够一千只，愿望会实现吗？', '一千只，飞给你看。'],
      bio: '纸鹤的千羽，折了满满一罐，翅膀上写满不同的愿望。它相信折够一千只就能实现，却总把最后一只留给别人许愿，说愿望要留给更需要的人。', motto: '一千只，飞给你看', assist: '2026 学年', out: { k: 'stoneR', n: 2, h: 8 },
      obtain: { main: 'gacha', alt: ['task','pay','shard'] }, shard: 100, batch: 'B1' },
    { id: 'ink', num: 'B06', name: '墨滴·黑黑', proto: '墨水', r: 'B', q: 2, role: '干扰 / 强攻', img: 'assets/v10/spirit_ink.webp', big: 'assets/v13/sp_ink.webp',
      sk: [{ n: '墨染封笔', k: 'ctl', v: 2 }, { n: '浓墨重彩', k: 'atk', v: 2 }],
      lines: ['手别抖，一滴毁全篇。', '一滴，染满整篇。'],
      bio: '墨滴的黑黑，趴在砚台边，稍一走神就溅到袖口。它喜欢在宣纸上晕开，也喜欢提醒写字的人，工整比花哨更耐看，一滴就能看出一篇字的脾气。', motto: '一滴下去，就别回头', assist: '2026 学年', out: { k: 'inkstone', n: 3, h: 8 },
      obtain: { main: 'gacha', alt: ['task','pay','shard'] }, shard: 100, batch: 'B1' },
    { id: 'hua', num: 'B07', name: '美术社·丹青', proto: '美术社', r: 'B', q: 2, role: '鼓舞 / 干扰', img: 'assets/xl/sp_hua.webp', big: 'assets/v13/sp_hua.webp',
      sk: [{ n: '妙笔生花', k: 'buff', v: 2 }, { n: '丹青障目', k: 'ctl', v: 2 }],
      lines: ['这幅我画了三节晚自习。', '看画，别看人。'],
      bio: '美术社的丹青，颜料盒挤得乱七八糟，却记得每种颜色的位置。它画得慢，常被催稿，仍要把最后一片树叶点完才肯收笔，说画完才算真的来过。', motto: '画还没干，别碰它', assist: '2026 学年', out: { k: 'stoneR', n: 2, h: 10 },
      obtain: { main: 'gacha', alt: ['task','pay','shard'] }, shard: 100, batch: 'B1' },
    { id: 'rubber', num: 'C01', name: '橡皮擦·小擦', proto: '橡皮擦', r: 'C', q: 1, role: '干扰 / 连击', img: 'assets/v13/sp_rubber_a.webp', big: 'assets/v13/sp_rubber.webp',
      sk: [{ n: '擦除笔误', k: 'ctl', v: 2 }, { n: '越擦越小', k: 'combo', v: 2 }],
      lines: ['写错了？交给我。', '再擦，我就没了。'],
      bio: '橡皮擦的小擦，越用越小，边角被磨得圆圆的。它从不抱怨被反复擦掉的字，只担心自己哪天不够用，来不及救下错题，下次还能再擦一行。', motto: '写错了？交给我来擦', assist: '2026 学年', out: { k: 'stoneC', n: 3, h: 6 },
      obtain: { main: 'gacha', alt: ['task','shard'] }, shard: 40, batch: 'B1' },
    { id: 'duty', num: 'C02', name: '值日牌·小值', proto: '值日牌', r: 'C', q: 1, role: '干扰 / 鼓舞', img: 'assets/v13/sp_duty_a.webp', big: 'assets/v13/sp_duty.webp',
      sk: [{ n: '值日督查', k: 'ctl', v: 2 }, { n: '扣分警告', k: 'buff', v: 2 }],
      lines: ['地没扫完，谁都不许走。', '扣分本拿来。'],
      bio: '值日牌的小值，挂在门后，谁拿谁就得干到最后。它记着每个人倒垃圾的次数，也偷偷替请假的同学扫完了走廊，扫帚却总靠在门边等人。', motto: '扫完地，才能走人', assist: '2026 学年', out: { k: 'stoneC', n: 3, h: 6 },
      obtain: { main: 'gacha', alt: ['task','shard'] }, shard: 40, batch: 'B1' },
    { id: 'bell', num: 'C03', name: '校铃·叮当', proto: '电铃', r: 'C', q: 1, role: '群攻 / 连击', img: 'assets/v13/sp_bell_a.webp', big: 'assets/v13/sp_bell.webp',
      sk: [{ n: '铃响集合', k: 'aoe', v: 2 }, { n: '下课铃响', k: 'combo', v: 2 }],
      lines: ['铃一响，我说了算。', '下课，解散。'],
      bio: '校铃的叮当，下课前就等在电闸旁，铃声响得比谁都准。它最喜欢放学那一声，也记住每个赶在铃前冲进教室的人，还替睡过头的人多留了两分钟。', motto: '铃一响，都得听我的', assist: '2026 学年', out: { k: 'hourglass', n: 4, h: 6 },
      obtain: { main: 'gacha', alt: ['task','shard'] }, shard: 40, batch: 'B1' },
    { id: 'card', num: 'C04', name: '饭卡·小饭', proto: '饭卡', r: 'C', q: 1, role: '检索 / 干扰', img: 'assets/v13/sp_card_a.webp', big: 'assets/v13/sp_card.webp',
      sk: [{ n: '余额提醒', k: 'draw', v: 2 }, { n: '余额不足', k: 'ctl', v: 2 }],
      lines: ['余额三块八，省着点刷。', '滴——余额不足。'],
      bio: '饭卡的小饭，余额常年不足，却总能在最饿的时候刷出最后一份。它贴在校园卡套里，被无数只手递过窗口，边角早已磨白，还留着上一任主人的名字。', motto: '省着刷，还能撑到周五', assist: '2026 学年', out: { k: 'stoneC', n: 4, h: 8 },
      obtain: { main: 'gacha', alt: ['task','shard'] }, shard: 40, batch: 'B1' },
    { id: 'cha', num: 'C05', name: '保温杯·暖暖', proto: '保温杯', r: 'C', q: 1, role: '恢复 / 护身', img: 'assets/xl/sp_cha.webp', big: 'assets/v13/sp_cha.webp',
      sk: [{ n: '一盏热茶', k: 'heal', v: 2 }, { n: '杯盖护心', k: 'def', v: 2 }],
      lines: ['多喝热水，考试不慌。', '杯子拧紧，别洒了。'],
      bio: '保温杯的暖暖，灌满热水就抱着不撒手，冬天尤其招人。它常被借去暖手，回来时总少一口水，也总多一句谢谢，盖子拧得死紧，谁也不许浪费。', motto: '多喝热水，别硬扛', assist: '2026 学年', out: { k: 'stoneC', n: 3, h: 6 },
      obtain: { main: 'gacha', alt: ['task','shard'] }, shard: 40, batch: 'B1' },
    { id: 'timetable', num: 'C06', name: '课程表·小课', proto: '课程表', r: 'C', q: 1, role: '检索 / 干扰', img: 'assets/v13/sp_timetable_a.webp', big: 'assets/v13/sp_timetable.webp',
      sk: [{ n: '课表预警', k: 'draw', v: 2 }, { n: '连堂警告', k: 'ctl', v: 2 }],
      lines: ['第四节还是数学，认命吧。', '连上两节，别怪我。'],
      bio: '课程表的小课，贴在教室门后，被改过无数次还留着胶带印。它爱提醒下一节是数学，却会在调课时第一个把新表抄好，说改课也得先告诉全班。', motto: '下一节，还是数学', assist: '2026 学年', out: { k: 'hourglass', n: 3, h: 4 },
      obtain: { main: 'gacha', alt: ['task','shard'] }, shard: 40, batch: 'B1' },
    { id: 'chalk', num: 'D01', name: '粉笔头·小粉', proto: '粉笔头', r: 'D', q: 1, role: '护身 / 干扰', img: 'assets/v10/spirit_chalk.webp', big: 'assets/v13/sp_chalk.webp',
      sk: [{ n: '粉笔护盾', k: 'def', v: 1 }, { n: '粉灰迷眼', k: 'ctl', v: 1 }],
      lines: ['粉笔一横，黑板即盾！', '一撮灰，够你眯一会儿。'],
      bio: '粉笔头的小粉，短得捏不住，还坚持在黑板上写完整道题。它掉下的灰沾满讲台，也沾满第一排同学袖口，算是一起上过课，谁也别嫌它短。', motto: '一横一竖，都是课', assist: '2026 学年', out: { k: 'stoneC', n: 2, h: 4 },
      obtain: { main: 'gacha', alt: ['task','shard'] }, shard: 20, batch: 'B1' },
    { id: 'desk', num: 'D02', name: '课桌·小桌', proto: '课桌', r: 'D', q: 1, role: '护身 / 检索', img: 'assets/v10/spirit_desk.webp', big: 'assets/v13/sp_desk.webp',
      sk: [{ n: '课桌庇护', k: 'def', v: 1 }, { n: '抽屉藏宝', k: 'draw', v: 1 }],
      lines: ['桌肚里的东西，别给老师看。', '抽屉里还有半包辣条。'],
      bio: '课桌的小桌，桌肚里塞着旧卷子和半包辣条，抽屉怎么也关不严。它见惯了上课偷吃的零食，也承受了无数支笔的敲击，也听过课桌底下传纸条的窸窣声。', motto: '桌肚里的，别乱翻', assist: '2026 学年', out: { k: 'stoneC', n: 2, h: 4 },
      obtain: { main: 'gacha', alt: ['task','shard'] }, shard: 20, batch: 'B1' },
    { id: 'bag', num: 'D03', name: '书包团子', proto: '书包', r: 'D', q: 1, role: '检索 / 强攻', img: 'assets/v10/spirit_bag.webp', big: 'assets/v13/sp_bag.webp',
      sk: [{ n: '收纳妙计', k: 'draw', v: 1 }, { n: '团子冲撞', k: 'atk', v: 1 }],
      lines: ['课本、水杯、零食，我全兜着。', '撞一下，课本都疼。'],
      bio: '书包团子，装得下课本也塞得进零食，拉链总被撑得吱吱响。它跟着主人跑过操场，淋过雨，书包带断过两次也没被丢下，又被针线缝好了肩带。', motto: '装得下，就都带上', assist: '2026 学年', out: { k: 'stoneC', n: 3, h: 6 },
      obtain: { main: 'gacha', alt: ['task','shard'] }, shard: 20, batch: 'B1' },
    { id: 'emblem', num: 'E01', name: '校徽·小徽', proto: '校徽', r: 'E', q: 1, role: '护身 / 彩蛋', img: 'assets/v13/sp_emblem_a.webp', big: 'assets/v13/sp_emblem.webp',
      sk: [{ n: '校徽认证', k: 'def', v: 1 }, { n: '校规加持', k: 'ctl', v: 1 }],
      lines: ['戴上我，就是这学校的人。', '校规第十条，站好。'],
      bio: '校徽的小徽，别在新生胸口，针脚还有点歪。它不挑人，谁戴上就替谁记着校规第十条，也记得第一次走进校门的那天，那天风很大，校门却开得很慢。', motto: '戴上它，就是这儿的人', assist: '2026 学年', out: { k: 'stoneC', n: 1, h: 4 },
      obtain: { main: 'starter', alt: [] }, shard: null, batch: 'B1' },
  ];
  /* U-67 联动位：联动只单列，不占 48 主表名额；限时池 14 天，30 天后并入常驻（A）或跳级池（S） */
  const C_LIMIT = [];
  const isLimited = (c) => !!c && (c.limited === true || (C_LIMIT.indexOf(c) >= 0 && !c.off));
  /* U-18 启动断言：num 首字母 = 评级、num 唯一、主表数量稳定、联动只不进主表 */
  function assertPool() {
    const errs = []; const seen = {};
    C.concat(C_LIMIT).forEach((c, i) => {
      if (!c || !c.num) { errs.push('第 ' + i + ' 条缺少 num'); return; }
      if (c.num[0] !== c.r) errs.push(c.num + ' 首字母与评级 ' + c.r + ' 不一致');
      const m = c.num.match(/^([A-Z])(\d+)$/);
      if (!m) errs.push(c.num + ' 编号格式不合法');
      else if (seen[c.num]) errs.push('编号重复：' + c.num);
      else seen[c.num] = c.id;
      const shardOk = typeof c.shard === 'number' || (c.obtain && c.obtain.main === 'starter');
      if (!c.obtain || !shardOk || !c.sk || c.sk.length < 2 || typeof c.q !== 'number') errs.push((c.id || c.num) + ' 缺少 obtain/shard/q/sk');
    });
    C_LIMIT.forEach(c => { if (C.some(x => x.id === c.id)) errs.push('联动只 ' + c.id + ' 与主表重复'); });
    if (C.length !== 48) errs.push('主表应为 48 只，当前 ' + C.length);
    if (errs.length) console.error('[spirit] 启动校验失败：', errs);
    return errs;
  }
  assertPool();
  const byId = (id) => C.find(x => x.id === id) || C_LIMIT.find(x => x.id === id) || C[0];

  /* ---------- 装备：类型 / 子类 / 命名 / 词条 / 炉子 ---------- */
  const EQ_TYPES = [
    { k: 'pen', n: '笔', role: '武器', mat: 'paper', matName: '宣纸', d: '攻击型 · 提升出牌期伤害' },
    { k: 'robe', n: '袍', role: '防具', mat: 'cloth', matName: '云锦', d: '防御型 · 减少受到的伤害' },
    { k: 'inkstone', n: '砚', role: '宝物', mat: 'inkstone', matName: '砚石', d: '产出型 · 提升聚学斋与学舍时产' },
  ];
  const EQ_NAMES = {
    pen: [
      { k: 'fountain', n: '钢笔', names: ['狼毫钢笔', '鎏金钢笔', '星轨钢笔', '状元钢笔'] },
      { k: 'brush', n: '毛笔', names: ['青竹毛笔', '紫毫毛笔', '蛟龙毛笔', '文曲毛笔'] },
    ],
    robe: [
      { k: 'robe', n: '学袍', names: ['素色学袍', '青衿学袍', '云纹学袍', '魁星学袍'] },
      { k: 'uniform', n: '校服', names: ['白衬衫校服', '藏青校服', '银线校服', '金穗校服'] },
    ],
    inkstone: [
      { k: 'inkstone', n: '砚台', names: ['青石砚', '端溪砚', '墨玉砚', '龙尾砚'] },
      { k: 'paperweight', n: '镇纸', names: ['铜尺镇纸', '玉镇纸', '檀木镇纸', '蟠龙镇纸'] },
    ],
  };
  const AFFIX_Q = [
    { n: '丁', c: '#a07a4c', a: 10, b: 15 },
    { n: '丙', c: '#8d9aa6', a: 20, b: 25 },
    { n: '乙', c: '#c9a227', a: 30, b: 40 },
    { n: '甲', c: '#9d2b22', a: 50, b: 60 },
  ];
  const AFFIX = {
    combo: { n: '连笔', k: 'pen', d: '造成伤害后 {v}% 摸 1 张牌' },
    pursue: { n: '追作业', k: 'pen', d: '目标手牌多于你时造成伤害 {v}% 弃其 1 张' },
    sharp: { n: '削笔', k: 'pen', d: '造成伤害时 {v}% 本次伤害 +1' },
    rep: { n: '课代表', k: 'pen', d: '对评级低于你的目标造成伤害 {v}% 额外 +1' },
    redpen: { n: '红笔批改', k: 'pen', d: '回合结束 {v}% 弃对方 1 张' },
    redo: { n: '错题重做', k: 'pen', d: '使用的牌被抵消后 {v}% 收回该牌' },
    preview: { n: '预习', k: 'pen', d: '出牌阶段首次使用牌 {v}% 摸 1 张' },
    buzz: { n: '抢答', k: 'pen', d: '本回合第一个使用牌 {v}% 多摸 1 张' },
    keypoint: { n: '划重点', k: 'pen', d: '使用锦囊后 {v}% 摸 1 张' },
    leak: { n: '钢笔漏墨', k: 'pen', d: '使用黑色牌后 {v}% 令敌方随机弃 1 张' },
    ruler: { n: '尺规作图', k: 'pen', d: '使用红色牌后 {v}% 摸 1 张' },
    rubberaid: { n: '橡皮后援', k: 'pen', d: '牌被抵消后 {v}% 再摸 1 张' },
    dual: { n: '双持', k: 'pen', d: '本回合第 2 张牌 {v}% 摸 1 张' },
    doubleclass: { n: '连堂', k: 'pen', d: '连续两回合使用同类牌 {v}% 本次伤害 +1' },
    quiz: { n: '小测', k: 'pen', d: '对手回合开始时 {v}% 弃其 1 张' },
    dash: { n: '冲刺', k: 'pen', d: '手牌 ≤2 时使用牌 {v}% 摸 1 张' },
    guard: { n: '护心', k: 'robe', d: '受到伤害时 {v}% 本次伤害 -1' },
    talkback: { n: '顶嘴', k: 'robe', d: '受到伤害后 {v}% 弃对方 1 张' },
    calm: { n: '静心', k: 'robe', d: '回合结束 {v}% 回 1 点体力' },
    study: { n: '笃学', k: 'robe', d: '回合结束 {v}% 手牌上限 +1' },
    dirtproof: { n: '校服耐脏', k: 'robe', d: '受到伤害后 {v}% 摸 1 张' },
    cuff: { n: '袖口藏卡', k: 'robe', d: '成为目标后 {v}% 摸 1 张' },
    warmup: { n: '体育课热身', k: 'robe', d: '每回合第 1 次受伤 {v}% 伤害减为 0' },
    run: { n: '跑操跟队', k: 'robe', d: '每回合首次受伤后 {v}% 回复 1 点' },
    umbrella: { n: '雨天伞', k: 'robe', d: '成为锦囊目标后 {v}% 摸 1 张' },
    deskblock: { n: '同桌挡刀', k: 'robe', d: '受到伤害时 {v}% 弃 1 张抵消' },
    apron: { n: '值日围裙', k: 'robe', d: '弃牌阶段 {v}% 少弃 1 张' },
    adddown: { n: '冬天加绒', k: 'robe', d: '体力 ≤2 时受伤 {v}% 伤害 -1' },
    thermos: { n: '保温内胆', k: 'robe', d: '回合开始 {v}% 回 1 点体力' },
    badge2: { n: '校牌', k: 'robe', d: '每轮首次成为目标 {v}% 摸 1 张' },
    jog: { n: '课间跑操', k: 'robe', d: '角色位置移动后 {v}% 摸 1 张' },
    hug: { n: '抱书护胸', k: 'robe', d: '受到 ≥2 点伤害 {v}% 改为 1 点' },
    treasure: { n: '聚学', k: 'inkstone', d: '聚学斋 / 学舍时产 +{v}%' },
    ink: { n: '研墨', k: 'inkstone', d: '研学结算奖励 +{v}%' },
    link: { n: '学能共鸣', k: 'inkstone', d: '使用学能卡效果 +{v}%' },
    hide: { n: '压箱底', k: 'inkstone', d: '聚学斋额外奖励判定概率 +{v}%' },
    errorbook: { n: '错题本', k: 'inkstone', d: '回合结束 {v}% 摸 1 张' },
    notes: { n: '课程笔记', k: 'inkstone', d: '准备阶段 {v}% 摸 1 张' },
    plan: { n: '课表规划', k: 'inkstone', d: '首回合 {v}% 多摸 1 张' },
    alarm: { n: '闹钟提前', k: 'inkstone', d: '判定阶段 {v}% 弃判定区 1 张' },
    break10: { n: '课间十分钟', k: 'inkstone', d: '回合外使用牌 {v}% 摸 1 张' },
    nightstudy: { n: '晚自习延点', k: 'inkstone', d: '常驻：手牌上限 +1' },
    scholarship: { n: '奖学金', k: 'inkstone', d: 'PVE 结算 {v}% 额外 +1 学分' },
    recommend: { n: '保送名额', k: 'inkstone', d: '局外跳级判定成功率 +{v}%' },
    oil: { n: '清凉油', k: 'inkstone', d: '每场首次濒死 {v}% 回复 1 点' },
    sticky: { n: '便签纸', k: 'inkstone', d: '使用 2–3 字的牌 {v}% 摸 1 张' },
    stamper: { n: '橡皮章', k: 'inkstone', d: '使用红色牌后 {v}% 摸 1 张' },
    dutybook: { n: '值周本', k: 'inkstone', d: '每轮第 1 张牌 {v}% 摸 1 张' },
  };
  const AFFIX_POOL = {
    pen: ['combo', 'pursue', 'sharp', 'rep', 'redpen', 'redo', 'preview', 'buzz', 'keypoint', 'leak', 'ruler', 'rubberaid', 'dual', 'doubleclass', 'quiz', 'dash'],
    robe: ['guard', 'talkback', 'calm', 'study', 'dirtproof', 'cuff', 'warmup', 'run', 'umbrella', 'deskblock', 'apron', 'adddown', 'thermos', 'badge2', 'jog', 'hug'],
    inkstone: ['treasure', 'ink', 'link', 'hide', 'errorbook', 'notes', 'plan', 'alarm', 'break10', 'nightstudy', 'scholarship', 'recommend', 'oil', 'sticky', 'stamper', 'dutybook'],
  };
  const FURNACE = [
    { n: '木台', label: '木台', cost: 200, prof: 2, jump: 0.10, critCap: 50, q: 1, img: 'assets/v13/fur_clay.webp' },
    { n: '铜台', label: '铜台', cost: 500, prof: 5, jump: 0.05, critCap: 100, q: 2, img: 'assets/v13/fur_bronze.webp' },
    { n: '精密台', label: '精密台', cost: 2000, prof: 20, jump: 0.02, critCap: 200, q: 3, img: 'assets/v13/fur_gold.webp' },
    { n: '创客台', label: '创客台', cost: 4000, prof: 50, jump: 0.01, critCap: 400, q: 4, img: 'assets/v13/fur_gold.webp' },
  ];
  const CRIT_GAIN = [2, 5, 20, 50];
  const BREAK_MAT = [60, 150, 450, 600];
  function furnaceOf(prof) { return prof >= 1200 ? 3 : prof >= 500 ? 2 : prof >= 100 ? 1 : 0; }
  function profNext(prof) { return prof >= 1200 ? 0 : prof >= 500 ? 1200 : prof >= 100 ? 500 : 100; }
  function eqBaseOf(k, q) {
    if (k === 'pen') return { atk: q >= 3 ? 2 : 1, times: [1, 2, 2, 3][q - 1] };
    if (k === 'robe') return { def: 1, times: [1, 2, 3, 3][q - 1] };
    return { prod: [5, 10, 15, 20][q - 1] };
  }
  function eqBaseText(k, b) {
    if (k === 'pen') return `攻击 +${b.atk}（每回合 ${b.times} 次）`;
    if (k === 'robe') return `防御 +${b.def}（每回合 ${b.times} 次）`;
    return `聚学斋 / 学舍时产 +${b.prod}%`;
  }
  function eqAffixText(a) {
    const d = AFFIX[a.id]; return `${d.n} ${a.v}%（${AFFIX_Q[a.q - 1].n}）`;
  }
  function rollAffix(k, q) {
    // 词条数量：普通 0 / 精良 1 / 优秀 1 / 卓越 2
    const n = q === 4 ? 2 : q >= 2 ? 1 : 0;
    if (!n) return [];
    const weights = q === 2 ? [[0, 55], [1, 45]] : q === 3 ? [[0, 10], [1, 35], [2, 55]] : [[2, 25], [3, 75]];
    const pool = AFFIX_POOL[k]; const out = [];
    for (let i = 0; i < n; i++) {
      let r = Math.random() * 100, aq = 1;
      for (const [idx, w] of weights) { if (r < w) { aq = idx + 1; break; } r -= w; }
      const def = AFFIX_Q[aq - 1];
      const v = Math.floor(def.a + Math.random() * (def.b - def.a + 1));
      out.push({ id: pool[Math.floor(Math.random() * pool.length)], v, q: aq });
    }
    return out;
  }
  function makeItem(P, k, q, subKey) {
    const subs = EQ_NAMES[k];
    const sub = subKey ? subs.find(s => s.k === subKey) : subs[Math.floor(Math.random() * subs.length)];
    const name = sub.names[q - 1];
    return { uid: ++P.accSeq, k, sub: sub.k, subN: sub.n, name, q, base: eqBaseOf(k, q), affix: rollAffix(k, q), wornBy: null, bornAt: now() };
  }
  function normItem(P, it) {
    if (it.name && it.base) return it;
    const sub = EQ_NAMES[it.k][Math.floor(Math.random() * EQ_NAMES[it.k].length)];
    it.sub = sub.k; it.subN = sub.n; it.name = sub.names[it.q - 1];
    it.base = eqBaseOf(it.k, it.q); it.affix = rollAffix(it.k, it.q); if (!it.bornAt) it.bornAt = now();
    return it;
  }

  /* ---------- 图鉴技能文本（精确概率 + 四档预览） ---------- */
  function probOf(o, tier) {
    const t = clamp(tier == null ? qualityOf(o) - 1 : tier, 0, 3);
    const lv = clamp(o.lv, BAND_START[t], QMAX[t]);
    const a = PROBR[t][0], b = PROBR[t][1];
    return a + (b - a) * (lv - BAND_START[t]) / Math.max(1, QMAX[t] - BAND_START[t]);
  }
  function probLabel(o, tier) {
    const t = clamp(tier == null ? qualityOf(o) - 1 : tier, 0, 3);
    const p = probOf(o, t);
    const maxed = (qualityOf(o) - 1 === t) && o.lv >= QMAX[t];
    return (t === 3 || maxed ? p.toFixed(1) : Math.round(p)) + '%';
  }
  function skillText(sk, pct, tier) {
    const t = clamp(tier == null ? 0 : tier, 0, 3);
    const v = sk.v + t;
    const p = pct;
    switch (sk.k) {
      case 'atk': return `你使用【杀】造成伤害时，有 ${p} 概率令此伤害 +${v}${t >= 1 ? ' 并摸 1 张牌' : ''}${t >= 3 ? '，本回合伤害再 +1' : ''}（每回合限 1 次）。`;
      case 'combo': return `出牌阶段，有 ${p} 概率本回合可多出 ${t >= 2 ? 2 : 1} 张牌${t >= 3 ? '，且无距离限制' : ''}。`;
      case 'def': return `你受到伤害时，有 ${p} 概率令此伤害 -${Math.min(3, v)}${t >= 2 ? ' 并摸 1 张牌' : ''}（每轮限 ${t >= 2 ? 2 : 1} 次）。`;
      case 'heal': return `回合结束时，有 ${p} 概率回复 ${Math.min(3, v)} 点体力${t >= 2 ? '，己方全体各回 1 点' : ''}。`;
      case 'draw': return `摸牌阶段 / 回合开始，有 ${p} 概率多摸 ${Math.min(3, v)} 张牌${t >= 3 ? '，并观看牌堆顶 2 张' : ''}。`;
      case 'ctl': return `对手出牌前，有 ${p} 概率令其本回合出牌次数 -${Math.min(3, v)} 并弃 1 张牌${t >= 2 ? '；手牌 ≤2 时改为弃 2 张' : ''}。`;
      case 'buff': return `己方出牌时，有 ${p} 概率令本回合数值 +${Math.min(3, v)}${t >= 3 ? '，首次伤害再 +1' : ''}。`;
      case 'aoe': return `出牌阶段，有 ${p} 概率对全体对手各造成 ${Math.min(2, v)} 点伤害${t >= 2 ? ' 并弃其 1 张牌' : ''}（每回合 1 次）。`;
      case 'counter': return `受到伤害后，有 ${p} 概率对来源造成等量伤害${t >= 1 ? ' 并夺其 1 张牌' : ''}。`;
      case 'awake': return `体力 ≤1 时，有 ${p} 概率摸 ${v} 张牌并回复 1 点体力（每局 1 次）。`;
      case 'prod': return `聚学斋结算时，时产 +${5 + t * 4}%${t >= 2 ? '，额外奖励概率 +5%' : ''}。`;
      case 'codex': return `图鉴每收录 5 只，全属性 +${t + 1}%${t >= 2 ? '，再 +1%' : ''}。`;
      default: return `有 ${p} 的概率触发技能效果（第 ${t + 1} 档）。`;
    }
  }
  function tierPreviewLine(sk, t) {
    return `${PROBR[t][0]}~${PROBR[t][1]}%：` + skillText(sk, `${PROBR[t][0]}~${PROBR[t][1]}%`, t);
  }

  /* ---------- 状态与迁移 ---------- */
  function S() { return L3().load(); }
  function sp() {
    const s = S();
    if (!s.spirit || typeof s.spirit !== 'object') s.spirit = {};
    const P = s.spirit;
    if (P.__sp_ok) return P; /* v20：归一化只做一次 */
    if (!Array.isArray(P.owned)) P.owned = [];
    if (!P.milestones || typeof P.milestones !== 'object') P.milestones = {};
    if (!P.collect || typeof P.collect !== 'object') P.collect = {};
    if (typeof P.pity !== 'number') P.pity = 0;
    if (typeof P.uidSeq !== 'number') P.uidSeq = 0;
    if (typeof P.accSeq !== 'number') P.accSeq = 0;
    if (typeof P.lastCollect !== 'number') P.lastCollect = now();
    if (!P.counters || typeof P.counters !== 'object') P.counters = {};
    if (!P.counters.collectJu) P.counters.collectJu = 0;
    if (!P.counters.forge) P.counters.forge = 0;
    if (!P.counters.study) P.counters.study = 0;
    if (!P.home || typeof P.home !== 'object') P.home = { vibe: 30, lines: {} };
    if (!P.home.lines) P.home.lines = {};
    ['paper', 'cloth', 'inkstone'].forEach(k => {
      if (!P.home.lines[k]) P.home.lines[k] = { who: null, at: now(), store: 0 };
    });
    if (typeof P.home.vibe !== 'number') P.home.vibe = 30;
    if (!P.forge || typeof P.forge !== 'object') P.forge = { prof: 0, crit: 0, inv: [] };
    if (typeof P.forge.prof !== 'number') P.forge.prof = 0;      // 旧版三条手艺 → 全局一条
    if (typeof P.forge.crit !== 'number') P.forge.crit = 0;      // 旧版灵感值 → 巧思值
    if (!Array.isArray(P.forge.inv)) P.forge.inv = [];
    P.forge.inv.forEach(it => normItem(P, it));
    if (!P.study || typeof P.study !== 'object') P.study = { tasks: [] };
    if (!Array.isArray(P.study.tasks)) P.study.tasks = [];
    if (!P.shop || typeof P.shop !== 'object') P.shop = { week: '', bought: {} };
    if (!P.shop.bought) P.shop.bought = {};
    if (!Array.isArray(P.exped)) P.exped = [];
    if (!P.rank || typeof P.rank !== 'object') P.rank = { week: '', pos: 0 };
    P.owned.forEach(o => {
      const c = byId(o.id);
      if (!o.rating || !CAP[o.rating]) o.rating = c.r;
      if (typeof o.lv !== 'number') o.lv = 1;
      if (typeof o.exp !== 'number') o.exp = 0;
      if (typeof o.quality !== 'number') o.quality = c.q || 1;
      if (typeof o.adv !== 'string' || ADV_ORDER.indexOf(o.adv) < 0) o.adv = 'none';
      if (o.out === undefined) o.out = true;
      if (!o.eq) o.eq = { pen: null, robe: null, inkstone: null };
      if (!o.uid) o.uid = ++P.uidSeq;
      const ml = Math.min(CAP[o.rating], QMAX[clamp(o.quality, 1, 4) - 1]);
      if (o.lv > ml) o.lv = ml;
    });
    P.owned.forEach(o => { if (o.uid > P.uidSeq) P.uidSeq = o.uid; });
    try { Object.defineProperty(P, '__sp_ok', { value: 1, enumerable: false, configurable: true, writable: true }); } catch (e) { P.__sp_ok = 1; }
    return P;
  }
  function saveP(P) { const s = S(); s.spirit = P; L3().save(s); }
  function ownByUid(P, uid) { return P.owned.find(o => o.uid === +uid) || null; }
  function ownIdx(P, uid) { return P.owned.findIndex(o => o.uid === +uid); }

  /* ---------- 数值核心 ---------- */
  function lvCap(o) { return CAP[o.rating] || 100; }
  function qualityOf(o) { return clamp(o.quality || 1, 1, 4); }
  function maxLvOf(o) { return Math.min(lvCap(o), QMAX[qualityOf(o) - 1]); }
  function expNeed(lv) { return Math.round(80 + lv * 16); }
  function advIdx(o) { return Math.max(0, ADV_ORDER.indexOf(o.adv || 'none')); }
  function skillTier(o) { return qualityOf(o) - 1; }
  function expFull(o) { return o.lv >= maxLvOf(o) && o.exp >= expNeed(o.lv); }
  function isFull(o) { return o.lv >= lvCap(o) && expFull(o); }
  function canEvolve(o) {
    const q = qualityOf(o); const r = o.rating;
    if (q >= 4) return false;
    const nextQ = Math.min(4, q + 1);
    const nextMax = Math.min(lvCap(o), QMAX[nextQ - 1]);
    if (nextMax <= maxLvOf(o)) return false;
    const costs = EVO_COST_BY_RATING[r] || [];
    if (costs[q - 1] == null) return false;
    return expFull(o);
  }
  function evoCost(o) {
    const q = qualityOf(o); const costs = EVO_COST_BY_RATING[o.rating] || [];
    return costs[q - 1] != null ? costs[q - 1] : 1;
  }
  function evoGate(q) { return QMAX[clamp(q, 1, 3) - 1]; }
  function prodMul(o) { return (1 + 0.005 * (o.lv - 1)) * (1 + 0.15 * (qualityOf(o) - 1)); }
  function advBonus(o) { return o.adv === 'SSA' ? 25 : o.adv === 'SS' ? 20 : o.adv === 'SA' ? 5 : 0; }
  function lv100Bonus(o) { return o.lv >= 100 ? 5 : 0; }
  function eqItemOf(o, k) {
    const P = sp(); const uid = o.eq && o.eq[k];
    return P.forge.inv.find(it => it.uid === uid && it.wornBy === o.uid) || null;
  }
  function eqProdBonus(o) {
    let pct = 0;
    ['pen', 'robe', 'inkstone'].forEach(k => {
      const it = eqItemOf(o, k);
      if (!it) return;
      if (it.base.prod) pct += it.base.prod;
      (it.affix || []).forEach(a => { if (a.id === 'treasure') pct += a.v; });
    });
    return pct;
  }
  function eqStoneMul(o) {
    let pct = 0;
    ['pen', 'robe', 'inkstone'].forEach(k => {
      const it = eqItemOf(o, k);
      if (it) (it.affix || []).forEach(a => { if (a.id === 'link') pct += a.v; });
    });
    return 1 + pct / 100;
  }
  function eqStudyMul(o) {
    let pct = 0;
    ['pen', 'robe', 'inkstone'].forEach(k => {
      const it = eqItemOf(o, k);
      if (it) (it.affix || []).forEach(a => { if (a.id === 'ink') pct += a.v; });
    });
    return 1 + pct / 100;
  }
  function eqHideBonus(o) {
    let pct = 0;
    ['pen', 'robe', 'inkstone'].forEach(k => {
      const it = eqItemOf(o, k);
      if (it) (it.affix || []).forEach(a => { if (a.id === 'hide') pct += a.v; });
    });
    return pct / 100;
  }
  function juRateOf(o, withEq) {
    let r = (JU_BASE[o.rating] || 10) * prodMul(o) + advBonus(o) + lv100Bonus(o);
    if (withEq !== false) r *= 1 + eqProdBonus(o) / 100;
    return Math.max(1, Math.round(r));
  }
  function powerOf(o) {
    const w = { E: 1, D: 2, C: 4, B: 6, A: 9, S: 14 }[o.rating] || 1;
    let p = w * 100 + o.lv * 9 + qualityOf(o) * 60 + advIdx(o) * 150;
    ['pen', 'robe', 'inkstone'].forEach(k => {
      const it = eqItemOf(o, k);
      if (!it) return;
      p += it.q * 28 + (it.q >= 4 ? 60 : 0);
      const b = it.base || {};
      p += (b.atk || 0) * 40 + (b.def || 0) * 40 + (b.prod || 0) * 4 + (b.times || 0) * 12;
      (it.affix || []).forEach(a => { p += a.v * 1.2; });
    });
    return Math.round(p);
  }
  function wearCap(o) { return (o.adv === 'SS' || o.adv === 'SSA') ? 4 : o.adv === 'SA' ? 3 : 2; }
  function wearLimitText(o) { const c = wearCap(o); return c >= 4 ? 'SS 形态' : c === 3 ? 'SA 形态' : '本体 / AA 形态'; }

  /* ---------- 经济 ---------- */
  function cnt(k) { const s = S(); return WALLET.includes(k) ? (s.wallet[k] || 0) : (s.items[k] || 0); }
  function gain(k, n, src) { if (n <= 0) return; L3().grant(k, n, { source: src || '学灵系统' }); }
  /* ---------- U-41 最小可行动效 ---------- */
  function fxShow(kind, o) {
    o = o || {};
    try { if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch (e) {}
    const host = document.querySelector('.xl-content') || document.body;
    const el = document.createElement('div'); el.className = 'xl-fx xl-fx-' + kind;
    if (host === document.body) el.style.position = 'fixed';
    if (o.color) el.style.setProperty('--fx', o.color);
    if (kind === 'lvup') { let h = ''; for (let i = 0; i < 14; i++) h += '<i style="--dx:' + (Math.random() * 220 - 110).toFixed(0) + 'px;--dy:' + (-60 - Math.random() * 150).toFixed(0) + 'px;animation-delay:' + (Math.random() * .12).toFixed(2) + 's"></i>'; el.innerHTML = h; }
    if (kind === 'reborn') el.innerHTML = '<i></i><i></i>';
    if (kind === 'pull') el.innerHTML = '<i></i>';
    if (kind === 'skill') { const b = document.createElement('b'); b.textContent = o.text || ''; el.appendChild(b); }
    host.appendChild(el);
    setTimeout(() => { try { el.remove(); } catch (e) {} }, o.ms || 1500);
  }

  function pay(k, n, src) {
    let ok = false;
    if (WALLET.includes(k)) ok = L3().spend(k, n, src || '学灵系统');
    else {
      const s = S();
      if ((s.items[k] || 0) < n) return false;
      s.items[k] -= n;
      s.ledger.push({ t: src || '学灵系统', k, v: -n, ts: Date.now() });
      if (s.ledger.length > 60) s.ledger = s.ledger.slice(-60);
      L3().save(s);
      ok = true;
    }
    /* 构建 #46：统计每日学分消耗，用于次日「消耗返券」抵价券邮件 */
    if (ok) { try { if (window.CC && CC.cycle) CC.cycle.noteSpend(k, n); } catch (e) {} }
    return ok;
  }

  /* ---------- 图标 / 小件 ---------- */
  const ICON = {
    orb: '<circle cx="12" cy="12" r="8"/><path d="M9 12c1.6-2.4 4.4-2.4 6 0-1.6 2.4-4.4 2.4-6 0z"/>',
    pot: '<path d="M6 9h12l-1.5 10h-9zM8 9a4 4 0 018 0"/><path d="M9 13h6"/>',
    house: '<path d="M4 11l8-7 8 7M6 10v10h12V10M10 20v-6h4v6"/>',
    forge: '<path d="M5 19h14M7 15l3-9 8 3-5 8z"/><path d="M10 6l2 1"/>',
    book: '<path d="M5 5a2 2 0 012-2h12v16H7a2 2 0 01-2-2zM7 17h12M9 8h6M9 11h6"/>',
    codex: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 01-8 0zM8 6H5v2a3 3 0 003 3M16 6h3v2a3 3 0 01-3 3M12 13v4M8 20h8M10 17h4"/>',
    shop: '<path d="M5 8h14l1 12H4zM9 8a3 3 0 016 0M9 13h6"/>',
    star: '<path d="M12 3l2.2 5.8L20 10l-5.2 3.2L14 19l-2-4-2 4-1.1-5.8L4 10l5.8-1.2z"/>',
    growth: '<path d="M5 19V5M5 19h14M8 15l3-4 3 2 4-6"/>',
    clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
    coin: '<circle cx="12" cy="12" r="8"/><path d="M9 12h6M12 9v6"/>',
    heart: '<path d="M12 20s-7-4.2-7-9a4 4 0 017-2.5A4 4 0 0119 11c0 4.8-7 9-7 9z"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M7 11V8a5 5 0 0110 0v3"/>',
    pen: '<path d="M4 20l4-1 10-10-3-3L5 16z"/><path d="M14 6l3 3"/>',
    robe: '<path d="M8 4l4 2 4-2 3 4-2 3v9H7v-9L5 8z"/>',
    ink: '<rect x="5" y="13" width="14" height="7" rx="2"/><path d="M9 13c0-4 3-6 3-9 0 3 3 5 3 9"/>',
    gift: '<rect x="4" y="9" width="16" height="11" rx="2"/><path d="M4 13h16M12 9v11M8 9a2.5 2.5 0 010-5c2 0 4 5 4 5M16 9a2.5 2.5 0 000-5c-2 0-4 5-4 5"/>',
    flag: '<path d="M6 21V4M6 5h11l-2 4 2 4H6"/>',
    refresh: '<path d="M4 12a8 8 0 0114-5l2 2M20 12a8 8 0 01-14 5l-2-2"/>',
    bag: '<path d="M6 8h12l1 12H5zM9 8a3 3 0 016 0"/>',
    hammer: '<path d="M14 4l6 6-3 3-6-6zM11 9L4 16l4 4 7-7"/>',
    scroll: '<path d="M7 4h10v16H7z"/><path d="M7 8h10M7 12h10"/>',
  };
  function ico(k, cls) { return `<span class="xci${cls ? ' ' + cls : ''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICON[k] || ICON.orb}</svg></span>`; }
  const MAT_ICO = { paper: 1, cloth: 1, inkstone: 1, stoneC: 1, stoneR: 1, stoneL: 1, invokeTicket: 1, evoStone: 1, transmute: 1, transmuteH: 1, hourglass: 1, spiritShardB: 1, spiritShardA: 1, spiritShardS: 1, chalk: 1, credit: 1 };
  function eqIcon(it) {
    if (!it) return '';
    return `<img class="eqico" src="assets/eq/eq_${it.k}_${it.sub}_q${it.q}.png" alt="" loading="lazy">`;
  }
  function itemDot(k) {
    if (MAT_ICO[k]) return `<span class="xci mat"><img src="assets/eq/mat_${k}.png" alt="" loading="lazy"></span>`;
    const m = ITEM_META[k] || { n: k, c: '#8C8577', g: '?' };
    return `<span class="xci"><span style="display:grid;place-items:center;width:100%;height:100%;border-radius:50%;background:${m.c};color:#fff;font-size:max(10px,1.1cqh);font-weight:900;line-height:1">${m.g}</span></span>`;
  }
  function curChip(k) {
    const m = ITEM_META[k] || { n: k };
    return `<span class="xl-cur" title="${m.n}">${itemDot(k)}<b data-cur="${k}">${L3().fmt(cnt(k))}</b><em>${m.n}</em></span>`;
  }

  /* ---------- 导航（分养成 / 收集两组） ---------- */
  const NAV = [
    { g: '养成' }, { k: 'spirits', n: '学灵', i: 'orb' }, { k: 'spiritJu', n: '聚学斋', i: 'pot' },
    { k: 'spiritHome', n: '学舍', i: 'house' }, { k: 'spiritForge', n: '工坊', i: 'forge' }, { k: 'spiritStudy', n: '研学', i: 'book' },
    { g: '收集', sep: true }, { k: 'spiritCodex', n: '图鉴', i: 'codex' }, { k: 'spiritRank', n: '学灵榜', i: 'trophy' },
    { k: 'spiritShop', n: '商店', i: 'shop' }, { k: 'spiritGrowth', n: '成长之路', i: 'growth' },
  ];
  function navX(cur) {
    return `<nav class="xl-nav">${NAV.map(x => x.g
      ? `<div class="ng${x.sep ? ' sep' : ''}">${x.g}</div>`
      : `<button class="${x.k === cur ? 'on' : ''}" data-act="spiritGo" data-to="${x.k}">${ico(x.i)}<span>${x.n}</span></button>`).join('')}</nav>`;
  }
  function headX(t, s, right) { return L3().ui.head({ t, s: s || '', r: right || '' }); }
  function rightCur() {
    return `<span class="bal">${L3().ui.money('credit')}<b>${L3().fmt(cnt('credit'))}</b></span><button class="btn pri sm" data-act="spiritAltar">招新台</button>`;
  }
  function wrap(cur, inner, bg) {
    return `<div class="xl"><div class="xl-bg"><img src="${bg || 'assets/xl/bg_detail.webp'}" alt="" onerror="this.style.display='none'"></div>
      <div class="xl-main">${navX(cur)}<div class="xl-content">${inner}</div></div></div>`;
  }
  const PAGE_BGM = {
    lobby: 'bgm_hall_main', spirits: 'bgm_hall_main', spiritDetail: 'bgm_hall_calm',
    spiritJu: 'bgm_hall_calm', spiritHome: 'bgm_hall_calm', spiritForge: 'bgm_hall_event',
    spiritStudy: 'bgm_hall_night', spiritCodex: 'bgm_hall_fresh', spiritGrowth: 'bgm_hall_fresh',
    spiritAltar: 'bgm_hall_event', spiritShop: 'bgm_hall_calm', spiritRank: 'bgm_hall_event',
  };
  function bgmOn(cur) {
    try { if (window.CCBgm && window.CCBgm.switch) { window.CCBgm.unlock && window.CCBgm.unlock(); window.CCBgm.switch(PAGE_BGM[cur] || 'bgm_hall_main'); } } catch (e) {}
  }
  function bgOf(cur) {
    return ({
      spirits: 'assets/xl/scene_corridor.webp', spiritDetail: 'assets/xl/scene_classroom.webp', spiritJu: 'assets/xl/scene_roof.webp',
      spiritHome: 'assets/xl/scene_dorm.webp', spiritForge: 'assets/xl/scene_lab.webp', spiritStudy: 'assets/xl/scene_track.webp',
      spiritAltar: 'assets/xl/scene_radio.webp', spiritCodex: 'assets/xl/scene_library.webp', spiritRank: 'assets/xl/scene_hall.webp',
      spiritShop: 'assets/xl/scene_canteen.webp', spiritGrowth: 'assets/xl/scene_history.webp',
    })[cur] || 'assets/xl/scene_gate.webp';
  }
  /* ---------- U-66 48 份入学档案 + 12 张 S 专属场景 ---------- */
  /* 场景配置来自 assets/game-config.js（可热更） */
  const SC_CFG = (window.CC_CONFIG && window.CC_CONFIG.scene) || {};
  const S_SCENE = {};
  (SC_CFG.sExclusive || ['qin', 'whistle', 'torch', 'ladle', 'badge', 'pom', 'solver', 'redpen', 'jersey', 'cap', 'shu', 'cat']).forEach(k => { S_SCENE[k] = 1; });
  const GEN_SCENES = (SC_CFG.generic || ['classroom', 'corridor', 'track', 'library', 'canteen', 'gate']).slice();
  const SCENE_HASH_MOD = SC_CFG.hashMod || 9973;
  function sceneKeyOf(c) {
    if (!c) return '';
    if (S_SCENE[c.id]) return 's_' + c.id;
    let h = 0; const k = (c.id || '') + (c.role || '');
    for (let i = 0; i < k.length; i++) h = (h * 131 + k.charCodeAt(i)) % SCENE_HASH_MOD;
    return 'scene_' + GEN_SCENES[h % GEN_SCENES.length];
  }
  function sceneOf(c) {
    if (!c) return 'assets/xl/scene_' + (GEN_SCENES[0] || 'classroom') + '.webp';
    return 'assets/xl/' + sceneKeyOf(c) + '.webp';
  }
  /* P1-7：sceneOf 稳定哈希分布监控（碰撞率 / 均匀度） */
  function auditSceneDist() {
    const counts = {}; const buckets = {};
    C.forEach(c => { const k = sceneKeyOf(c); counts[k] = (counts[k] || 0) + 1; });
    const gen = GEN_SCENES.map(g => counts['scene_' + g] || 0);
    const total = gen.reduce((a, b) => a + b, 0) || 1;
    const ideal = total / GEN_SCENES.length;
    const dev = Math.max(...gen) - Math.min(...gen);
    const uniform = gen.every(n => n >= 2) && dev <= 6;
    const collisions = C.length - Object.keys(counts).length;
    const res = { total: C.length, sExclusive: C.filter(c => S_SCENE[c.id]).length, generic: total, counts, ideal: Math.round(ideal * 10) / 10, maxDeviation: dev, uniform, collisions };
    if (!uniform) console.warn('[spirit] 场景分布不均：', res);
    else console.log('[spirit] 场景分布检查通过：通用 ' + total + ' 只 / ' + GEN_SCENES.length + ' 景，最大偏差 ' + dev + '，专属 ' + res.sExclusive + ' 只');
    return res;
  }
  /* P1-7：语音 manifest 完整性断言（156 条落点 / fallback 数量） */
  function auditVoice() {
    try {
      if (window.CCSfx && window.CCSfx.auditManifest) {
        return window.CCSfx.auditManifest().then(r => {
          const want = 156;
          if (r && r.total !== want) console.warn('[spirit] 语音 manifest 条数异常：期望 ' + want + '，实际 ' + (r && r.total));
          if (r && (r.fallbackUsed || (r.runtimeFallbacks && r.runtimeFallbacks.length))) console.warn('[spirit] 存在语音回退条目：', r.fallbackItems, r.runtimeFallbacks);
          return r;
        });
      }
    } catch (e) {}
    return Promise.resolve(null);
  }
  function auditAll() {
    return { pool: assertPool(), scene: auditSceneDist(), voice: auditVoice() };
  }
  function dutyOf(c) {
    const D = ['周一 · 擦黑板', '周二 · 扫走廊', '周三 · 整理书架', '周四 · 浇花', '周五 · 倒垃圾', '周一 · 关灯', '周三 · 收作业', '周五 · 值校门'];
    let h = 0; for (let i = 0; i < c.id.length; i++) h = (h * 31 + c.id.charCodeAt(i)) % 997;
    return D[h % D.length];
  }
  function btn(label, act, attrs, cls, disabled) {
    return `<button class="btn ${cls || 'p'}${disabled ? ' is-off' : ''}" data-act="${act}" ${attrs || ''}${disabled ? ' disabled' : ''}>${label}</button>`;
  }
  function statusOf(P, o) {
    if (P.showcase === o.uid) return { t: '大厅展示', c: 'gold' };
    if (P.exped.some(e => e.uid === o.uid)) return { t: '社会实践中', c: 'jade' };
    if (HOME_LINES.some(l => P.home.lines[l.k] && P.home.lines[l.k].who === o.uid)) return { t: '学舍', c: 'jade' };
    if (o.out !== false) return { t: '聚学斋', c: 'gold' };
    return { t: '待命', c: '' };
  }

  /* ---------- 初始学灵 & 入学礼 ---------- */
  function ensureStarter() {
    const P = sp(); const s = S();
    if (!s.granted) s.granted = {};
    if (!s.granted['xl:starter:spirit'] && !P.owned.length) {
      P.uidSeq += 1;
      const em = byId('emblem');
      P.owned.push({ uid: P.uidSeq, id: 'emblem', lv: 1, exp: 0, rating: em.r, quality: 1, adv: 'none', out: true, at: now(), eq: { pen: null, robe: null, inkstone: null } });
      if (!P.showcase) P.showcase = P.uidSeq;
      s.spirit = P; s.granted['xl:starter:spirit'] = Date.now(); L3().save(s);
      if (!s.granted['xl:starter:credit']) gain('credit', 800, '入学礼包·学分');
      if (!s.granted['xl:starter:stone']) gain('stoneC', 3, '入学礼包·学能卡');
      if (!s.granted['xl:starter:ticket']) gain('invokeTicket', 2, '入学礼包·招新报名表');
      /* v15：入学礼包提醒不再弹顶部悬浮条，改由邮箱/右侧公告承载 */
      try { window.dispatchEvent(new CustomEvent('lv3:bell')); } catch (e) {}
    }
    if (!P.showcase && P.owned[0]) { P.showcase = P.owned[0].uid; saveP(P); }
  }

  /* ---------- 经验 / 升级 / 学能卡 ---------- */
  function addExp(o, n) {
    let ups = 0; const ml = maxLvOf(o);
    while (n > 0 && o.lv < ml) {
      const need = expNeed(o.lv);
      if (o.exp + n >= need) { n -= (need - o.exp); o.lv += 1; o.exp = 0; ups += 1; }
      else { o.exp += n; n = 0; }
    }
    if (o.lv >= ml) { const need = expNeed(o.lv); o.exp = Math.min(need, o.exp + n); n = 0; }
    return ups;
  }
  function stoneAdd(key, o) { return Math.round(STONE[key] * eqStoneMul(o)); }
  function eatStone(uid, key) {
    const P = sp(); const o = ownByUid(P, uid); if (!o) return;
    if (expFull(o)) {
      L3().toast(canEvolve(o) ? '学能已满，可升学提升品质' : '学能已满，可跳级或已达上限');
      return;
    }
    if (cnt(key) <= 0) { L3().toast(ITEM_META[key].n + '不足，可在研学 / 商店获取'); return; }
    pay(key, 1, '学灵升级');
    const add = stoneAdd(key, o);
    const ups = addExp(o, add);
    saveP(P);
    if (ups) {
      fxShow('lvup');
      try { if (window.CCSfx) { window.CCSfx.play('sp_lvup_ok'); window.CCSfx.sys('sys_lvup', '升级成功，学能更上一层。'); } } catch (e) {}
    } else {
      try { if (window.CCSfx) window.CCSfx.play('sp_lvup'); } catch (e) {}
    }
    L3().toast(`${byId(o.id).name} 学能 +${add}${ups ? ' · 升到 Lv.' + o.lv : ''}`);
    rerender();
  }
  function levelUpOnce(uid) {
    const P = sp(); const o = ownByUid(P, uid); if (!o) return;
    if (expFull(o)) { L3().toast('学能已满，可升学或跳级'); return; }
    for (const k of ['stoneC', 'stoneR', 'stoneL']) {
      if (cnt(k) > 0) { eatStone(uid, k); return; }
    }
    L3().toast('没有学能卡了：可在研学 / 商店 / 聚学斋获取');
  }

  /* ---------- 升学（品质 +1 / 等级区间 +25） ---------- */
  function evolve(uid) {
    const P = sp(); const o = ownByUid(P, uid); if (!o) return;
    const c = byId(o.id); const q = qualityOf(o);
    if (q >= 4) { L3().toast('品质已达「卓越」，可继续升级并跳级'); return; }
    const nextMax = Math.min(lvCap(o), QMAX[q]);
    if (nextMax <= maxLvOf(o)) {
      L3().confirmModal({ title: '无法继续升学', rows: [['学灵', c.name], ['评级', o.rating + '（上限 Lv.' + lvCap(o) + '）'], ['当前品质', QN[q - 1] + ' · 上限 Lv.' + maxLvOf(o)]],
        off: true, offMsg: '当前评级等级上限为 Lv.' + lvCap(o) + '，已到该品质可覆盖的最高等级；可继续升级至满级后跳级提升评级', okText: '知道了' });
      return;
    }
    const gate = evoGate(q);
    const cost = evoCost(o);
    if (!expFull(o)) {
      L3().confirmModal({ title: '升学条件未满足', rows: [['学灵', c.name], ['当前等级', 'Lv.' + o.lv], ['学能', o.exp + ' / ' + expNeed(o.lv)], ['条件', 'Lv.' + gate + ' 且学能条满']],
        off: true, offMsg: '先将等级升到 Lv.' + gate + ' 并把学能条喂满，再消耗升学推荐信 ' + cost + ' 枚升学为「' + QN[q] + '」', okText: '知道了' });
      return;
    }
    L3().confirmModal({
      title: '升学 · ' + c.name,
      rows: [['当前品质', QN[q - 1] + '（' + q + '/4）'], ['目标品质', QN[q]], ['消耗 升学推荐信', cost + ' 枚（现有 ' + cnt('evoStone') + '）'],
        ['技能档位', '第 ' + q + ' 段 → 第 ' + (q + 1) + ' 段（概率上档）'], ['等级上限', 'Lv.' + maxLvOf(o) + ' → Lv.' + nextMax], ['产出周期', '缩短 72 分钟（' + juPeriodText(q) + ' → ' + juPeriodText(q + 1) + '）']],
      okText: '升学 → ' + QN[q],
      onOk: () => {
        if (!pay('evoStone', cost, '学灵升学')) { L3().toast('升学推荐信不足（商店 / 成长之路 / 招新台可获取）'); return; }
        o.quality = q + 1;
        saveP(P);
        fxShow('evolve');
        try { if (window.CCSfx) { window.CCSfx.play('sp_evolve'); window.CCSfx.sys('sys_evolve', '升学成功，进入新学期。'); } } catch (e) {}
        L3().resultModal({ title: '升学成功', sub: `${c.name} 品质提升为「${QN[q]}」· 等级上限 Lv.${nextMax} · 聚学斋周期 ${juPeriodText(q + 1)}`, rewards: [] });
        rerender();
      },
    });
  }

  /* ---------- 跳级（评级 +1 · 满级 + 满学能） ---------- */
  function rebirthPool(o) {
    const next = RATINGS[RI[o.rating] + 1];
    if (!next) return [];
    return C.filter(x => x.r === next && x.id !== o.id);
  }
  function rebirth(uid) {
    const P = sp(); const o = ownByUid(P, uid); if (!o) return;
    const c = byId(o.id);
    if (o.rating === 'S') { L3().toast('S 评级已是最高评级'); return; }
    if (!isFull(o)) {
      L3().confirmModal({ title: '跳级条件未满足', rows: [['学灵', c.name], ['当前等级', 'Lv.' + o.lv + ' / ' + lvCap(o)], ['学能', o.exp + ' / ' + expNeed(o.lv)], ['条件', '满级且学能条满']],
        off: true, offMsg: '升满 Lv.' + lvCap(o) + ' 并把学能条喂满后可跳级，评级 +1、等级重置为 1', okText: '知道了' });
      return;
    }
    const cost = REBIRTH_COST[o.rating]; const rate = Math.round(REBIRTH_RATE[o.rating] * 100);
    const next = RATINGS[RI[o.rating] + 1];
    const useH = cnt('transmuteH') > 0;
    const pool = rebirthPool(o);
    L3().modal(`<div class="c mc"><div class="mh"><h3>跳级 · ${c.name}</h3><button class="x" data-act="close" aria-label="关闭">✕</button></div>
      <div class="mrows">
        <div class="mr"><span>当前评级</span><b>${o.rating} · ${RN[o.rating]}</b></div>
        <div class="mr"><span>跳级后</span><b>${next} · ${RN[next]}（上限 Lv.${CAP[next]}）</b></div>
        <div class="mr"><span>跳级申请表消耗</span><b>${cost} 枚（现有 ${cnt('transmute')}）</b></div>
        <div class="mr"><span>成功率</span><b>${rate}%</b></div>
        <div class="mr"><span>校长推荐信</span><b>${useH ? '100% 必成（现有 ' + cnt('transmuteH') + '）' : '无'}</b></div>
        <div class="mr"><span>失败后果</span><b>仅消耗跳级申请表，等级与品质保持</b></div>
        <div class="mr"><span>跳级目标池</span><b>${pool.length} 只 ${next} 级学灵（随机转为其中一只）</b></div>
      </div>
      <div class="xl-refund" style="margin-top:.4cqh"><b>跳级后必定转为其他 ${next} 评级学灵：</b>${pool.slice(0, 4).map(x => x.name).join('、')}${pool.length > 4 ? ' 等' : ''}</div>
      <div class="mact">
        <button class="btn p" data-act="close">取消</button>
        ${useH ? `<button class="btn pri" data-act="spiritRebirthGo" data-i="${o.uid}" data-m="h">校长推荐信 · 必成</button>` : ''}
        <button class="btn pri" data-act="spiritRebirthGo" data-i="${o.uid}" data-m="n">跳级申请表 · ${rate}%</button>
      </div></div>`);
  }
  function rebirthGo(uid, mode) {
    const P = sp(); const o = ownByUid(P, uid); if (!o) return;
    const c = byId(o.id);
    if (o.rating === 'S' || !isFull(o)) { L3().closeModal(); L3().toast('当前不满足跳级条件'); return; }
    const next = RATINGS[RI[o.rating] + 1];
    let ok = false;
    if (mode === 'h') {
      if (cnt('transmuteH') <= 0) { L3().closeModal(); L3().toast('校长推荐信不足'); return; }
      pay('transmuteH', 1, '学灵跳级·校长推荐信'); ok = true;
    } else {
      const cost = REBIRTH_COST[o.rating];
      if (!pay('transmute', cost, '学灵跳级')) { L3().closeModal(); L3().toast('跳级申请表不足（商店 / 成长之路可获取）'); return; }
      ok = Math.random() < REBIRTH_RATE[o.rating];
    }
    if (ok) {
      fxShow('reborn');
      try { if (window.CCSfx) { window.CCSfx.play('sp_reborn_ok'); window.CCSfx.sys('sys_reborn_ok', '跳级成功，新学段报到。'); } } catch (e) {}
      // 转为其他同级学灵
      const pool = rebirthPool(o);
      const tgt = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
      const before = { lv: o.lv, q: qualityOf(o) };
      o.rating = next; o.lv = 1; o.exp = 0;
      if (tgt) o.id = tgt.id;
      P.counters.rebirth = (P.counters.rebirth || 0) + 1;
      if (next === 'S') P.counters.firstJump = (P.counters.firstJump || 0) + 1;
      saveP(P);
      L3().resultModal({ title: '跳级成功', sub: `转为 ${next} 评级「${tgt ? tgt.name : c.name}」· 上限 Lv.${CAP[next]} · 等级重置 Lv.1（品质保留 ${QN[before.q - 1]}）`, rewards: [] });
    } else {
      try { if (window.CCSfx) { window.CCSfx.play('sp_reborn_fail'); window.CCSfx.sys('sys_reborn_fail', '跳级失败，申请表已用。'); } } catch (e) {}
      L3().resultModal({ title: '跳级失败', sub: `跳级申请表已消耗，${c.name} 等级与品质保持不变，可再次尝试或使用校长推荐信（100% 必成）`, rewards: [] });
    }
    rerender();
  }

  /* ---------- 形态进阶（组队 A / S 评级学灵） ---------- */
  function adv(uid) {
    const P = sp(); const o = ownByUid(P, uid); if (!o) return;
    const c = byId(o.id);
    if (o.rating !== 'A' && o.rating !== 'S') {
      L3().confirmModal({ title: '进阶条件未满足', rows: [['学灵', c.name], ['当前评级', o.rating]], off: true, offMsg: '仅 A / S 评级学灵可组队同评级学灵进阶（AA → SA → SS → SSA），高阶形态解锁优秀 / 卓越装备与副技能', okText: '知道了' });
      return;
    }
    const ai = advIdx(o);
    if (ai >= 4) { L3().toast('已达最高形态 SSA'); return; }
    const next = ADV_ORDER[ai + 1];
    const cand = P.owned.filter(x => x.uid !== o.uid && (x.rating === 'A' || x.rating === 'S'));
    if (!cand.length) {
      L3().confirmModal({ title: '暂无可组队的学灵', rows: [['目标形态', next], ['需要', '1 只 A / S 评级学灵'], ['提示', '重复获得的 A / S 学灵会保留为可组队素材']], off: true, offMsg: '在招新台抽到重复的 A / S 学灵会保留，用于组队进阶', okText: '知道了' });
      return;
    }
    L3().modal(`<div class="c mc"><div class="mh"><h3>组队邀请 · ${c.name}</h3><button class="x" data-act="close" aria-label="关闭">✕</button></div>
      <p class="msub">邀 1 只 A / S 级学灵组队 → 形态 ${ADV_NAME[o.adv]} → <b>${next}</b>（素材学灵将从名册移除，不可恢复）</p>
      <div class="xl-picklist">${cand.map(x => {
        const xc = byId(x.id);
        return `<button class="xl-pick" data-act="spiritAdvPick" data-i="${o.uid}" data-s="${x.uid}"><img src="${xc.img}" alt=""><b>${esc(xc.name)}</b><span>${x.rating} · ${QN[qualityOf(x) - 1]} · Lv.${x.lv}</span></button>`;
      }).join('')}</div>
      <div class="mact"><button class="btn p" data-act="close">再想想</button></div></div>`);
  }
  function advPick(uid, srcUid) {
    const P = sp(); const o = ownByUid(P, uid); const src = ownByUid(P, srcUid);
    if (!o || !src || o.uid === src.uid) { L3().closeModal(); return; }
    L3().closeModal();
    const c = byId(o.id); const sc = byId(src.id);
    const ai = advIdx(o); const next = ADV_ORDER[ai + 1];
    const before = next === 'AA' ? '副技能：未解锁' : next === 'SA' ? '优秀装备：不可穿戴' : next === 'SS' ? '聚学斋产出：+0%' : '卓越装备：不可穿戴';
    const after = next === 'AA' ? '副技能：已解锁（学能上限 +5%）' : next === 'SA' ? '优秀装备：可穿戴' : next === 'SS' ? '聚学斋产出：+20%' : '卓越装备：可穿戴 + 产出 +25%';
    L3().modal(`<div class="c mc"><div class="mh"><h3>组队邀请 · ${esc(c.name)}</h3><button class="x" data-act="close" aria-label="关闭">✕</button></div>
      <div class="mrows">
        <div class="mr"><span>组队对象</span><b>${esc(sc.name)}（${src.rating} · Lv.${src.lv}）</b></div>
        <div class="mr"><span>解锁前</span><b>${before}</b></div>
        <div class="mr"><span>解锁后</span><b style="color:#8FE3B8">${after}</b></div>
        <div class="mr"><span>形态</span><b>${ADV_NAME[o.adv]} → ${next}</b></div>
        <div class="mr"><span>代价</span><b>该学灵将从名册移除（不可恢复，3 秒内可撤回）</b></div>
      </div>
      <p class="msub" style="color:#ffb4a8">邀「${esc(sc.name)}」组队后，将解锁「${after}」，同时该学灵离开名册。</p>
      <div class="mact"><button class="btn p" data-act="close">再想想</button><button class="btn dgr" data-act="spiritAdvGo" data-i="${o.uid}" data-s="${src.uid}">确认组队（不可恢复）</button></div></div>`);
  }
  let _advUndo = null;
  function advUndoClear() {
    if (_advUndo && _advUndo.timer) clearTimeout(_advUndo.timer);
    if (_advUndo && _advUndo.el) { try { _advUndo.el.remove(); } catch (e) {} }
    _advUndo = null;
  }
  function advGo(uid, srcUid) {
    const P = sp(); const o = ownByUid(P, uid); const src = ownByUid(P, srcUid);
    if (!o || !src || o.uid === src.uid) { L3().closeModal(); return; }
    L3().closeModal();
    const c = byId(o.id); const sc = byId(src.id);
    const ai = advIdx(o); const next = ADV_ORDER[ai + 1];
    const snap = JSON.parse(JSON.stringify(P));
    const i = ownIdx(P, src.uid);
    if (i >= 0) P.owned.splice(i, 1);
    if (P.showcase === src.uid) P.showcase = o.uid;
    o.adv = next;
    P.counters.adv = (P.counters.adv || 0) + 1;
    saveP(P);
    try { if (window.CCSfx) window.CCSfx.play('ui_coin'); } catch (e) {}
    L3().resultModal({ title: '组队成功，解锁副技能', sub: `${c.name} 形态提升为 ${next} · 解锁「${next === 'AA' ? '副技能' : next === 'SA' ? '优秀装备' : next === 'SS' ? '聚学斋产线 +20%' : '卓越装备'}」 · ${sc.name} 已离开名册`, rewards: [] });
    rerender();
    /* 3 秒撤销窗口（仅本地临时备份） */
    advUndoClear();
    const el = document.createElement('div'); el.className = 'xl-undotoast';
    el.innerHTML = '<span>已与「' + esc(sc.name) + '」组队</span><button class="btn sm p" data-act="spiritUndoAdv">撤回</button>';
    document.body.appendChild(el);
    _advUndo = { snap: snap, el: el, timer: setTimeout(() => { if (_advUndo && _advUndo.el === el) { try { el.remove(); } catch (e) {} _advUndo = null; } }, 3200) };
  }
  function undoAdv() {
    if (!_advUndo) { L3().toast('撤回时间已过'); return; }
    saveP(_advUndo.snap);
    advUndoClear();
    L3().toast('已撤回组队：素材学灵回到名册，等级保留');
    rerender();
  }
  /* ---------- 转学（原「结业」）：二次确认 + 返还清单 ---------- */
  function finish(uid) {
    const P = sp(); const o = ownByUid(P, uid); if (!o) return;
    if (P.owned.length <= 1) { L3().toast('至少保留 1 只学灵'); return; }
    const c = byId(o.id);
    const sh = { E: 5, D: 10, C: 20, B: 50, A: 100, S: 200 }[o.rating] || 5;
    const shardKey = (o.rating === 'A' || o.rating === 'S') ? 'spiritShardA' : 'spiritShardB';
    const q = qualityOf(o);
    const evoBack = [0, 1, 5, 14][q - 1] || 0;  // 升学推荐信 30% 返还（向上取整）
    const expAll = Math.round(o.lv * 40 + o.exp * 0.5);
    L3().confirmModal({
      title: '转学学灵 · ' + c.name,
      rows: [['学灵', c.name], ['评级', o.rating + ' · Lv.' + o.lv], ['返还碎片', (ITEM_META[shardKey].n || '碎片') + ' ×' + sh], ['返还学能', '约 ' + expAll + ' 学能（折算学能卡 ×' + Math.max(1, Math.round(expAll / 500)) + '）'],
        ['返还升学推荐信', evoBack + ' 枚（升学消耗的 30%）'], ['说明', '转学后永久离开，不可找回']],
      okText: '确认转学',
      onOk: () => {
        const i = ownIdx(P, uid); if (i < 0) return;
        P.owned.splice(i, 1);
        if (P.showcase === uid) P.showcase = P.owned[0].uid;
        ['pen', 'robe', 'inkstone'].forEach(k => {
          const it = P.forge.inv.find(x => x.uid === (o.eq || {})[k]);
          if (it) it.wornBy = null;
        });
        HOME_LINES.forEach(l => { if (P.home.lines[l.k].who === uid) { P.home.lines[l.k].who = null; P.home.lines[l.k].at = now(); } });
        P.exped = P.exped.filter(e => e.uid !== uid);
        saveP(P);
        gain(shardKey, sh, '学灵转学返还');
        if (evoBack > 0) gain('evoStone', evoBack, '学灵转学返还');
        gain('stoneC', Math.max(1, Math.round(expAll / 500)), '学灵转学返还');
        L3().toast(c.name + ' 已转学，返还已发放');
        reboot();
      },
    });
  }

  /* ---------- 展示 / 聚学斋入驻 ---------- */
  function showcase(uid) {
    const P = sp(); if (!ownByUid(P, uid)) return;
    P.showcase = +uid; saveP(P);
    L3().toast('已设为大厅展示学灵');
    rerender();
  }
  function toggleOut(uid) {
    const P = sp(); const o = ownByUid(P, uid); if (!o) return;
    o.out = !o.out; saveP(P);
    L3().toast(byId(o.id).name + (o.out ? ' 已入驻聚学斋' : ' 已撤出聚学斋'));
    rerender();
  }

  /* ---------- 聚学斋（三段式：固定产出 / 额外奖励 / 生产进度） ---------- */
  function juPeriodH(q) { return 8 - 1.2 * (clamp(q, 1, 4) - 1); }        // 8 / 6.8 / 5.6 / 4.4 时
  function juPeriodText(q) { const h = juPeriodH(q); const hh = Math.floor(h); const mm = Math.round((h - hh) * 60); return hh + ' 时' + (mm ? ' ' + mm + ' 分' : ''); }
  function juPeriodMs(q) { return juPeriodH(q) * 3600000; }
  function juMaxQ(P) {
    const out = P.owned.filter(o => o.out !== false);
    return out.reduce((m, o) => Math.max(m, qualityOf(o)), 0) || 1;
  }
  function juRate() {
    const P = sp();
    const out = P.owned.filter(o => o.out !== false);
    let credit = 0; const mats = { paper: 0, cloth: 0, inkstone: 0 };
    out.forEach(o => {
      credit += juRateOf(o);
      const q = qualityOf(o);
      const mat = { B: 'paper', A: 'cloth', S: 'inkstone' }[o.rating];
      if (mat) mats[mat] += (q >= 3 ? 2 : 1);
    });
    mats.paper = Math.round(mats.paper / 4 * 10) / 10;
    mats.cloth = Math.round(mats.cloth / 4 * 10) / 10;
    mats.inkstone = Math.round(mats.inkstone / 4 * 10) / 10;
    return { credit, mats, count: out.length, maxQ: juMaxQ(P) };
  }
  function juExtraInfo(P) {
    const mq = juMaxQ(P);
    const hide = P.owned.filter(o => o.out !== false).reduce((a, o) => a + eqHideBonus(o), 0);
    const chance = clamp(0.05 + 0.15 * (mq - 1) + hide, 0, 0.9);
    return { maxQ: mq, chance };
  }
  function juInfo() {
    const P = sp(); const nowTs = now();
    const r = juRate();
    const period = juPeriodMs(r.maxQ);
    const cap = period * 2;
    const elapsed = clamp(nowTs - P.lastCollect, 0, cap);
    const hours = elapsed / 3600000;
    const waves = Math.floor(elapsed / period);
    const out = {
      credit: Math.floor(r.credit * hours),
      mats: { paper: Math.floor(r.mats.paper * hours), cloth: Math.floor(r.mats.cloth * hours), inkstone: Math.floor(r.mats.inkstone * hours) },
      rate: r.credit, matsRate: r.mats, count: r.count, maxQ: r.maxQ,
      period, periodH: period / 3600000, cap, remain: cap - elapsed, full: elapsed >= cap, elapsed, hours, waves,
      extra: juExtraInfo(P),
    };
    out.total = out.credit + out.mats.paper * 20 + out.mats.cloth * 20 + out.mats.inkstone * 20;
    return out;
  }
  function collectJu() {
    const P = sp(); const info = juInfo();
    if (info.credit <= 0 && info.mats.paper <= 0 && info.mats.cloth <= 0 && info.mats.inkstone <= 0) { L3().toast('聚学斋还没有产出，过一会儿再来'); return; }
    // 额外奖励：累计整波掷骰
    const extraRows = [];
    let extraP = info.extra.chance;
    for (let i = 0; i < info.waves; i++) {
      if (Math.random() < extraP) {
        const pick = ['paper', 'cloth', 'inkstone'][Math.floor(Math.random() * 3)];
        const n = 2 + (info.maxQ - 1) * 2;
        gain(pick, n, '聚学斋额外奖励');
        extraRows.push({ k: pick, amount: n });
      }
    }
    P.lastCollect = now(); P.counters.collectJu = (P.counters.collectJu || 0) + 1; saveP(P);
    try { if (window.CCSfx) window.CCSfx.sys('sys_harvest', '聚学斋可以收取了。'); } catch (e) {}
    gain('credit', info.credit, '聚学斋产出');
    if (info.mats.paper) gain('paper', info.mats.paper, '聚学斋产出');
    if (info.mats.cloth) gain('cloth', info.mats.cloth, '聚学斋产出');
    if (info.mats.inkstone) gain('inkstone', info.mats.inkstone, '聚学斋产出');
    const rewards = [{ k: 'credit', amount: info.credit }];
    if (info.mats.paper) rewards.push({ k: 'paper', amount: info.mats.paper });
    if (info.mats.cloth) rewards.push({ k: 'cloth', amount: info.mats.cloth });
    if (info.mats.inkstone) rewards.push({ k: 'inkstone', amount: info.mats.inkstone });
    extraRows.forEach(x => rewards.push(x));
    showRewards('聚学斋产出收取', `累计 ${info.hours.toFixed(1)} 小时 · 周期 ${juPeriodText(info.maxQ)} · 最多叠 2 波`, rewards.filter(x => x.amount > 0));
    rerender();
  }

  /* ---------- 学舍（三列产线 · 总产出 · 学风值三态 · 派驻 · 社会实践） ---------- */
  const HOME_LINES = [
    { k: 'paper', n: '造纸坊', mat: 'paper', d: '宣纸 · 制笔与研学所需', ico: 'scroll' },
    { k: 'cloth', n: '织造坊', mat: 'cloth', d: '云锦 · 制袍所需', ico: 'robe' },
    { k: 'inkstone', n: '砚山', mat: 'inkstone', d: '砚石 · 制砚所需', ico: 'ink' },
  ];
  const HOME_CAP = 33 * 3600000;
  const VIBE_MAX = 150;
  function vibeState(v) {
    const x = clamp(v, 0, VIBE_MAX);
    if (x < 10) return { k: 'bad', n: '破败', mul: 0, d: '停产（<10）' };
    if (x < VIBE_MAX) return { k: 'mid', n: '懈怠', mul: 0.7, d: '产量 70%（10–149）' };
    return { k: 'ok', n: '满负荷', mul: 1, d: '产量 100%（150）' };
  }
  function lineRateOf(o, withEq) {
    const v = vibeState(sp().home.vibe || 0);
    let r = (HOME_BASE[o.rating] || 10) * prodMul(o) + advBonus(o) + lv100Bonus(o);
    if (withEq !== false) r *= 1 + eqProdBonus(o) / 100;
    return Math.max(0, Math.round(r * v.mul));
  }
  function lineInfo(k) {
    const P = sp(); const line = P.home.lines[k]; const o = line.who ? ownByUid(P, line.who) : null;
    if (!o) return { o: null, rate: 0, amount: 0, remain: 0, full: false, elapsed: 0, cap: HOME_CAP };
    const elapsed = clamp(now() - line.at, 0, HOME_CAP);
    // 8:00–24:00 生产期：夜间按 50% 计（保持原口径的时间折算，简化为全时段）
    const cap = HOME_CAP;
    const rate = lineRateOf(o);
    return { o, rate, amount: Math.floor(elapsed / 3600000 * rate), remain: cap - elapsed, full: elapsed >= cap, elapsed, cap };
  }
  function homePick(lineKey) {
    const P = sp();
    const list = P.owned.slice().sort((a, b) => lineRateOf(b) - lineRateOf(a));
    L3().modal(`<div class="c mc"><div class="mh"><h3>派驻学舍 · ${(HOME_LINES.find(x => x.k === lineKey) || {}).n || ''}</h3><button class="x" data-act="close" aria-label="关闭">✕</button></div>
      <p class="msub">选择 1 只学灵入驻产线 · 评级越高、等级越高、品质越高，每小时产出越多</p>
      <div class="xl-picklist">${list.map(o => `<button class="xl-pick" data-act="spiritHomePick" data-l="${lineKey}" data-i="${o.uid}"><img src="${byId(o.id).img}" alt=""><b>${esc(byId(o.id).name)}</b><span>${o.rating} · Lv.${o.lv} · +${lineRateOf(o)}/时</span></button>`).join('')}</div>
      ${P.home.lines[lineKey].who ? `<div class="mact"><button class="btn dgr" data-act="spiritHomePick" data-l="${lineKey}" data-i="0">撤下当前学灵</button></div>` : ''}
      </div>`);
  }
  function homeAssign(lineKey, uid) {
    const P = sp(); if (!P.home.lines[lineKey]) return;
    const line = P.home.lines[lineKey];
    if (uid) {
      if (P.exped.some(e => e.uid === +uid)) { L3().toast('该学灵正在社会实践，无法派驻学舍'); L3().closeModal(); return; }
      if (HOME_LINES.some(l => l.k !== lineKey && P.home.lines[l.k] && P.home.lines[l.k].who === +uid)) { L3().toast('该学灵已在其他产线，请先更换'); L3().closeModal(); return; }
      if (P.showcase === +uid) { /* 大厅展示不阻塞派驻 */ }
    }
    line.who = uid ? +uid : null; line.at = now();
    saveP(P); L3().closeModal();
    L3().toast(uid ? '已派驻学舍' : '已撤下学灵');
    rerender();
  }
  function homeCollectAll() {
    const P = sp(); const rows = [];
    HOME_LINES.forEach(def => {
      const info = lineInfo(def.k);
      if (info.o && info.amount > 0) {
        gain(def.mat, info.amount, '学舍产出·' + def.n);
        rows.push({ k: def.mat, amount: info.amount });
        P.home.lines[def.k].at = now();
      }
    });
    if (!rows.length) { L3().toast('暂无可收取的产出'); return; }
    // 收取消耗学风值：每条有产出的产线扣 1 点，可用 60 学分补充 +5
    P.home.vibe = clamp((P.home.vibe || 0) - rows.length, 0, VIBE_MAX);
    saveP(P);
    showRewards('学舍产出收取', '三产线合计 · 学风值 ' + P.home.vibe + '/150（' + vibeState(P.home.vibe).n + '）', rows);
    rerender();
  }
  function vibeAdd() {
    const P = sp();
    if ((P.home.vibe || 0) >= VIBE_MAX) { L3().toast('学风值已满 150'); return; }
    if (cnt('credit') < 60) { L3().toast('学分不足（补充学风值需 60 学分）'); return; }
    pay('credit', 60, '学舍补充学风值');
    P.home.vibe = clamp((P.home.vibe || 0) + 5, 0, VIBE_MAX);
    saveP(P);
    L3().toast('学风值 +5（当前 ' + P.home.vibe + '）');
    rerender();
  }
  /* 社会实践派遣 */
  const EXPED_H = [4, 8];
  function expedStart(uid, h) {
    const P = sp(); const o = ownByUid(P, uid); if (!o) return;
    if (P.exped.some(e => e.uid === o.uid)) { L3().toast('该学灵已在社会实践中'); return; }
    if (P.exped.length >= 3) { L3().toast('社会实践队伍已满（最多 3 队）'); return; }
    P.exped.push({ uid: o.uid, who: o.id, rating: o.rating, h, start: now() });
    saveP(P); L3().toast(`${byId(o.id).name} 已出发 · ${h} 小时`); rerender();
  }
  function expedPick(h) {
    const P = sp();
    const list = P.owned.filter(o => !P.exped.some(e => e.uid === o.uid)).sort((a, b) => powerOf(b) - powerOf(a));
    if (!list.length) { L3().toast('没有可派遣的学灵'); return; }
    L3().modal(`<div class="c mc"><div class="mh"><h3>派遣社会实践 · ${h} 小时</h3><button class="x" data-act="close" aria-label="关闭">✕</button></div>
      <p class="msub">选择 1 只学灵社会实践 ${h} 小时，带回材料与学灵碎片（不影响聚学斋入驻）</p>
      <div class="xl-picklist">${list.map(o => `<button class="xl-pick" data-act="spiritExpedGo" data-i="${o.uid}" data-h="${h}"><img src="${byId(o.id).img}" alt=""><b>${esc(byId(o.id).name)}</b><span>${o.rating} · Lv.${o.lv}</span></button>`).join('')}</div></div>`);
  }
  function expedQuick(uid) {
    const P = sp(); const o = ownByUid(P, uid); if (!o) return;
    const c = byId(o.id);
    if (P.exped.some(e => e.uid === o.uid)) { L3().toast('该学灵已在社会实践中'); return; }
    if (P.exped.length >= 3) { L3().toast('社会实践队伍已满（最多 3 队）'); return; }
    L3().modal(`<div class="c mc"><div class="mh"><h3>派遣社会实践 · ${esc(c.name)}</h3><button class="x" data-act="close" aria-label="关闭">✕</button></div>
      <p class="msub">选择派遣时长，带回材料与学灵碎片（不影响聚学斋入驻）</p>
      <div class="mact"><button class="btn p" data-act="spiritExpedGo" data-i="${o.uid}" data-h="4">4 小时 · 材料碎片</button><button class="btn pri" data-act="spiritExpedGo" data-i="${o.uid}" data-h="8">8 小时 · 双倍奖励</button></div></div>`);
  }
  function expedClaim(idx) {
    const P = sp(); const e = P.exped[idx]; if (!e) return;
    if (now() - e.start < e.h * 3600000) { L3().toast('还未到返回时间'); return; }
    const mul = e.h >= 8 ? 2.5 : 1;
    const rows = [
      { k: 'credit', amount: Math.round(200 * mul) },
      { k: 'paper', amount: Math.round(40 * mul) }, { k: 'cloth', amount: Math.round(40 * mul) }, { k: 'inkstone', amount: Math.round(40 * mul) },
      { k: 'spiritShardB', amount: Math.round(10 * mul) },
    ];
    if (e.rating === 'A' || e.rating === 'S') rows.push({ k: 'spiritShardA', amount: 10 });
    P.exped.splice(idx, 1); P.counters.exped = (P.counters.exped || 0) + 1; saveP(P);
    rows.forEach(r => gain(r.k, r.amount, '社会实践归来'));
    showRewards('社会实践归来', `${byId(e.who).name} 完成 ${e.h} 小时派遣`, rows);
    rerender();
  }

  /* ---------- 工坊（词条 / 炉子 3 档 / 巧思值 / 背包 / 材料手册） ---------- */
  let _ftab = 'room', _ftype = 'pen', _fn = 1, _ffilter = { k: 'ALL', worn: 'ALL' };
  function forgePreviewNames(k, f) {
    // 该炉档能出的 4 件装备预览（按品质）
    const q = FURNACE[f].q;
    const names = [];
    EQ_NAMES[k].forEach(sub => { names.push({ sub: sub.n, name: sub.names[q - 1] }); });
    EQ_NAMES[k].forEach(sub => { names.push({ sub: sub.n, name: sub.names[Math.min(3, q)] }); });
    return names.slice(0, 4);
  }
  function forgeBatch(k, n) {
    const P = sp(); const def = EQ_TYPES.find(x => x.k === k); if (!def) return;
    let f = furnaceOf(P.forge.prof);
    const cost = FURNACE[f].cost * n;
    if (cnt(def.mat) < cost) { L3().toast(ITEM_META[def.mat].n + '不足：需要 ' + cost + '，还差 ' + (cost - cnt(def.mat))); return; }
    pay(def.mat, cost, '工坊制作·' + def.n);
    const fStart = f;
    const got = []; let prof = P.forge.prof; let crit = P.forge.crit; let upgraded = false;
    for (let i = 0; i < n; i++) {
      const ff = furnaceOf(prof);
      let q = FURNACE[ff].q; let byCrit = false, byJump = false;
      const capC = FURNACE[ff].critCap;
      if (crit >= capC) { q = Math.min(4, q + 1); crit = 0; byCrit = true; }
      else if (Math.random() < FURNACE[ff].jump) { q = Math.min(4, q + 1); byJump = true; }
      const it = makeItem(P, k, q);
      P.forge.inv.push(it);
      got.push({ it, byCrit, byJump });
      prof += FURNACE[ff].prof;
      if (furnaceOf(prof) > ff) upgraded = true;
    }
    P.forge.prof = prof;
    P.forge.crit = crit;
    P.counters.forge = (P.counters.forge || 0) + n;
    saveP(P);
    try { if (window.CCSfx && got.some(g => g.byCrit)) window.CCSfx.sys('sys_crit', '巧思已满，本次必出精品。'); } catch (e) {}
    const fEnd = furnaceOf(prof);
    L3().modal(`<div class="c mc"><div class="mh"><h3>制作完成 · ${def.n} ×${n}</h3><button class="x" data-act="close" aria-label="关闭">✕</button></div>
      <p class="msub">${upgraded ? `炉子升级为「${FURNACE[fEnd].label}」！` : `手艺 +${FURNACE[fStart].prof * n} · 当前 ${P.forge.prof}${profNext(P.forge.prof) ? ' / ' + profNext(P.forge.prof) : ' · 已满档'}`}</p>
      <div class="xl-picklist" style="max-height:34cqh">${got.map(g => `<div class="xl-pick" style="cursor:default"><span class="slot" style="--qq:${QC[g.it.q - 1]};background:${QC[g.it.q - 1]};color:#fff;border-radius:4px;padding:0 .4em;font-size:max(9px,1.5cqh);font-weight:900">${QN[g.it.q - 1]}</span><b>${g.it.name}</b><span>${eqBaseText(g.it.k, g.it.base)}${g.it.affix.length ? ' · 词条 ' + g.it.affix.length : ''}${g.byCrit ? ' · 巧思必出' : g.byJump ? ' · 跳级' : ''}</span></div>`).join('')}</div>
      <div class="mact"><button class="btn pri" data-act="close">收下</button></div></div>`);
    rerender();
  }
  function breakItem(itemUid) {
    const P = sp(); const i = P.forge.inv.findIndex(x => x.uid === +itemUid);
    if (i < 0) return;
    const it = P.forge.inv[i];
    if (it.wornBy) { L3().toast('请先卸下装备再拆解'); return; }
    const f = furnaceOf(P.forge.prof);
    P.forge.inv.splice(i, 1);
    const gainCrit = CRIT_GAIN[it.q - 1];
    const before = P.forge.crit;
    P.forge.crit = Math.min(FURNACE[f].critCap, P.forge.crit + gainCrit);
    saveP(P);
    const mat = EQ_TYPES.find(x => x.k === it.k).mat;
    gain(mat, BREAK_MAT[it.q - 1], '工坊拆解');
    L3().toast(`${it.name} 拆解：巧思值 +${P.forge.crit - before}（${P.forge.crit}/${FURNACE[f].critCap}）· ${ITEM_META[mat].n} +${BREAK_MAT[it.q - 1]}`);
    rerender();
  }
  function wearPick(uid, slot) {
    const P = sp(); const o = ownByUid(P, uid); if (!o) return;
    const def = EQ_TYPES.find(x => x.k === slot);
    const capQ = wearCap(o);
    const list = P.forge.inv.filter(it => it.k === slot);
    L3().modal(`<div class="c mc"><div class="mh"><h3>装备 · ${def.n}（${def.role}）</h3><button class="x" data-act="close" aria-label="关闭">✕</button></div>
      <p class="msub">${esc(byId(o.id).name)} · 形态 ${ADV_NAME[o.adv]} 可穿戴至 ${QN[capQ - 1]}（${wearLimitText(o)}）</p>
      <div class="xl-picklist">${list.length ? list.map(it => {
        const locked = it.q > capQ;
        const busy = it.wornBy && it.wornBy !== o.uid;
        return `<button class="xl-pick${locked || busy ? ' lock' : ''}" data-act="spiritWearPick" data-i="${o.uid}" data-s="${slot}" data-v="${locked || busy ? 0 : it.uid}"${locked || busy ? ' disabled' : ''}>
          <span style="width:3.2cqh;height:3.2cqh;border-radius:5px;background:${QC[it.q - 1]};display:grid;place-items:center;color:#fff;font-size:max(9px,1.4cqh);font-weight:900">${QN[it.q - 1]}</span>
          <b>${it.name}</b><span>${eqBaseText(it.k, it.base)}${it.affix.length ? ' · ' + it.affix.map(a => AFFIX[a.id].n + a.v + '%').join(' ') : ''}${locked ? ' · 需' + wearLimitText(o) : busy ? ' · 穿戴中' : ''}</span></button>`;
      }).join('') : '<span class="xl-mute">暂无该类装备，先去工坊制作一件</span>'}</div>
      ${o.eq[slot] ? `<div class="mact"><button class="btn dgr" data-act="spiritWearPick" data-i="${o.uid}" data-s="${slot}" data-v="0">卸下装备</button></div>` : ''}</div>`);
  }
  function wearItem(uid, slot, itemUid) {
    const P = sp(); const o = ownByUid(P, uid); if (!o) return;
    if (!o.eq) o.eq = {};
    const old = P.forge.inv.find(it => it.uid === o.eq[slot]);
    if (old) old.wornBy = null;
    o.eq[slot] = null;
    if (itemUid && +itemUid !== 0) {
      const it = P.forge.inv.find(x => x.uid === +itemUid);
      if (!it) { L3().closeModal(); return; }
      if (it.q > wearCap(o)) { L3().toast('形态不足：该装备需 ' + wearLimitText(o) + ' 才能穿戴'); return; }
      if (it.wornBy && it.wornBy !== o.uid) { L3().toast('该装备已被其他学灵穿戴'); return; }
      P.owned.forEach(x => { if (x.uid !== o.uid && x.eq && x.eq[slot] === it.uid) x.eq[slot] = null; });
      it.wornBy = o.uid; o.eq[slot] = it.uid;
    }
    saveP(P); L3().closeModal();
    L3().toast(itemUid && +itemUid ? '装备已穿戴' : '装备已卸下');
    rerender();
  }

  /* ---------- 研学（评价由带队学灵评级 + 时长决定） ---------- */
  const STUDY_DURS = [8, 10, 12, 20];
  function studyLeader(P) {
    if (!P.owned.length) return null;
    return P.owned.slice().sort((a, b) => powerOf(b) - powerOf(a))[0];
  }
  function studyGradeFor(h, o) {
    if (!o) return 0;
    const s = (STUDY_TIME_SCORE[h] || 1) + (STUDY_RATE_SCORE[o.rating] || 0);
    return s < 1.7 ? 0 : s < 2.2 ? 1 : s < 2.9 ? 2 : 3;
  }
  function studyRate(h, gi, o) {
    const mul = STUDY_MUL[gi == null ? 0 : gi] * (o ? eqStudyMul(o) : 1);
    const out = {
      credit: Math.round(34 * h * mul),
      stone: Math.max(1, Math.round(h / 8 * mul)),
      mat: Math.round(18 * h * mul),
      evo: h >= 12 ? 1 : 0,
    };
    return out;
  }
  function studyStart(h) {
    const P = sp();
    if (P.study.tasks.filter(t => !t.claimed).length >= 3) { L3().toast('研学位已满（最多同时 3 项）'); return; }
    const who = studyLeader(P);
    const gi = studyGradeFor(h, who);
    P.study.tasks.push({ uid: ++P.accSeq, h, start: now(), claimed: false, grade: STUDY_GRADE[gi], gi, who: who ? who.uid : 0 });
    saveP(P);
    L3().toast(`已开始 ${h} 小时研学 · ${who ? byId(who.id).name + ' 带队' : '自主研学'} · 预计评价「${STUDY_GRADE[gi]}」`);
    rerender();
  }
  function studyClaim(taskUid) {
    const P = sp(); const t = P.study.tasks.find(x => x.uid === +taskUid);
    if (!t || t.claimed) return;
    if (now() - t.start < t.h * 3600000) { L3().toast('研学尚未完成，可用课间十分钟加速'); return; }
    const lead = (t.who && ownByUid(P, t.who)) || studyLeader(P);
    const gi = t.gi != null ? t.gi : 0;
    const r = studyRate(t.h, gi, lead);
    t.claimed = true;
    P.counters.study = (P.counters.study || 0) + 1;
    saveP(P);
    gain('credit', r.credit, '研学产出');
    gain('stoneC', r.stone, '研学产出');
    const matN = t.h >= 10 ? r.mat : Math.round(r.mat / 2);
    gain('paper', matN, '研学产出');
    if (r.evo) gain('evoStone', r.evo, '研学产出');
    gain('hourglass', 1, '研学产出');
    const rewards = [{ k: 'credit', amount: r.credit }, { k: 'stoneC', amount: r.stone }, { k: 'paper', amount: matN }];
    if (r.evo) rewards.push({ k: 'evoStone', amount: r.evo });
    rewards.push({ k: 'hourglass', amount: 1 });
    showRewards('研学完成 · 评价' + t.grade, `${t.h} 小时研学完成 · 评价「${t.grade}」奖励 ×${STUDY_MUL[gi]}`, rewards);
    rerender();
  }
  function studyAccel(taskUid) {
    const P = sp(); const t = P.study.tasks.find(x => x.uid === +taskUid);
    if (!t || t.claimed) return;
    if (now() - t.start >= t.h * 3600000) { L3().toast('研学已完成，直接领取即可'); return; }
    if (cnt('hourglass') <= 0) { L3().toast('课间十分钟不足（研学 / 商店可获取）'); return; }
    pay('hourglass', 1, '研学加速');
    t.start -= 2 * 3600000;
    saveP(P);
    L3().toast('课间十分钟加速 2 小时');
    rerender();
  }

  /* ---------- 招新台（v6.0：D26/C36/B30/A8，S 不进池） ---------- */
  function pickRating() {
    const roll = Math.random() * 100; let acc = 0;
    for (const r of ['D', 'C', 'B', 'A']) { acc += RATEMAP[r]; if (roll < acc) return r; }
    return 'D';
  }
  function poolOf(r) { return C.filter(x => x.r === r); }
  function pullOne(P, forceA) {
    P.pity = (P.pity || 0) + 1;
    P.counters.pulls = (P.counters.pulls || 0) + 1;
    if (P.pity >= 100) { P.pity = 0; gain('spiritShardA', 100, '招新进度 100 保底'); return { shard: 'spiritShardA', n: 100 }; }
    const rating = forceA ? 'A' : pickRating();
    const pool = poolOf(rating);
    const c = pool[Math.floor(Math.random() * pool.length)] || pool[0];
    const dup = P.owned.some(o => o.id === c.id);
    if (dup && rating !== 'A') {
      const sh = { D: 10, C: 20, B: 50 }[rating] || 10;
      gain('spiritShardB', sh, '招新重复转化');
      return { c, dup: true, shard: 'spiritShardB', n: sh };
    }
    P.uidSeq += 1;
    P.owned.push({ uid: P.uidSeq, id: c.id, lv: 1, exp: 0, rating: c.r, quality: c.q, adv: 'none', out: true, at: now(), eq: { pen: null, robe: null, inkstone: null } });
    if (!P.showcase) P.showcase = P.uidSeq;
    return { c, dup, fresh: !dup };
  }
  function pull(n) {
    const P = sp();
    const tickets = cnt('invokeTicket');
    const useTicket = n === 1 ? (tickets >= 1) : (tickets >= n);
    const costCredit = n === 1 ? 160 : 1600;
    if (useTicket) {
      pay('invokeTicket', n, '招新台抽取');
      const pt = Math.min(n, P.counters.paidTicket || 0);
      if (pt > 0) {
        P.counters.paidTicket -= pt;
        P.counters.paidPulls = (P.counters.paidPulls || 0) + pt;
        const due = Math.floor(P.counters.paidPulls / 90) - (P.counters.paidGot || 0);
        for (let i = 0; i < due; i++) { gain('spiritShardS', 100, '付费招新累计 90 次'); P.counters.paidGot = (P.counters.paidGot || 0) + 1; }
      }
    }
    else {
      if (cnt('credit') < costCredit) {
        L3().confirmModal({ title: '学分不足', rows: [['本次消耗', costCredit + ' 学分'], ['现有学分', cnt('credit')], ['替代方案', '完成研学 / 聚学斋产出 / 主线任务获取学分'], ['提示', '持有招新报名表时优先消耗']], off: true, offMsg: '学分不足，无法招新', okText: '知道了' });
        return;
      }
      pay('credit', costCredit, '招新台抽取');
    }
    const res = []; let gotA = false;
    for (let i = 0; i < n; i++) {
      const forceA = n === 10 && i === 9 && !gotA;
      const r = pullOne(P, forceA);
      if (r.c && r.c.r === 'A') gotA = true;
      res.push(r);
    }
    saveP(P);
    try { if (window.CC && CC.cycle) CC.cycle.onSpiritPull(P.counters.pulls || 0); } catch (e) {}
    try {
      const hasFull = res.some(r => r.c);
      const topQ = Math.max.apply(null, res.map(r => r.c ? r.c.q : 0));
      const beamC = ['#ffffff', '#9ad7ff', '#d2a8ff', '#ffd166'][Math.max(0, topQ - 1)] || '#ffffff';
      fxShow('pull', { color: beamC, ms: 1200 });
      if (window.CCSfx) {
        window.CCSfx.play(hasFull ? 'gt_full' : 'gt_shard');
        if (res.some(r => r.c && r.c.r === 'S')) window.CCSfx.sys('sys_gt_full', '恭喜，招到 S 级学灵。');
        else if (!hasFull) window.CCSfx.sys('sys_gt_shard', '碎片到手，继续攒。');
      }
    } catch (e) {}
    L3().modal(`<div class="c mc"><div class="mh"><h3>招新结果 · ${n === 1 ? '单抽' : '十连'}</h3><button class="x" data-act="close" aria-label="关闭">✕</button></div>
      <p class="msub">${n === 10 ? '十连第 10 抽必出 A 级学灵（S 级不进入招新池）' : '重复的 D / C / B 学灵自动转为学灵碎片·B'}</p>
      <div class="xl-result">${res.map(r => {
        if (r.shard) return `<div class="xl-rs"><b>${ITEM_META[r.shard].n}</b><span>×${r.n}</span></div>`;
        return `<div class="xl-rs"><img src="${r.c.img}" alt=""><b>${esc(r.c.name)}</b><span>${r.c.r} · ${QN[r.c.q - 1]}${r.dup ? ' · 重复保留' : ''}</span></div>`;
      }).join('')}</div>
      <div class="mact"><button class="btn p" data-act="close">收起</button>${n === 1 ? `<button class="btn pri" data-act="spiritPull" data-n="10">再来十连</button>` : `<button class="btn pri" data-act="spiritPull" data-n="10">再抽十次</button>`}</div></div>`);
    rerender();
  }
  /* 碎片合成：五档自选（D/C/B 用 B 碎片，A 用 A 碎片，S 用 S 碎片） */
  const CRAFT = { D: { need: 20, key: 'spiritShardB' }, C: { need: 40, key: 'spiritShardB' }, B: { need: 100, key: 'spiritShardB' }, A: { need: 150, key: 'spiritShardA' }, S: { need: 200, key: 'spiritShardS' } };
  function craftPickModal(tier) {
    const P = sp(); const tt = tier || _craftT || 'B'; _craftT = tt;
    const cf = CRAFT[tt];
    const ownedIds = P.owned.map(o => o.id);
    const tabs = ['D', 'C', 'B', 'A', 'S'].map(r => `<button class="xl-chip${r === tt ? ' on' : ''}" data-act="spiritCraftPick" data-t="${r}">${r} 级 · ${CRAFT[r].need} 片</button>`).join('');
    const grid = C.filter(c => c.r === tt).map(c => {
      const own = ownedIds.includes(c.id); const can = !own && cnt(cf.key) >= cf.need;
      return `<button class="xl-cx${own ? ' off' : ''}" data-act="spiritCraftChoose" data-t="${tt}" data-id="${c.id}"${can ? '' : ' disabled'} style="--qc:${QC[c.q - 1]};--qq:${QC[c.q - 1]};--rc:${RC[c.r]}">
        <img src="${c.img}" alt="${esc(c.name)}" loading="lazy"><span class="rt2" style="background:${RC[c.r]}">${c.r}</span>
        <span class="own">${own ? '已拥有' : can ? '可合成' : '碎片不足'}</span>
        <span class="nmwrap"><span class="nm">${esc(c.name)}</span><span class="lv">${c.num} · ${c.role}</span></span></button>`;
    }).join('');
    L3().modal(`<div class="c mc"><div class="mh"><h3>碎片合成 · 自选</h3><button class="x" data-act="close" aria-label="关闭">✕</button></div>
      <p class="msub">合成一律自选：选择评级内的一只学灵（已拥有标灰、不消耗）。现有 B 碎片 ${cnt('spiritShardB')} · A 碎片 ${cnt('spiritShardA')} · S 碎片 ${cnt('spiritShardS')}</p>
      <div class="xl-filters" style="margin:0 0 .5cqh"><div class="xl-fgroup"><i>档位</i>${tabs}</div></div>
      <div class="xl-codex" style="max-height:46cqh;overflow:auto;grid-template-columns:repeat(4,1fr)">${grid}</div>
      <div class="mact"><button class="btn p" data-act="spiritPickTicket" data-t="C">使用自选券</button><button class="btn p" data-act="close">关闭</button></div></div>`);
  }
  function craftChoose(tier, id) {
    const P = sp(); const cf = CRAFT[tier]; const c = C.find(x => x.id === id); if (!cf || !c) return;
    if (P.owned.some(o => o.id === id)) { L3().toast('已拥有该学灵，选择其他'); return; }
    if (cnt(cf.key) < cf.need) { L3().toast(ITEM_META[cf.key].n + '不足：需要 ' + cf.need); return; }
    L3().closeModal();
    pay(cf.key, cf.need, '碎片合成·' + c.name);
    P.uidSeq += 1;
    P.owned.push({ uid: P.uidSeq, id: c.id, lv: 1, exp: 0, rating: c.r, quality: c.q, adv: 'none', out: true, at: now(), eq: { pen: null, robe: null, inkstone: null } });
    saveP(P);
    L3().resultModal({ title: '碎片合成成功', sub: `获得 ${tier} 级学灵「${c.name}」（消耗 ${ITEM_META[cf.key].n} ×${cf.need}）`, rewards: [] });
    rerender();
  }
  function pickTicketModal(tier) {
    const P = sp(); const tt = tier || 'C'; const key = 'pick' + tt;
    if (cnt(key) <= 0) { L3().toast('没有 ' + ITEM_META[key].n); return; }
    const ownedIds = P.owned.map(o => o.id);
    const grid = C.filter(c => c.r === tt).map(c => {
      const own = ownedIds.includes(c.id);
      return `<button class="xl-cx${own ? ' off' : ''}" data-act="spiritTicketChoose" data-t="${tt}" data-id="${c.id}"${own ? ' disabled' : ''} style="--qc:${QC[c.q - 1]};--qq:${QC[c.q - 1]};--rc:${RC[c.r]}">
        <img src="${c.img}" alt="${esc(c.name)}" loading="lazy"><span class="rt2" style="background:${RC[c.r]}">${c.r}</span>
        <span class="own">${own ? '已拥有' : '可领取'}</span><span class="nmwrap"><span class="nm">${esc(c.name)}</span><span class="lv">${c.num} · ${c.role}</span></span></button>`;
    }).join('');
    const tiers = ['D', 'C', 'B', 'A', 'S'].map(r => `<button class="xl-chip${r === tt ? ' on' : ''}" data-act="spiritPickTicket" data-t="${r}">${r} 券 ${cnt('pick' + r)}</button>`).join('');
    L3().modal(`<div class="c mc"><div class="mh"><h3>学灵自选券 · ${tt} 级</h3><button class="x" data-act="close" aria-label="关闭">✕</button></div>
      <p class="msub">${ITEM_META[key].n} ×${cnt(key)}：选择 1 只 ${tt} 级学灵入学（未获得优先；已拥有标灰不可选）。</p>
      <div class="xl-filters" style="margin:0 0 .5cqh"><div class="xl-fgroup"><i>券</i>${tiers}</div></div>
      <div class="xl-codex" style="max-height:46cqh;overflow:auto;grid-template-columns:repeat(4,1fr)">${grid}</div>
      <div class="mact"><button class="btn p" data-act="close">关闭</button></div></div>`);
  }
  function ticketChoose(tier, id) {
    const P = sp(); const key = 'pick' + tier; const c = C.find(x => x.id === id); if (!c) return;
    if (cnt(key) <= 0) { L3().toast('自选券不足'); return; }
    if (P.owned.some(o => o.id === id)) { L3().toast('已拥有该学灵'); return; }
    L3().closeModal();
    pay(key, 1, '自选券领取·' + c.name);
    P.uidSeq += 1;
    P.owned.push({ uid: P.uidSeq, id: c.id, lv: 1, exp: 0, rating: c.r, quality: c.q, adv: 'none', out: true, at: now(), eq: { pen: null, robe: null, inkstone: null } });
    saveP(P);
    L3().resultModal({ title: '自选券领取成功', sub: `「${c.name}」已入学（${c.r} 级 · ${QN[c.q - 1]}）`, rewards: [] });
    rerender();
  }
  let _craftT = 'B';
  function probModal() {
    const rows = ['D', 'C', 'B', 'A'].map(r => {
      const n = poolOf(r).length; const rate = RATEMAP[r]; const each = n ? (rate / n).toFixed(2) : '0.00';
      const dupTxt = { D: 'B 碎片 ×10', C: 'B 碎片 ×20', B: 'B 碎片 ×50', A: '保留（可转 A 碎片 ×75）' }[r];
      return `<div style="display:grid;grid-template-columns:1fr .7fr .9fr .9fr 1.4fr;gap:.4cqw"><b style="color:${RC[r]}">${r} · ${RN[r]}（${n} 只）</b><b>${rate}%</b><b>${each}% / 只</b><b>Lv.${CAP[r]}</b><b>${dupTxt}</b></div>`;
    }).join('');
    L3().ui.rulesModal('招新概率公示', `<div class="xl-table" style="gap:.15cqh">${rows}
      <div style="display:grid;grid-template-columns:1fr .7fr .9fr .9fr 1.4fr;gap:.4cqw;border-top:1px solid rgba(0,0,0,.15);padding-top:.2cqh"><b>合计</b><b>100%</b><b>32 只</b><b>—</b><b>E / S 不参与</b></div></div>
      <p class="xl-sub" style="margin-top:1cqh">· 单抽 160 学分 / 1 张招新报名表；十连 1600 学分 / 10 张，十连第 10 抽必出 A 级学灵。</p>
      <p class="xl-sub">· 招新进度：每抽 +1，满 100 当次必得 A 级碎片 ×100 并清零。</p>
      <p class="xl-sub">· E 级校徽仅默认入学发放；S 级 15 只通过跳级（A→S 池）、碎片合成（200 片）与模拟充值获取。</p>`);
  }

  /* ---------- 成长之路（16 条 · v6.0 新增 own10 / own20 / firstJump） ---------- */
  const MS = [
    { id: 'own1', n: '拥有第一只学灵', ico: 'orb', need: 1, cur: () => sp().owned.length, rw: [{ k: 'stoneC', a: 5 }] },
    { id: 'lv10', n: '任意学灵达到 Lv.10', ico: 'growth', need: 10, cur: () => Math.max(0, ...sp().owned.map(o => o.lv)), rw: [{ k: 'stoneR', a: 1 }] },
    { id: 'lv25', n: '任意学灵达到 Lv.25', ico: 'growth', need: 25, cur: () => Math.max(0, ...sp().owned.map(o => o.lv)), rw: [{ k: 'evoStone', a: 2 }] },
    { id: 'q2', n: '任意学灵品质达到「精良」', ico: 'star', need: 2, cur: () => Math.max(0, ...sp().owned.map(o => qualityOf(o))), rw: [{ k: 'stoneR', a: 2 }] },
    { id: 'q3', n: '任意学灵品质达到「优秀」', ico: 'star', need: 3, cur: () => Math.max(0, ...sp().owned.map(o => qualityOf(o))), rw: [{ k: 'evoStone', a: 4 }] },
    { id: 'q4', n: '任意学灵品质达到「卓越」', ico: 'star', need: 4, cur: () => Math.max(0, ...sp().owned.map(o => qualityOf(o))), rw: [{ k: 'transmute', a: 2 }] },
    { id: 'own5', n: '拥有 5 只学灵', ico: 'orb', need: 5, cur: () => sp().owned.length, rw: [{ k: 'invokeTicket', a: 3 }] },
    { id: 'own10', n: '拥有 10 只学灵', ico: 'orb', need: 10, cur: () => sp().owned.length, rw: [{ k: 'pickB', a: 1 }] },
    { id: 'own20', n: '拥有 20 只学灵', ico: 'orb', need: 20, cur: () => sp().owned.length, rw: [{ k: 'pickA', a: 1 }] },
    { id: 'ju', n: '聚学斋累计收取 5 次', ico: 'pot', need: 5, cur: () => sp().counters.collectJu || 0, rw: [{ k: 'credit', a: 500 }] },
    { id: 'vibe', n: '学舍学风值达到 150', ico: 'house', need: 150, cur: () => sp().home.vibe || 0, rw: [{ k: 'stoneL', a: 1 }] },
    { id: 'forge', n: '工坊首次制作', ico: 'forge', need: 1, cur: () => sp().counters.forge || 0, rw: [{ k: 'hourglass', a: 3 }] },
    { id: 'study', n: '完成 1 次研学', ico: 'book', need: 1, cur: () => sp().counters.study || 0, rw: [{ k: 'stoneR', a: 2 }] },
    { id: 'adv', n: '首次组队（解锁副技能）', ico: 'trophy', need: 1, cur: () => sp().counters.adv || 0, rw: [{ k: 'transmuteH', a: 1 }] },
    { id: 'rebirth', n: '首次跳级（评级 +1）', ico: 'trophy', need: 1, cur: () => sp().counters.rebirth || 0, rw: [{ k: 'invokeTicket', a: 5 }] },
    { id: 'firstJump', n: '首次 A→S 跳级', ico: 'trophy', need: 1, cur: () => (sp().counters.firstJump || 0), rw: [{ k: 'spiritShardS', a: 30 }] },
  ];
  function msClaim(id) {
    const P = sp(); const m = MS.find(x => x.id === id); if (!m) return;
    if (P.milestones[id]) { L3().toast('已领取过该奖励'); return; }
    if (m.cur() < m.need) { L3().toast('目标尚未达成'); return; }
    P.milestones[id] = now(); saveP(P);
    m.rw.forEach(r => gain(r.k, r.a, '成长之路·' + m.n));
    L3().toast('已领取：' + m.rw.map(r => ITEM_META[r.k].n + '×' + r.a).join('、'));
    rerender();
  }

  /* ---------- 奖励弹层（道具专用） ---------- */
  function showRewards(title, sub, rewards) {
    L3().modal(`<div class="c mc"><div class="mh"><h3>${title}</h3><button class="x" data-act="close" aria-label="关闭">✕</button></div>
      ${sub ? `<p class="msub">${sub}</p>` : ''}
      <div class="xl-result">${rewards.map(r => `<div class="xl-rs">${itemDot(r.k)}<b>${ITEM_META[r.k] ? ITEM_META[r.k].n : r.k}</b><span>×${L3().fmt(r.amount)}</span></div>`).join('')}</div>
      <div class="mact"><button class="btn pri" data-act="close">确定</button></div></div>`);
  }

  /* ============================================================
   * 页面 1：学灵主页
   * ============================================================ */
  let _f = { r: 'ALL', q: 'ALL', a: 'ALL' };
  /* v20：学灵家园场景区（对标将灵家园：站位学灵 + 热点 + 底部入口） */
  function homeHubHtml(P) {
    const tops = P.owned.slice().sort((a, b) => (RI[b.rating] - RI[a.rating]) || (powerOf(b) - powerOf(a))).slice(0, 3);
    const stand = tops.map(o => {
      const c = byId(o.id); if (!c) return '';
      const st = statusOf(P, o);
      return `<div class="xhs-spirit"><img src="${c.big || c.img}" alt="${esc(c.name)}" loading="lazy" decoding="async"><b>${esc(c.name)} · ${o.rating}</b><span class="xhs-bub">Lv.${o.lv} · ${st.t}</span></div>`;
    }).join('');
    const hots = [
      { k: 'spiritJu', n: '聚学斋', d: '聚宝盆挂机 · 学分材料', i: 'pot' },
      { k: 'spiritForge', n: '锻造工坊', d: '学能卡 · 装备锻造', i: 'forge' },
      { k: 'spiritStudy', n: '聚灵阵 · 研学', d: '上阵产出 · 研习任务', i: 'book' },
      { k: 'spiritAltar', n: '招新台', d: '招募新学灵伙伴', i: 'orb' },
    ].map(h => `<button class="xhs-hot" data-act="spiritGo" data-to="${h.k}"><span class="i">${ico(h.i)}</span><b>${h.n}</b><span>${h.d}</span></button>`).join('');
    return `<div class="xl-homesec">
      <div class="xhs-bg"><img src="${bgOf('spirits')}" alt="" loading="lazy" decoding="async"></div>
      <div class="xhs-stage">${stand || '<div class="xhs-spirit"><span class="xhs-bub">还没有学灵 · 去招新台看看</span></div>'}</div>
      <div class="xhs-hots">${hots}</div>
    </div>`;
  }
  function ownCardHtml(P, o) {
    const c = byId(o.id); const q = qualityOf(o); const st = statusOf(P, o);
    return `<button class="xl-card" style="--qc:${RC[o.rating]};--qq:${QC[q - 1]}" data-act="spiritCard" data-uid="${o.uid}">
        <img src="${c.img}" alt="${esc(c.name)}" loading="lazy" decoding="async">
        <span class="cr">${o.rating}</span>
        ${o.adv !== 'none' ? `<span class="cadv">${ADV_NAME[o.adv]}</span>` : ''}
        <span class="cst${st.c === 'jade' ? ' on' : ''}">${st.t}</span>
        <span class="ci"><b>${esc(c.name)}</b><span class="qline"></span><span class="cl">Lv.${o.lv}<i>/</i>${maxLvOf(o)}<span>${QN[q - 1]}</span></span></span></button>`;
  }
  /* v20：筛选只重算列表窗口，不整页重绘 */
  function refreshSpiritList() {
    const P = sp();
    const page = document.querySelector('.page:last-child');
    const grid = page && page.querySelector('.xl-grid');
    if (!page || !grid) { rerender(); return; }
    const list = P.owned.filter(o => {
      const okR = _f.r === 'ALL' || o.rating === _f.r;
      const okQ = _f.q === 'ALL' || qualityOf(o) === +_f.q;
      const okA = _f.a === 'ALL' || (o.adv || 'none') === _f.a;
      return okR && okQ && okA;
    }).sort((a, b) => (RI[b.rating] - RI[a.rating]) || (powerOf(b) - powerOf(a)));
    grid.innerHTML = list.map(o => ownCardHtml(P, o)).join('') +
      `<button class="xl-card summon" data-act="spiritAltar"><span class="plus">＋</span><b>前往招新台</b><span>招新新的学灵伙伴</span></button>`;
    delete grid.dataset.vg;
    try { if (window.PF) window.PF.vgridify(grid); } catch (e) {}
    page.querySelectorAll('.xl-chip[data-g]').forEach(ch => { ch.classList.toggle('on', (_f[ch.dataset.g || 'r']) === ch.dataset.f); });
  }
  function refreshCodex() {
    const P = sp();
    const page = document.querySelector('.page:last-child');
    const grid = page && page.querySelector('.xl-codex');
    if (!page || !grid) { rerender(); return; }
    const ownedIds = P.owned.map(o => o.id);
    grid.innerHTML = C.filter(c => (_cxF.r === 'ALL' || c.r === _cxF.r) && (_cxF.own === 'ALL' || (_cxF.own === '1' ? ownedIds.includes(c.id) : !ownedIds.includes(c.id)))).map(codexCardHtml).join('');
    delete grid.dataset.vg;
    try { if (window.PF) window.PF.vgridify(grid); } catch (e) {}
    page.querySelectorAll('.xl-chip[data-g]').forEach(ch => { ch.classList.toggle('on', (ch.dataset.g === 'r' ? _cxF.r : _cxF.own) === ch.dataset.f); });
  }
  function codexCardHtml(c) {
    const P = sp(); const ownedIds = P.owned.map(o => o.id);
    const own = ownedIds.includes(c.id); const mine = P.owned.find(o => o.id === c.id); const ot = obtainText(c);
    return `<button class="xl-cx${own ? '' : ' off'}" data-act="spiritCodex" data-id="${c.id}" style="--qc:${QC[c.q - 1]};--qq:${QC[c.q - 1]};--rc:${RC[c.r]}">
        <img src="${c.img}" alt="${esc(c.name)}" loading="lazy" decoding="async">
        <span class="rt2" style="background:${RC[c.r]}">${c.r}</span><span class="own">${own ? '已拥有' : '未获得 · ' + ot.short}</span>
        <span class="nmwrap"><span class="nm">${esc(c.name)}</span><span class="lv">${mine ? 'Lv.' + mine.lv + '/' + maxLvOf(mine) + ' · ' + QN[qualityOf(mine) - 1] : '上限 Lv.' + Math.min(CAP[c.r], QMAX[c.q - 1]) + ' · ' + QN[c.q - 1]}</span></span></button>`;
  }
  function pageList() {
    const u = L3(); ensureStarter(); bgmOn('spirits'); const P = sp();
    const info = juInfo();
    const list = P.owned.filter(o => {
      const okR = _f.r === 'ALL' || o.rating === _f.r;
      const okQ = _f.q === 'ALL' || qualityOf(o) === +_f.q;
      const okA = _f.a === 'ALL' || (o.adv || 'none') === _f.a;
      return okR && okQ && okA;
    }).sort((a, b) => (RI[b.rating] - RI[a.rating]) || (powerOf(b) - powerOf(a)));
    const cntR = {}; RATINGS.forEach(r => cntR[r] = P.owned.filter(o => o.rating === r).length);
    const juBar = `<div class="xl-ju">
      <div class="ju-i">${ico('pot')}<b>聚学斋</b><span>产 学分 +${info.rate}/时 · 周期 ${juPeriodText(info.maxQ)} · ${info.count} 只入驻</span></div>
      <div class="ju-box">还有 <b>${info.full ? '已满仓' : u.fmtHMS(info.remain)}</b></div>
      <div class="ju-box">可领 <b class="${info.total > 0 ? '' : 'ok'}">${u.fmt(info.total)}</b></div>
      <button class="btn pri" data-act="spiritCollect"${info.total > 0 ? '' : ' disabled'}>收取</button></div>`;
    const filters = `<div class="xl-filters">
      <div class="xl-fgroup"><i>评级</i>${['ALL'].concat(RATINGS.slice().reverse()).map(r => `<button class="xl-chip${_f.r === r ? ' on' : ''}" data-act="spiritFilter" data-g="r" data-f="${r}">${r === 'ALL' ? '全部' : r + (cntR[r] ? ' ' + cntR[r] : '')}</button>`).join('')}</div>
      <div class="xl-fgroup"><i>品质</i>${['ALL'].concat([1, 2, 3, 4].map(String)).map(q => `<button class="xl-chip${_f.q === q ? ' on' : ''}" data-act="spiritFilter" data-g="q" data-f="${q}">${q === 'ALL' ? '全部' : QN[+q - 1]}</button>`).join('')}</div>
      <div class="xl-fgroup"><i>形态</i>${['ALL', 'none', 'AA', 'SA', 'SS', 'SSA'].map(a => `<button class="xl-chip${_f.a === a ? ' on' : ''}" data-act="spiritFilter" data-g="a" data-f="${a}">${a === 'ALL' ? '全部' : ADV_NAME[a]}</button>`).join('')}</div>
    </div>`;
    const cards = list.map(o => ownCardHtml(P, o)).join('');
    const sh = ownByUid(P, P.showcase) || P.owned[0];
    const shc = sh ? byId(sh.id) : null;
    const showPanel = sh ? `<aside class="xl-show">
      <img class="art" src="${shc.big || shc.img}" alt="${esc(shc.name)}" onerror="this.onerror=null;this.src='${shc.img}'">
      <div class="cap">
        <span class="xl-tag jade" style="align-self:flex-start">大厅展示中</span>
        <b>${esc(shc.name)}</b>
        <span class="xl-cur">${sh.rating} · Lv.${sh.lv}/${maxLvOf(sh)} · ${QN[qualityOf(sh) - 1]} · 战力 ${u.fmt(powerOf(sh))}</span>
        <div class="xl-acts">
          <button class="btn p sm" data-act="spiritCard" data-uid="${sh.uid}">查看详情</button>
          <button class="btn p sm" data-act="spiritAltar">招新台</button>
        </div>
      </div></aside>` : '';
    const inner = `${homeHubHtml(P)}${juBar}${filters}
      <div class="xl-listwrap"><div class="xl-grid">${cards}
        <button class="xl-card summon" data-act="spiritAltar"><span class="plus">＋</span><b>前往招新台</b><span>招新新的学灵伙伴</span></button>
      </div>${showPanel}</div>`;
    return headX('学灵', `共 ${P.owned.length} 只 · 评级决定上限 · 品质决定等级区间与产出周期 · 等级越高产出与技能概率越高`, rightCur()) + wrap('spirits', inner, bgOf('spirits'));
  }

  /* ============================================================
   * 页面 2：学灵详情（左五段 / 中立绘台座 / 右单列名单）
   * ============================================================ */
  let _d = { uid: 0, q: 0 }, _rosterR = 'ALL', _arcOpen = false;
  function typeCls(k) { return k === 'def' ? 'def' : k === 'ctl' ? 'ctl' : (k === 'draw' || k === 'buff' || k === 'heal') ? 'buf' : ''; }
  function juRateAt(o, qq) {
    const base = (JU_BASE[o.rating] || 10) * (1 + 0.005 * (o.lv - 1)) * (1 + 0.15 * (qq - 1)) + advBonus(o) + lv100Bonus(o);
    return Math.max(1, Math.round(base * (1 + eqProdBonus(o) / 100)));
  }
  function probOfAt(o, qq) {
    const t = clamp(qq, 1, 4) - 1;
    const lv = clamp(o.lv, BAND_START[t], QMAX[t]);
    const a = PROBR[t][0], b = PROBR[t][1];
    return a + (b - a) * (lv - BAND_START[t]) / Math.max(1, QMAX[t] - BAND_START[t]);
  }
  function probLabelAt(o, qq) {
    const p = probOfAt(o, qq);
    return (qq === 4 ? p.toFixed(1) : Math.round(p)) + '%';
  }
  function pageDetail(p) {
    const u = L3(); ensureStarter(); const P = sp();
    const o = ownByUid(P, p && p.uid) || P.owned[0];
    if (!o) return headX('学灵详情', '', '') + wrap('spirits', '<div class="xl-empty">暂无学灵</div>', bgOf('spirits'));
    if (_d.uid !== o.uid) { _d = { uid: o.uid, q: 0 }; }
    const c = byId(o.id); const q = qualityOf(o); const cap = lvCap(o); const ml = maxLvOf(o); const scene = sceneOf(c);
    const pvQ = _d.q ? clamp(_d.q, 1, 4) : q;
    const preview = pvQ !== q;
    const full = expFull(o);
    const need = expNeed(o.lv); const pct = full ? 100 : clamp(Math.round(o.exp / need * 100), 0, 100);
    const nextQMax = pvQ < 4 ? Math.min(cap, QMAX[pvQ]) : cap;
    // ① 品质页签
    const qbar = `<div class="xl-panel" style="padding:.5cqh .55cqw">
      <div class="xl-qbar">${[1, 2, 3, 4].map(i => `<button class="${i === pvQ ? (i === q ? 'cur' : 'cur pv') : (i < q ? 'past' : 'fut')}" style="--qq:${QC[i - 1]}" data-is="${i === q ? '1' : '0'}" data-act="spiritQPrev" data-i="${o.uid}" data-q="${i}">${QN[i - 1]}</button>`).join('')}</div>
      ${preview ? `<div class="xl-qnote">${pvQ > q ? (pvQ === q + 1 ? `预览 ${QN[pvQ - 1]}：需 Lv.${evoGate(q)} 满学能 + 升学推荐信 ×${evoCost(o)}（当前 Lv.${o.lv}，还需 ${Math.max(0, evoGate(q) - o.lv)} 级）` : `预览 ${QN[pvQ - 1]}：需连续升学 ${pvQ - q} 次 · 下一档 ${QN[q]} 需 Lv.${evoGate(q)} 满学能 + 升学推荐信 ×${evoCost(o)}`) : `${QN[pvQ - 1]} 为已达到过的品质</div>`}</div>`
        : (q < 4 ? `<div class="xl-qnote">当前 ${QN[q - 1]} · 上限 Lv.${ml}${q < 4 ? ` · 下一档 ${QN[q]}（Lv.${Math.min(cap, QMAX[q])}）` : ''}</div>` : '')}
    </div>`;
    // ② 聚学斋产出
    const rateAt = juRateAt(o, pvQ);
    const periodNow = juPeriodText(pvQ);
    const periodNext = pvQ < 4 ? juPeriodText(pvQ + 1) : '';
    const ssUnlocked = o.adv === 'SS' || o.adv === 'SSA';
    const prodCard = `<div class="xl-prodcard">
      <div class="ph">${ico('pot')}<b>聚学斋产出</b><span>${preview ? '预览 · ' + QN[pvQ - 1] : '当前 ' + QN[q - 1]}</span></div>
      <div class="pline"><em>学分 +${rateAt} / 时</em><span>周期 ${periodNow}，最多叠 2 波</span></div>
      <div class="pline"><s>品质每升 1 档，周期 −72 分${pvQ < 4 ? ` · 下一档 ${QN[pvQ]} → ${periodNext}` : ' · 已至最高档'}</s></div>
      <div class="p2 ${ssUnlocked ? '' : 'lock'}">${ssUnlocked ? `副产出：每 4 小时 ${ITEM_META[o.rating === 'S' ? 'inkstone' : o.rating === 'A' ? 'cloth' : 'paper'].n} +1` : `${ico('lock')}代表队 形态解锁副产出`}</div>
      <div style="display:flex"><button class="xl-close" style="margin-left:auto" data-act="spiritGo" data-to="spiritJu">进入聚学斋 ›</button></div>
    </div>`;
    // ③ 技能 ×2
    const skills = c.sk.map((sk, idx) => {
      const unlocked = idx === 0 || advIdx(o) >= 1;
      const t = pvQ - 1;
      const pct2 = probLabelAt(o, pvQ);
      return `<div class="xl-skill${unlocked ? '' : ' lock'}"${unlocked ? '' : ` data-act="spiritAdv" data-i="${o.uid}" role="button" title="点击查看可组队学灵"`}>
        <div class="sh"><b>${sk.n}</b><span class="type ${typeCls(sk.k)}">${SK_TYPE[sk.k] || '技能'}</span>${idx === 0 ? '<span class="xl-mute" style="margin-left:auto">主技能</span>' : '<span class="lockb">组队解锁 · 需 A 级 ×1</span>'}</div>
        <div class="sc">生效场景：${SK_SCENE}</div>
        <div class="sd">${unlocked ? skillText(sk, pct2, t) : `组队解锁：需 1 只 A 级学灵 ×1（点击打开组队邀请）`}</div>
        <div class="xl-quote"><button class="xl-vbtn" data-act="spiritVoice" data-i="${o.uid}" data-s="${idx}" title="试听台词">🔊</button>「${esc((c.lines && c.lines[idx]) || '')}」</div>
        <div class="xl-tiers">${[0, 1, 2, 3].map(i => `<span class="${i === t ? 'on' : i < t ? 'past' : 'fut'}">${['1-25', '26-50', '51-75', '76-100'][i]}</span>`).join('')}</div>
        <details><summary>查看四档 ▾</summary>${[0, 1, 2, 3].map(i => `<div class="xl-mute" style="font-size:max(9px,1.1cqh);line-height:1.4;margin-top:.15cqh">${tierPreviewLine(sk, i)}</div>`).join('')}</details>
      </div>`;
    }).join('');
    // ④ 等级 · 学能
    const lvNextNeed = needNew(o) - o.exp;
    let gainLine;
    if (full) gainLine = ml < cap ? `品质上限 Lv.${ml} · 升学后继续升级` : (cap < 100 ? `已满级 Lv.${cap} · 可跳级` : '已满级 Lv.100');
    else if (o.lv >= ml && ml < cap) gainLine = `已达品质等级上限 Lv.${ml} · 喂满学能后可升学`;
    else if (o.lv >= ml) gainLine = `已达评级上限 Lv.${ml}`;
    else gainLine = `Lv.${o.lv} → Lv.${o.lv + 1}：聚学斋 时产 +0.5% · 技能概率 +${Math.max(0.1, (PROBR[pvQ - 1][1] - PROBR[pvQ - 1][0]) / (QMAX[pvQ - 1] - BAND_START[pvQ - 1])).toFixed(1)}%`;
    const lvBox = `<div class="xl-panel" style="padding:.5cqh .55cqw">
      <div class="xl-sec" style="margin-bottom:.3cqh"><span>等级 · 学能</span></div>
      <div class="xl-lvbar"><span>Lv.<b>${o.lv}</b><i>/ ${ml}</i></span><span>${full ? 'Lv.' + o.lv + ' · 学能 ' + L3().fmt(o.exp) + '/' + L3().fmt(need) : '学能 ' + L3().fmt(o.exp) + ' / ' + L3().fmt(need)}</span></div>
      <div class="xl-prog" style="margin:.25cqh 0 .3cqh"><i style="width:${pct}%"></i></div>
      <div class="xl-lvgain">${gainLine}</div>
    </div>`;
    // ⑤ 学能卡
    const stones = ['stoneC', 'stoneR', 'stoneL'].map(k => {
      const have = cnt(k); const add = stoneAdd(k, o);
      const ratio = add / need;
      const est = full ? '已满' : (add >= needNew(o) ? '可直接升级' : `≈ 升 ${ratio.toFixed(1)} 级`);
      return `<button class="xl-stone${have > 0 && !full ? '' : ' off'}" data-act="spiritEat" data-i="${o.uid}" data-k="${k}">
        <b>${itemDot(k)} ${L3().fmt(have)}</b><em>${ITEM_META[k].n} +${L3().fmt(add)}</em><i>${est}</i></button>`;
    }).join('');
    const stoneBox = full
      ? `<div class="xl-fullnote">${canEvolve(o) ? '学能已满，可升学提升品质' : (cap < 100 || o.rating !== 'S') ? '已满级满学能，可跳级提升评级' : '已满级满学能 · 已达化境'}</div>`
      : `<div class="xl-panel" style="padding:.5cqh .55cqw">
          <div class="xl-sec" style="margin-bottom:.3cqh"><span>学能卡</span><span class="r">距 ${o.lv < ml ? 'Lv.' + (o.lv + 1) : '满学能'} 还需 ${L3().fmt(lvNextNeed)} 学能</span></div>
          <div class="xl-stones">${stones}</div>
        </div>`;
    // 主按钮 + 更多
    let mainBtn;
    if (canEvolve(o)) mainBtn = btn(`升学 · ${QN[q]}`, 'spiritEvo', `data-i="${o.uid}"`, 'pri');
    else if (full && o.rating !== 'S') mainBtn = btn(`跳级 · ${RATINGS[RI[o.rating] + 1]}`, 'spiritRebirth', `data-i="${o.uid}"`, 'pri');
    else if (!full) mainBtn = btn(o.lv >= ml ? '喂 1 颗学能卡' : '升 1 级', 'spiritLevelUp', `data-i="${o.uid}"`, 'pri');
    else mainBtn = btn('已达当前上限', 'spiritMore', `data-i="${o.uid}"`, 'pri');
    const mainAct = `<div class="xl-mainact">${mainBtn}<button class="btn p more" data-act="spiritMore" data-i="${o.uid}">更多</button></div>`;
    const left = `<div class="xl-panel" style="padding:.5cqh .55cqw">
        <div class="xl-name"><span class="xl-rt" style="--qc:${RC[o.rating]}">${o.rating}</span><b>${esc(c.name)}</b><span class="xl-adv">${ADV_NAME[o.adv]}</span>
          ${(window.CC && CC.cycle && CC.cycle.limitedTag) ? CC.cycle.limitedTag('spirit', c.id) : ''}
          <span class="xl-tag" style="margin-left:auto">${c.role}</span></div>
        <div class="xl-sub" style="margin-top:.3cqh">${RN[o.rating]} · 上限 Lv.${ml}${cap > ml ? `（评级上限 Lv.${cap}）` : ''} · 战力 ${u.fmt(powerOf(o))} · 装备可穿至 ${QN[wearCap(o) - 1]}</div>
        <div class="xl-sub" style="margin-top:.15cqh">获取途径：${obtainText(c).mainLabel}${obtainText(c).altLabels.length ? ' · 另：' + obtainText(c).altLabels.join(' / ') : ''}${c.shard ? ' · 碎片 ' + c.shard + ' 片合' : ''}</div>
      </div>
      <div class="xl-panel xl-arc${_arcOpen ? ' open' : ''}" style="padding:.5cqh .55cqw">
        <div class="xl-sec" style="margin-bottom:.25cqh"><span>入学档案</span><span class="r">${c.num} · ${esc(c.name.split('·')[0])}</span></div>
        <div class="xl-arc3">
          <span>所属</span><b>${esc(c.name.split('·')[0])}</b>
          <span>值日</span><b>${esc(dutyOf(c))}</b>
          <span>口头禅</span><b>「${esc(c.motto || '')}」</b>
        </div>
        <p class="xl-bio" id="xlBio">${esc(c.bio || '')}</p>
        <button class="xl-arcmore" type="button" data-act="spiritBioToggle">${_arcOpen ? '收起档案' : '展开档案'}</button>
      </div>
      ${qbar}${prodCard}${skills}${lvBox}${stoneBox}${mainAct}`;
    // 中栏
    const eqSlots = EQ_TYPES.map(d => {
      const it = eqItemOf(o, d.k);
      return `<button class="xl-eqs${it ? '' : ' empty'}" style="--ec:${it ? QC[it.q - 1] : '#6b5b45'}" data-act="spiritWearPick" data-i="${o.uid}" data-s="${d.k}" title="${it ? it.name + ' · ' + eqBaseText(d.k, it.base) : d.n + ' · 未装备（' + d.role + '）'}">
        <b>${d.n}</b><em>${it ? QN[it.q - 1] : '空'}</em></button>`;
    }).join('');
    const middle = `<div class="xl-d-m">
      <img class="bg" src="${scene}" alt="">
      <div class="xl-ped" style="--pc:${PC[o.rating]}"></div>
      <img class="art" src="${c.big || c.img}" alt="${esc(c.name)}" onerror="this.onerror=null;this.src='${c.img}'">
      <div class="xl-eqcol">${eqSlots}</div>
      <div class="xl-rounds">
        <button class="xl-round" data-act="spiritExpedQuick" data-i="${o.uid}" title="社会实践派遣"><svg viewBox="0 0 24 24"><path d="M4 7h11v8H4zM15 10l4-3v10l-4-3z"/></svg>派出去</button>
        <button class="xl-round" data-act="spiritRebirth" data-i="${o.uid}" title="跳级预览"><svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 0114-5l2 2M20 12a8 8 0 01-14 5l-2-2"/></svg>跳级</button>
        <button class="xl-round" data-act="spiritGo" data-to="spiritJu" title="进入聚学斋"><svg viewBox="0 0 24 24"><path d="M6 9h12l-1.5 10h-9zM8 9a4 4 0 018 0"/></svg>聚学</button>
        <button class="xl-round" data-act="spiritShow" data-i="${o.uid}" title="设为大厅展示"><svg viewBox="0 0 24 24"><path d="M12 3l2.4 5.8L20 10l-5.2 3.2L14 19l-2-4-2 4-1.1-5.8L4 10l5.8-1.2z"/></svg>展示</button>
        <button class="xl-round" data-act="spiritMore" data-i="${o.uid}" title="更多操作"><svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/></svg>更多</button>
      </div>
      <div class="xl-plate"><span class="xl-rt" style="--qc:${RC[o.rating]}">${o.rating}</span>
        <div class="xl-grow"><b style="font-size:calc(1.35 * var(--u));color:#fff">Lv.${o.lv} · ${QN[pvQ - 1]}</b><div class="xl-mute">${RN[o.rating]} · 上限 Lv.${ml} · 战力 ${u.fmt(powerOf(o))}</div></div>
        <span class="xl-adv">${ADV_NAME[o.adv]}</span></div>
    </div>`;
    // 右栏（名单单列 + 筛选 + 状态）
    const rlist = P.owned.filter(x => _rosterR === 'ALL' || x.rating === _rosterR).sort((a, b) => (RI[b.rating] - RI[a.rating]) || (b.uid === o.uid ? 1 : a.uid === o.uid ? -1 : powerOf(b) - powerOf(a)));
    const roster = rlist.map(x => {
      const xc = byId(x.id); const st = statusOf(P, x);
      return `<button class="xl-rm${x.uid === o.uid ? ' on' : ''}" style="--qq:${QC[qualityOf(x) - 1]}" data-act="spiritPick" data-i="${x.uid}">
        <img src="${xc.img}" alt=""><span class="m"><b>${esc(xc.name)}</b><span>Lv.${x.lv}/${maxLvOf(x)} · ${x.rating} ${QN[qualityOf(x) - 1]}</span></span><span class="st ${st.c}">${st.t}</span></button>`;
    }).join('');
    const right = `<div class="xl-panel" style="display:flex;flex-direction:column;min-height:0;flex:1 1 auto;padding:.5cqh .55cqw">
      <div class="xl-sec" style="margin-bottom:.35cqh"><span>学灵名单 <em>${rlist.length}/${P.owned.length}</em></span></div>
      <div class="xl-rhead">${['ALL'].concat(RATINGS.slice().reverse()).map(r => `<button class="${_rosterR === r ? 'on' : ''}" data-act="spiritRosterF" data-r="${r}">${r === 'ALL' ? '全部' : r}</button>`).join('')}</div>
      <div class="xl-roster${rlist.length >= 3 && rlist.length <= 5 ? ' few' : ''}">${roster || '<div class="xl-empty" style="min-height:10cqh">该评级暂无学灵</div>'}</div>
    </div>`;
    const inner = `<div class="xl-d"><div class="xl-d-l">${left}</div>${middle}<div class="xl-d-r">${right}</div></div>`;
    return headX('学灵详情', `${esc(c.name)} · ${o.rating} · Lv.${o.lv}/${ml}`, `<span class="bal">${u.ui.money('credit')}<b>${u.fmt(cnt('credit'))}</b></span>`) + wrap('spirits', inner, scene);
  }
  function needNew(o) { return expNeed(o.lv); }

  /* ============================================================
   * 页面 3：聚学斋（固定产出 / 额外奖励 / 生产进度）
   * ============================================================ */
  function pageJu() {
    const u = L3(); ensureStarter(); const P = sp(); const info = juInfo(); const mq = info.maxQ;
    const ex = info.extra;
    const hasLine = { paper: P.owned.some(o => o.out !== false && o.rating === 'B'), cloth: P.owned.some(o => o.out !== false && o.rating === 'A'), inkstone: P.owned.some(o => o.out !== false && o.rating === 'S') };
    const extras = [
      { k: 'paper', n: '宣纸', need: 'B 评级入驻', ok: hasLine.paper, ico: 'scroll' },
      { k: 'cloth', n: '云锦', need: 'A 评级入驻', ok: hasLine.cloth, ico: 'robe' },
      { k: 'inkstone', n: '砚石', need: 'S 评级入驻', ok: hasLine.inkstone, ico: 'ink' },
      { k: 'stoneC', n: '学能卡·小', need: '卓越品质入驻', ok: mq >= 4, ico: 'star' },
    ];
    const fix = `<div class="xl-fixwrap">
      <div class="xl-fixcard" style="--qq:${QC[mq - 1]}">
        <span class="ic">${ico('coin')}</span>
        <span class="m"><b>固定产出 · 学分</b><span>每 ${juPeriodText(mq)} 产出一波 · 品质越高周期越短</span></span>
        <span class="v">+${info.rate}/时</span>
      </div></div>`;
    const extraHtml = `<div class="xl-extras">${extras.map(x => `
      <div class="xl-extra${x.ok ? '' : ' lock'}"><span class="ic">${ico(x.ok ? x.ico : 'lock')}</span>
        <span style="min-width:0"><b>${x.ok ? x.n + ' +' + (info.matsRate[x.k] || (mq >= 4 ? 0.5 : 0)) + '/时' : x.n}</b>
        <span class="xl-mute" style="display:block;font-size:max(9px,.88cqh)">${x.ok ? '额外奖励 ' + Math.round(ex.chance * 100) + '% / 波' : x.need + ' 解锁'}</span></span></div>`).join('')}</div>`;
    const cycleLeft = info.period - (info.elapsed % info.period);
    const progPct = Math.round((info.elapsed % info.period) / info.period * 100);
    const prog = `<div class="xl-juprog">
      <div class="row"><span>生产进度 · 第 ${Math.min(2, info.waves + 1)} / 2 波</span><span>还有 <b>${info.full ? '已满仓' : u.fmtHMS(cycleLeft)}</b></span></div>
      <div class="xl-prog"><i style="width:${progPct}%"></i></div>
      <div class="row"><span>已累计 ${info.hours.toFixed(1)} / ${(info.periodH * 2).toFixed(1)} 时</span><span>本次可领 <b>${u.fmt(info.total)}</b></span></div>
    </div>`;
    const rows = P.owned.filter(o => o.out !== false || P.owned.length <= 6).sort((a, b) => juRateOf(b) - juRateOf(a)).map(o => {
      const c = byId(o.id);
      return `<div class="xl-prod"><img src="${c.img}" alt="" loading="lazy" decoding="async">
        <div class="m"><b>${esc(c.name)} ${o.rating} · Lv.${o.lv}</b><span>${o.out ? '每小时 学分 +' + juRateOf(o) : '未入驻'}${o.adv !== 'none' ? ' · ' + ADV_NAME[o.adv] : ''}${c.big ? '' : ''}</span></div>
        <button class="btn ${o.out ? 'p' : 'pri'} sm" data-act="spiritOut" data-i="${o.uid}">${o.out ? '撤出' : '入驻'}</button></div>`;
    }).join('');
    const header = `<div class="xl-panel" style="padding:.6cqh .65cqw">
        <div class="xl-sec" style="margin-bottom:.35cqh"><span>聚学斋</span><span class="r">${juPeriodText(mq)} / 波 · 最多叠 2 波</span></div>
        <div class="xl-sub">每隔 ${juPeriodText(mq)} 产出学分 ${info.rate} 与材料；学灵每提升 1 个品质，产出周期缩短 72 分钟，额外奖励概率提高。</div>
        <div class="xl-hr"></div>
        <div class="xl-sec" style="margin-bottom:.3cqh"><span>固定产出</span></div>
        ${fix}
        <div class="xl-sec" style="margin:.4cqh 0 .3cqh"><span>额外奖励</span><span class="r">${Math.round(ex.chance * 100)}% / 波</span></div>
        ${extraHtml}
        <div class="xl-sec" style="margin:.45cqh 0 .3cqh"><span>生产进度</span></div>
        ${prog}
      </div>`;
    const list = `<div class="xl-panel" style="display:flex;flex-direction:column;min-height:0;flex:1 1 auto;padding:.5cqh .55cqw"><div class="xl-sec" style="margin-bottom:.35cqh"><span>入驻学灵 <em>${info.count} 只</em></span></div><div class="xl-prodlist">${rows}</div></div>`;
    const top = P.owned.filter(o => o.out !== false).sort((a, b) => RI[b.rating] - RI[a.rating])[0];
    const tc = top ? byId(top.id) : null;
    const resider = top ? `<div class="resider l"><img src="${tc.big || tc.img}" alt=""><span class="bub">${info.full ? '已满仓' : u.fmtHMS(cycleLeft)}</span></div>`
      : `<div class="resider l"><span class="bub empty">空台座 · 派驻一只学灵</span></div>`;
    const right = `<div class="xl-stage">
      <div class="xl-juring" style="--p:${progPct}"><span>${progPct}%</span></div>
      <img class="art" src="assets/xl/scene_ju.webp" alt="" onerror="this.src='assets/v11/scene_juxue.webp'">
      ${resider}
      <div class="cap"><div class="xl-grow"><div class="xl-mute">聚学斋 · 本次可领</div><div class="xl-big-num">${u.fmt(info.total)}<small>折算学分</small></div></div><button class="btn pri" data-act="spiritCollect"${info.total > 0 ? '' : ' disabled'}>收取产出</button></div>
    </div>`;
    const inner = `<div class="xl-scene"><div class="xl-left-col" style="flex-basis:39%">${header}${list}</div><div class="xl-right-col">${right}</div></div>`;
    return headX('聚学斋', `固定产出 · 额外奖励 · 生产进度 · ${info.count} 只学灵入驻`, rightCur()) + wrap('spiritJu', inner, bgOf('spiritJu'));
  }

  /* ============================================================
   * 页面 4：学舍（三列产线 + 总产出 + 学风值三态 + 社会实践）
   * ============================================================ */
  function pageHome() {
    const u = L3(); ensureStarter(); const P = sp();
    const vibe = clamp(P.home.vibe || 0, 0, VIBE_MAX); const vs = vibeState(vibe);
    const infos = HOME_LINES.map(def => ({ def, info: lineInfo(def.k) }));
    const totalRate = infos.reduce((a, x) => a + (x.info.o ? x.info.rate : 0), 0);
    const parts = infos.map(x => `${x.def.n.replace('坊', '').replace('山', '山')} ${x.info.o ? x.info.rate : 0}`).join(' + ');
    const totalbar = `<div class="xl-totalbar">
      <div class="td">每小时总产出 <em>=</em> ${parts} <em>=</em> ${totalRate} 件/时</div>
      <div class="grow xl-sub" style="text-align:right">学风值 <b style="color:${vs.k === 'bad' ? '#e0604a' : vs.k === 'ok' ? '#8fe3b8' : '#f0c26a'};font-size:calc(1.25 * var(--u))">${vibe}/150 · ${vs.n}（${vs.d}）</b></div>
      <button class="btn pri" data-act="spiritHomeCollectAll">全部收取</button>
    </div>`;
    const lines = infos.map(({ def, info }) => {
      const o = info.o; const oc = o ? byId(o.id) : null;
      const pct = o ? Math.min(100, Math.round(info.elapsed / info.cap * 100)) : 0;
      return `<div class="xl-lcard">
        <div class="top"><span class="bdg">${ico(def.ico)}</span>
          <div class="tt"><b>${def.n}</b><span>${def.d}</span></div></div>
        <div class="num">${o ? '+' + info.rate : '—'}<small>${ITEM_META[def.mat].n} / 时</small></div>
        <div class="xl-prog"><i style="width:${pct}%"></i></div>
        ${o ? `<div class="who"><img src="${oc.img}" alt="" loading="lazy" decoding="async"><span>${esc(oc.name)} · Lv.${o.lv}</span><em>存 ${info.full ? '满' : info.amount}</em></div>`
          : `<div class="who empty"><span>暂无学灵入驻</span><em>空置</em></div>`}
        <button class="btn p" data-act="spiritHomeAssign" data-l="${def.k}">${o ? '更换学灵' : '派驻学灵'}</button></div>`;
    }).join('');
    const tick10 = Math.round(10 / VIBE_MAX * 100);
    const vibePanel = `<div class="xl-panel" style="padding:.55cqh .65cqw">
      <div class="xl-sec" style="margin-bottom:.4cqh"><span>学风值</span><span class="r">${vs.n} · ${vs.d}</span></div>
      <div class="xl-vibe3">
        <div class="vt"><span>学风值 <b class="${vs.k}">${vibe}</b> / 150</span><span>当前产出倍率 ${Math.round(vs.mul * 100)}%</span></div>
        <div class="xl-vtrack"><i style="width:${Math.round(vibe / VIBE_MAX * 100)}%"></i><span class="tk" style="left:${tick10}%"><span>10</span></span><span class="tk" style="left:99%"></span></div>
        <div class="xl-vlabels"><span>破败 停产</span><span>懈怠 70%</span><span>满负荷 100%</span></div>
      </div>
      <div class="xl-row" style="margin-top:.75cqh"><span class="xl-grow xl-sub">收取会消耗学风值；可用 60 学分补充 +5</span><button class="btn p sm" data-act="spiritVibeAdd">补充学风值</button></div>
    </div>`;
    const nowTs = now();
    const expedRows = P.exped.map((e, i) => {
      const left = e.h * 3600000 - (nowTs - e.start); const done = left <= 0;
      return `<div class="xl-exrow"><img src="${byId(e.who).img}" alt="" loading="lazy" decoding="async"><span class="em"><b>${esc(byId(e.who).name)} · ${e.h} 小时</b>${done ? '已归来，可领取' : '剩余 ' + u.fmtHMS(left)}</span>
        <button class="btn ${done ? 'pri' : 'p'} sm" data-act="spiritExpedClaim" data-v="${i}"${done ? '' : ' disabled'}>${done ? '领取' : '社会实践中'}</button></div>`;
    }).join('');
    const expedPanel = `<div class="xl-panel" style="padding:.55cqh .65cqw">
      <div class="xl-sec" style="margin-bottom:.35cqh"><span>社会实践派遣</span><span class="r">${P.exped.length} / 3 队</span></div>
      <div class="xl-exped">${expedRows || '<div class="xl-mute">派遣学灵社会实践，带回材料与学灵碎片（不影响聚学斋入驻）</div>'}
        <div class="xl-row" style="margin-top:.15cqh;flex-wrap:wrap">
          <button class="btn p sm" style="flex:1 1 45%;min-width:0;white-space:normal;line-height:1.25" data-act="spiritExpedPick" data-h="4">4 小时 · 材料碎片</button>
          <button class="btn p sm" style="flex:1 1 45%;min-width:0;white-space:normal;line-height:1.25" data-act="spiritExpedPick" data-h="8">8 小时 · 双倍奖励</button>
        </div></div>
    </div>`;
    const stationed = infos.filter(x => x.info.o).slice(0, 2);
    const resid = stationed.map((x, i) => {
      const oc = byId(x.info.o.id);
      return `<div class="resider ${i === 0 ? 'l' : 'r'}"><img src="${oc.big || oc.img}" alt=""><span class="bub">${u.fmtHMS(Math.max(0, HOME_CAP - x.info.elapsed))}</span></div>`;
    }).join('') || '<div class="resider c"><span class="bub empty">空台座 · 派驻一只学灵</span></div>';
    const right = `<div class="xl-stage">
      <img class="art" src="assets/xl/scene_home.webp" alt="">
      ${resid}
      <div class="cap"><div class="xl-grow"><div class="xl-mute">学舍 · 三产线同屏 · 最多存储 33 小时</div><div class="xl-big-num">${totalRate}<small>件 / 时（三线合计）</small></div></div></div></div>`;
    const inner = `${totalbar}
      <div class="xl-lines3">${lines}</div>
      <div class="xl-scene"><div class="xl-left-col" style="flex-basis:38%">${vibePanel}${expedPanel}</div><div class="xl-right-col">${right}</div></div>`;
    return headX('学舍', `造纸 · 织造 · 砚山 三产线 · 学风值三态（破败 / 懈怠 / 满负荷）`, rightCur()) + wrap('spiritHome', inner, bgOf('spiritHome'));
  }

  /* ============================================================
   * 页面 5：工坊（制作室 / 装备背包 / 材料手册）
   * ============================================================ */
  function pageForge() {
    const u = L3(); ensureStarter(); const P = sp();
    const prof = P.forge.prof; const f = furnaceOf(prof); const next = profNext(prof);
    const capC = FURNACE[f].critCap; const crit = clamp(P.forge.crit, 0, capC);
    const vtabs = `<div class="xl-vtabs">
      ${[['room', '制作室', 'hammer'], ['bag', '装备背包', 'bag'], ['refine', '词条重铸', 'star'], ['book', '材料手册', 'scroll']].map(x => `<button class="xl-vtab${_ftab === x[0] ? ' on' : ''}" data-act="spiritForgeTab" data-t="${x[0]}">${ico(x[2])}<span>${x[1]}</span></button>`).join('')}
    </div>`;
    let body = '';
    if (_ftab === 'room') {
      const def = EQ_TYPES.find(x => x.k === _ftype) || EQ_TYPES[0];
      const cost = FURNACE[f].cost; const have = cnt(def.mat); const n = clamp(_fn || 1, 1, 99);
      const maxN = Math.max(1, Math.floor(have / cost));
      const lack = cost * n - have;
      const typesHtml = EQ_TYPES.map(x => `<button class="${x.k === _ftype ? 'on' : ''}" data-act="spiritForgeType" data-t="${x.k}">${x.n} · ${x.role}</button>`).join('');
      const prev = forgePreviewNames(_ftype, f).map((x, i) => {
        const q = i < 2 ? FURNACE[f].q : Math.min(4, FURNACE[f].q + 1);
        const sub = EQ_NAMES[_ftype][i % 2];
        return `<div class="xl-fcard" style="--qq:${QC[q - 1]}"><span class="fi">${ico(_ftype === 'pen' ? 'pen' : _ftype === 'robe' ? 'robe' : 'ink')}</span>
          <b>${sub.names[q - 1]}</b><span>${QN[q - 1]} · ${i < 2 ? '基础' : '跳级'}${q >= 2 ? ' · 词条 ' + (q === 4 ? 2 : 1) : ''}</span></div>`;
      }).join('');
      const panel = `<div class="xl-panel" style="padding:.55cqh .6cqw">
        <div class="xl-sec" style="margin-bottom:.35cqh"><span>制作室</span><span class="r">${FURNACE[f].label}</span></div>
        <div class="xl-ftypes">${typesHtml}</div>
        <div class="xl-mute" style="margin:.35cqh 0 .3cqh">随机获得以下装备（${FURNACE[f].label}：基础 ${QN[FURNACE[f].q - 1]}，${Math.round(FURNACE[f].jump * 100)}% 跳级出${QN[Math.min(3, FURNACE[f].q)]}）</div>
        <div class="xl-fprev">${prev}</div>
        <div class="xl-fcost${lack > 0 ? ' bad' : ''}" style="margin-top:.45cqh">
          <span class="ic">${ico('scroll')}</span><span>消耗 ${u.fmt(cost * n)} ${def.matName}</span><b>（现有 ${u.fmt(have)}）</b>
          ${lack > 0 ? `<span style="margin-left:auto;color:#a33222;font-weight:800">还差 ${u.fmt(lack)} · <button class="xl-close" data-act="spiritGo" data-to="spiritHome">去学舍 ›</button></span>` : ''}
        </div>
        <div class="xl-stepper" style="margin:.45cqh 0">
          <span class="lab">制作数量</span>
          <button data-act="spiritForgeN" data-op="-">−</button>
          <input value="${n}" readonly aria-label="制作数量">
          <button data-act="spiritForgeN" data-op="+">+</button>
          <span class="mx" data-act="spiritForgeN" data-op="max">最大 ${maxN}</span>
        </div>
        <div class="xl-hr"></div>
        <div class="xl-mainact"><button class="btn pri" data-act="spiritForge"${have >= cost * n ? '' : ' disabled'}>开始制作 ×${n}</button></div>
        <div class="xl-mute" style="margin-top:.35cqh">本次手艺 +${FURNACE[f].prof * n} · 预计跳级 ${(FURNACE[f].jump * n).toFixed(1)} 次${crit >= capC ? ' · 巧思值已满，下一件必出' + QN[Math.min(3, FURNACE[f].q)] : ''}</div>
      </div>`;
      const fstage = `<div class="xl-fstage">
        <img class="bgf" src="assets/xl/scene_forge.webp" alt="">
        <img class="fimg" src="${FURNACE[f].img}" alt="${FURNACE[f].label}">
        <div class="fov"></div>
        <div class="fcap">
          <div class="fname">${FURNACE[f].label}<span class="fb">${QN[f]}</span></div>
          <div class="fline">手艺 ${u.fmt(prof)}${next ? ' / ' + u.fmt(next) : ' · 已满档'}<div class="xl-prog"><i style="width:${next ? Math.min(100, Math.round(prof / next * 100)) : 100}%"></i></div></div>
          <div class="fline">巧思值 ${crit} / ${capC}<div class="xl-prog red"><i style="width:${Math.round(crit / capC * 100)}%"></i></div></div>
          <div class="fnote">巧思值达到上限后，下一次制作必得${QN[Math.min(3, FURNACE[f].q)]}装备并清零 · 拆解装备可得巧思值（2 / 5 / 20 / 50）</div>
        </div>
      </div>`;
      body = `<div class="xl-left-col" style="flex-basis:40%">${panel}</div><div class="xl-right-col">${fstage}</div>`;
    } else if (_ftab === 'bag') {
      const inv = P.forge.inv.slice().filter(it => (_ffilter.k === 'ALL' || it.k === _ffilter.k) && (_ffilter.worn === 'ALL' || (_ffilter.worn === '1' ? it.wornBy : !it.wornBy))).reverse();
      const cards = inv.length ? inv.map(it => {
        const def = EQ_TYPES.find(x => x.k === it.k); const worn = it.wornBy ? ownByUid(P, it.wornBy) : null;
        return `<div class="xl-eqcard" style="--qq:${QC[it.q - 1]}">
          <div class="eh"><span class="slot">${eqIcon(it)}${def.n}·${it.subN || ''}</span><span class="qn">${QN[it.q - 1]}</span></div>
          <b>${esc(it.name)}</b>
          <div class="base">${eqBaseText(it.k, it.base)}</div>
          <div class="af">${it.affix && it.affix.length ? it.affix.map(a => `<span style="color:${AFFIX_Q[a.q - 1].c}"><b style="color:#cdb; font-weight:800"></b>${eqAffixText(a)}<i> · ${AFFIX[a.id].d.replace('{v}', a.v)}</i></span>`).join('') : `<span style="color:#8d816b">词条：无（精良及以上装备才有词条）</span>`}</div>
          <div class="ft"><span class="w">${worn ? '穿戴：' + esc(byId(worn.id).name) : '未穿戴'}</span>
            ${it.wornBy ? '' : `<button class="btn dgr" data-act="spiritBreak" data-v="${it.uid}">拆解</button>`}</div>
        </div>`;
      }).join('') : `<div class="xl-empty" style="grid-column:1/-1;min-height:26cqh"><span>还没有装备，先去制作一件</span><button class="btn pri sm" data-act="spiritForgeTab" data-t="room">前往制作室</button></div>`;
      body = `<div class="xl-panel" style="flex:1 1 auto;display:flex;flex-direction:column;min-height:0;padding:.55cqh .6cqw">
        <div class="xl-row" style="margin-bottom:.4cqh;gap:.3cqw;flex-wrap:wrap">
          <div class="xl-sec" style="margin:0;flex:1;min-width:8cqw"><span>装备背包 <em>${P.forge.inv.length} 件</em></span></div>
          <div class="xl-fgroup"><i>部位</i>${[['ALL', '全部'], ['pen', '笔'], ['robe', '袍'], ['inkstone', '砚']].map(x => `<button class="xl-chip${_ffilter.k === x[0] ? ' on' : ''}" data-act="spiritBagFilter" data-g="k" data-f="${x[0]}">${x[1]}</button>`).join('')}</div>
          <div class="xl-fgroup"><i>状态</i>${[['ALL', '全部'], ['0', '未穿戴'], ['1', '已穿戴']].map(x => `<button class="xl-chip${_ffilter.worn === x[0] ? ' on' : ''}" data-act="spiritBagFilter" data-g="worn" data-f="${x[0]}">${x[1]}</button>`).join('')}</div>
        </div>
        <div class="xl-inv3">${cards}</div>
      </div>`;
    } else if (_ftab === 'refine') {
      const inv = P.forge.inv.filter(x => x.q >= 2 && !x.wornBy).slice().reverse();
      const cards = inv.length ? inv.map(it => {
        const def2 = EQ_TYPES.find(x => x.k === it.k) || EQ_TYPES[0];
        const food = P.forge.inv.filter(x => x.uid !== it.uid && x.q === it.q && !x.wornBy).length;
        return `<div class="xl-eqcard" style="--qq:${QC[it.q - 1]}">
          <div class="eh"><span class="slot">${eqIcon(it)}${def2.n}·${it.subN || ''}</span><span class="qn">${QN[it.q - 1]}</span></div>
          <b>${esc(it.name)}</b>
          <div class="base">${eqBaseText(it.k, it.base)}</div>
          <div class="af">${(it.affix || []).map((a, i) => `<span style="color:${AFFIX_Q[a.q - 1].c};display:flex;align-items:center;gap:.3cqw">${eqAffixText(a)}<button class="btn p sm" style="margin-left:auto;flex:0 0 auto" data-act="spiritRefine" data-v="${it.uid}" data-a="${i}"${food >= 2 ? '' : ' disabled'}>重铸</button></span>`).join('')}</div>
          <div class="ft"><span class="w">${it.q === 4 ? '卓越 2 条 · 重铸 1 条时另一条自动锁定' : '重随 1 条词条，保留基础属性'}</span><span class="w" style="margin-left:auto;opacity:${food >= 2 ? 1 : .55}">材料 ${food}/2</span></div>
        </div>`;
      }).join('') : `<div class="xl-empty" style="grid-column:1/-1;min-height:26cqh"><span>暂无可重铸装备（精良及以上、未穿戴才会出现在这里）</span><button class="btn pri sm" data-act="spiritForgeTab" data-t="room">前往制作室</button></div>`;
      body = `<div class="xl-panel" style="flex:1 1 auto;display:flex;flex-direction:column;min-height:0;padding:.55cqh .6cqw">
        <div class="xl-sec" style="margin-bottom:.4cqh"><span>词条重铸</span><span class="r">消耗 2 件同品质未穿戴装备 · 重随 1 条词条</span></div>
        <div class="xl-mute" style="margin-bottom:.45cqh">基础属性与装备名称不变，只重随所选词条的条目与百分比；卓越装备的 2 条词条重铸其中 1 条时，另一条自动锁定保留。</div>
        <div class="xl-inv3">${cards}</div>
      </div>`;
    } else {
      const rows = [
        ['paper', '宣纸', '造纸坊（学舍）', 'B 评级学灵入驻 · 品质越高越多', '工坊制笔 · 研学', 'scroll'],
        ['cloth', '云锦', '织造坊（学舍）', 'A 评级学灵入驻 · 品质越高越多', '工坊制袍 · 研学', 'robe'],
        ['inkstone', '砚石', '砚山（学舍）', 'S 评级学灵入驻 · 品质越高越多', '工坊制砚 · 研学', 'ink'],
      ].map(x => `<div class="xl-matrow"><span class="xci">${itemDot(x[0])}</span>
        <span class="mm"><b>${x[1]}</b><span>产地：${x[2]} ｜ ${x[3]} ｜ 用途：${x[4]}</span></span>
        <span class="stk">${L3().fmt(cnt(x[0]))}</span></div>`).join('');
      body = `<div class="xl-panel" style="flex:1 1 auto;display:flex;flex-direction:column;min-height:0;padding:.55cqh .6cqw">
        <div class="xl-sec" style="margin-bottom:.4cqh"><span>材料手册</span><span class="r">材料来自学舍三产线 · 聚学斋额外奖励 · 研学</span></div>
        <div class="xl-paper xl-matbook">${rows}
          <div class="xl-matrow"><span class="xci">${itemDot('evoStone')}</span><span class="mm"><b>升学推荐信</b><span>来源：成长之路 ｜ 商店（400 学分）｜ 研学 12h 以上 ｜ 用途：25 / 50 / 75 级升学</span></span><span class="stk">${L3().fmt(cnt('evoStone'))}</span></div>
          <div class="xl-matrow"><span class="xci">${itemDot('hourglass')}</span><span class="mm"><b>课间十分钟</b><span>来源：研学 ｜ 商店 ｜ 用途：研学加速 2 小时</span></span><span class="stk">${L3().fmt(cnt('hourglass'))}</span></div>
          <div class="xl-matrow"><span class="xci">${itemDot('transmute')}</span><span class="mm"><b>跳级申请表 / 校长推荐信</b><span>来源：商店 ｜ 成长之路 ｜ 用途：满级满学能跳级（校长推荐信 100% 必成）</span></span><span class="stk">${L3().fmt(cnt('transmute'))} / ${L3().fmt(cnt('transmuteH'))}</span></div>
        </div>
      </div>`;
    }
    const inner = `<div class="xl-scene">${vtabs}${body}</div>`;
    return headX('工坊', `笔 · 袍 · 砚 三件套 · 制作提升手艺`, `<span class="bal">${itemDot('paper')}<b>${u.fmt(cnt('paper'))}</b></span><span class="bal">${itemDot('cloth')}<b>${u.fmt(cnt('cloth'))}</b></span><span class="bal">${itemDot('inkstone')}<b>${u.fmt(cnt('inkstone'))}</b></span>`) + wrap('spiritForge', inner, bgOf('spiritForge'));
  }
  function XQ(k) { const f = furnaceOf(sp().forge.prof); return FURNACE[f].n + '炉'; }

  /* ============================================================
   * 页面 6：研学
   * ============================================================ */
  function pageStudy() {
    const u = L3(); ensureStarter(); const P = sp();
    const active = P.study.tasks.filter(t => !t.claimed);
    const lead = studyLeader(P);
    const leadC = lead ? byId(lead.id) : null;
    const actHtml = active.map(t => {
      const leftMs = t.h * 3600000 - (now() - t.start);
      const done = leftMs <= 0;
      const gi = t.gi != null ? t.gi : 0;
      const r = studyRate(t.h, gi, lead);
      const whoC = t.who ? byId((ownByUid(P, t.who) || { id: 'desk' }).id) : null;
      return `<div class="xl-task">
        <div class="th"><b>${t.h} 小时研学</b><span>${done ? '已完成 · 评价' + t.grade : '剩余 ' + u.fmtHMS(leftMs)}</span></div>
        <div class="tn">带队：${whoC ? esc(whoC.name) : '自主研学'} · 评价「${t.grade}」奖励 ×${STUDY_MUL[gi]}</div>
        <div class="rwline"><span>${itemDot('credit')}${u.fmt(r.credit)}</span><span>${itemDot('stoneC')}×${r.stone}</span><span>${itemDot('paper')}×${t.h >= 10 ? r.mat : Math.round(r.mat / 2)}</span>${r.evo ? `<span>${itemDot('evoStone')}×${r.evo}</span>` : ''}<span>${itemDot('hourglass')}×1</span></div>
        <div class="xl-prog${done ? '' : ' blue'}"><i style="width:${Math.min(100, Math.round((1 - Math.max(0, leftMs) / (t.h * 3600000)) * 100))}%"></i></div>
        <div class="xl-acts">${done ? `<button class="btn pri sm" data-act="spiritStudyClaim" data-v="${t.uid}">领取奖励</button>` : `<button class="btn p sm" data-act="spiritStudyAccel" data-v="${t.uid}">课间十分钟加速 2h（${cnt('hourglass')}）</button>`}</div>
      </div>`;
    }).join('');
    const avail = STUDY_DURS.map(h => {
      const gi = lead ? studyGradeFor(h, lead) : 0;
      const r = studyRate(h, gi, lead);
      return `<div class="xl-task">
        <div class="th"><b>${h} 小时研学</b><span>评价 ${STUDY_GRADE[gi]} · ×${STUDY_MUL[gi]}</span></div>
        <div class="rwline"><span>必得 ${itemDot('credit')}${u.fmt(r.credit)}</span><span>${itemDot('stoneC')}×${r.stone}</span><span>${itemDot('paper')}×${h >= 10 ? r.mat : Math.round(r.mat / 2)}</span>${r.evo ? `<span>${itemDot('evoStone')}×${r.evo}</span>` : ''}<span>${itemDot('hourglass')}×1</span></div>
        <div class="tn">${lead ? `由最强学灵「${esc(leadC.name)}（${lead.rating}）」带队 · 评级 + 时长决定评价` : '暂无学灵，请先前往招新台'}</div>
        <div class="xl-acts"><button class="btn ${active.length >= 3 ? 'p' : (h === STUDY_DURS[0] ? 'pri' : 'p')} sm" data-act="spiritStudyStart" data-h="${h}"${active.length >= 3 ? ' disabled' : ''}>开始研学</button></div>
      </div>`;
    }).join('');
    const left = `<div class="xl-panel" style="padding:.55cqh .65cqw">
        <div class="xl-sec" style="margin-bottom:.35cqh"><span>研学讲堂</span><span class="r">${active.length} / 3 研学位</span></div>
        <div class="xl-paper">
          <div class="xl-table">
            <div><span>时长档位</span><b>8 / 10 / 12 / 20 小时</b></div>
            <div><span>评价规则</span><b>带队学灵评级 + 时长决定（丙 / 乙 / 甲 / 优）</b></div>
            <div><span>奖励倍率</span><b>丙 ×1.0 · 乙 ×1.15 · 甲 ×1.3 · 优 ×1.5</b></div>
            <div><span>加速道具</span><b>课间十分钟 ×1 = 缩短 2 小时</b></div>
            <div><span>现有课间十分钟</span><b>${cnt('hourglass')} 个</b></div>
          </div>
        </div>
        <div class="xl-row" style="margin-top:.5cqh"><span class="xl-grow xl-sub">本次带队：${lead ? `${esc(leadC.name)}（${lead.rating} 评级）` : '暂无'}</span></div>
        <div class="xl-mute" style="margin-top:.3cqh">研学是学能卡与宣纸的稳定来源；砚装备的「研墨」词条可提升研学奖励。</div>
      </div>`;
    const right = `<div class="xl-stage" style="flex:0 0 32%">
        <img class="art" src="assets/xl/scene_study.webp" alt="" onerror="this.src='assets/v10/scene_study.webp'">
        ${lead ? `<div class="resider l"><img src="${leadC.big || leadC.img}" alt=""><span class="bub">${active.length ? u.fmtHMS(Math.max(0, active[0].h * 3600000 - (now() - active[0].start))) : '等待开课'}</span></div>` : ''}
        <div class="cap"><div class="xl-grow"><div class="xl-mute">研学讲堂 · 挂机学习</div><div class="xl-big-num">${active.length}<small>/ 3 研学位进行中</small></div></div></div></div>
      <div class="xl-tasks">${actHtml}${avail}</div>`;
    const inner = `<div class="xl-scene"><div class="xl-left-col">${left}</div><div class="xl-right-col">${right}</div></div>`;
    return headX('研学', `4 档时长 · 评级 + 时长决定评价 · 课间十分钟加速`, `<span class="bal">${itemDot('hourglass')}<b>${u.fmt(cnt('hourglass'))}</b></span><span class="bal">${u.ui.money('credit')}<b>${u.fmt(cnt('credit'))}</b></span>`) + wrap('spiritStudy', inner, bgOf('spiritStudy'));
  }

  /* ============================================================
   * 页面 7：图鉴（筛选 + 收集进度 + 收集奖励）
   * ============================================================ */
  let _cxF = { r: 'ALL', own: 'ALL' };
  const COLLECT_MS = [6, 12, 18, 24, 30, 36, 42, 48];
  function collectReward(n) {
    if (n >= 48) return [{ k: 'stoneL', a: 3 }, { k: 'luckyBag', a: 3 }];
    if (n >= 42) return [{ k: 'transmuteH', a: 1 }, { k: 'invokeTicket', a: 5 }];
    if (n >= 36) return [{ k: 'stoneL', a: 2 }];
    if (n >= 30) return [{ k: 'transmute', a: 1 }, { k: 'invokeTicket', a: 5 }];
    if (n >= 24) return [{ k: 'stoneL', a: 1 }, { k: 'invokeTicket', a: 3 }];
    if (n >= 18) return [{ k: 'evoStone', a: 3 }, { k: 'invokeTicket', a: 3 }];
    if (n >= 12) return [{ k: 'stoneR', a: 3 }];
    return [{ k: 'invokeTicket', a: 2 }];
  }
  const OBTAIN_NAME = { starter: '默认入学', gacha: '招新台', task: '任务 / 签到', pay: '模拟充值', transmute: '跳级', shard: '碎片合成', event: '限时活动' };
  function obtainText(c) {
    const o = c.obtain || { main: 'gacha', alt: [] };
    const shortN = { starter: '默认', gacha: '招新', task: '任务', pay: '累充', transmute: '跳级', shard: '碎片', event: '活动' };
    return { short: shortN[o.main] || '招新', mainLabel: OBTAIN_NAME[o.main] || '招新台', altLabels: (o.alt || []).map(a => OBTAIN_NAME[a] || a), main: o.main, alt: o.alt || [] };
  }
  function obtainAction(c, o, btnCls) {
    const go = (act, label, extra) => `<button class="btn ${btnCls || 'pri'}" data-act="${act}" ${extra || ''}>${label}</button>`;
    if (o.main === 'gacha') return go('spiritAltar', '去招新台');
    if (o.main === 'pay') return go('spiritPickTicket', '模拟充值 / 首充', 'data-t="A"');
    if (o.main === 'transmute') return go('spiritGo', '去跳级（A→S 池）', 'data-to="spiritAltar"');
    if (o.main === 'task') return go('spiritGo', '去成长之路', 'data-to="spiritGrowth"');
    return '';
  }
  function pageCodex() {
    const u = L3(); ensureStarter(); const P = sp();
    const ownedIds = P.owned.map(o => o.id);
    const ownedN = C.filter(c => ownedIds.includes(c.id)).length;
    const nextMs = COLLECT_MS.find(n => !P.collect['c' + n]);
    const grid = C.filter(c => (_cxF.r === 'ALL' || c.r === _cxF.r) && (_cxF.own === 'ALL' || (_cxF.own === '1' ? ownedIds.includes(c.id) : !ownedIds.includes(c.id)))).map(codexCardHtml).join('');
    const cntR = {}; RATINGS.forEach(r => cntR[r] = C.filter(c => c.r === r).length);
    const cbar = `<div class="xl-cbar">
      <div class="cprog"><b>已收录 ${ownedN} / ${C.length}</b><div class="xl-prog" style="max-width:22cqw"><i style="width:${Math.round(ownedN / C.length * 100)}%"></i></div>
        ${nextMs ? `<span class="xl-mute">${nextMs} 只奖励：${collectReward(nextMs).map(r => ITEM_META[r.k].n + '×' + r.a).join(' + ')}</span>` : '<span class="xl-mute">已领取全部收集奖励</span>'}</div>
      ${nextMs ? (ownedN >= nextMs && !P.collect['c' + nextMs]
        ? `<button class="btn pri" data-act="spiritCollectCx" data-n="${nextMs}">领取 ${nextMs} 只收集奖励</button>`
        : `<button class="btn p" disabled>${ownedN >= nextMs && P.collect['c' + nextMs] ? '已领取' : '收录 ' + nextMs + ' 只可领'}</button>`) : ''}
      <button class="btn p" data-act="spiritCraftPick" data-t="B">碎片合成</button>
    </div>`;
    const filters = `<div class="xl-filters">
      <div class="xl-fgroup"><i>评级</i>${['ALL'].concat(RATINGS.slice().reverse()).map(r => `<button class="xl-chip${_cxF.r === r ? ' on' : ''}" data-act="spiritCxFilter" data-g="r" data-f="${r}">${r === 'ALL' ? '全部' : r + ' ' + cntR[r]}</button>`).join('')}</div>
      <div class="xl-fgroup"><i>状态</i>${[['ALL', '全部'], ['1', '已拥有'], ['0', '未获得']].map(x => `<button class="xl-chip${_cxF.own === x[0] ? ' on' : ''}" data-act="spiritCxFilter" data-g="own" data-f="${x[0]}">${x[1]}</button>`).join('')}</div>
    </div>`;
    const inner = `${cbar}${filters}<div class="xl-codex">${grid}</div>`;
    return headX('图鉴', `48 只全图鉴 · 点击查看评级、品质与获取途径`, rightCur()) + wrap('spiritCodex', inner, bgOf('spiritCodex'));
  }
  function codexModal(id) {
    const c = C.find(x => x.id === id); if (!c) return;
    const P = sp(); const mine = P.owned.find(o => o.id === id);
    const ot = obtainText(c);
    const sk = c.sk.map((s, i) => `<div class="xl-skill"><div class="sh"><b>${s.n}</b><span class="type ${typeCls(s.k)}">${SK_TYPE[s.k]}</span></div>
      <div class="sc">生效场景：${SK_SCENE}</div>
      <div class="sd">${mine ? skillText(s, probLabel(mine), skillTier(mine)) : `初始档（Lv.1）：${skillText(s, PROBR[0][0] + '%', 0)}`}</div>
      ${c.lines && c.lines[i] ? `<div class="xl-quote">「${esc(c.lines[i])}」</div>` : ''}</div>`).join('');
    const acts = mine ? `<button class="btn pri" data-act="spiritOpenDetail" data-i="${mine.uid}">查看我的学灵</button>`
      : `${obtainAction(c, ot)}${ot.alt.includes('shard') && c.shard ? `<button class="btn p" data-act="spiritCraftPick" data-t="${c.r}">碎片 ${c.shard} 片合</button>` : ''}${ot.alt.includes('task') ? `<button class="btn p" data-act="spiritGo" data-to="spiritGrowth">任务线</button>` : ''}<button class="btn p" data-act="close">关闭</button>`;
    L3().modal(`<div class="c mc"><div class="mh"><h3>${esc(c.name)} · ${c.r} 评级</h3><button class="x" data-act="close" aria-label="关闭">✕</button></div>
      <p class="msub">${c.num} · ${RN[c.r]} · 等级上限 Lv.${CAP[c.r]} · 初始品质 ${QN[c.q - 1]} · 定位 ${c.role}${(window.CC && CC.cycle && CC.cycle.limitedTag) ? ' ' + CC.cycle.limitedTag('spirit', c.id) : ''} · ${mine ? '已拥有 Lv.' + mine.lv + '（' + QN[qualityOf(mine) - 1] + '）' : '未获得 · 主途径：' + ot.mainLabel}${c.shard ? ' · 碎片 ' + c.shard + ' 片合' : ''}</p>
      <div style="display:flex;flex-direction:column;gap:.4cqh">${sk}</div>
      ${!mine ? `<div class="xl-sub" style="margin-top:.5cqh">获取途径：<b>${ot.mainLabel}</b>${ot.altLabels.length ? ' · 另：' + ot.altLabels.join(' / ') : ''}</div>` : ''}
      <div class="mact">${acts}</div></div>`);
  }

  /* ============================================================
   * 页面 8：学灵榜（名次奖励 + 周结算领取）
   * ============================================================ */
  let _rankT = 'all';
  function selfScore() {
    const P = sp();
    return P.owned.map(powerOf).sort((a, b) => b - a).slice(0, 3).reduce((a, b) => a + b, 0);
  }
  function rankRows() {
    const P = sp();
    const npc = [
      { n: '苏清和', s: 3820, t: 'S 书灵·墨白 · SSA', a: '高二(3)班' },
      { n: '林砚秋', s: 3560, t: 'S 学士之灵 · SS', a: '高三(1)班' },
      { n: '陈星阑', s: 3210, t: 'A 星灯 · SS', a: '高二(1)班' },
      { n: '周执笔', s: 2980, t: 'A 棋灵·星罗 · SA', a: '高一(5)班' },
      { n: '沈墨言', s: 2640, t: 'A 琴灵·弦歌 · AA', a: '高二(7)班' },
      { n: '顾青锋', s: 2210, t: 'B 剑灵·青锋 · SA', a: '高一(2)班' },
      { n: '白小棠', s: 1840, t: 'B 画灵·丹青 · AA', a: '高一(3)班' },
      { n: '叶清露', s: 1420, t: 'D 茶灵·清露 · SA', a: '高一(1)班' },
      { n: '吴课桌', s: 980, t: 'C 小课桌 · AA', a: '高一(4)班' },
      { n: '赵粉笔', s: 640, t: 'E 粉笔小灵 · AA', a: '高一(6)班' },
    ];
    const me = { n: '我（本机）', s: selfScore(), t: `${P.owned.length} 只学灵 · 最高 ${P.owned.length ? RATINGS[Math.max(...P.owned.map(o => RI[o.rating]))] : '-'} 评级`, a: '本校', self: true };
    let arr = npc.slice();
    if (_rankT === 'week') arr = arr.map((x, i) => ({ ...x, s: Math.round(x.s * (0.86 + (i % 3) * 0.02)) }));
    const all = arr.concat([me]).sort((a, b) => b.s - a.s);
    return { all, me };
  }
  function rankRewardOf(pos) {
    if (pos === 1) return [{ k: 'stoneL', a: 1 }, { k: 'evoStone', a: 3 }];
    if (pos <= 3) return [{ k: 'stoneR', a: 2 }, { k: 'evoStone', a: 1 }];
    if (pos <= 10) return [{ k: 'stoneC', a: 5 }];
    return [{ k: 'credit', a: 200 }];
  }
  function rankClaim() {
    const P = sp(); const wk = weekKey();
    if (P.rank.week === wk) { L3().toast('本周结算奖励已领取'); return; }
    const { me } = rankRows();
    const pos = me.s > 0 ? (rankRows().all.findIndex(x => x.self) + 1) : 0;
    if (pos <= 0) { L3().toast('先培养学灵提升学灵值'); return; }
    const rw = rankRewardOf(pos);
    P.rank.week = wk; P.rank.pos = pos; saveP(P);
    rw.forEach(r => gain(r.k, r.a, '学灵榜周结算·第' + pos + '名'));
    L3().toast('第 ' + pos + ' 名周结算已领取：' + rw.map(r => ITEM_META[r.k].n + '×' + r.a).join('、'));
    rerender();
  }
  function pageRank() {
    const u = L3(); ensureStarter(); const P = sp();
    const { all, me } = rankRows();
    const myPos = all.findIndex(x => x.self) + 1;
    const claimed = P.rank.week === weekKey();
    const rows = all.map((x, i) => {
      const rw = i < 3 ? rankRewardOf(i + 1) : null;
      return `<div class="xl-rk${i < 3 ? ' top' : ''}${x.self ? ' self' : ''}">
        <span class="no">${i + 1}</span><span class="nm"><b>${esc(x.n)}</b><span>${esc(x.t)} · ${esc(x.a)}</span></span>
        ${rw ? `<span class="rw">奖励：${rw.map(r => ITEM_META[r.k].n + '×' + r.a).join(' + ')}</span>` : ''}
        <span class="sc">${u.fmt(x.s)}</span></div>`;
    }).join('');
    const mineRw = rankRewardOf(myPos);
    const inner = `<div class="xl-cbar">
        <div class="grow"><div class="td" style="font-size:calc(1.35 * var(--u));font-weight:900;color:#ffe4a6">我的排名：第 ${myPos} 名 · 学灵值 ${u.fmt(me.s)}</div>
          <div class="xl-mute">每周一结算：名次奖励 ${mineRw.map(r => ITEM_META[r.k].n + '×' + r.a).join(' + ')}（当前名次）· 学灵值 = 最强 3 只学灵战力之和</div></div>
        <button class="btn ${claimed ? 'p' : 'pri'}" data-act="spiritRankClaim"${claimed ? ' disabled' : ''}>${claimed ? '本周已领取' : '领取本周结算'}</button>
      </div>
      <div class="xl-filters"><div class="xl-fgroup"><i>榜单</i>
        <button class="xl-chip${_rankT === 'all' ? ' on' : ''}" data-act="spiritRankTab" data-t="all">总榜</button>
        <button class="xl-chip${_rankT === 'week' ? ' on' : ''}" data-act="spiritRankTab" data-t="week">本周</button></div>
        <div class="xl-grow" style="text-align:right"><span class="xl-mute">第 1 名：学能卡·大 ×1 + 升学推荐信 ×3 ｜ 2–3 名：学能卡·中 ×2 + 升学推荐信 ×1 ｜ 4–10 名：学能卡·小 ×5</span></div></div>
      <div class="xl-rank">${rows}</div>`;
    return headX('学灵榜', `学灵值 = 最强 3 只学灵战力之和 · 每周一刷新`, rightCur()) + wrap('spiritRank', inner, bgOf('spiritRank'));
  }

  /* ============================================================
   * 页面 9：学灵商店
   * ============================================================ */
  function weekKey() { const d = new Date(); const y = d.getFullYear(); const st = new Date(y, 0, 1); const w = Math.ceil(((d - st) / 86400000 + st.getDay() + 1) / 7); return y + '-W' + w; }
  const SHOP = [
    { id: 'ticket', k: 'invokeTicket', a: 1, cost: 150, lim: 20, n: '招新报名表', d: '招新台单抽消耗 1 张' },
    { id: 'stoneC', k: 'stoneC', a: 5, cost: 120, lim: 30, n: '学能卡·小 ×5', d: '每颗 +250 学能' },
    { id: 'stoneR', k: 'stoneR', a: 1, cost: 260, lim: 10, n: '学能卡·中', d: '每颗 +1000 学能' },
    { id: 'stoneL', k: 'stoneL', a: 1, cost: 1200, lim: 3, n: '学能卡·大', d: '每颗 +5000 学能' },
    { id: 'evo', k: 'evoStone', a: 1, cost: 400, lim: 5, n: '升学推荐信', d: '25 / 50 / 75 级升学消耗' },
    { id: 'trans', k: 'transmute', a: 1, cost: 800, lim: 3, n: '跳级申请表', d: 'C / B / A 跳级消耗 3 / 6 / 10' },
    { id: 'transH', k: 'transmuteH', a: 1, cost: 1800, lim: 1, n: '校长推荐信', d: '跳级 100% 必成' },
    { id: 'hourglass', k: 'hourglass', a: 2, cost: 200, lim: 10, n: '课间十分钟 ×2', d: '研学加速 2 小时 / 个' },
    { id: 'paper', k: 'paper', a: 100, cost: 100, lim: 20, n: '宣纸 ×100', d: '工坊制笔材料' },
    { id: 'cloth', k: 'cloth', a: 100, cost: 100, lim: 20, n: '云锦 ×100', d: '工坊制袍材料' },
    { id: 'inkstone', k: 'inkstone', a: 100, cost: 100, lim: 20, n: '砚石 ×100', d: '工坊制砚材料' },
    { id: 'shardB', k: 'spiritShardB', a: 50, cost: 300, lim: 5, n: '学灵碎片·B ×50', d: '100 片可合成 B 级学灵' },
    { id: 'shardA', k: 'spiritShardA', a: 20, cost: 600, lim: 5, n: '学灵碎片·A ×20', d: '200 片可合成 A 级学灵' },
  ];
  function shopBuy(id) {
    const P = sp(); const it = SHOP.find(x => x.id === id); if (!it) return;
    const wk = weekKey();
    if (P.shop.week !== wk) { P.shop.week = wk; P.shop.bought = {}; saveP(P); }
    const used = P.shop.bought[id] || 0;
    if (used >= it.lim) { L3().toast('本周限购已用完（' + it.lim + ' 次）'); return; }
    if (cnt('credit') < it.cost) { L3().toast('学分不足'); return; }
    pay('credit', it.cost, '学灵商店·' + it.n);
    P.shop.bought[id] = used + 1;
    saveP(P);
    gain(it.k, it.a, '学灵商店·' + it.n);
    L3().toast('已购买 ' + it.n);
    rerender();
  }
  function pageShop() {
    const u = L3(); ensureStarter(); const P = sp();
    const wk = weekKey();
    if (P.shop.week !== wk) { P.shop.week = wk; P.shop.bought = {}; saveP(P); }
    const cards = SHOP.map(it => {
      const used = P.shop.bought[it.id] || 0; const leftN = it.lim - used; const can = leftN > 0 && cnt('credit') >= it.cost;
      return `<div class="xl-sh"><b>${itemDot(it.k)} ${it.n}</b><span>${it.d}</span>
        <div class="xl-mute">本周 ${used}/${it.lim}${leftN <= 0 ? ' · 已购完' : ''}</div>
        <div class="cost"><span>${u.ui.money('credit')}${u.fmt(it.cost)}</span></div>
        <button class="btn p sm" data-act="spiritShopBuy" data-id="${it.id}"${can ? '' : ' disabled'}>${leftN <= 0 ? '已售罄' : '购买'}</button></div>`;
    }).join('');
    const cbar = `<div class="xl-cbar">
      <div class="grow"><div class="td" style="font-size:calc(1.3 * var(--u));font-weight:900;color:#ffe4a6">每周一 0 点刷新限购 · ${wk}</div>
        <div class="xl-mute">全部使用「学分」兑换：学分来自聚学斋产出、研学与对局；碎片也可在此兑换后合成学灵</div></div>
      <button class="btn p" data-act="spiritCraftPick">碎片合成</button>
      <span class="xl-cur">${u.ui.money('credit')}<b>${u.fmt(cnt('credit'))}</b><em>学分</em></span>
    </div>`;
    const tw = P.ticketWeek && P.ticketWeek.wk === wk ? P.ticketWeek.n : 0;
    const vbar = `<div class="xl-cbar" style="margin-top:.35cqh">
      <div class="grow"><div class="td" style="font-size:calc(1.25 * var(--u));font-weight:900;color:#ffe4a6">奖学金 → 招新报名表</div>
        <div class="xl-mute">200 奖学金 / 张 · 每周限 5 张（本周已换 ${tw}/5）· 唯一兑换出口</div></div>
      <button class="btn p" data-act="spiritBuyTicket"${tw >= 5 || cnt('voucher') < 200 ? ' disabled' : ''}>兑换 1 张（奖学金 200）</button>
    </div>`;
    const cpbar = `<div class="xl-cbar" style="margin-bottom:.35cqh"><div class="grow"><div class="td" style="font-size:calc(1.25 * var(--u));font-weight:900;color:#ffe4a6">抵价券 · 本赛季循环</div><div class="xl-mute">学灵商店 / 工坊 / 合成消耗学分达 200 次日邮件返券；连续参与返利 ×1.2 / ×1.5 / ×2.0</div></div><button class="btn p" data-act="nav" data-to="coupon">查看抵价券</button></div>`;
    const inner = `${cpbar}${vbar}${cbar}<div class="xl-shop">${cards}</div>`;
    return headX('学灵商店', `每周限购 · ${wk}`, rightCur()) + wrap('spiritShop', inner, bgOf('spiritShop'));
  }

  function addPaidTickets(n) { const P = sp(); P.counters.paidTicket = (P.counters.paidTicket || 0) + n; saveP(P); }
  /* 奖学金 → 招新报名表（200/张 · 每周限 5） */
  function buyTicketWithVoucher() {
    const P = sp(); const wk = weekKey();
    if (!P.ticketWeek || P.ticketWeek.wk !== wk) P.ticketWeek = { wk, n: 0 };
    if (P.ticketWeek.n >= 5) { L3().toast('本周兑换已达上限 5 张，周一 0 点刷新'); return; }
    if (cnt('voucher') < 200) { L3().toast('奖学金不足 200，无法兑换'); return; }
    L3().confirmModal({ title: '兑换招新报名表', okText: '确认兑换',
      rows: [['消耗', '奖学金 ×200'], ['获得', '招新报名表 ×1'], ['本周进度', P.ticketWeek.n + ' / 5 → ' + (P.ticketWeek.n + 1) + ' / 5'], ['说明', '每周一 0 点刷新；奖学金兑换学灵的唯一出口']],
      onOk() {
        const P2 = sp();
        if (!P2.ticketWeek || P2.ticketWeek.wk !== wk) P2.ticketWeek = { wk, n: 0 };
        if (P2.ticketWeek.n >= 5) { L3().toast('本周兑换已达上限 5 张'); return; }
        if (!pay('voucher', 200, '奖学金兑换招新报名表')) { L3().toast('奖学金不足'); return; }
        P2.ticketWeek.n += 1; saveP(P2);
        gain('invokeTicket', 1, '奖学金兑换·招新报名表'); addPaidTickets(1);
        L3().toast('兑换成功：招新报名表 ×1（本周 ' + P2.ticketWeek.n + '/5）');
        L3().closeModal(); rerender();
      } });
  }

  /* ============================================================
   * 页面 10：成长之路
   * ============================================================ */
  function pageGrowth() {
    const u = L3(); ensureStarter(); const P = sp();
    const rows = MS.map(m => {
      const cur = Math.min(m.need, m.cur()); const pct = Math.round(cur / m.need * 100);
      const done = cur >= m.need; const got = !!P.milestones[m.id];
      return `<div class="xl-gr">
        <span class="gico"><svg viewBox="0 0 24 24">${ICON[m.ico] || ICON.orb}</svg></span>
        <span class="gm"><b>${m.n}</b><span class="meta"><span class="rw">${m.rw.map(r => itemDot(r.k) + (ITEM_META[r.k] ? ITEM_META[r.k].n : r.k) + '×' + r.a).join(' ')}</span></span></span>
        <span class="gp"><span class="xl-prog"><i style="width:${pct}%"></i></span><span>${cur}/${m.need}</span></span>
        ${got ? '<span class="got">已领取</span>' : `<button class="btn ${done ? 'pri' : 'p'} sm" data-act="spiritGrowClaim" data-id="${m.id}"${done ? '' : ' disabled'}>${done ? '领取' : '未达成'}</button>`}
      </div>`;
    }).join('');
    const doneN = MS.filter(m => P.milestones[m.id]).length;
    const inner = `<div class="xl-gwrap">
      <div class="xl-cbar"><div class="grow"><div class="td" style="font-size:calc(1.3 * var(--u));font-weight:900;color:#ffe4a6">成长之路 · 已领取 ${doneN} / ${MS.length}</div>
        <div class="xl-mute">奖励直接进入养成：学能卡 / 升学推荐信 / 跳级申请表 / 招新报名表</div></div>
        <span class="xl-cur">${itemDot('stoneC')}<b>${u.fmt(cnt('stoneC'))}</b><em>学能卡</em></span><span class="xl-cur">${itemDot('invokeTicket')}<b>${u.fmt(cnt('invokeTicket'))}</b><em>招新报名表</em></span></div>
      <div class="xl-glist">${rows}</div></div>`;
    return headX('成长之路', `13 条里程碑 · 奖励直接进入养成`, rightCur()) + wrap('spiritGrowth', inner, bgOf('spiritGrowth'));
  }

  /* ============================================================
   * 页面 11：招新台
   * ============================================================ */
  function pageAltar() {
    const u = L3(); ensureStarter(); const P = sp();
    const pity = clamp(P.pity || 0, 0, 100);
    const left = `<div class="xl-panel" style="padding:.55cqh .65cqw">
        <div class="xl-sec" style="margin-bottom:.35cqh"><span>招新台</span><span class="r">十连第 10 抽必出 A 级及以上</span></div>
        <div class="xl-sub">单抽 160 学分（优先消耗 1 张招新报名表）· 十连 1600 学分（优先消耗 10 张）</div>
        <div style="margin-top:.55cqh"><div class="xl-row" style="margin-bottom:.3cqh"><span style="font-size:calc(1.15 * var(--u));font-weight:900;color:#ffe4a6">招新进度 ${pity} / 100</span><span class="xl-mute" style="margin-left:auto">满 100 必得 A 级碎片 ×100</span></div>
          <div class="xl-prog"><i style="width:${pity}%"></i></div></div>
        <div class="xl-mainact" style="margin-top:.6cqh">
          <button class="btn p" data-act="spiritPull" data-n="1">单抽 ×1</button>
          <button class="btn p" data-act="spiritPull" data-n="10">十连 ×10</button>
        </div>
        <div class="xl-acts" style="margin-top:.4cqh"><button class="btn p sm" data-act="spiritProb">概率公示</button></div>
        ${['D','C','B','A','S'].filter(r => cnt('pick' + r) > 0).map(r => `<div class="xl-acts" style="margin-top:.35cqh"><button class="btn p sm" data-act="spiritPickTicket" data-t="${r}">使用${ITEM_META['pick' + r].n} ×${cnt('pick' + r)}</button></div>`).join('')}
        <div class="xl-paper" style="margin-top:.55cqh"><div class="xl-table">
          <div><span>招新报名表</span><b>${cnt('invokeTicket')} 张</b></div>
          <div><span>学分</span><b>${u.fmt(cnt('credit'))}</b></div>
          <div><span>已抽取</span><b>${P.counters.pulls || 0} 次</b></div>
          <div><span>拥有学灵</span><b>${P.owned.length} 只</b></div>
          <div><span>付费来源报名表</span><b>${P.counters.paidTicket || 0} 张</b></div>
          <div><span>付费招新进度</span><b>${P.counters.paidPulls || 0} / 90</b></div>
        </div></div>
      </div>`;
    const right = `<div class="xl-stage">
      <img class="art" src="assets/xl/scene_altar.webp" alt="" onerror="this.src='assets/v11/gacha_light.webp'">
      <div class="cap"><div class="xl-grow"><div class="xl-mute">招新台 · 学分 / 招新报名表抽取</div><div class="xl-big-num">${pity}<small>/ 100 招新进度</small></div></div>
        <button class="btn pri" data-act="spiritPull" data-n="10">十连招新</button></div></div>`;
    const inner = `<div class="xl-scene"><div class="xl-left-col">${left}</div><div class="xl-right-col">${right}</div></div>`;
    return headX('招新台', `100% 学灵抽取 · 纯单机无真实支付`, `<span class="bal">${itemDot('invokeTicket')}<b>${u.fmt(cnt('invokeTicket'))}</b></span><span class="bal">${u.ui.money('credit')}<b>${u.fmt(cnt('credit'))}</b></span>`) + wrap('spiritAltar', inner, bgOf('spiritAltar'));
  }

  /* ---------- 弹窗：更多操作 ---------- */
  function moreMenu(uid) {
    const P = sp(); const o = ownByUid(P, uid); if (!o) return;
    const c = byId(o.id);
    L3().modal(`<div class="c mc"><div class="mh"><h3>更多操作 · ${esc(c.name)}</h3><button class="x" data-act="close" aria-label="关闭">✕</button></div>
      <div class="mrows">
        <div class="mr"><span>大厅展示</span><b>${P.showcase === o.uid ? '当前展示中' : '未展示'}</b></div>
        <div class="mr"><span>聚学斋</span><b>${o.out ? '已入驻' : '未入驻'}</b></div>
        <div class="mr"><span>形态 / 品质</span><b>${ADV_NAME[o.adv]} · ${QN[qualityOf(o) - 1]}</b></div>
      </div>
      <div class="mact" style="flex-wrap:wrap">
        <button class="btn p" data-act="spiritShow" data-i="${o.uid}"${P.showcase === o.uid ? ' disabled' : ''}>设为大厅展示</button>
        <button class="btn p" data-act="spiritOut" data-i="${o.uid}">${o.out ? '撤出聚学斋' : '入驻聚学斋'}</button>
        <button class="btn p" data-act="spiritAdv" data-i="${o.uid}">${(o.rating === 'A' || o.rating === 'S') ? '形态进阶（组队）' : '形态进阶（需 A/S）'}</button>
        <button class="btn dgr" data-act="spiritFinish" data-i="${o.uid}">转学学灵</button>
      </div></div>`);
  }

  /* ---------- 重绘 ---------- */
  const SP_PAGES = ['spirits', 'spiritDetail', 'spiritJu', 'spiritHome', 'spiritForge', 'spiritStudy', 'spiritCodex', 'spiritRank', 'spiritShop', 'spiritGrowth', 'spiritAltar'];
  function rerender() { const r = L3().route(); if (SP_PAGES.includes(r)) { bgmOn(r); L3().rerenderTop(); } }
  function reboot() { L3().rerenderTop(); }

  /* ---------- 事件 ---------- */
  function rollOneAffix(k, q) {
    const arr = rollAffix(k, q);
    if (arr.length) return arr[0];
    const pool = AFFIX_POOL[k]; const def = AFFIX_Q[0];
    return { id: pool[Math.floor(Math.random() * pool.length)], v: Math.floor(def.a + Math.random() * (def.b - def.a + 1)), q: 1 };
  }
  function refineAffix(itemUid, ai) {
    const P = sp(); const inv = P.forge.inv;
    const it = inv.find(x => x.uid === +itemUid);
    if (!it || !it.affix || !it.affix[ai]) return;
    if (it.wornBy) { L3().toast('穿戴中的装备不可重铸，请先卸下'); return; }
    const food = inv.filter(x => x.uid !== it.uid && x.q === it.q && !x.wornBy).sort((a, b) => (a.q - b.q) || (a.uid - b.uid));
    if (food.length < 2) { L3().toast(`需要 2 件同品质（${QN[it.q - 1]}）未穿戴装备作为重铸材料`); return; }
    const oldA = it.affix[ai];
    const eat = food.slice(0, 2);
    P.forge.inv = inv.filter(x => !eat.includes(x));
    const nu = rollOneAffix(it.k, it.q);
    it.affix[ai] = nu;
    saveP(P);
    L3().toast(`重铸完成：${AFFIX[oldA.id].n} ${oldA.v}% → ${AFFIX[nu.id].n} ${nu.v}%（消耗 2 件同品质装备）`);
    rerender();
  }

  function act(a, el, e) {
    const u = L3();
    const ds = el && el.dataset ? el.dataset : {};
    switch (a) {
      case 'spiritOpen': ensureStarter(); u.closeAll(); setTimeout(() => u.nav('spirits', {}), 20); break;
      case 'spiritGo': { const to = ds.to || 'spirits'; if (to === u.route()) break; if (u.replace) u.replace(to, {}); else u.push(to, {}); break; }
      case 'spiritAltar': u.push('spiritAltar', {}); break;
      case 'spiritFilter': _f[ds.g || 'r'] = ds.f; refreshSpiritList(); break;
      case 'spiritCard': { const uid = +ds.uid || 0; if (u.route() === 'spiritDetail' && u.replace) u.replace('spiritDetail', { uid }); else u.push('spiritDetail', { uid }); break; }
      case 'spiritPick': {
        const uid = +ds.i || 0;
        if (u.route() === 'spiritDetail' && u.replace) { _d = { uid, q: 0 }; u.replace('spiritDetail', { uid }); }
        else u.push('spiritDetail', { uid });
        break;
      }
      case 'spiritOpenDetail': { const uid = +ds.i || 0; u.closeModal(); u.push('spiritDetail', { uid }); break; }
      case 'spiritQPrev': { const uid = +ds.i; const qv = +ds.q; _d = { uid, q: (qv === qualityOf(ownByUid(sp(), uid) || { quality: 0 })) ? 0 : qv }; rerender(); break; }
      case 'spiritRosterF': _rosterR = ds.r || 'ALL'; rerender(); break;
      case 'spiritEat': eatStone(+ds.i, ds.k); break;
      case 'spiritLevelUp': levelUpOnce(+ds.i); break;
      case 'spiritEvo': evolve(+ds.i); break;
      case 'spiritRebirth': rebirth(+ds.i); break;
      case 'spiritRebirthGo': rebirthGo(+ds.i, ds.m || 'n'); break;
      case 'spiritAdv': u.closeModal(); adv(+ds.i); break;
      case 'spiritAdvPick': advPick(+ds.i, +ds.s); break;
      case 'spiritAdvGo': advGo(+ds.i, +ds.s); break;
      case 'spiritUndoAdv': undoAdv(); break;
      case 'spiritFinish': finish(+ds.i); break;
      case 'spiritShow': showcase(+ds.i); break;
      case 'spiritOut': toggleOut(+ds.i); break;
      case 'spiritMore': moreMenu(+ds.i); break;
      case 'spiritCollect': collectJu(); break;
      case 'spiritHomeCollectAll': homeCollectAll(); break;
      case 'spiritHomeAssign': homePick(ds.l); break;
      case 'spiritHomePick': homeAssign(ds.l, ds.i === '0' ? 0 : +ds.i); break;
      case 'spiritVibeAdd': vibeAdd(); break;
      case 'spiritExpedPick': expedPick(+ds.h); break;
      case 'spiritExpedQuick': u.closeModal(); expedQuick(+ds.i); break;
      case 'spiritExpedGo': { u.closeModal(); expedStart(+ds.i, +ds.h); break; }
      case 'spiritExpedClaim': expedClaim(+ds.v); break;
      case 'spiritForgeTab': _ftab = ds.t || 'room'; rerender(); break;
      case 'spiritRefine': refineAffix(ds.v, +ds.a || 0); break;
      case 'spiritForgeType': _ftype = ds.t || 'pen'; rerender(); break;
      case 'spiritForgeN': {
        const f = furnaceOf(sp().forge.prof); const cost = FURNACE[f].cost;
        const mx = Math.max(1, Math.floor(cnt((EQ_TYPES.find(x => x.k === _ftype) || EQ_TYPES[0]).mat) / cost));
        if (ds.op === '-') _fn = Math.max(1, (_fn || 1) - 1);
        else if (ds.op === '+') _fn = Math.min(99, (_fn || 1) + 1);
        else _fn = mx;
        rerender();
        break;
      }
      case 'spiritForge': forgeBatch(_ftype, clamp(_fn || 1, 1, 99)); break;
      case 'spiritBagFilter': _ffilter[ds.g] = ds.f; rerender(); break;
      case 'spiritBreak': breakItem(+ds.v); break;
      case 'spiritWearPick':
        if (ds.v !== undefined) { if (+ds.v === 0) wearItem(+ds.i, ds.s, 0); else wearItem(+ds.i, ds.s, ds.v); }
        else wearPick(+ds.i, ds.s);
        break;
      case 'spiritStudyStart': studyStart(+ds.h); break;
      case 'spiritStudyClaim': studyClaim(+ds.v); break;
      case 'spiritStudyAccel': studyAccel(+ds.v); break;
      case 'spiritPull': pull(+ds.n || 1); break;
      case 'spiritProb': probModal(); break;
      case 'spiritCraftChoose': craftChoose(ds.t, ds.id); break;
      case 'spiritCraftPick': craftPickModal(ds.t); break;
      case 'spiritPickTicket': pickTicketModal(ds.t || 'C'); break;
      case 'spiritBuyTicket': buyTicketWithVoucher(); break;
      case 'spiritTicketChoose': ticketChoose(ds.t, ds.id); break;
      case 'spiritShopBuy': shopBuy(ds.id); break;
      case 'spiritGrowClaim': msClaim(ds.id); break;
      case 'spiritVoice': {
        const o = ownByUid(sp(), ds.i); if (!o) break; const c = byId(o.id); const s = +ds.s || 0;
        const line = (c.lines && c.lines[s]) || (c.sk[s] && c.sk[s].n) || c.name;
        L3().toast('「' + line + '」');
        try { if (window.CCSfx) { window.CCSfx.say(line, 'spirit', 'sp_' + c.id + '_' + (s + 1)); fxShow('skill', { text: c.sk[s] && c.sk[s].n ? c.sk[s].n : c.name, ms: 950 }); } } catch (e) {}
        break;
      }
      case 'spiritRankTab': _rankT = ds.t || 'all'; rerender(); break;
      case 'spiritRankClaim': rankClaim(); break;
      case 'spiritCodex': codexModal(ds.id); break;
      case 'spiritBioToggle': _arcOpen = !_arcOpen; rerender(); break;
      case 'spiritCxFilter': _cxF[ds.g || 'r'] = ds.f; refreshCodex(); break;
      case 'spiritCollectCx': {
        const P = sp(); const n = +ds.n;
        if (P.collect['c' + n]) break;
        P.collect['c' + n] = now(); saveP(P);
        const rw = collectReward(n); rw.forEach(r => gain(r.k, r.a, '图鉴收集奖励·' + n + '只'));
        L3().toast('已领取 ' + n + ' 只收集奖励：' + rw.map(r => ITEM_META[r.k].n + '×' + r.a).join('、'));
        try { if (window.CCSfx) window.CCSfx.sys('sys_codex', '图鉴新增一位学灵。'); } catch (e) {}
        rerender();
        break;
      }
      default: break;
    }
  }

  /* ---------- U-14 图鉴长按 500ms 试听主台词 ---------- */
  let _lpTimer = null, _lpHit = false;
  document.addEventListener('pointerdown', (e) => {
    const el = e.target && e.target.closest ? e.target.closest('.xl-codex .xl-cx') : null;
    if (!el) return;
    _lpHit = false;
    if (_lpTimer) clearTimeout(_lpTimer);
    _lpTimer = setTimeout(() => {
      _lpTimer = null; _lpHit = true;
      const c = C.find(x => x.id === el.dataset.id); if (!c) return;
      const line = (c.lines && c.lines[0]) || c.name;
      try { if (window.CCSfx) { window.CCSfx.say(line, 'spirit', 'sp_' + c.id + '_1'); fxShow('skill', { text: c.name, ms: 950 }); } } catch (_) {}
      L3().toast('试听「' + line + '」');
    }, 500);
  }, true);
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => document.addEventListener(ev, () => { if (_lpTimer) { clearTimeout(_lpTimer); _lpTimer = null; } }, true));
  document.addEventListener('click', (e) => { if (_lpHit) { _lpHit = false; e.preventDefault(); e.stopPropagation(); } }, true);

  /* ---------- 导出 ---------- */
  window.CC.spirit = {
    page(name, p) {
      switch (name) {
        case 'spiritDetail': return pageDetail(p);
        case 'spiritJu': return pageJu();
        case 'spiritHome': return pageHome();
        case 'spiritForge': return pageForge();
        case 'spiritStudy': return pageStudy();
        case 'spiritCodex': return pageCodex();
        case 'spiritRank': return pageRank();
        case 'spiritShop': return pageShop();
        case 'spiritGrowth': return pageGrowth();
        case 'spiritAltar': return pageAltar();
        default: return pageList();
      }
    },
    act, render: rerender, _f,
    onBattle(win) {
      if (!win) return;
      ensureStarter();
      gain('credit', 120, 'PVE 对局胜利');
      gain('stoneC', 1, 'PVE 对局胜利');
    },
    ownedCount: () => sp().owned.length,
    assertPool, isLimited, sceneOf, auditSceneDist, auditAll, C_LIMIT, C,
    addPaidTickets,
    giveSpirit(id) {
      const P = sp(); const c = byId(id); if (!c) return null;
      if (P.owned.some(o => o.id === c.id)) { gain('spiritShardA', 50, '重复学灵转化·' + c.name); saveP(P); return { c, dup: true }; }
      P.uidSeq += 1;
      P.owned.push({ uid: P.uidSeq, id: c.id, lv: 1, exp: 0, rating: c.r, quality: c.q, adv: 'none', out: true, at: now(), eq: { pen: null, robe: null, inkstone: null } });
      if (!P.showcase) P.showcase = P.uidSeq;
      saveP(P);
      try { L3().toast('获得 ' + RN[c.r] + '学灵「' + c.name + '」'); } catch (e) {}
      return { c, fresh: true };
    },
    showcase() {
      ensureStarter();
      const P = sp(); const o = ownByUid(P, P.showcase) || P.owned[0];
      if (!o) return null;
      const c = byId(o.id);
      return { uid: o.uid, name: c.name, img: c.big || c.img, small: c.img, rating: o.rating, lv: o.lv, cap: maxLvOf(o), adv: o.adv, quality: qualityOf(o), qname: QN[qualityOf(o) - 1] };
    },
    battleBonus() {
      const P = sp(); const out = P.owned.filter(o => o.out !== false);
      let atk = 0, def = 0, draw = 0; const affix = {};
      out.forEach(o => {
        const t = skillTier(o); const p = probOf(o) / 100;
        atk += (t + 1) * 2 * p * 2; def += (t + 1) * 1.5 * p; draw += t * 0.5 * p;
        ['pen', 'robe'].forEach(k => {
          const it = eqItemOf(o, k); if (!it) return;
          const b = it.base || {}; const times = b.times || 1;
          atk += (b.atk || 0) * times * 0.8; def += (b.def || 0) * times * 0.8;
          (it.affix || []).forEach(a => { if (!AFFIX[a.id]) return; affix[a.id] = (affix[a.id] || 0) + a.v; });
        });
      });
      return { atk: Math.round(atk), def: Math.round(def), draw: Math.round(draw * 10) / 10, affix };
    },
  };
  window.__XL_REWARDS__ = { showRewards };
})();
