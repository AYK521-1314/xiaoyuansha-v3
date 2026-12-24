package com.campusclash.app

import android.content.Context
import android.util.Log
import android.webkit.MimeTypeMap
import android.webkit.WebResourceResponse
import androidx.webkit.WebViewAssetLoader


class JsAwarePathHandler(
    private val context: Context,
    private val basePath: String?
) : WebViewAssetLoader.PathHandler {
    private val store = SafOverlayStore(context)

    override fun handle(path: String): WebResourceResponse? {
        return try {
            val normalized = store.normalize(path)
            // 覆盖层（APP 私有目录）优先，内置 assets 兜底。
            val overlayFile = store.findSaf(normalized, pnpmCompat = true)

            if (overlayFile != null && overlayFile.isFile) {
                val stream = store.openSafInput(overlayFile)
                if (stream != null) {
                    return WebResourceResponse(guessMime(normalized), "UTF-8", stream)
                }
            }

            val assetPath = store.assetPath(normalized, basePath)
            val stream = context.assets.open(assetPath)
            val mime = guessMime(assetPath)
            WebResourceResponse(mime, "UTF-8", stream)

        } catch (e: Exception) {
            Log.e("NonameFileServer", "Failed to fetch $path ${e.toString()}")
            null
        }
    }

    private fun guessMime(name: String): String {
        val ext = MimeTypeMap.getFileExtensionFromUrl(name)
        return MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext)
            ?: when (ext) {
                "js" -> "application/javascript"
                "mjs" -> "application/javascript"
                "json" -> "application/json"
                "css" -> "text/css"
                "html" -> "text/html"
                "map" -> "application/json"
                else -> "application/octet-stream"
            }
    }
}
