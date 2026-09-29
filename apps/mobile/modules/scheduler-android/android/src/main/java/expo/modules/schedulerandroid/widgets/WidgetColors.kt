package expo.modules.schedulerandroid.widgets

import androidx.compose.ui.graphics.Color
import androidx.glance.color.ColorProvider
import androidx.glance.unit.ColorProvider
import org.json.JSONObject

/** A `{ light, dark }` tone from the app, as a colour that follows the launcher's theme. */
internal fun toneColor(tone: JSONObject?, fallback: Color): ColorProvider {
  val light = parse(tone?.optString("light"), fallback)
  val dark = parse(tone?.optString("dark"), light)
  return ColorProvider(day = light, night = dark)
}

private fun parse(hex: String?, fallback: Color): Color =
  runCatching { Color(android.graphics.Color.parseColor(hex)) }.getOrDefault(fallback)
