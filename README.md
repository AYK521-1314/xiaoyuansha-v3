# 校园杀 v3.0（xiaoyuansha-v3）

本游戏为免费非商业性单机二次创作，基于无名杀（Noname）开源内核开发。

- 无名杀开源项目出处：<https://github.com/libnoname/noname>
- 本仓库许可证：GPL-3.0（见 [LICENSE](LICENSE)）
- 基准版本：无名杀提交 `bb1dbdf61` 的代码快照，归档于 `references/noname-baseline-bb1dbdf61/`
- 项目版本：构建 #46 · v1.0.27（`versionCode 7`），完整离线版，纯单机无需联网；#47 候选最新为 v20 学灵家园与流畅度（学灵家园场景化重构、聚学斋 / 工坊 / 聚灵阵 / 详情升阶 / 图鉴、全游戏流畅度治理与 perf-v20.js、S1 周期与模拟充值合规声明完整保留，含 v19 邮箱 / 领取弹窗 / 荣耀榜占位、v14–v18 场景视觉驱动与 v7 质感升级、v6 新手引导 / 对局 UI / 濒死交互、v5 登录首屏候选）源码同步归档于 `project/web/`
- 安装包与试玩：以各平台官方发布页为准，本仓库作源码归档与合规声明

## 仓库结构

| 路径 | 内容 | 说明 |
|---|---|---|
| `project/` | 《校园杀 v3.0》全部源码与工程配置 | 含 `web/`（完整网页与游戏资源，含 #47 启动 / 登录首屏 v5 候选 `splash-v4.*`、v6 新手引导 `guide.html`、v7 质感升级 `assets/v7/` 与对局反馈 `battle-fx.js`）、`android/`（Capacitor 安卓壳工程）、`scripts/`、`vendor/`、`package.json`、`capacitor.config.json`、`LICENSE`、`NOTICE` |
| `references/noname-baseline-bb1dbdf61/` | 无名杀基准版本代码快照 | 上游提交 `bb1dbdf61` 的纯代码归档，保留其 `LICENSE`、README 与项目使用约定；936 个文件 |
| `references/noname-official-archive/` | 上游官方归档与恢复指引 | `noname.core.zip`、`noname.core.zip.sha256`、`noname.full.zip.sha256`、`恢复指引.md` |
| `references/MANIFEST-卷12.txt`、`MANIFEST-卷13.txt` | 归档清单 | 归档卷的文件条目、体积与生成时间 |
| `docs/site/` | 校园杀官网（GitHub Pages，墨阵纸墨 / 暗金水墨风格） | 10 栏目正式官网：首页（深墨绿宣纸 KV）、游戏介绍、玩法模式、武将图鉴、新闻公告、媒体中心、下载中心（安装包走 GitHub Releases）、社区赛事、FAQ、开源与致谢；含历史发布页截图 `shots/` 与暗色主题全页截图（20–24）；不含 APK/AAB 与密钥 |
| `LICENSE` / `NOTICE` | 许可证与出处声明 | GPL-3.0 与上游出处、素材版权说明 |

### 项目源码要点（`project/`）

- `web/theme/lobby/lobby-v3.js`、`lobby-v3.css`、`lobby-v3.html`：校园化大厅与 26 个路由页面
- `web/theme/lobby/cycle.js`、`web/assets/cycle-config.json`：本地周期调度、S1 月度赛季、排位周结算、活动轮换模板、抵价券闭环与时间控制台（单一结算入口 `CC.cycle.settle()`，无后台常驻轮询；四时间锚点 + 设备时间回退保护）
- `web/theme/lobby/spirit.js`、`pve.js`、`rank.js`：学灵系统、学期闯关、段位排位与结算钩子
- `web/guide.html`、`web/tutorial.js`：v7 新手引导页「五虎学伴·入学试炼」与引导流程脚本（暗调速度纹、斜切金框、呼吸主卡、步骤箭头、濒死救援教学）
- `web/battle-fx.js`、`web/campus-skin.js`：v7 对局反馈层（左上玻璃胶囊 HUD、玻璃拟态与异形斜切面板 / 内核弹窗、手牌三档动态重叠与磨砂底板、倒计时 5px 渐变细条、濒死玻璃横幅、出牌弧线 / 震动 / 粒子 / 伤害数字、WebAudio 合成音效与静音持久化）与校园皮肤变量
- `web/assets/v7/`：免费生图生成并压缩的五虎 + 孙明立绘、对局 / 引导背景与 6 张卡牌 WebP 插画
- `web/assets/game-config.js`、`campus-config.json`：数值、语音优先级、学期节奏等配置表
- `android/app/build.gradle`：`versionCode 7` / `versionName 1.0.27`

本地重建：在工程根目录执行 `npm install`，将 `project/web/` 作为静态站点或 Capacitor `www/` 使用；安卓工程位于 `project/android/`。进度仅保存在设备本地，不依赖服务端与联网。

## 开源合规声明

本项目遵循 GPL-3.0 协议，保留无名杀项目代码出处，不用于任何商业用途。

1. 上游代码出处：<https://github.com/libnoname/noname>；上游官网：<https://noname.pub>；上游协议：GPL-3.0。
2. 依据上游《项目使用约定》与 GPL-3.0 第 4–5 条：打包、二次分发保留代码出处，不用于商业用途；基准版本与官方归档均保留原 LICENSE 与校验文件。
3. 本项目全部角色立绘、场景美术、界面与牌面素材均为 AI 文生图生成，配音为 TTS 合成，BGM 与音效由 AI 音乐工具辅助创作；字体与第三方风格素材版权归原权利人所有，不因本项目开源而改变。
4. 纯免费单机：无内购、无账号系统、无服务端、不接入任何真实支付；商店与模拟充值等界面仅为玩法体验，仅消耗游戏内虚拟学分 / 学券。

如你认为任何素材侵犯了你的合法权益，请告知，我们将立即核查并下架处理。

## 致谢与免责声明

- **墨阵 · 三国杀**（[Friedforks/ink-sanguosha](https://github.com/Friedforks/ink-sanguosha)）：纸墨大厅视觉与架构参考，官网首屏与全站「宣纸为地、墨绿为骨、暗金为锋」设计语言来源。
- **FreeKill（新月杀）** 与 **QSanGuosha**：规则思路与牌堆实现参考。
- **无名杀**（[libnoname/noname](https://github.com/libnoname/noname)）：GPL-3.0 开源对局内核。

本项目为**非官方、非商业的校园同人作品**，与《三国杀》官方及游卡桌游无关；仅用于校园学习交流与桌游爱好者展示，不提供任何商业服务。如涉及侵权，请联系删除。安装包统一通过 [GitHub Releases](https://github.com/AYK521-1314/xiaoyuansha-v3/releases) 分发，不入 Git 历史。
