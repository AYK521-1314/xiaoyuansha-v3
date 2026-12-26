// 校园杀 · 29 学伴原创本领全量（S4）
// 位置：extension/校园杀/skills_roster.js
// 铁律：
//   1) 只放在 extension/校园杀/ 下；不改本体 / 十周年UI 源码，不写布局坐标。
//   2) 29 位学伴全部替换为 cc_ 前缀的原创本领，禁 inherit 任何三国技能。
//   3) 每个本领的 in-game 描述与本文件实现逐条对应（SKILL_NAMES / SKILL_DESCS）。
// 牌名对照（校园化显示）：点=杀 sha ｜ 到=闪 shan ｜ 补=桃 tao ｜ 妙计=锦囊
//   抽走笔记=顺手牵羊 shunshou ｜ 顺走文具=过河拆桥 guohe ｜ 学业对决=决斗 juedou
//   沉迷游戏=乐不思蜀 lebu ｜ 课间喧哗=南蛮入侵 nanman ｜ 举手反驳=无懈可击 wuxie
// 花色：暖色 = ♥ / ♦（red）｜ 冷色 = ♠ / ♣（black）

import { lib, game, get } from "noname";

const isRed = (c) => get.color(c) === "red";
const isBlack = (c) => get.color(c) === "black";

/** 转化类本领工厂：把满足条件的牌当作 viewAs 牌使用 / 打出 */
function conv({ to, card, position = "h", prompt, respond = true, tag }) {
  return {
    audio: 2,
    enable: respond ? ["chooseToUse", "chooseToRespond"] : ["chooseToUse"],
    filterCard: card,
    viewAs: { name: to },
    position,
    prompt,
    check() {
      return 1;
    },
    viewAsFilter(player) {
      return player.getCards("hs").some((c) => card(c, player));
    },
    ai: {
      order() {
        return get.order({ name: to }) + 0.1;
      },
      useful: -1,
      value: -1,
      skillTagFilter(player) {
        return player.getCards("hs").some((c) => card(c, player));
      },
      ...(tag === "sha" ? { respondSha: true } : tag === "shan" ? { respondShan: true } : tag === "tao" ? { respondTao: true } : {}),
    },
  };
}

