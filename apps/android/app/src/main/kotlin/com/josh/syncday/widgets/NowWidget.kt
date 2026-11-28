package com.josh.syncday.widgets

import android.content.Context
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.glance.currentState
import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.LocalContext
import androidx.glance.LocalSize
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.LinearProgressIndicator
import androidx.glance.appwidget.SizeMode
import androidx.glance.appwidget.provideContent
import androidx.glance.layout.Column
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import androidx.glance.layout.width
import androidx.glance.text.FontWeight
import com.josh.syncday.R
import com.josh.syncday.core.time.formatMinutes
import java.time.Instant
import java.time.ZoneId

/** What is on now and what comes next; the larger sizes add the rest of the day. */
class NowWidget : GlanceAppWidget() {
    override val sizeMode = SizeMode.Responsive(setOf(SMALL, TALL, MEDIUM, LARGE))

    override suspend fun provideGlance(context: Context, id: GlanceId) {
        val first = dayEntry(context)
        provideContent {
            // A running session is redrawn, not restarted, so each update reloads by its version.
            val version = currentState(WIDGET_VERSION)
            val entry by produceState(first, version) { if (version != null) value = dayEntry(context) }
            Content(entry)
        }
    }

    /** The widget picker's picture: an ordinary morning, in the person's language. */
    override suspend fun providePreview(context: Context, widgetCategory: Int) {
        provideContent { Content(previewDay(context)) }
    }

    companion object {
        val SMALL = DpSize(110.dp, 110.dp)
        val TALL = DpSize(110.dp, 250.dp)
        val MEDIUM = DpSize(250.dp, 110.dp)
        val LARGE = DpSize(250.dp, 250.dp)
    }
}

class NowWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget = NowWidget()
}

@Composable
private fun Content(entry: DayEntry?) {
    val context = LocalContext.current
    val size = LocalSize.current
    val narrow = size.width < NowWidget.MEDIUM.width
    val tall = size.height >= NowWidget.LARGE.height
    // A narrow widget shows next only when it has the height for it.
    val small = narrow && !tall
    Column(GlanceModifier.widgetCard().clickable(openApp(context, entry?.current))) {
        if (entry == null || (entry.current == null && entry.next == null)) {
            Caption(context.getString(R.string.widget_nothing))
            return@Column
        }
        entry.current?.let { current -> NowBlock(current, small) }
        val next = entry.next
        if (next != null && (!small || entry.current == null)) {
            if (entry.current != null) Spacer(GlanceModifier.height(if (small) 6.dp else 10.dp))
            Caption(context.getString(R.string.next_label))
            Spacer(GlanceModifier.height(4.dp))
            DayRow(next, context)
        }
        if (tall) entry.rest.forEach { item ->
            Spacer(GlanceModifier.height(8.dp))
            DayRow(item, context)
        }
    }
}

@Composable
private fun NowBlock(item: DayItem, compact: Boolean) {
    val context = LocalContext.current
    val now = System.currentTimeMillis()
    val progress = ((now - item.startsAt).toFloat() / (item.endsAt - item.startsAt).coerceAtLeast(1)).coerceIn(0f, 1f)
    val ends = Instant.ofEpochMilli(item.endsAt).atZone(ZoneId.systemDefault()).toLocalTime()
    Column(GlanceModifier.fillMaxWidth()) {
        Row(verticalAlignment = androidx.glance.layout.Alignment.CenterVertically) {
            Symbol(item.symbol, item.color, 14.dp)
            Spacer(GlanceModifier.width(5.dp))
            Caption(context.getString(R.string.now_label))
        }
        Spacer(GlanceModifier.height(3.dp))
        Line(item.title, if (compact) 17.sp else 20.sp, FontWeight.Bold)
        // A widget cannot count down by itself, so it says when, which never goes stale.
        Line(context.getString(R.string.until_time, formatMinutes(ends.hour * 60 + ends.minute)), 12.sp, color = WidgetColors.secondary)
        Spacer(GlanceModifier.height(6.dp))
        LinearProgressIndicator(progress, GlanceModifier.fillMaxWidth().height(6.dp), color = WidgetColors.base(item.color), backgroundColor = WidgetColors.track)
    }
}

private fun previewDay(context: Context): DayEntry {
    val today = java.time.LocalDate.now()
    val zone = ZoneId.systemDefault()
    fun item(name: Int, symbol: String, color: com.josh.syncday.core.domain.ColorKey, from: Int, to: Int) = DayItem(
        "", today, context.getString(name), symbol, color, com.josh.syncday.core.time.formatRange(from, to),
        com.josh.syncday.core.time.toInstant(today, from, zone).toEpochMilli(), com.josh.syncday.core.time.toInstant(today, to, zone).toEpochMilli(),
    )
    return DayEntry(
        current = item(R.string.preset_work, "laptopcomputer", com.josh.syncday.core.domain.ColorKey.blue, 540, 720).copy(startsAt = System.currentTimeMillis() - 3_600_000, endsAt = System.currentTimeMillis() + 3_600_000),
        next = item(R.string.preset_lunch, "fork.knife", com.josh.syncday.core.domain.ColorKey.amber, 720, 780),
        rest = listOf(
            item(R.string.preset_meeting, "person.2.fill", com.josh.syncday.core.domain.ColorKey.violet, 840, 900),
            item(R.string.preset_gym, "figure.strengthtraining.traditional", com.josh.syncday.core.domain.ColorKey.red, 1080, 1170),
        ),
        nextChange = null,
    )
}
