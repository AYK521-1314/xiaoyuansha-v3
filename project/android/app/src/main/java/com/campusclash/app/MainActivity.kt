package com.campusclash.app

import android.graphics.Color
import android.graphics.drawable.ColorDrawable
import android.os.Build
import android.os.Bundle
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.webkit.ServiceWorkerClient
import android.webkit.ServiceWorkerController
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.webkit.WebViewAssetLoader
import com.getcapacitor.BridgeActivity

class MainActivity : BridgeActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        registerPlugin(SafFsPlugin::class.java)
        super.onCreate(savedInstanceState)

        // 横屏全屏沉浸：不设固定宽高/分辨率，随屏幕全面显示。
        // ALWAYS 允许内容延伸到横屏左右长边挖孔区；同时拦截系统 insets，
        // 防止华为等 ROM 给 decorView / WebView 施加左侧 padding 导致露白边。
        window.setBackgroundDrawable(ColorDrawable(Color.parseColor("#05040a")))
        WindowCompat.setDecorFitsSystemWindows(window, false)
        ViewCompat.setOnApplyWindowInsetsListener(window.decorView) { _, _ -> WindowInsetsCompat.CONSUMED }
        window.addFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            window.attributes = window.attributes.apply {
                layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
            }
        }
        hideSystemBars()

        val webView = bridge.webView
        // WebView 底色与游戏一致，任何边缘/圆角都不会露出白色
        webView.setBackgroundColor(Color.parseColor("#05040a"))
        // 校园杀：启动页 / 引导 / 大厅 / 牌局共用全局 BGM，允许 WebView 在页面切换后自动续播
        webView.settings.mediaPlaybackRequiresUserGesture = false
        val assetLoader = WebViewAssetLoader.Builder()
            .setDomain("localhost")
            .addPathHandler("/", JsAwarePathHandler(this, "public"))
            .build()

        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView,
                request: WebResourceRequest
            ): WebResourceResponse? {
                return if (request.url.host == "localhost") {
                    assetLoader.shouldInterceptRequest(request.url)
                        ?: bridge.webViewClient.shouldInterceptRequest(view, request)
                } else {
                    bridge.webViewClient.shouldInterceptRequest(view, request)
                }
            }
        }

        if (bridge.config.isResolveServiceWorkerRequests) {
            val swController = ServiceWorkerController.getInstance()
            swController.setServiceWorkerClient(object : ServiceWorkerClient() {
                override fun shouldInterceptRequest(request: WebResourceRequest): WebResourceResponse? {
                    return if (request.url.host == "localhost") {
                        assetLoader.shouldInterceptRequest(request.url)
                            ?: bridge.localServer.shouldInterceptRequest(request)
                    } else {
                        bridge.localServer.shouldInterceptRequest(request)
                    }
                }
            })
        }

        // 校园杀·课间对决：启动先进全屏CG启动页（splash.html），
        // 点「开始游戏」→ 未过引导进新手引导（guide.html），已过进大厅（lobby.html），
        // 大厅「课间对决」按钮再进入内核牌局（index.html）。
        webView.loadUrl("https://localhost/splash.html")

        forceFullBleed()
    }

    /** 强制窗口与 WebView 严格铺满物理屏幕，归零所有 ROM inset / padding / 平移。 */
    private fun forceFullBleed() {
        window.decorView.post {
            window.decorView.setPadding(0, 0, 0, 0)
            val webView = bridge.webView
            webView.layoutParams = webView.layoutParams.apply {
                width = ViewGroup.LayoutParams.MATCH_PARENT
                height = ViewGroup.LayoutParams.MATCH_PARENT
            }
            webView.translationX = 0f
            webView.translationY = 0f
            webView.x = 0f
            webView.y = 0f
            webView.setPadding(0, 0, 0, 0)
        }
    }

    override fun onResume() {
        super.onResume()
        // 息屏点亮 / 切后台回来后重新套用沉浸式与铺满，避免系统栏回弹或 inset 重现
        hideSystemBars()
        forceFullBleed()
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) {
            hideSystemBars()
            forceFullBleed()
        }
    }

    private fun hideSystemBars() {
        // AndroidX 官方接口（Android 11+ 生效，旧版内核下兼容）
        val controller = WindowInsetsControllerCompat(window, window.decorView)
        controller.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        controller.hide(WindowInsetsCompat.Type.systemBars())
        // 旧机型兜底
        @Suppress("DEPRECATION")
        val decor = window.decorView
        @Suppress("DEPRECATION")
        decor.systemUiVisibility = (
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                        or View.SYSTEM_UI_FLAG_FULLSCREEN
                        or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                        or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                        or View.SYSTEM_UI_FLAG_LAYOUT_STABLE)
    }
}
