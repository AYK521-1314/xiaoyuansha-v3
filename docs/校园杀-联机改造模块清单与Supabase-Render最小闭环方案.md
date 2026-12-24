# 校园杀 v3.0 · 联机改造模块清单与 Supabase + Render 最小闭环方案

> 版本：v1.0（重写）｜日期：2026-12-24｜状态：方案待评审，**未接入任何线上服务**
> 原文件 `/workspace/校园杀-联机改造模块清单与Supabase-Render最小闭环方案.md` 在旧账号为 0 字节，旧备份未检出；本文件依据 `docs/ONLINE_PLAN_NOTE.md` 要点与现行单机实现重写。

## 一、现状与边界

当前可运行版本为纯单机：`cc_lobby_v3` / `cc_cycle_v1` / `cc_timebase_v1` 等键保存在浏览器 localStorage，赛季调度由 `theme/lobby/cycle.js` 以 S1 为锚点本地推进，26 路由大厅、模拟充值、抵价券、语音 fallback 审计（156 条 / 0 回退）均已验证通过。

**不可回退的基线**：26 路由架构、S1 赛季周期与 30 天轮换规则、模拟充值标准句「游戏内虚拟模拟充值，不涉及任何真实货币交易」、抵价券发放/使用/结算、音频与语音回退链、离线存档与离线补算逻辑。联机能力只以独立云适配层接入，不改写上述模块内部行为。

**红线**：
- 客户端 `cloud.enabled` 默认 `false`，无网络或云不可用时 100% 退化为现行纯单机体验。
- 不接真实支付、不接广告 SDK、不收集实名/手机号等个人敏感信息；保留全部模拟充值与抵价券演示。
- 不接真实货币交易链路；云侧只保存游戏进度与对局积分，不涉及订单与资金。
- 任何密钥（`SUPABASE_SERVICE_ROLE_KEY`、数据库口令、签名私钥）只走服务端环境变量，绝不进 GitHub、客户端包、APK/AAB 或日志。
- 先做 **M1 + M2 最小闭环**，验证稳定后再评估 M3/M4；**M5 实时房间暂缓**。

## 二、模块总览

| 模块 | 目标 | 优先级 | 依赖 | 上线条件 |
|---|---|---|---|---|
| M1 存档同步 | 云备份、跨设备恢复、版本回溯 | P0（先做） | Supabase Auth / DB + Render 代理 | 0 数据丢失、离线可用、冲突可解 |
| M2 排行榜 + 赛季锚点 | 统一周积分榜、服务端赛季时间锚点 | P0（先做） | M1 身份与 `battle_id` | 幂等、限流、客户端不可伪造积分 |
| M3 活动排期 / 邮件 | 服务端下发活动与邮件、领奖幂等 | P1（暂缓） | M1 + M2 | 本地排期不受影响、可降级 |
| M4 好友异步 | 好友码、异步留言与赠礼 | P2（暂缓） | M1 | 反骚扰与限流达标 |
| M5 实时房间 | 实时匹配与对战房间 | P3（暂缓，仅预留） | M2 + 独立 WS 服务 | 不在本闭环实现 |

## 三、M1 · 云存档同步（最小闭环）

**能力范围**
- 登录方式：优先「设备匿名账号 + CSK1 恢复码」绑定，不强制手机号或邮箱；可选邮箱找回，不采集实名。
- 存档内容：`cc_lobby_v3`（经济/图鉴/装扮/任务）、`cc_cycle_v1`（S1 赛季锚点、抵价券、离线结算记录）、`cc_timebase_v1`（时间基准），整体序列化 + 版本号 + 客户端校验和。
- 版本策略：云端保留最近 **3 份版本**（含时间戳与设备标签），支持一键回滚；超过 7 天闲置触发 Supabase 免费档暂停提示，UI 明确告知「云同步已暂停，本地存档不受影响」。
- 冷启动与国内网络降级：Render 免费档冷启动可能 30~60 秒；请求超时设为 8 秒，失败仅提示一次并静默回落到本地存档，禁止阻塞进大厅。

**数据模型（Supabase Postgres，开启 RLS）**
- `profiles`：`id`（auth uid）、`csk1_hash`（恢复码单向哈希，不明文存储）、`created_at`、`last_seen_at`。
- `saves`：`owner_id`、`slot`（默认 `main`）、`payload`（jsonb）、`schema_version`、`checksum`、`updated_at`、`revision`。
- `save_versions`：`save_id`、`revision`、`payload`、`created_at`；仅保留最近 3 条，旧版本由定时清理任务删除。
- `sync_audit`：`owner_id`、`action`（export/import/restore/conflict）、`result`、`ts`，仅存最近 30 天。

**冲突与幂等**
- 上传使用 `revision` 乐观锁：服务端 `revision = 客户端携带版本 + 1`；不匹配返回 409 并附带云端版本摘要，由玩家选择「保留本地 / 恢复云端」，不做静默覆盖。
- 导入/导出 CSK1 恢复码走服务端生成与校验，一次性码 10 分钟有效；恢复码只在用户主动操作时显示，禁止写入日志。
- 所有写接口幂等键：`client_op_id`（UUID），重复提交直接返回首次结果。

**降级路径**：未登录 / 断网 / 超时 / Supabase 暂停 / 云侧 5xx → 本地存档继续运行，`cloud.enabled` 表现为不可用，不弹阻断式错误。

## 四、M2 · 排行榜与赛季锚点

