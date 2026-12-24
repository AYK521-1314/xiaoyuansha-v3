# 精简交付包摘要（校园杀 v3.0 · 2026-12-24）

- 文件总数（清单内）：2298；包内总大小（解压后）：582.4 MB
- 分卷：01/03 单卷，02 两卷，04 五卷，05 单卷；单文件最大 88.0 MiB（<100MB）
- 压缩包总量：约 545 MB

- 01 另含 assets 根配置与脚本：bgm-player.js、sfx-player.js、game-config.js、campus-config.json、cycle-config.json
- 实际数量（口径核对修正）：学灵主表 48 只 × 2 图 = 96 个引用（磁盘 sp_*.webp 96 张，0 缺失；S11/A04/B06/D01/D02/D03 的 img 为 assets/v10/spirit_*.webp 旧命名，v11/sp_big_* 6 张未引用）+ 学灵语音 96；学伴立绘 char_lizhi 79（78jpg+1png），装扮皮肤 cosmetic 145（144 张装扮图 + LEGACY.md，与 char_lizhi 属不同目录/口径）；S 场景 s_* 12；通用 scene_*.webp 26；sys 12；BGM 26

## 分卷明细（01-04，SHA-256）
| 文件 | 大小(MiB) | SHA-256 |
|---|---|---|
| 01_core_src_config.tar.gz | 43.5 | `758b19a8f839a508371e3fa2bbdf0ee93ad0cb6eb38b28e634d7a61789369d9c` |
| 02_final_art_assets.tar.gz.part000 | 88.0 | `795c996ebee6456dd66fda9372686b9b623baf19670a77992a0cca982694722e` |
| 02_final_art_assets.tar.gz.part001 | 13.1 | `fe31e611f1965d63d754e29a302447dc810daf71e0bb07b5be2a0297b305bc09` |
| 03_audio_voice.tar.gz | 34.7 | `2029c1e8803244821eb83098839c0ce2446505ab3cb0640b2fd400f79055c35f` |
| 04_latest_apk_aab.tar.gz.part000 | 88.0 | `5453748f443f82c9c88f217ce9ba7a79082fa4c7abf256bc96c02b65d166ef06` |
| 04_latest_apk_aab.tar.gz.part001 | 88.0 | `9687d6fb4f997914c7590cdd0ed1e1866bb2aa6cf03bd5c8275cb017cf1d9193` |
| 04_latest_apk_aab.tar.gz.part002 | 88.0 | `1c23d3177cc5cba1d9baebe1c0f5ee22ae7463813ab66c529fe9497557717426` |
| 04_latest_apk_aab.tar.gz.part003 | 88.0 | `8e0dd03d7cde8a56acad504553f9d2eff6b33fffe30c595fdedd7cd266efc083` |
| 04_latest_apk_aab.tar.gz.part004 | 9.5 | `394220ac9380b23af3e68f5c36530fa5a82e60e31c160c3d875bdbbe7de406b2` |
## 05_docs_manifest_restore
MANIFEST_FILES.tsv、PACK_SUMMARY.md、RESTORE_ON_NEW_ACCOUNT.md、LANDSCAPE_CONFIG.md、DELIVERY_README.md、UPSTREAM_NONAME.md、ONLINE_PLAN_NOTE.md；完整 SHA-256 见 SHA256SUMS.txt

## 排除项与上游
- 排除历史归档/旧 APK/AAB/重复副本/build 缓存/imgwork/pycache/空目录/上游 2.1GB 基准源码
- 上游：https://github.com/libccy/noname commit bb1dbdf61（见 UPSTREAM_NONAME.md）
- 签名 keys：keys/debug.keystore（仅调试，私密，勿传 GitHub）