const SKILLS_ROSTER = {
  /* 1 · 秦越 武道社长 — 以武会友：暖色牌当【点】使用或打出 */
  cc_yiwuhuiyou: conv({ to: "sha", card: (c) => isRed(c), position: "hs", prompt: "以武会友：将一张暖色牌当【点】使用或打出", tag: "sha" }),

  /* 3 · 林亦然 学生会长 — 临时动议：点↔到互转 */
  cc_linshidongyi: {
    audio: 2,
    group: ["cc_linshidongyi_sha", "cc_linshidongyi_shan"],
  },
  cc_linshidongyi_sha: {
    ...conv({ to: "sha", card: (c) => get.name(c) === "shan", position: "hs", prompt: "临时动议：将【到】当【点】使用或打出", tag: "sha" }),
    sourceSkill: "cc_linshidongyi",
  },
  cc_linshidongyi_shan: {
    ...conv({ to: "shan", card: (c) => get.name(c) === "sha", position: "hs", prompt: "临时动议：将【点】当【到】使用或打出", tag: "shan" }),
    sourceSkill: "cc_linshidongyi",
  },

  /* 4 · 骆时行 田径队长 — 耐力分配（距离-1）+ 冲刺配速（裁定暖色即不可到） */
  cc_nailifenpei: {
    mod: {
      globalFrom(from, to, distance) {
        return distance - 1;
      },
    },
    ai: { distance: { globalFrom: -1 } },
  },
  cc_chongcipeisu: {
    audio: 2,
    trigger: { player: "useCardToPlayered" },
    logTarget: "target",
    filter(event, player) {
      if (!event.card || event.card.name !== "sha") return false;
      const parent = event.getParent();
      if (parent && parent.directHit && parent.directHit.includes(event.target)) return false;
      return true;
    },
    check(event, player) {
      return get.attitude(player, event.target) < 0;
    },
    async content(event, trigger, player) {
      const res = await player.judge(function (card) {
        return isRed(card) ? 1 : -1;
      }).forResult();
      if (res && res.bool) {
        const parent = trigger.getParent();
        if (parent && parent.directHit && !parent.directHit.includes(trigger.target)) parent.directHit.push(trigger.target);
        try {
          game.logv(player, "冲刺配速：裁定为暖色，此【点】不可被【到】");
        } catch (e) {}
      }
    },
    ai: { directHit_ai: true },
  },

  /* 6 · 苏正仁 校长 — 笃诚（受伤获得伤害牌）+ 自强（手牌当到） */
  cc_ducheng: {
    audio: 2,
    trigger: { player: "damageEnd" },
    async content(event, trigger, player) {
      if (get.itemtype(trigger.cards) === "cards" && get.position(trigger.cards[0], true) === "o") {
        await player.gain(trigger.cards, "gain2");
      }
    },
    ai: { maixie: true, maixie_hp: true },
  },
  cc_ziqiang: conv({ to: "shan", card: (c) => get.name(c) !== "shan" && get.position(c) === "h", position: "h", prompt: "自强：将一张手牌当【到】使用或打出", tag: "shan" }),

  /* 7 · 陈铁面 教导主任 — 慎思（受伤拿来源一张牌）+ 威仪（弃1手牌获得裁定牌） */
  cc_shensi: {
    audio: 2,
    trigger: { player: "damageEnd" },
    filter(event, player) {
      return event.source && event.source !== player && event.source.countCards("he") > 0;
    },
    async content(event, trigger, player) {
      await player.gainPlayerCard(trigger.source, "he", true);
    },
  },
  cc_weiyi: {
    audio: 2,
    trigger: { global: "judgeEnd" },
    filter(event, player) {
      return !!event.card && player.countCards("h") > 0;
    },
    async content(event, trigger, player) {
      const r = await player
        .chooseToDiscard({ prompt: "威仪：弃置一张手牌，然后获得此裁定牌", position: "h", forced: true })
        .forResult();
      if (r && r.bool) {
        try {
          await player.gain(trigger.card, "gain2");
        } catch (e) {}
      }
    },
  },

  /* 8 · 夏知远 体育委员 — 奋进（受伤裁定：非♥来源弃2手牌，否则受1伤） */
  cc_fenjin: {
    audio: 2,
    trigger: { player: "damageEnd" },
    filter(event, player) {
      return event.source && event.source !== player;
    },
    async content(event, trigger, player) {
      const source = trigger.source;
      const res = await player.judge(function (card) {
        return get.suit(card) === "heart" ? -1 : 1;
      }).forResult();
      if (!res || !res.bool || !source || source.isDead && source.isDead()) return;
      if (source.countCards("h") >= 2) {
        await source
          .chooseToDiscard({ prompt: "奋进：弃置两张手牌，否则受到1点伤害", position: "h", selectCard: 2, forced: true })
          .forResult();
      } else {
        await source.damage(1, player);
      }
    },
  },

  /* 2b · 郝子昂 篮球社长 — 运球突破：出牌阶段使用【点】无次数限制（配合快攻上篮） */
  cc_yunqiu: {
    mod: {
      cardUsable(card, player, num) {
        if (card.name === "sha") return Infinity;
      },
    },
    ai: { unequip: true },
  },

  /* 9 · 张予行 疾风队长 — 果敢（摸牌阶段改为获得对手一张手牌） */
  cc_guogan: {
    audio: 2,
    trigger: { player: "phaseDrawBegin2" },
    filter(event, player) {
      return !event.numFixed && game.hasPlayer((p) => p !== player && p.countCards("h") > 0);
    },
    async content(event, trigger, player) {
      trigger.num = 0;
      const targets = game.filterPlayer((p) => p !== player && p.countCards("h") > 0);
      for (const t of targets.slice(0, 2)) {
        try {
          await player.gainPlayerCard(t, "h", true);
        } catch (e) {}
      }
    },
  },

  /* 10 · 许一诺 纪律委员 — 博学（少摸1张，本回合点/对决伤害+1） */
  cc_boxue: {
    audio: 2,
    trigger: { player: "phaseDrawBegin2" },
    filter(event, player) {
      return !event.numFixed && event.num > 0;
    },
    async content(event, trigger, player) {
      trigger.num -= 1;
      player.addTempSkill("cc_boxue_buff", "phaseEnd");
    },
  },
  cc_boxue_buff: {
    charlotte: true,
    popup: false,
    silent: true,
    trigger: { source: "damageBegin1" },
    forced: true,
    filter(event, player) {
      return !!event.card && (event.card.name === "sha" || event.card.name === "juedou");
    },
    async content(event, trigger, player) {
      trigger.num += 1;
      try {
        player.removeSkill("cc_boxue_buff");
      } catch (e) {}
    },
  },

  /* 11 · 郭思远 谋略学神 — 审问（获得自己的裁定牌）+ 明理（受伤后摸1张） */
  cc_shenwen: {
    audio: 2,
    trigger: { player: "judgeEnd" },
    filter(event, player) {
      return !!event.card;
    },
    async content(event, trigger, player) {
      try {
        await player.gain(trigger.card, "gain2");
      } catch (e) {}
    },
  },
  cc_mingli: {
    audio: 2,
    trigger: { player: "damageEnd" },
    filter(event, player) {
      return event.num > 0;
    },
    async content(event, trigger, player) {
      await player.draw(1);
    },
  },

  /* 12 · 孙予怀 学生会顾问 — 义举（弃任意张摸等量）+ 笃行（补回复+1） */
  cc_yiju: {
    audio: 2,
    enable: "phaseUse",
    usable: 1,
    position: "he",
    filterCard: true,
    selectCard: [1, Infinity],
    allowChooseAll: true,
    prompt: "义举：弃置任意张牌，然后摸等量的牌",
    filter(event, player) {
      return player.countCards("he") > 0;
    },
    check(card) {
      return 6 - get.value(card);
    },
    async content(event, trigger, player) {
      await player.draw(event.cards.length);
    },
    ai: { order: 1, result: { player: 1 }, threaten: 1.5 },
  },
  cc_duxing: {
    audio: 2,
    trigger: { player: "recoverBegin" },
    forced: true,
    filter(event, player) {
      if (player.hasSkill("cc_duxing_lock") || event.num <= 0) return false;
      const p = event.getParent();
      const card = p && p.card;
      return !!card && card.name === "tao" && event.player === player;
    },
    async content(event, trigger, player) {
      trigger.num += 1;
      player.addTempSkill("cc_duxing_lock", "phaseEnd");
    },
  },
  cc_duxing_lock: { charlotte: true, popup: false, silent: true },

  /* 13 · 甘行舟 游侠校草 — 疾行（冷色牌当【抽走笔记】使用） */
  cc_jixing: conv({ to: "shunshou", card: (c) => isBlack(c), position: "h", prompt: "疾行：将一张冷色牌当【抽走笔记】使用", respond: false }),

  /* 14 · 吕知书 图书委员 — 辩才（未出点则跳过弃牌阶段） */
  cc_biancai: {
    audio: 2,
    trigger: { player: "phaseDiscardBegin" },
    filter(event, player) {
      const used = player.getHistory("useCard").filter((evt) => evt.card && evt.card.name === "sha").length;
      const resp = player.getHistory("respond").filter((evt) => evt.card && evt.card.name === "sha").length;
      return used === 0 && resp === 0;
    },
    async content(event, trigger, player) {
      trigger.cancel();
      try {
        game.logv(player, "辩才：本回合未使用或打出【点】，跳过弃牌阶段");
      } catch (e) {}
    },
  },

  /* 15 · 黄知味 后勤主任 — 后厨出力（失去1精力摸2张，限一次） */
  cc_houchu: {
    audio: 2,
    enable: "phaseUse",
    usable: 1,
    filter(event, player) {
      return player.hp > 1;
    },
    prompt: "后厨出力：失去1点精力，然后摸两张牌",
    async content(event, trigger, player) {
      await player.loseHp(1);
      await player.draw(2);
    },
    ai: { order: 2, result: { player: 1 } },
  },

  /* 16 · 华清和 校医 — 协作（弃1手牌令一名角色回复1）+ 笃诚（暖色牌当补） */
  cc_xiezuo: {
    audio: 2,
    enable: "phaseUse",
    usable: 1,
    filter(event, player) {
      return player.countCards("h") > 0 && game.hasPlayer((p) => p.hp < p.maxHp);
    },
    prompt: "协作：弃置一张手牌，令一名已受伤的同学回复1点精力",
    async content(event, trigger, player) {
      const t = await player
        .chooseTarget({
          prompt: "协作：选择一名已受伤的同学回复1点精力",
          filterTarget: (c, p, target) => target.hp < target.maxHp,
          ai(target) {
            return get.attitude(player, target);
          },
        })
        .forResult();
      if (!t || !t.bool || !t.targets || !t.targets.length) return;
      const r = await player.chooseToDiscard({ prompt: "协作：弃置一张手牌作为诊费", position: "h", forced: true }).forResult();
      if (r && r.bool) await t.targets[0].recover(1);
    },
    ai: { order: 4, result: { player: 1 } },
  },
  cc_ducheng_tao: conv({ to: "tao", card: (c) => isRed(c), position: "hs", prompt: "笃诚：将一张暖色牌当【补】使用或打出", tag: "tao" }),

  /* 17 · 甄若溪 文学社长 — 力行（反复裁定，冷色获得并继续）+ 卓越（冷色手牌当到） */
  cc_lixing: {
    audio: 2,
    trigger: { player: "phaseBegin" },
    async content(event, trigger, player) {
      for (let i = 0; i < 20; i++) {
        const res = await player.judge(function (card) {
          return isBlack(card) ? 1 : -1;
        }).forResult();
        if (res && res.bool) {
          try {
            await player.gain(res.card, "gain2");
          } catch (e) {}
          continue;
        }
        break;
      }
    },
  },
  cc_zhuoyue: conv({ to: "shan", card: (c) => isBlack(c) && get.position(c) === "h", position: "h", prompt: "卓越：将一张冷色手牌当【到】使用或打出", tag: "shan" }),

  /* 18 · 沈知遥 学习委员 — 晨读发言（S1）+ 静心自习（无手牌不可被点/对决） */
  cc_jingxin: {
    mod: {
      targetEnabled(card, player, target) {
        if (target.hasSkill("cc_jingxin") && target.countCards("h") === 0 && (card.name === "sha" || card.name === "juedou")) {
          return false;
        }
      },
    },
    ai: { noh: true },
  },

  /* 19 · 黄思齐 科技社长 — 栋梁（用妙计摸1张）+ 坚韧（妙计无距离限制） */
  cc_dongliang: {
    audio: 2,
    trigger: { player: "useCard" },
    filter(event, player) {
      return !!event.card && get.type(event.card) === "trick";
    },
    async content(event, trigger, player) {
      await player.draw(1);
    },
  },
  cc_jianren: {
    mod: {
      targetInRange(card, player, target) {
        if (get.type(card) === "trick") return true;
      },
      playerEnabled(card, player, target) {
        if (get.type(card) === "trick" && player === target) return true;
      },
    },
  },

  /* 20 · 周予安 音乐社长 — 合唱排练（摸牌多摸1张）+ 声部校准（猜花色拿牌） */
  cc_hechang: {
    audio: 2,
    trigger: { player: "phaseDrawBegin2" },
    forced: true,
    filter(event, player) {
      return !event.numFixed;
    },
    async content(event, trigger, player) {
      trigger.num += 1;
    },
  },
  cc_shengbu: {
    audio: 2,
    enable: "phaseUse",
    usable: 1,
    filter(event, player) {
      return player.countCards("h") > 0 && game.hasPlayer((p) => p !== player);
    },
    prompt: "声部校准：令一名同学选一种花色，然后获得你的一张手牌；猜错则你对其造成1点伤害",
    async content(event, trigger, player) {
      const t = await player
        .chooseTarget({
          prompt: "声部校准：选择一名其他同学",
          filterTarget: (c, p, target) => target !== player,
          ai(target) {
            return -get.attitude(player, target);
          },
        })
        .forResult();
      if (!t || !t.bool || !t.targets || !t.targets.length) return;
      const target = t.targets[0];
      const suits = ["♥", "♦", "♠", "♣"];
      const r = await target
        .chooseControl(suits)
        .set("prompt", "声部校准：选择一种花色")
        .set("ai", () => suits[0])
        .forResult();
      const guess = r && r.control;
      const pick = await player.chooseCard({ prompt: "声部校准：选择一张手牌交给对方", filterCard: () => true }).forResult();
      if (!pick || !pick.bool || !pick.cards || !pick.cards.length) return;
      const card = pick.cards[0];
      const map = { "♥": "heart", "♦": "diamond", "♠": "spade", "♣": "club" };
      await target.gain(card, "gain2");
      if (guess && map[guess] && card.suit !== map[guess]) {
        await player.damage(target, 1);
      }
    },
    ai: { order: 3, result: { player: 1 } },
  },

  /* 21 · 陆知行 辩论队长 — 辩论定式（免疫抽走笔记/沉迷游戏）+ 传承（失去最后手牌摸1张） */
  cc_bianlun: {
    mod: {
      targetEnabled(card, player, target) {
        if (target.hasSkill("cc_bianlun") && (card.name === "shunshou" || card.name === "lebu")) return false;
      },
    },
  },
  cc_chuancheng: {
    audio: 2,
    trigger: {
      player: "loseAfter",
      global: ["equipAfter", "addJudgeAfter", "gainAfter", "loseAsyncAfter", "addToExpansionAfter"],
    },
    frequent: true,
    filter(event, player) {
      if (player.hasCards("h")) return false;
      const evt = event.getl && event.getl(player);
      return !!evt && evt.player === player && evt.hs && evt.hs.length > 0;
    },
    async content(event, trigger, player) {
      await player.draw(1);
    },
    ai: { threaten: 0.8 },
  },

  /* 22 · 乔予晴 文艺社长 — 翘楚（♦牌当沉迷游戏）+ 传承（弃1手牌令点对自己无效） */
  cc_qiaochu: conv({ to: "lebu", card: (c) => c.suit === "diamond", position: "h", prompt: "翘楚：将一张♦牌当【沉迷游戏】使用", respond: false }),
  cc_chuancheng_daqiao: {
    audio: 2,
    trigger: { target: "useCardToTargeted" },
    filter(event, player) {
      return !!event.card && event.card.name === "sha" && event.player !== player && player.countCards("h") > 0;
    },
    async content(event, trigger, player) {
      const r = await player.chooseCard({ prompt: "传承：弃置一张手牌，令此【点】对你无效", filterCard: () => true }).forResult();
      if (!r || !r.bool || !r.cards || !r.cards.length) return;
      await player.discard(r.cards);
      const parent = trigger.getParent();
      if (parent && parent.excluded) parent.excluded.add(player);
    },
  },

  /* 23 · 孙知夏 辩论副队 — 惠心（失去器材区牌摸2张）+ 守护（弃2手牌与受伤者各回复1） */
  cc_huixin: {
    audio: 2,
    trigger: {
      player: "loseAfter",
      global: ["equipAfter", "addJudgeAfter", "gainAfter", "loseAsyncAfter", "addToExpansionAfter"],
    },
    filter(event, player) {
      const evt = event.getl && event.getl(player);
      return !!evt && evt.player === player && evt.es && evt.es.length > 0;
    },
    async content(event, trigger, player) {
      await player.draw(2);
    },
  },
  cc_shouhu: {
    audio: 2,
    enable: "phaseUse",
    usable: 1,
    filter(event, player) {
      return player.countCards("h") >= 2 && game.hasPlayer((p) => p.hp < p.maxHp);
    },
    prompt: "守护：弃置两张手牌，令一名已受伤的同学与你各回复1点精力",
    async content(event, trigger, player) {
      const t = await player
        .chooseTarget({
          prompt: "守护：选择一名已受伤的同学",
          filterTarget: (c, p, target) => target.hp < target.maxHp,
          ai(target) {
            return get.attitude(player, target);
          },
        })
        .forResult();
      if (!t || !t.bool || !t.targets || !t.targets.length) return;
      const dd = await player
        .chooseToDiscard({ prompt: "守护：弃置两张手牌", position: "h", selectCard: 2, forced: true })
        .forResult();
      if (!dd || !dd.bool) return;
      if (t.targets[0].hp < t.targets[0].maxHp) await t.targets[0].recover(1);
      if (player.hp < player.maxHp) await player.recover(1);
    },
    ai: { order: 4, result: { player: 1 } },
  },

  /* 24 · 吕子谦 无双校霸 — 笃诚（点需两张到才能抵消） */
  cc_ducheng_lvbu: {
    audio: 2,
    trigger: { player: "useCardToPlayered" },
    logTarget: "target",
    filter(event, player) {
      if (!event.card || event.card.name !== "sha") return false;
      const parent = event.getParent();
      if (parent && parent.directHit && parent.directHit.includes(event.target)) return false;
      return true;
    },
    async content(event, trigger, player) {
      const parent = trigger.getParent();
      const id = trigger.target.playerid;
      if (parent && parent.customArgs && id != null) {
        if (!parent.customArgs[id]) parent.customArgs[id] = {};
        if (typeof parent.customArgs[id].shanRequired === "number") parent.customArgs[id].shanRequired = Math.max(2, parent.customArgs[id].shanRequired + 1);
        else parent.customArgs[id].shanRequired = 2;
      }
    },
    ai: { directHit_ai: true },
  },

  /* 25 · 任思瑶 文艺委员 — 辩才（弃1牌视为对对手用学业对决）+ 菁英（结束阶段摸1张） */
  cc_biancai_diao: {
    audio: 2,
    enable: "phaseUse",
    usable: 1,
    filter(event, player) {
      return player.countCards("h") > 0 && game.hasPlayer((p) => p !== player);
    },
    prompt: "辩才：弃置一张手牌，视为对一名其他同学使用【学业对决】",
    async content(event, trigger, player) {
      const t = await player
        .chooseTarget({
          prompt: "辩才：选择【学业对决】的目标",
          filterTarget: (c, p, target) => target !== player,
          ai(target) {
            return -get.attitude(player, target);
          },
        })
        .forResult();
      if (!t || !t.bool || !t.targets || !t.targets.length) return;
      const r = await player.chooseToDiscard({ prompt: "辩才：弃置一张手牌", position: "h", forced: true }).forResult();
      if (!r || !r.bool) return;
      await player.useCard({ name: "juedou" }, t.targets[0]);
    },
    ai: { order: 3, result: { player: 1 } },
  },
  cc_jingying: {
    audio: 2,
    trigger: { player: "phaseEnd" },
    async content(event, trigger, player) {
      await player.draw(1);
    },
  },

  /* 26 · 孟行之 校卫队长 — 奋进（课间喧哗免疫）+ 奋起（受伤改为摸X回1） */
  cc_fenjin_meng: {
    mod: {
      targetEnabled(card, player, target) {
        if (target.hasSkill("cc_fenjin_meng") && card.name === "nanman") return false;
      },
    },
  },
  cc_fenqi: {
    audio: 2,
    trigger: { player: "phaseDrawBegin2" },
    filter(event, player) {
      return !event.numFixed && player.hp < player.maxHp;
    },
    async content(event, trigger, player) {
      trigger.num = 0;
      const x = Math.min(3, player.maxHp - player.hp);
      await player.draw(x);
      if (player.hp < player.maxHp) await player.recover(1);
    },
  },

  /* 27 · 祝予宁 舞蹈社长 — 格物（课间喧哗免疫）+ 卓识（点造成伤害后弃受伤者一张牌） */
  cc_gewu: {
    mod: {
      targetEnabled(card, player, target) {
        if (target.hasSkill("cc_gewu") && card.name === "nanman") return false;
      },
    },
  },
  cc_zhuoshi: {
    audio: 2,
    trigger: { source: "damageEnd" },
    filter(event, player) {
      return !!event.card && event.card.name === "sha" && event.player !== player && event.player.countCards("he") > 0;
    },
    async content(event, trigger, player) {
      try {
        await trigger.player
          .chooseToDiscard({ prompt: "卓识：弃置一张牌", position: "he", forced: true })
          .forResult();
      } catch (e) {}
    },
  },

  /* 28 · 孙望舒 校友会长 — 薪火相传（准备阶段令对手选摸X弃1 / 摸1弃X） */
  cc_xinhuo: {
    audio: 2,
    trigger: { player: "phaseBegin" },
    filter(event, player) {
      return game.hasPlayer((p) => p !== player);
    },
    async content(event, trigger, player) {
      const t = await player
        .chooseTarget({
          prompt: "薪火相传：选择一名其他同学",
          filterTarget: (c, p, target) => target !== player,
          ai(target) {
            return -get.attitude(player, target);
          },
        })
        .forResult();
      if (!t || !t.bool || !t.targets || !t.targets.length) return;
      const target = t.targets[0];
      const X = Math.max(1, player.maxHp - player.hp);
      const opts = [`摸${X}张牌，然后弃置1张`, `摸1张牌，然后弃置${X}张`];
      const r = await target
        .chooseControl(opts)
        .set("prompt", "薪火相传：选择一项")
        .set("ai", () => opts[0])
        .forResult();
      if (!r || !r.control) return;
      if (r.control === opts[0]) {
        await target.draw(X);
        if (target.countCards("h") > 0) {
          await target.chooseToDiscard({ prompt: "薪火相传：弃置1张手牌", position: "h", forced: true }).forResult();
        }
      } else {
        await target.draw(1);
        const n = Math.min(X, target.countCards("h"));
        if (n > 0) {
          await target.chooseToDiscard({ prompt: `薪火相传：弃置${n}张手牌`, position: "h", selectCard: n, forced: true }).forResult();
        }
      }
    },
  },

  /* 29 · 姜知远 接力队长 — 笃诚（拿对手一张手牌）+ 笃志（觉醒：回1或摸2，减上限并获晨读发言） */
  cc_ducheng_jiang: {
    audio: 2,
    enable: "phaseUse",
    usable: 1,
    filter(event, player) {
      return game.hasPlayer((p) => p !== player && p.countCards("h") > 0 && p.inRange(player));
    },
    prompt: "笃诚：获得一名点范围包含你的同学的一张手牌",
    async content(event, trigger, player) {
      const t = await player
        .chooseTarget({
          prompt: "笃诚：选择一名点范围包含你且手牌≥1的同学",
          filterTarget: (c, p, target) => target !== player && target.inRange(player) && target.countCards("h") > 0,
          ai(target) {
            return -get.attitude(player, target);
          },
        })
        .forResult();
      if (t && t.bool && t.targets && t.targets.length) await player.gainPlayerCard(t.targets[0], "h", true);
    },
    ai: { order: 5, result: { player: 1 } },
  },
  cc_duzhi: {
    audio: 2,
    trigger: { player: "phaseBegin" },
    forced: true,
    filter(event, player) {
      return !player.storage.cc_duzhi && player.countCards("h") === 0;
    },
    async content(event, trigger, player) {
      if (player.storage.cc_duzhi) return;
      player.storage.cc_duzhi = true;
      const opts = ["回复1点精力", "摸两张牌"];
      const r = await player
        .chooseControl(opts)
        .set("prompt", "笃志：觉醒—选择一项，然后减1点精力上限并获得【晨读发言】")
        .set("ai", () => opts[1])
        .forResult();
      if (r && r.control === opts[0]) await player.recover(1);
      else await player.draw(2);
      player.maxHp = Math.max(1, player.maxHp - 1);
      player.update();
      if (!player.hasSkill("cc_chendu")) player.addSkill("cc_chendu");
      try {
        game.logv(player, "笃志：觉醒，获得【晨读发言】");
      } catch (e) {}
    },
  },
};

