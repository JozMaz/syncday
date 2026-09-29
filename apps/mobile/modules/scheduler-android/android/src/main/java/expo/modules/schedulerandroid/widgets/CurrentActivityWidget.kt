package expo.modules.schedulerandroid.widgets

import android.content.Context
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.GlanceTheme
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.LinearProgressIndicator
import androidx.glance.appwidget.provideContent
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import expo.modules.schedulerandroid.R
import org.json.JSONObject

private val FALLBACK_TONE = Color(0xFF3B82F6)

/** What is happening now and what comes next, advancing along the app's timeline. */
class CurrentActivityWidget : GlanceAppWidget() {
  override suspend fun provideGlance(context: Context, id: GlanceId) {
    val props = WidgetStore.current(context, WidgetStore.CURRENT_ACTIVITY)
    provideContent {
      GlanceTheme {
        WidgetFrame(context) { Content(context, props) }
      }
    }
  }

  @Composable
  private fun Content(context: Context, props: JSONObject?) {
    val current = props?.optJSONObject("current")
    val next = props?.optJSONObject("next")

    if (current != null) {
      val tone = toneColor(current.optJSONObject("tone"), FALLBACK_TONE)
      Caption(context.getString(R.string.scheduler_widget_now), tone)
      Title(current.optString("title"))
      Detail(current.optString("range"))
      Detail(current.optString("remaining"))
      Spacer(GlanceModifier.height(8.dp))
      LinearProgressIndicator(
        progress = current.optDouble("progress", 0.0).toFloat().coerceIn(0f, 1f),
        modifier = GlanceModifier.fillMaxWidth(),
        color = tone,
        backgroundColor = GlanceTheme.colors.surfaceVariant,
      )
    } else {
      Title(props?.optString("emptyLabel")?.ifEmpty { null } ?: "Nothing scheduled")
    }

    if (next != null) {
      Spacer(GlanceModifier.height(12.dp))
      val startsIn = next.optString("startsIn").takeIf { it.isNotEmpty() && it != "null" }
      Caption(listOfNotNull(context.getString(R.string.scheduler_widget_next), startsIn).joinToString(" · "))
      Title(next.optString("title"), size = 14)
      Detail(next.optString("range"))
    }
  }
}

class CurrentActivityWidgetReceiver : GlanceAppWidgetReceiver() {
  override val glanceAppWidget: GlanceAppWidget = CurrentActivityWidget()
}
