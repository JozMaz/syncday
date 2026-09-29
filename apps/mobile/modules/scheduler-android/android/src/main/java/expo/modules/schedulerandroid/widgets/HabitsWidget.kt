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
import androidx.glance.layout.Column
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import org.json.JSONObject

private val FALLBACK_TONE = Color(0xFF0EA5E9)
private const val MAX_ROWS = 3

/** Today's progress on each habit, resetting at midnight from the entry the app left for it. */
class HabitsWidget : GlanceAppWidget() {
  override suspend fun provideGlance(context: Context, id: GlanceId) {
    val props = WidgetStore.current(context, WidgetStore.HABITS)
    provideContent {
      GlanceTheme {
        WidgetFrame(context) { Content(props) }
      }
    }
  }

  @Composable
  private fun Content(props: JSONObject?) {
    val habits = props?.optJSONArray("habits")
    val locked = props?.optBoolean("locked") ?: false

    if (locked || habits == null || habits.length() == 0) {
      Title(props?.optString("message")?.ifEmpty { null } ?: "Add a habit in the app", size = 14)
      return
    }

    for (index in 0 until minOf(habits.length(), MAX_ROWS)) {
      val habit = habits.optJSONObject(index) ?: continue
      if (index > 0) Spacer(GlanceModifier.height(10.dp))
      HabitRow(habit)
    }
  }

  @Composable
  private fun HabitRow(habit: JSONObject) {
    val tone = toneColor(habit.optJSONObject("tone"), FALLBACK_TONE)
    val streak = habit.optInt("streak")

    Column(modifier = GlanceModifier.fillMaxWidth()) {
      Row(modifier = GlanceModifier.fillMaxWidth()) {
        Column(modifier = GlanceModifier.defaultWeight()) { Title(habit.optString("name"), size = 14) }
        Caption(if (streak > 1) "${habit.optString("amount")} · $streak🔥" else habit.optString("amount"))
      }
      Spacer(GlanceModifier.height(4.dp))
      LinearProgressIndicator(
        progress = habit.optDouble("progress", 0.0).toFloat().coerceIn(0f, 1f),
        modifier = GlanceModifier.fillMaxWidth(),
        color = tone,
        backgroundColor = GlanceTheme.colors.surfaceVariant,
      )
    }
  }
}

class HabitsWidgetReceiver : GlanceAppWidgetReceiver() {
  override val glanceAppWidget: GlanceAppWidget = HabitsWidget()
}