/* ============================================================
 * 29 学伴 → 本领挂载表（全量替换，禁 inherit）
 * ============================================================ */
const ROSTER_PATCH = {
  guanyu: ["cc_yiwuhuiyou"],
  zhangfei: ["cc_kuaigong", "cc_yunqiu"],
  zhaoyun: ["cc_linshidongyi"],
  machao: ["cc_nailifenpei", "cc_chongcipeisu"],
  huangzhong: ["cc_bachang"],
  caocao: ["cc_ducheng", "cc_ziqiang"],
  simayi: ["cc_shensi", "cc_weiyi"],
  xiahoudun: ["cc_fenjin"],
  zhangliao: ["cc_guogan"],
  xuzhu: ["cc_boxue"],
  guojia: ["cc_shenwen", "cc_mingli"],
  sunquan: ["cc_yiju", "cc_duxing"],
  ganning: ["cc_jixing"],
  lvmeng: ["cc_biancai"],
  huanggai: ["cc_houchu"],
  huatuo: ["cc_xiezuo", "cc_ducheng_tao"],
  zhenji: ["cc_lixing", "cc_zhuoyue"],
  zhugeliang: ["cc_chendu", "cc_jingxin"],
  huangyueying: ["cc_dongliang", "cc_jianren"],
  zhouyu: ["cc_hechang", "cc_shengbu"],
  luxun: ["cc_bianlun", "cc_chuancheng"],
  daqiao: ["cc_qiaochu", "cc_chuancheng_daqiao"],
  sunshangxiang: ["cc_huixin", "cc_shouhu"],
  lvbu: ["cc_ducheng_lvbu"],
  diaochan: ["cc_biancai_diao", "cc_jingying"],
  menghuo: ["cc_fenjin_meng", "cc_fenqi"],
  zhurong: ["cc_gewu", "cc_zhuoshi"],
  sunjian: ["cc_xinhuo"],
  jiangwei: ["cc_ducheng_jiang", "cc_duzhi"],
};

