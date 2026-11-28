package com.josh.syncday.widgets

import android.graphics.Bitmap
import android.graphics.Matrix
import android.graphics.Paint
import androidx.compose.ui.graphics.PathFillType
import androidx.compose.ui.graphics.asAndroidPath
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.graphics.vector.VectorGroup
import androidx.compose.ui.graphics.vector.VectorNode
import androidx.compose.ui.graphics.vector.VectorPath
import com.josh.syncday.ui.theme.symbolIcon

/**
 * A Material icon drawn white into a bitmap, for widgets: Glance takes
 * images, not vectors, and tints this one for light or dark itself.
 */
fun symbolBitmap(symbol: String, sizePx: Int = 64): Bitmap = iconBitmap(symbolIcon(symbol), sizePx)

private val cache = HashMap<Pair<ImageVector, Int>, Bitmap>()

@Synchronized
fun iconBitmap(icon: ImageVector, sizePx: Int): Bitmap = cache.getOrPut(icon to sizePx) {
    val bitmap = Bitmap.createBitmap(sizePx, sizePx, Bitmap.Config.ARGB_8888)
    val canvas = android.graphics.Canvas(bitmap)
    val scale = Matrix().apply { setScale(sizePx / icon.viewportWidth, sizePx / icon.viewportHeight) }
    val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = android.graphics.Color.WHITE; style = Paint.Style.FILL }
    draw(icon.root, canvas, scale, paint)
    bitmap
}

private fun draw(node: VectorNode, canvas: android.graphics.Canvas, matrix: Matrix, paint: Paint) {
    when (node) {
        is VectorGroup -> {
            val local = Matrix(matrix).apply {
                preTranslate(node.translationX + node.pivotX, node.translationY + node.pivotY)
                preRotate(node.rotation)
                preScale(node.scaleX, node.scaleY)
                preTranslate(-node.pivotX, -node.pivotY)
            }
            node.forEach { draw(it, canvas, local, paint) }
        }
        is VectorPath -> {
            val path = PathParser().addPathNodes(node.pathData).toPath().asAndroidPath()
            path.fillType = if (node.pathFillType == PathFillType.EvenOdd) android.graphics.Path.FillType.EVEN_ODD else android.graphics.Path.FillType.WINDING
            path.transform(matrix)
            paint.alpha = (node.fillAlpha * 255).toInt()
            canvas.drawPath(path, paint)
        }
    }
}
