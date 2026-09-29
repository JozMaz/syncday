package expo.modules.schedulerandroid.widgets

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

/**
 * Timelines written by the app, read by the widgets. Each entry carries the
 * moment it takes over, so a widget can show the right state without the app
 * running, the way WidgetKit timelines work on iOS.
 */
object WidgetStore {
  const val CURRENT_ACTIVITY = "CurrentActivity"
  const val HABITS = "Habits"

  private const val PREFS = "scheduler.widgets"

  fun save(context: Context, kind: String, timelineJson: String) {
    prefs(context).edit().putString(kind, timelineJson).apply()
  }

  /** The latest entry that has already begun, or the first one if none has yet. */
  fun current(context: Context, kind: String, now: Long = System.currentTimeMillis()): JSONObject? {
    val entries = entries(context, kind)
    if (entries.isEmpty()) return null
    return (entries.lastOrNull { it.first <= now } ?: entries.first()).second
  }

  /** The next moment any widget changes, so one alarm can wake them all. */
  fun nextChange(context: Context, now: Long = System.currentTimeMillis()): Long? =
    listOf(CURRENT_ACTIVITY, HABITS)
      .flatMap { entries(context, it) }
      .map { it.first }
      .filter { it > now }
      .minOrNull()

  private fun entries(context: Context, kind: String): List<Pair<Long, JSONObject>> {
    val raw = prefs(context).getString(kind, null) ?: return emptyList()
    val array = runCatching { JSONArray(raw) }.getOrNull() ?: return emptyList()
    return (0 until array.length())
      .mapNotNull { array.optJSONObject(it) }
      .map { it.optLong("date") to (it.optJSONObject("props") ?: JSONObject()) }
      .sortedBy { it.first }
  }

  private fun prefs(context: Context) = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
}
