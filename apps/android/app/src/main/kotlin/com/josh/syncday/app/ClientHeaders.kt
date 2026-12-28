package com.josh.syncday.app

import android.os.Build
import com.josh.syncday.BuildConfig

/** This phone and build, e.g. "Google Pixel 8", Android 16 and 1.0 (1), for the admin. */
fun clientHeaders(): Map<String, String> = mapOf(
    "X-Syncday-Platform" to "android",
    "X-Syncday-Model" to deviceModel(),
    "X-Syncday-OS" to Build.VERSION.RELEASE,
    "X-Syncday-App" to BuildConfig.VERSION_NAME,
    "X-Syncday-Build" to BuildConfig.VERSION_CODE.toString(),
).mapValues { (_, value) -> headerSafe(value) }

fun deviceModel(): String {
    val maker = Build.MANUFACTURER.replaceFirstChar { it.uppercase() }
    return if (Build.MODEL.startsWith(maker, ignoreCase = true)) Build.MODEL else "$maker ${Build.MODEL}"
}

/** OkHttp refuses anything but printable ASCII in a header. */
internal fun headerSafe(value: String): String = value.filter { it in ' '..'~' }.trim().take(64)
