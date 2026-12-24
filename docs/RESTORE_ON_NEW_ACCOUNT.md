# 新账号恢复指南（精简包）

## 1) 校验与解压
```bash
sha256sum -c SHA256SUMS.txt            # 全部 OK
mkdir -p /root/restore && cd /root/restore
for f in *.tar.gz; do [ -f "$f" ] && tar -xzf "$f"; done
for b in $(ls *.tar.gz.part000 2>/dev/null | sed 's/\.part000//'); do cat "$b".part* | tar -xzf -; done
```
## 2) 还原路径
| 解压后 | 目标 |
|---|---|
| project/publish-site/web | /root/apkbuild/publish-site/web |
| project/campuskill-app | /root/apkbuild/campuskill-app |
| project/artifacts/*.apk|aab | /root/apkbuild/campuskill-app/android/app/build/outputs/... |
| project/backups/voicepack_src | /root/.codebuddy/artifact/2f8a7d30-9c21-4f0b-1da1-cea48732e000/voicepack_src |
| keys/debug.keystore | ~/.android/debug.keystore |
## 3) 三份副本同步（精简包只留一份 web）
```bash
cp -a /root/apkbuild/publish-site/web/. /root/apkbuild/campuskill-app/www/
mkdir -p /root/apkbuild/campuskill-app/android/app/src/main/assets/public
cp -a /root/apkbuild/publish-site/web/. /root/apkbuild/campuskill-app/android/app/src/main/assets/public/
```
## 4) 依赖与构建
```bash
cd /root/apkbuild/campuskill-app && npm ci --offline 2>/dev/null || npm install
cd android && JAVA_HOME=/root/devtools/jdk-21 ANDROID_HOME=/root/devtools/android-sdk ./gradlew --offline assembleDebug
```
web 内 node_modules（2.8MB 运行必需）已随 01 包附带；capacitor-app 的 node_modules 按 package-lock 重装即可。
## 5) 横屏核验
- AndroidManifest.xml：`android:screenOrientation="sensorLandscape"`，configChanges 含 `orientation|screenSize`
- capacitor.config.json：`"webDir": "www"`
- 网页层 4 处提示：guide.html / lobby-v3.html / splash.html / lobby.html
- 详见 LANDSCAPE_CONFIG.md；装机后 `adb shell dumpsys activity top | grep -i orientation` 应为横屏。
## 6) 资源清单校验
```bash
awk -F'\t' '{print $3"  "$1}' MANIFEST_FILES.tsv > /tmp/ck.lst && sha256sum -c /tmp/ck.lst | grep -v ': OK$'
```
应 0 行输出。关键数量（2026-12-24 口径核对修正）：学灵主表 48 只 × 2 图 = 96 个引用（磁盘 sp_*.webp 96 张，0 缺失；其中 S11/A04/B06/D01/D02/D03 的 img 字段使用 assets/v10/spirit_*.webp 旧命名，big 均为 v13/sp_*.webp；assets/v11/sp_big_* 6 张为未引用旧图）、char_lizhi 79、cosmetic 145（144 张装扮图 + LEGACY.md）、S 场景 s_* 12、通用 scene_* 26、学灵语音 96、学伴 48、sys 12、BGM 26（均见 PACK_SUMMARY / MANIFEST）。旧文档「sp_* 192 / char_lizhi 145」系双副本重复计数与目录混算，已更正。
## 7) 给新 WorkBuddy 的提示词
```
解压精简包到 /root/restore，按 RESTORE_ON_NEW_ACCOUNT.md 还原 /root/apkbuild；用 MANIFEST_FILES.tsv 做 sha256 校验并报告缺失；核对学灵 48×2=96 引用 / char_lizhi 79 / cosmetic 145 / s_*.webp 12 / scene_* 26 / voicepack 144 / bgm 26 / sys 12；核对 AndroidManifest sensorLandscape 与 www 同步；不要重绘或改名资源。
```
