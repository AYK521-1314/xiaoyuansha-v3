# 校园杀官方网站 · 工程与部署说明

> 版本 `v3.1.2 · build 51` ｜ 构建日期 `2026-12-26` ｜ 视觉：纸墨校园 / 暗金水墨
> 与 `../launch.html`（启动登录页）、`../hall.html`（纸墨大厅）、`../index.html`（对局牌桌）共用同一视觉语言与资源体系。
> 术语基准：`校园杀_官网审查与校园化优化清单_v6`（学伴 / 学灵 / 本领 / 妙计 / 裁定 / 班会局 / 双人同桌赛 / 自习残局 等）。

## 1. 栏目结构

| 页面 | 栏目 | 主要内容 |
|---|---|---|
| `index.html` | 首页 | 全出血纸墨宣纸 KV、数据条、世界观、六种模式与大厅能力、精选学伴、新闻速递、媒体画廊、开源声明入口、页脚 |
| `about.html` | 游戏介绍 / 关于我们 | 校园世界观设定、术语 v6 规范、制作团队六组、联系反馈表单 |
| `modes.html` | 玩法模式 | 班会局 5–8 人、双人同桌赛 2v2、1v1 单人同桌赛、加练赛 / 同院赛 / 社团展演赛、自习残局、AI 同学空席、大厅能力 |
| `codex.html` | 学伴图鉴 | 29 位学伴（原名保留为 id，展示名全部校园化）按学段/品质筛选、搜索与详情弹窗；**48 只学灵**全量区块 |
| `news.html` | 新闻公告 | 10 条卷宗，公告/活动/更新/赛事分类、置顶、日期、摘要与详情弹窗（已校园化改写） |
| `media.html` | 媒体中心 | 18 项原画/CG/壁纸/卡面网格筛选（AI 辅助生成项已逐条标注）、大图预览与原图下载、实机画面区、4 首 BGM |
| `download.html` | 下载中心 | **安卓 APP 301.9 MiB（build 51）** / 完整客户端 ZIP 290 MiB、真实 MD5/SHA256 与复制、系统要求、四步安装教程、本机一键/游客试玩说明 |
| `community.html` | 社区赛事 | 三优榜、纸墨校园邀请赛赛制、房号入桌与邀请链接说明、同人社区入口 |
| `faq.html` | 新手引导 / FAQ | 四步上手、15 条分类 FAQ（安装 / 联机 / 登录 / AI / 报错 / 术语 / 版权 / 隐私）手风琴 |
| `opensource.html` | 开源与致谢 | 路线 A 声明（对局与大厅跑无名杀 1.11.8 + 十周年UI v1.5.2）、逐项许可清单、署名链、免责与隐私、联系反馈 |

页脚常驻入口：**开源声明 / 鸣谢名单 / 免责声明 / 更新日志 / 联系反馈**。

## 2. 目录与资源

```
website/
├── index.html, about.html, modes.html, codex.html, news.html,
│   media.html, download.html, community.html, faq.html, opensource.html
├── DESIGN.md                # 视觉规范与色彩/字体/组件令牌
├── README.md                # 本文档
├── assets/
│   ├── site.css             # 全站样式与响应式
│   ├── site.js              # 导航、显现、视差、弹窗、筛选、播放器、下载渲染与校验码复制
│   ├── data.js              # 学伴 29 / 学灵 48 / 新闻 10 / 媒体 18 / FAQ 15 / 榜单 / 许可
│   ├── font/xingkai.woff2   # 本地行楷标题字体
│   ├── audio/               # 4 首本地 BGM
│   └── img/                 # 场景、UI、29 张学伴立绘、48 只学灵图、水墨卡面
├── downloads/
│   ├── campus-clash-v3.1.2-b49-android.apk   # build 51 安卓 APP（真文件，约 301.9 MiB）
│   ├── 校园杀-v3.1.2-完整客户端.zip            # 符号链接 → /workspace/releases/
│   └── CHECKSUMS.txt                          # 全部校验码（与页面一致）
└── shots/ 或 screenshots/   # 验收截图
```

全部图片、字体、音频、脚本均本地化，无外部 CDN 依赖（仅开源鸣谢表外链 GitHub 仓库供查阅）。

## 3. 术语与视觉规范（摘要）