const ROSTER_NAMES = {
  cc_yiwuhuiyou: "以武会友",
  cc_yunqiu: "运球突破",
  cc_linshidongyi: "临时动议",
  cc_linshidongyi_sha: "临时动议",
  cc_linshidongyi_shan: "临时动议",
  cc_nailifenpei: "耐力分配",
  cc_chongcipeisu: "冲刺配速",
  cc_ducheng: "笃诚",
  cc_ziqiang: "自强",
  cc_shensi: "慎思",
  cc_weiyi: "威仪",
  cc_fenjin: "奋进",
  cc_guogan: "果敢",
  cc_boxue: "博学",
  cc_boxue_buff: "博学·蓄力",
  cc_shenwen: "审问",
  cc_mingli: "明理",
  cc_yiju: "义举",
  cc_duxing: "笃行",
  cc_duxing_lock: "笃行·已触发",
  cc_jixing: "疾行",
  cc_biancai: "辩才",
  cc_houchu: "后厨出力",
  cc_xiezuo: "协作",
  cc_ducheng_tao: "笃诚",
  cc_lixing: "力行",
  cc_zhuoyue: "卓越",
  cc_jingxin: "静心自习",
  cc_dongliang: "栋梁",
  cc_jianren: "坚韧",
  cc_hechang: "合唱排练",
  cc_shengbu: "声部校准",
  cc_bianlun: "辩论定式",
  cc_chuancheng: "传承",
  cc_qiaochu: "翘楚",
  cc_chuancheng_daqiao: "传承",
  cc_huixin: "惠心",
  cc_shouhu: "守护",
  cc_ducheng_lvbu: "笃诚",
  cc_biancai_diao: "辩才",
  cc_jingying: "菁英",
  cc_fenjin_meng: "奋进",
  cc_fenqi: "奋起",
  cc_gewu: "格物",
  cc_zhuoshi: "卓识",
  cc_xinhuo: "薪火相传",
  cc_ducheng_jiang: "笃诚",
  cc_duzhi: "笃志",
};

