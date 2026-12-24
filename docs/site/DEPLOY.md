# GitHub Pages 静态详情页部署说明

本目录为《校园杀 v3.0》下载与试玩详情页的 **GitHub Pages 轻量版**，仅包含 `index.html`、`shots/`（6 张横屏实拍截图，共约 808 KB）与 `.nojekyll`，不含 APK/AAB 与完整 H5 资源包。

## 部署方式
1. 将本目录提交到 `https://github.com/AYK521-1314/xiaoyuansha-v3` 的 `docs/site/`。
2. 仓库 Settings → Pages → Build and deployment → Source 选择 `Deploy from a branch`，Branch 选 `main`、目录选 `/docs`（或按需指向 `/docs/site` 并复制 `index.html` 到 `docs/` 根）。
3. 访问 `https://AYK521-1314.github.io/xiaoyuansha-v3/site/`。

## 部署前需替换的两处链接
- H5 试玩：`play/lobby-v3.html` → 线上 H5 实际地址（沙箱预览目录中 `play/` 软链到恢复后的 `publish-site/web`）。
- APK 下载：`downloads/campus-clash-build-47-UI优化候选.apk` → GitHub Releases 资产 URL 或正式分发平台后台地址。**APK/AAB 绝不提交进 Git 普通仓库**（当前候选 APK 185 MiB、AAB 180 MiB）。

## 合规核验基线
- 免费非商业同人；基于 `libnoname/noname` commit `bb1dbdf61`，GPL-3.0。
- 显著展示「游戏内虚拟模拟充值，不涉及任何真实货币交易；无真实支付通道、无广告、无真实内购」。
- 无敏感词，无商店外站导流；源码链接仅作开源合规说明。
