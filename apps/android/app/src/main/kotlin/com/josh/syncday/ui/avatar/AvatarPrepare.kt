package com.josh.syncday.ui.avatar

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.ImageDecoder
import android.graphics.Paint
import android.graphics.Rect
import android.net.Uri
import android.os.Build
import android.util.Base64
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.ByteArrayOutputStream

private const val SIDE = 512

/**
 * The centre square of the picture, scaled down and compressed, so nothing
 * large is ever uploaded; the system picker has no crop step of its own.
 * Returns the JPEG as base64, as the API takes it.
 */
suspend fun preparePhoto(context: Context, uri: Uri): String? = withContext(Dispatchers.Default) {
    val bitmap = runCatching { decode(context, uri) }.getOrNull() ?: return@withContext null
    val shortest = minOf(bitmap.width, bitmap.height)
    if (shortest <= 0) return@withContext null
    val side = minOf(SIDE, shortest)
    val square = Bitmap.createBitmap(side, side, Bitmap.Config.ARGB_8888)
    val left = (bitmap.width - shortest) / 2
    val top = (bitmap.height - shortest) / 2
    Canvas(square).drawBitmap(bitmap, Rect(left, top, left + shortest, top + shortest), Rect(0, 0, side, side), Paint(Paint.FILTER_BITMAP_FLAG))
    jpeg(square, 70)
}

/** An emoji centred on a square of the person's colour, as the JPEG an avatar upload expects. */
fun prepareEmoji(emoji: String, background: Int): String {
    val square = Bitmap.createBitmap(SIDE, SIDE, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(square)
    canvas.drawColor(background)
    val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply { textSize = SIDE * 0.58f; textAlign = Paint.Align.CENTER }
    val y = SIDE / 2f - (paint.descent() + paint.ascent()) / 2
    canvas.drawText(emoji, SIDE / 2f, y, paint)
    return jpeg(square, 80)
}

private fun decode(context: Context, uri: Uri): Bitmap? =
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
        ImageDecoder.decodeBitmap(ImageDecoder.createSource(context.contentResolver, uri)) { decoder, info, _ ->
            decoder.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
            // Decode near the target size; a 48-megapixel photo need not be read whole.
            val shortest = minOf(info.size.width, info.size.height)
            if (shortest > SIDE * 2) decoder.setTargetSampleSize(shortest / (SIDE * 2))
        }
    } else {
        context.contentResolver.openInputStream(uri)?.use(BitmapFactory::decodeStream)
    }

private fun jpeg(bitmap: Bitmap, quality: Int): String {
    val out = ByteArrayOutputStream()
    bitmap.compress(Bitmap.CompressFormat.JPEG, quality, out)
    return Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
}

/** Whether a string is one emoji, the way a keyboard sends it. */
fun isEmoji(text: String): Boolean {
    val trimmed = text.trim()
    if (trimmed.isEmpty() || trimmed.length > 16) return false
    val first = trimmed.codePointAt(0)
    return Character.getType(first) == Character.OTHER_SYMBOL.toInt() || first in 0x1F000..0x1FAFF || first in 0x2600..0x27BF
}