const ROSTER_DESCS = {
  cc_yiwuhuiyou: "你可以将一张暖色牌（♥/♦）当【点】使用或打出。",
  cc_yunqiu: "锁定技，出牌阶段你使用【点】无次数限制。",
  cc_linshidongyi: "你可以将【点】当【到】、将【到】当【点】使用或打出。",
  cc_nailifenpei: "锁定技，你计算与其他同学的距离-1。",
  cc_chongcipeisu: "当你使用【点】指定目标后，你可以进行裁定：若为暖色，此【点】不可被【到】响应。",
  cc_ducheng: "当你受到伤害后，你可以获得对你造成伤害的牌。",
  cc_ziqiang: "当你需要使用或打出一张【到】时，你可以将一张手牌当【到】使用或打出。",
  cc_shensi: "当你受到伤害后，你可以获得伤害来源的一张牌。",
  cc_weiyi: "一名角色的裁定牌生效后，你可以弃置一张手牌，然后获得之。",
  cc_fenjin: "当你受到伤害后，你可以进行裁定：若结果不为♥，伤害来源须弃置两张手牌，否则其受到来自你的1点伤害。",
  cc_guogan: "摸牌阶段，你可以改为获得对手的一张手牌（至多两名其他同学各一张）。",
  cc_boxue: "摸牌阶段，你可以少摸一张牌。若如此做，本回合你使用【点】或【学业对决】造成的伤害+1。",
  cc_shenwen: "当你的裁定牌生效后，你可以获得之。",
  cc_mingli: "当你受到伤害后，你可以摸一张牌。",
  cc_yiju: "出牌阶段限一次，你可以弃置任意张牌，然后摸等量的牌。",
  cc_duxing: "锁定技，你的回合内你使用或受到【补】回复精力时，回复值+1（每回合限一次）。",
  cc_jixing: "出牌阶段，你可以将一张冷色牌（♠/♣）当【抽走笔记】使用。",
  cc_biancai: "弃牌阶段开始时，若你本回合没有使用或打出过【点】，你可以跳过此阶段。",
  cc_houchu: "出牌阶段限一次，你可以失去1点精力，然后摸两张牌。",
  cc_xiezuo: "出牌阶段限一次，你可以弃置一张手牌并令一名已受伤的同学回复1点精力。",
  cc_ducheng_tao: "你可以将一张暖色牌（♥/♦）当【补】使用或打出。",
  cc_lixing: "准备阶段，你可以进行裁定：若结果为冷色，你获得裁定牌并可以重复此流程，直到出现暖色。",
  cc_zhuoyue: "你可以将一张冷色手牌当【到】使用或打出。",
  cc_jingxin: "锁定技，当你没有手牌时，你不能成为【点】或【学业对决】的目标。",
  cc_dongliang: "当你使用妙计牌时，你可以摸一张牌。",
  cc_jianren: "锁定技，你使用妙计牌无距离限制。",
  cc_hechang: "锁定技，摸牌阶段你多摸一张牌。",
  cc_shengbu: "出牌阶段限一次，你可以令一名其他同学选择一种花色，然后其获得你的一张手牌；若其选择的花色与得到的牌花色不同，你对其造成1点伤害。",
  cc_bianlun: "锁定技，你不能成为【抽走笔记】和【沉迷游戏】的目标。",
  cc_chuancheng: "当你失去最后的手牌时，你可以摸一张牌。",
  cc_qiaochu: "出牌阶段，你可以将一张♦牌当【沉迷游戏】使用。",
  cc_chuancheng_daqiao: "当你成为【点】的目标后，你可以弃置一张手牌，令此【点】对你无效。",
  cc_huixin: "当你失去一张器材区内的牌后，你可以摸两张牌。",
  cc_shouhu: "出牌阶段限一次，你可以弃置两张手牌并选择一名已受伤的同学，你与其各回复1点精力。",
  cc_ducheng_lvbu: "锁定技，当你使用【点】指定目标后，该目标需使用两张【到】才能抵消。",
  cc_biancai_diao: "出牌阶段限一次，你可以弃置一张手牌，视为对一名其他同学使用【学业对决】。",
  cc_jingying: "结束阶段，你可以摸一张牌。",
  cc_fenjin_meng: "锁定技，【课间喧哗】对你无效。",
  cc_fenqi: "摸牌阶段，若你已受伤，你可以改为摸X张牌（X为你已损失的精力值，至多3），然后回复1点精力。",
  cc_gewu: "锁定技，【课间喧哗】对你无效。",
  cc_zhuoshi: "当你使用【点】造成伤害后，你可以弃置受到该伤害的同学一张牌。",
  cc_xinhuo: "准备阶段，你可以令一名其他同学选择：摸X张牌然后弃置1张，或摸1张牌然后弃置X张（X为你已损失的精力值，至少为1）。",
  cc_ducheng_jiang: "出牌阶段限一次，你可以获得一名点范围包含你的同学的一张手牌。",
  cc_duzhi: "觉醒技，准备阶段若你没有手牌，你须回复1点精力或摸两张牌，然后减1点精力上限，并获得【晨读发言】。",
};

export function registerRosterSkills() {
  for (const [name, skill] of Object.entries(SKILLS_ROSTER)) {
    if (typeof skill.content === "function" && !skill.__ccWrapped) {
      const orig = skill.content;
      skill.content = async function (event, trigger, player) {
        try {
          const log = (window.__ccSkillLog = window.__ccSkillLog || []);
          if (log.length < 500) log.push(name);
        } catch (e) {}
        return orig.call(this, event, trigger, player);
      };
      skill.__ccWrapped = true;
    }
    lib.skill[name] = skill;
    try {
      if (typeof lib.skilllist?.add === "function") lib.skilllist.add(name);
    } catch (e) {}
  }
  for (const [k, v] of Object.entries(ROSTER_NAMES)) lib.translate[k] = v;
  for (const [k, v] of Object.entries(ROSTER_DESCS)) lib.translate[`${k}_info`] = v;
  return { skills: Object.keys(SKILLS_ROSTER), roster: Object.keys(ROSTER_PATCH) };
}

export { SKILLS_ROSTER, ROSTER_PATCH, ROSTER_NAMES, ROSTER_DESCS };
