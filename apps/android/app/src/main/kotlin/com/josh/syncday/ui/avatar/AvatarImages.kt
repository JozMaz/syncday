package com.josh.syncday.ui.avatar

import android.content.Context
import android.graphics.BitmapFactory
import android.util.LruCache
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.Cache
import okhttp3.OkHttpClient
import okhttp3.Request
import java.io.File

/**
 * Profile pictures by URL. The server never changes an image behind a URL, so
 * each is fetched once, kept on disk by HTTP's own cache and in memory while the
 * app runs. A picture that fails to load leaves the initials in place.
 */
object AvatarImages {
    private val memory = LruCache<String, ImageBitmap>(64)
    @Volatile private var client: OkHttpClient? = null

    fun cached(url: String): ImageBitmap? = memory.get(url)

    suspend fun load(context: Context, url: String): ImageBitmap? {
        memory.get(url)?.let { return it }
        return withContext(Dispatchers.IO) {
            runCatching {
                client(context).newCall(Request.Builder().url(url).build()).execute().use { response ->
                    if (!response.isSuccessful) return@use null
                    response.body.byteStream().use(BitmapFactory::decodeStream)?.asImageBitmap()
                }
            }.getOrNull()?.also { memory.put(url, it) }
        }
    }

    private fun client(context: Context): OkHttpClient = client ?: synchronized(this) {
        client ?: OkHttpClient.Builder().cache(Cache(File(context.cacheDir, "avatars"), 20L * 1024 * 1024)).build().also { client = it }
    }
}
