# 校园杀 v3.0 · Android Release 签名方案（仅操作说明，暂不生成/发版）

> 日期：2026-12-24｜状态：方案文档，未创建 release.keystore、未构建 release 包。
> 当前 `keys/debug.keystore`（别名 `androiddebugkey` / 密码 `android`）**仅用于本地 debug 构建**，权限 600，绝不上传 GitHub 或公开网盘；正式发布必须另建 release 签名。

## 一、密钥生成（在受信任的本机执行，不进沙箱/仓库）

1. 选择密钥库存放目录（例如 `~/.android/release/`），与项目源码分离：
   ```bash
   mkdir -p ~/.android/release && chmod 700 ~/.android/release
   ```
2. 生成 release.keystore（有效期建议 ≥ 10000 天，RSA 2048 或更高；密码用密码管理器随机生成，勿复用 debug 密码）：
   ```bash
   keytool -genkeypair -v \
     -keystore ~/.android/release/campuskill-release.jks \
     -alias campuskill-release \
     -keyalg RSA -keysize 2048 -validity 10000 \
     -storetype PKCS12
   ```
3. 生成后离线备份两份（加密 U 盘 / 团队密钥库），记录别名与创建日期；**密钥一旦丢失，已发布应用无法原地升级**。
4. 校验指纹留档（仅记录哈希，不记录密码）：
   ```bash
   keytool -list -v -keystore ~/.android/release/campuskill-release.jks -alias campuskill-release
   ```

## 二、Gradle 配置（android/app/build.gradle）

在 `android/app/build.gradle` 中增加 `signingConfigs.release`，从**本地文件**读取密码而非硬编码：

```groovy
android {
    signingConfigs {
        release {
            storeFile file(System.getenv("CAMPUSKILL_RELEASE_STORE_FILE") ?: "${System.getProperty('user.home')}/.android/release/campuskill-release.jks")
            storePassword System.getenv("CAMPUSKILL_RELEASE_STORE_PASSWORD")
            keyAlias "campuskill-release"
            keyPassword System.getenv("CAMPUSKILL_RELEASE_KEY_PASSWORD")
            enableV1Signing true
            enableV2Signing true
            enableV3Signing true
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.release
            minifyEnabled false
            shrinkResources false
        }
        debug {
            // 保持现状：仅使用 debug.keystore
        }
    }
}
```

也可使用本地 `~/.gradle/gradle.properties`（**不进仓库**）保存 `CAMPUSKILL_RELEASE_STORE_PASSWORD` / `CAMPUSKILL_RELEASE_KEY_PASSWORD`，构建时通过该项目属性读取；环境变量优先级更高，适合 CI 临时注入。

## 三、保密与仓库卫生

- `.gitignore` 必须包含：`*.jks`、`*.keystore`、`*.p12`、`*.pem`、`*.key`、`gradle.properties`（若含密钥）、`.env*`、`*.apk`、`*.aab`。
- 提交前执行本地扫描，确认仓库中不存在任何 `keystore` / 私钥 / 密码字面量；历史提交若曾误入密钥，须立即轮换密钥并清理历史，不能只删当前文件。
- `debug.keystore` 仅保留本地调试副本，不参与 release 签名；不得把 release 密码写入脚本、文档、聊天记录或 CI 日志。
- CI 若将来启用：用平台加密 Secrets 注入上述三个环境变量，构建结束即销毁临时文件，缓存目录不得持久化密钥库。

## 四、发布前检查清单（待后续执行）

1. `keytool -list` 确认 release 别名与 SHA-256 指纹，与发布记录一致。
2. `./gradlew assembleRelease` 成功，输出 AAB/APK 仅保存在本地或私密发布通道，不进 GitHub。
3. 签名校验：`apksigner verify --verbose app-release.apk`，确认 v2/v3 签名有效。
4. 回归：强制横屏（`sensorLandscape`）、26 路由、S1 周期、模拟充值标准句、抵价券、156 条语音 fallback 审计 = 0、离线默认可用。
5. 真机安装 release 包复测后，再考虑发布渠道；当前仍维持线上 #46 不动，#47 候选仅真机复测。

## 五、密钥轮换与应急

- 若怀疑泄露：立即生成新 release 密钥库并更换包名/发布渠道，旧密钥不可复用；记录新旧指纹与影响范围。
- 若密钥丢失：无法对已安装用户做原地升级，只能以新应用标识重新发布并引导用户迁移（本地存档通过 CSK1 恢复码导出导入，详见联机方案 M1）。