- 视觉：宣纸 `#F6F4EE` + 墨绿 `#172E2A` + 深墨 `#0D1713` + 暗金 `#E8C46A` / `#C6B58A` + 朱砂 `#A73E2B`；印章 Logo 由「殺」改为「課」。
- 标题：本地行楷 `xingkai.woff2`，回退宋体/楷体；正文：系统无衬线；仅两套字体族。
- 术语 v6 红线：**学伴** = 对局出战角色（29 位干净人名）；**学灵** = 养成/家园/PVE 伙伴（48 只，`sp_<id>`）；**本领** = 技能；**妙计** = 锦囊；**裁定** = 判定；**班会局** = 标准身份；**双人同桌赛** = 2v2；**自习残局** = 演武残局；**AI 同学空席** = 模型 AI 空席；**三优榜** = 三甲将星榜。
- 身份：班长 / 班委 / 逃课党 / 插班生。
- 兼容词「武将 / 三国杀 / 墨阵」仅出现在合规必需处（来历说明、许可清单、视觉参考署名），文案层不用于玩法描述。

## 4. 本地运行与验收

```bash
cd /workspace/campuskill/website
python3.11 -m http.server 8093 --bind 127.0.0.1
# 打开 http://127.0.0.1:8093/index.html
```

浏览器验收（Playwright，1440×810）：10 栏目全部 200、0 console error、图鉴 29 学伴 + 48 学灵渲染正常、下载按钮 href 指向 `downloads/campus-clash-v3.1.2-b49-android.apk`、校验码与 `CHECKSUMS.txt` 一致。详见 `screenshots/website/v6_*.png`。

## 5. 安卓 APP（build 51）

- 工程：`/opt/apkbuild`（Capacitor 7.6.11 + Android，JDK 21，compileSdk 35 / targetSdk 35，minSdk 23）。
- 资源：`www/` 为改名后的网页客户端全量拷贝；入口 `server.appStartPath = splash.html`（启动屏 → 本机一键登录 / 游客试玩 → 纸墨大厅 → 牌桌），锁定横屏。
- 图标：墨绿底 + 暗金双框「課」字（`mipmap-*dpi/ic_launcher*.png`，自适应图标底色 `#0C241F`）。
- 版本：`applicationId com.campuskill.clash`，`versionName 3.1.1`，`versionCode 30101`。
- 构建：`cd /opt/apkbuild/android && ./gradlew assembleDebug --no-daemon`（离线构建，JDK 21：`JAVA_HOME=/root/.sdkman/candidates/java/21.0.5-tem ./gradlew assembleDebug --offline`）。
- 签名：调试签名内测包（非应用商店签名）；商店分发需另用 release keystore 签名。

## 6. 版本与校验码（build 51）

| 文件 | 大小 | MD5 | SHA256 |
|---|---|---|---|
| `campus-clash-v3.1.2-b49-android.apk` | 301.9 MiB（195,432,749 字节） | `8c4444c723ab643e6d4a5f66b7a7d3c6` | `d23dc5555250c1a3c116714ef686d769cdaf74dfda39cce1ec0707836cbdf099` |
| `校园杀-v3.1.2-完整客户端.zip` | 290 MiB（解压 355 MB） | `cba6ba383bc9c95dadff11ddf47b3c79` | `c2ee8142d058242375a25f98c1f63983bba81014ca80b6ea9e5450c8e12be3c4` |

> 大文件不入库（`.gitignore` 忽略 `*.apk / *.aab / *.zip / docs/site/downloads/`），仅 `downloads/CHECKSUMS.txt` 强制入库。
> 下载地址集中在 `assets/data.js` 的 `downloads[]`；改 CDN 时只改 `url` 三个字段即可。

## 7. 开源许可与鸣谢清单（摘要，完整见 `opensource.html`）

| 项目 / 素材 | 许可 |
|---|---|
| `libnoname/noname` 无名杀 1.11.8 | GPL-3.0 |
| `zziyoo/decadeUI` 十周年UI v1.5.2（署名链：短歌 → 橙续缘 → 萌新 → 点点 → 子右） | GPL-3.0 |
| `Friedforks/ink-sanguosha` 墨阵 · 三国杀（仅视觉参考，未引源码） | AGPL-3.0 |
| `Qsgs-Fans/FreeKill` 新月杀 / `Mogara/QSanguosha` | GPL-3.0 |
| `Clarrycy/jinnangmiaoji` | Apache-2.0 |
| `softbad123/sanguosha-channel-login` | MIT |
| `qzshch/sgs-companion` | 仓库未标注（仅思路参考） |
| 校园杀自有内容（学伴设定 / 本领文案 / 官网 / 大厅与启动页） | GPL-3.0（代码）· CC BY-NC-SA 4.0（文案与美术设定，非商业） |

**免责**：本项目为非官方同人 / 校园学习交流非商业项目，与《三国杀》官方及一将成名版权方无关；不用于商业盈利；AI 辅助生成的图片已在媒体中心逐条标注；如涉及版权或素材问题，联系后立即删除或替换。
