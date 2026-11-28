package com.josh.syncday.widgets

import android.content.Context
import android.content.Intent
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.ColorFilter
import androidx.glance.GlanceModifier
import androidx.glance.Image
import androidx.glance.ImageProvider
import androidx.glance.action.Action
import androidx.glance.appwidget.action.actionStartActivity
import androidx.glance.appwidget.appWidgetBackground
import androidx.glance.appwidget.cornerRadius
import androidx.glance.background
import androidx.glance.color.ColorProvider
import androidx.glance.layout.Alignment
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.padding
import androidx.glance.layout.size
import androidx.glance.layout.width
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle
import androidx.glance.unit.ColorProvider
import com.josh.syncday.MainActivity
import com.josh.syncday.app.Links
import com.josh.syncday.core.domain.ColorKey
import com.josh.syncday.ui.theme.ramp

/** The app's own light and dark colours, which the widget switches between with the phone. */
object WidgetColors {
    val surface = ColorProvider(day = androidx.compose.ui.graphics.Color(0xFFFFFFFF), night = androidx.compose.ui.graphics.Color(0xFF1C1C1F))
    val text = ColorProvider(day = androidx.compose.ui.graphics.Color(0xFF12131A), night = androidx.compose.ui.graphics.Color(0xFFF5F5F7))
    val secondary = ColorProvider(day = androidx.compose.ui.graphics.Color(0xFF61616B), night = androidx.compose.ui.graphics.Color(0xFF9E9EA8))
    val track = ColorProvider(day = androidx.compose.ui.graphics.Color(0xFFE9E9EF), night = androidx.compose.ui.graphics.Color(0xFF2C2C31))
    val streak: ColorProvider = base(ColorKey.orange)

    fun base(key: ColorKey): ColorProvider = ColorProvider(day = ramp(key, false).base, night = ramp(key, true).base)
}

/** The widget's card: the launcher's own corner radius where it has one. */
fun GlanceModifier.widgetCard(): GlanceModifier =
    fillMaxSize().appWidgetBackground().background(WidgetColors.surface).cornerRadius(android.R.dimen.system_app_widget_background_radius).padding(14.dp)

@Composable
fun Symbol(symbol: String, color: ColorKey, size: Dp) {
    Image(ImageProvider(symbolBitmap(symbol)), null, GlanceModifier.size(size), colorFilter = ColorFilter.tint(WidgetColors.base(color)))
}

@Composable
fun Caption(text: String) {
    Text(text, style = TextStyle(color = WidgetColors.secondary, fontSize = 11.sp, fontWeight = FontWeight.Medium), maxLines = 1)
}

@Composable
fun Line(text: String, size: TextUnit, weight: FontWeight = FontWeight.Normal, color: ColorProvider = WidgetColors.text, modifier: GlanceModifier = GlanceModifier) {
    Text(text, modifier, style = TextStyle(color = color, fontSize = size, fontWeight = weight), maxLines = 1)
}

/** A block in a list: its symbol, its name and its time. */
@Composable
fun DayRow(item: DayItem, context: Context) {
    Row(GlanceModifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
        Symbol(item.symbol, item.color, 13.dp)
        Spacer(GlanceModifier.width(6.dp))
        Line(item.title, 12.sp, FontWeight.Medium, modifier = GlanceModifier.defaultWeight())
        Spacer(GlanceModifier.width(4.dp))
        Line(item.range, 11.sp, color = WidgetColors.secondary)
    }
}

/** Opens the app where it should land: an event's detail, or Today. */
fun openApp(context: Context, item: DayItem? = null): Action {
    val intent = Intent(context, MainActivity::class.java).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
    if (item != null) intent.putExtra(Links.KIND, "event").putExtra(Links.RULE, item.ruleId).putExtra(Links.DATE, item.date.toString())
    else intent.putExtra(Links.KIND, "today")
    return actionStartActivity(intent)
}
