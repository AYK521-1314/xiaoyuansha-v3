package com.campusclash.app

import android.util.Base64
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.nio.charset.Charset

/**
 * 免授权文件系统插件。
 *
 * 覆盖层 = APP 私有目录（filesDir/game），无需用户选目录、无需 SAF 授权。
 * 内置资源仍从 APK assets 只读。JS 侧 API 与官方 SafFs 保持一致，
 * 因此 preload.js 无需任何改动。
 */
@CapacitorPlugin(name = "SafFs")
class SafFsPlugin : Plugin() {
    private val store: SafOverlayStore
        get() = SafOverlayStore(getContext())

    /** 私有目录始终可写，恒返回 granted=true，不再弹系统目录选择器。 */
    @PluginMethod
    fun hasAccess(call: PluginCall) {
        call.resolve(accessResult())
    }

    /** 免授权：直接返回已授权，不弹 ACTION_OPEN_DOCUMENT_TREE。 */
    @PluginMethod
    fun requestAccess(call: PluginCall) {
        call.resolve(accessResult())
    }

    @PluginMethod
    fun statEntry(call: PluginCall) {
        wrap(call) {
            val entryName = call.getString("entryName")
                ?: throw IllegalArgumentException("缺少 entryName")
            val file = store.findSaf(entryName)
            JSObject().put("type", when {
                file != null && file.isFile -> "file"
                file != null && file.isDirectory -> "directory"
                else -> when (store.assetType(entryName)) {
                    EntryType.FILE -> "file"
                    EntryType.DIRECTORY -> "directory"
                    EntryType.NONE -> "none"
                }
            })
        }
    }

    @PluginMethod
    fun readFile(call: PluginCall) {
        wrap(call) {
            val fileName = call.getString("fileName")
                ?: throw IllegalArgumentException("缺少 fileName")
            val bytes = openOverlayInput(fileName).use { input ->
                val output = ByteArrayOutputStream()
                input.copyTo(output)
                output.toByteArray()
            }
            JSObject().put("data", Base64.encodeToString(bytes, Base64.NO_WRAP))
        }
    }

    @PluginMethod
    fun readFileAsText(call: PluginCall) {
        wrap(call) {
            val fileName = call.getString("fileName")
                ?: throw IllegalArgumentException("缺少 fileName")
            val text = openOverlayInput(fileName).use { input ->
                input.bufferedReader(Charset.forName("UTF-8")).readText()
            }
            JSObject().put("data", text)
        }
    }

    @PluginMethod
    fun writeFile(call: PluginCall) {
        wrap(call) {
            val path = call.getString("path") ?: throw IllegalArgumentException("缺少 path")
            val data = call.getString("data") ?: throw IllegalArgumentException("缺少 data")
            val bytes = Base64.decode(data, Base64.DEFAULT)
            val file = createOrReplaceFile(path)
            FileOutputStream(file).use { output -> output.write(bytes) }
            JSObject().put("success", true)
        }
    }

    @PluginMethod
    fun removeFile(call: PluginCall) {
        wrap(call) {
            val fileName = call.getString("fileName")
                ?: throw IllegalArgumentException("缺少 fileName")
            val file = store.findSaf(fileName)
            if (file == null) {
                if (store.assetType(fileName) != EntryType.NONE) {
                    throw IllegalArgumentException("内置资源只读: $fileName")
                }
                throw IllegalArgumentException("$fileName 不存在")
            }
            if (!file.isFile) throw IllegalArgumentException("$fileName 不是文件")
            if (!file.delete()) throw IllegalStateException("删除文件失败")
            JSObject().put("success", true)
        }
    }

    @PluginMethod
    fun getFileList(call: PluginCall) {
        wrap(call) {
            val dir = call.getString("dir") ?: ""
            val entries = linkedMapOf<String, Boolean>()

            store.listAsset(dir)
                .filter { entry -> isVisible(entry.name) }
                .forEach { entry -> entries[entry.name] = entry.isDirectory }

            val overlayFolder = store.findSaf(dir)
            if (overlayFolder != null) {
                if (!overlayFolder.isDirectory) throw IllegalArgumentException("$dir 不是文件夹")
                overlayFolder.listFiles()
                    ?.filter { file -> !file.name.startsWith(".") && isVisible(file.name) }
                    ?.forEach { file -> entries[file.name] = file.isDirectory }
            } else if (entries.isEmpty() && store.assetType(dir) == EntryType.NONE) {
                throw IllegalArgumentException("$dir 不存在")
            }

            val folders = JSArray()
            val files = JSArray()
            entries.forEach { (name, isDirectory) ->
                if (isDirectory) folders.put(name) else files.put(name)
            }

            JSObject()
                .put("folders", folders)
                .put("files", files)
        }
    }

    @PluginMethod
    fun createDir(call: PluginCall) {
        wrap(call) {
            val dir = call.getString("dir") ?: ""
            ensureDirectory(dir)
            JSObject().put("success", true)
        }
    }

    @PluginMethod
    fun removeDir(call: PluginCall) {
        wrap(call) {
            val dir = call.getString("dir") ?: throw IllegalArgumentException("缺少 dir")
            val folder = store.findSaf(dir)
            if (folder == null) {
                if (store.assetType(dir) != EntryType.NONE) {
                    throw IllegalArgumentException("内置资源只读: $dir")
                }
                throw IllegalArgumentException("$dir 不存在")
            }
            if (!folder.isDirectory) throw IllegalArgumentException("$dir 不是文件夹")
            if (!folder.delete()) throw IllegalStateException("删除目录失败")
            JSObject().put("success", true)
        }
    }

    private fun isVisible(name: String): Boolean =
        !name.startsWith(".") && !name.startsWith("_")

    /** 读取优先覆盖层（私有目录），回退内置 assets。 */
    private fun openOverlayInput(path: String): java.io.InputStream {
        val file = store.findSaf(path)
        if (file != null) {
            if (!file.isFile) throw IllegalArgumentException("$path 不是文件")
            return store.openSafInput(file) ?: throw IllegalStateException("无法读取文件")
        }
        return store.openAsset(path) ?: throw IllegalArgumentException("$path 不存在")
    }

    private fun wrap(call: PluginCall, block: () -> JSObject) {
        try {
            call.resolve(block())
        } catch (e: Exception) {
            call.reject(e.message ?: e.toString(), e)
        }
    }

    private fun accessResult(): JSObject = JSObject().put("granted", true)

    private fun ensureDirectory(path: String): File {
        return store.segments(path).fold(store.overlayRoot) { current, name ->
            val child = File(current, name)
            when {
                child.exists() && child.isDirectory -> child
                child.exists() && !child.isDirectory -> throw IllegalArgumentException("$name 已存在且不是文件夹")
                !child.mkdirs() -> throw IllegalStateException("创建目录失败: $name")
                else -> child
            }
        }
    }

    private fun createOrReplaceFile(path: String): File {
        val parts = store.segments(path)
        if (parts.isEmpty()) throw IllegalArgumentException("缺少文件路径")

        val parent = ensureDirectory(parts.dropLast(1).joinToString("/"))
        val file = File(parent, parts.last())
        if (file.exists() && !file.isFile) throw IllegalArgumentException("$path 不是文件")
        return file
    }
}
