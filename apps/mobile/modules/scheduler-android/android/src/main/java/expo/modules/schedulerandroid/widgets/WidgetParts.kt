package expo.modules.schedulerandroid.widgets

import android.content.Context
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.GlanceModifier
import androidx.glance.GlanceTheme
import androidx.glance.action.clickable
import androidx.glance.appwidget.action.actionStartActivity
import androidx.glance.appwidget.cornerRadius
import androidx.glance.background
import androidx.glance.layout.Column
import androidx.glance.layout.ColumnScope
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.padding
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle
import androidx.glance.unit.ColorProvider

/** The widget's card: themed background, rounded to the launcher, opening the app on tap. */
@Composable
internal fun WidgetFrame(context: Context, content: @Composable ColumnScope.() -> Unit) {
  val launch = context.packageManager.getLaunchIntentForPackage(context.packageName)
  val tap = launch?.let { GlanceModifier.clickable(actionStartActivity(it)) } ?: GlanceModifier

  Column(
    modifier = GlanceModifier
      .fillMaxSize()
      .background(GlanceTheme.colors.widgetBackground)
      .cornerRadius(20.dp)
      .padding(16.dp)
      .then(tap),
    content = content,
  )
}

@Composable
internal fun Caption(text: String, color: ColorProvider = GlanceTheme.colors.onSurfaceVariant) {
  Text(text, maxLines = 1, style = TextStyle(color = color, fontSize = 12.sp, fontWeight = FontWeight.Medium))
}

@Composable
internal fun Title(text: String, size: Int = 16) {
  Text(
    text,
    maxLines = 2,
    style = TextStyle(color = GlanceTheme.colors.onSurface, fontSize = size.sp, fontWeight = FontWeight.Medium),
  )
}

@Composable
internal fun Detail(text: String) {
  Text(text, maxLines = 1, style = TextStyle(color = GlanceTheme.colors.onSurfaceVariant, fontSize = 13.sp))
}