**核心规则**
- 排行榜**只认对局周积分**，与模拟充值、抵价券、装扮、学灵收集完全解耦；不把本地可随意修改的余额或成就计入榜单。
- 每场对局由客户端生成 `battle_id`（UUID），服务端按 `(season_id, week_key, battle_id)` 唯一约束做幂等写入；重复结算返回 200 且不重复加分。
- 赛季锚点由服务端统一下发：`season_id`（S1 起）、`season_start_ts`、`week_key`、`remain_ms`；客户端 `cc_timebase_v1` 以服务端时间校准，离线时继续沿用最近一次锚点，周期规则与现行 `cycle.js` 保持一致。
- 基础反作弊：单局积分上限校验、同 `battle_id` 幂等、同账号单位时间提交频次令牌桶限流（例如 10 次/分钟、600 次/小时）、异常分数进入人工复核队列而不直接封禁。

**数据模型**
- `battle_reports`：`battle_id`（PK）、`player_id`、`season_id`、`week_key`、`score`、`mode`、`duration_ms`、`client_ts`、`server_ts`、`accepted`。
- `weekly_scores`：`season_id`、`week_key`、`player_id`、`score`、`updated_at`；由 `battle_reports` 聚合更新，禁止客户端直写。
- `season_anchors`：`season_id`、`start_ts`、`end_ts`、`status`；只读下发，变更需双人复核。

**接口（Render 代理转发，匿名 key 可访问只读榜）**
- `GET /api/season/anchor` → 当前赛季锚点与服务时间。
- `POST /api/battles/report` → 提交对局积分（需登录，幂等 + 限流）。
- `GET /api/leaderboard?season=&week=&limit=` → 周榜只读；不暴露用户标识与真实身份信息。

**最小闭环验收**：两台设备登录同一 CSK1 恢复码完成存档往返；离线 24 小时后恢复仍不丢本地进度；同一 `battle_id` 连发 5 次榜单只加 1 次分；注入 1000 次/分钟请求被限流；云端不可用时 26 路由与本地赛季照常运行。

## 五、M3 · 活动排期 / 邮件（P1，暂缓）

- 服务端维护 `event_schedules` 与 `mail_items`，客户端仅在联网且 `cloud.enabled=true` 时拉取并写入只读缓存；离线时继续读本地 `CC.cycle` 排期，不阻塞 S1 活动窗口。
- 邮件附件领取使用 `(player_id, mail_id, claim_id)` 幂等，避免重复到账；领取回执与本地账本对账，失败时回滚 UI 提示，不修改既有领取逻辑。
- 运营排期变更须保留灰度与回滚开关，禁止直接改动 `cycle-config.json` 的 S1 锚点定义。

## 六、M4 · 好友异步（P2，暂缓）

- 以 8~10 位好友码建立单向/双向关注，仅支持异步留言、赠送虚拟学能、异步挑战快照；不做即时状态同步与在线推送。
- 留言频率限制、敏感词过滤、举报入口与拉黑名单在服务端强制；不公开任何个人资料，仅显示游戏内昵称与学籍等级。
- 好友关系与现有本地存档隔离，删除好友不影响单机数据。

## 七、M5 · 实时房间（P3，暂缓，仅预留）

- 仅预留 `matchmaking` / `room` 表结构与事件命名，不部署 WebSocket 服务、不改现有对战入口与 26 路由架构。
- 启动前提：M1 + M2 稳定运行 ≥ 1 个完整赛季周、具备独立房间服务与运维监控后再单独立项评审。

## 八、部署与密钥规范

- 架构：Supabase（Postgres + Auth + RLS）承载持久化；Render 部署轻量 Node 代理负责 `battle_id` 幂等校验、令牌桶限流、赛季锚点下发与 `service_role` 隔离。
- 环境变量清单（仅服务端与本地 `.env.local`，均不进仓库）：`SUPABASE_URL`、`SUPABASE_ANON_KEY`、`SUPABASE_SERVICE_ROLE_KEY`、`SYNC_SALT`、`RATE_LIMIT_SECRET`。
- `.gitignore` 必须覆盖：`.env`、`*.keystore`、`*.jks`、`*debug.keystore`、`*release.keystore`、私钥、`*.apk`、`*.aab`、`node_modules/`、`build/`。
- RLS：所有用户表按 `auth.uid() = owner_id` 隔离；`service_role` 只由 Render 服务端使用，绝不下发浏览器或打包进前端；日志脱敏，禁止打印恢复码、token、密钥。
- 法律合规：面向未成年人的校园题材产品，默认不采集个人信息、不接真实支付/广告；上线前单独评估隐私政策与监护人同意要求。

## 九、实施顺序与验收

1. **阶段 0（准备）**：建 Supabase 项目与表结构、RLS 策略、Render 服务骨架、环境变量与 `.gitignore`；不触碰客户端既有逻辑。
2. **阶段 1（M1）**：云适配层 + CSK1 恢复码 + 3 版本回溯 + 暂停/冷启动提示；跑通双设备往返与断网降级。
3. **阶段 2（M2）**：服务端赛季锚点 + `battle_id` 幂等周榜 + 限流；完成 26 路由回归、S1 周期与抵价券/模拟充值回归、156 条语音 fallback 审计 = 0。
4. **阶段 3（评估）**：按线上稳定性决定是否启动 M3/M4；M5 保持暂缓。

**总体验收基线**：0 JS 报错、0 404、0 NaN、0 横向溢出；离线默认可用；模拟充值标准句与抵价券规则不变；`debug.keystore` 与任何私钥未进入 GitHub。回滚方式：将 `cloud.enabled` 置回 `false`（或关闭 Render 服务），客户端即回到当前单机版本。
