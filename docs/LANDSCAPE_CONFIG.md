# 强制横屏配置（精简包核验）
## Android 层
13:            android:configChanges="orientation|keyboardHidden|keyboard|screenSize|locale|smallestScreenSize|screenLayout|uiMode|navigation|density"
18:            android:screenOrientation="sensorLandscape"
## Capacitor
{
  "appId": "com.campusclash.app",
  "appName": "校园杀·课间对决",
  "webDir": "www",
  "android": {
    "allowMixedContent": true
  }
}
## 网页层竖屏提示（4 处）
project/publish-site/web/guide.html:64:<div id="rotateTip"><div class="rotIcon"></div><h2>请横屏体验</h2><p>校园�
project/publish-site/web/lobby-v3.html:91:<div class="lv3-rot"><div><b>请横屏使用校园杀大厅</b><span style="fo
project/publish-site/web/splash.html:63:  <h2>请横屏体验</h2>
project/publish-site/web/lobby.html:921:  <h2>请横屏体验</h2>
## 三份副本同步关系（精简包只存一份，其余由 web/ 复制还原）
- 权威源：/root/apkbuild/publish-site/web
- 副本1：/root/apkbuild/campuskill-app/www
- 副本2：/root/apkbuild/campuskill-app/android/app/src/main/assets/public
- 副本3（构建辅助）：artifact/srcpack/web
还原命令：
  cp -a /root/apkbuild/publish-site/web/. /root/apkbuild/campuskill-app/www/
  mkdir -p /root/apkbuild/campuskill-app/android/app/src/main/assets/public
  cp -a /root/apkbuild/publish-site/web/. /root/apkbuild/campuskill-app/android/app/src/main/assets/public/
