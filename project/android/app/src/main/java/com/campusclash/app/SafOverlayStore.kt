package com.campusclash.app

import android.content.Context
import java.io.File
import java.io.FileInputStream
import java.io.IOException
import java.io.InputStream

/**
 * 文件系统存储层。
 *
 * 设计（校园杀·纯单机免授权版）：
 *  - 基础层（只读）：APK assets/public/ —— 内置内核、立绘、配音、默认配置。
 *  - 覆盖层（可写）：APP 私有目录 filesDir/game —— config / 存档 / 导出文件。
 *
 * 覆盖层使用 APP 内部私有存储：无需用户授权、无需选目录、打开即玩，
 * 卸载前数据持久保留。读取时「覆盖层优先，assets 兜底」，写入只落覆盖层。
 */
class SafOverlayStore(private val context: Context) {
    companion object {
        const val ASSET_BASE_PATH = "public"
    }

    /** 可写覆盖层根目录（APP 私有目录，始终可用）。 */
    val overlayRoot: File
        get() = File(context.filesDir, "game").apply {
            if (!exists() && !mkdirs()) throw IllegalStateException("无法创建游戏数据目录")
        }

    /** 恒为 true：私有目录无需用户授权。保留该方法仅为兼容调用点。 */
    fun hasPersistedAccess(): Boolean = true

    /** 兼容旧调用点：返回私有目录绝对路径。 */
    val rootUri: String
        get() = overlayRoot.absolutePath

    fun segments(path: String): List<String> {
        val normalized = path.replace('\\', '/').trim('/')
        if (normalized.isEmpty()) return emptyList()

        return normalized
            .split("/")
            .filter { it.isNotEmpty() && it != "." }
            .map {
                if (it == "..") throw IllegalArgumentException("路径不能包含 ..")
                it
            }
    }

    fun normalize(path: String): String = segments(path).joinToString("/")

    /** 在覆盖层查找文件/目录；pnpmCompat 时把 .pnpm 回退到 _pnpm。 */
    fun findSaf(path: String, pnpmCompat: Boolean = false): File? {
        val exact = findSafExact(path)
        if (exact != null || !pnpmCompat || !path.contains(".pnpm")) return exact
        return findSafExact(path.replace(".pnpm", "_pnpm"))
    }

    fun findSafExact(path: String): File? {
        var current = overlayRoot
        for (name in segments(path)) {
            current = File(current, name)
            if (!current.exists()) return null
        }
        return current
    }

    fun openSafInput(file: File): InputStream? =
        try {
            FileInputStream(file)
        } catch (_: IOException) {
            null
        }

    fun assetPath(path: String, basePath: String? = ASSET_BASE_PATH): String {
        val normalized = normalize(path).replace(".pnpm", "_pnpm")
        return listOfNotNull(basePath?.trim('/'), normalized)
            .filter { it.isNotEmpty() }
            .joinToString("/")
    }

    fun openAsset(path: String, basePath: String? = ASSET_BASE_PATH): InputStream? =
        try {
            context.assets.open(assetPath(path, basePath))
        } catch (_: IOException) {
            null
        }

    fun assetType(path: String, basePath: String? = ASSET_BASE_PATH): EntryType {
        val ap = assetPath(path, basePath)
        try {
            context.assets.open(ap).close()
            return EntryType.FILE
        } catch (_: IOException) {
        }
        return try {
            val entries = context.assets.list(ap)
            if (entries != null && entries.isNotEmpty()) EntryType.DIRECTORY else EntryType.NONE
        } catch (_: IOException) {
            EntryType.NONE
        }
    }

    fun listAsset(path: String, basePath: String? = ASSET_BASE_PATH): List<AssetEntry> {
        val dir = assetPath(path, basePath)
        val entries = try {
            context.assets.list(dir)?.toList().orEmpty()
        } catch (_: IOException) {
            emptyList()
        }
        return entries.mapNotNull { name ->
            val child = if (path.trim('/').isEmpty()) name else "${path.trimEnd('/')}/$name"
            when (assetType(child, basePath)) {
                EntryType.FILE -> AssetEntry(name, false)
                EntryType.DIRECTORY -> AssetEntry(name, true)
                EntryType.NONE -> null
            }
        }
    }
}

enum class EntryType {
    NONE,
    FILE,
    DIRECTORY,
}

data class AssetEntry(
    val name: String,
    val isDirectory: Boolean,
)
